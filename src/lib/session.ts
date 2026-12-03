import { and, eq } from 'drizzle-orm'
import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'
import { sign, verify } from 'hono/jwt'
import { getDb, type Database } from '../db'
import { auditLogs, folderPermissions, users } from '../db/schema'
import type { AppEnv, Role, SessionUser } from '../types'
import { adminPasswordFingerprint, hashIp } from './auth'
import { clientIp } from './http'

const COOKIE_NAME = 'ap_session'
const TTL_SECONDS = 8 * 3600

const cookieOpts = (c: Context) => ({
  path: '/',
  httpOnly: true,
  sameSite: 'Lax' as const,
  secure: new URL(c.req.url).protocol === 'https:',
})

export async function startSession(c: Context<AppEnv>, user: SessionUser, versionToken: string) {
  const token = await sign(
    {
      sub: String(user.id),
      role: user.role,
      ver: versionToken,
      exp: Math.floor(Date.now() / 1000) + TTL_SECONDS,
    },
    c.env.JWT_SECRET,
    'HS256',
  )
  setCookie(c, COOKIE_NAME, token, { ...cookieOpts(c), maxAge: TTL_SECONDS })
}

export function endSession(c: Context) {
  deleteCookie(c, COOKIE_NAME, cookieOpts(c))
}

/** 只允许跳回本站内部路径，防止开放重定向 */
export function safeNext(next?: string): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/login')) return '/'
  return next
}

export async function resolveSessionUser(c: Context<AppEnv>): Promise<SessionUser | null> {
  const token = getCookie(c, COOKIE_NAME)
  if (!token) return null
  const payload = await verify(token, c.env.JWT_SECRET, 'HS256').catch(() => null)
  if (!payload || typeof payload.sub !== 'string') return null

  // 环境变量超级管理员（sub === '0'）
  if (payload.sub === '0') {
    if (!c.env.ADMIN_USERNAME || !c.env.ADMIN_PASSWORD) return null
    const expectedVer = await adminPasswordFingerprint(c.env.ADMIN_PASSWORD, c.env.JWT_SECRET)
    if (payload.ver !== expectedVer) return null
    return {
      id: 0,
      username: c.env.ADMIN_USERNAME,
      name: '系统管理员',
      role: 'admin',
      staffId: null,
      deptId: null,
      isEnvAdmin: true,
    }
  }

  // 数据库业务账号：回表确认账号存在、未停用且未改密
  const id = Number(payload.sub)
  if (!Number.isInteger(id) || id <= 0) return null
  const db = getDb(c.env.DB)
  const user = await db.query.users.findFirst({ where: eq(users.id, id) })
  if (!user || !user.enabled) return null
  if (payload.ver !== user.passwordHash.slice(-16)) return null

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    staffId: user.staffId ?? null,
    deptId: user.deptId ?? null,
    isEnvAdmin: false,
  }
}

export const requirePageAuth = createMiddleware<AppEnv>(async (c, next) => {
  const user = await resolveSessionUser(c)
  if (!user) {
    endSession(c)
    const nextUrl = c.req.method === 'GET' && c.req.path !== '/' ? `?next=${encodeURIComponent(c.req.path)}` : ''
    return c.redirect(`/login${nextUrl}`, 303)
  }
  c.set('user', user)
  await next()
  c.header('Cache-Control', 'no-store')
  c.header('X-Robots-Tag', 'noindex, nofollow')
})

export const requireApiAuth = createMiddleware<AppEnv>(async (c, next) => {
  const user = await resolveSessionUser(c)
  if (!user) {
    return c.json({ error: 'unauthorized', message: '请先登录系统' }, 401)
  }
  c.set('user', user)
  await next()
  c.header('Cache-Control', 'no-store')
})

export function requireRoles(...roles: Role[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const user = c.get('user')
    if (!roles.includes(user.role)) {
      return c.json({ error: 'forbidden', message: '当前角色无权执行此操作' }, 403)
    }
    await next()
  })
}

export type FolderPermFlag = 'canView' | 'canPreview' | 'canDownload' | 'canUpload' | 'canLock'

/** 纯函数校验，方便单元测试与服务层复用 */
export function hasFolderPerm(
  role: Role,
  permRow: Pick<typeof folderPermissions.$inferSelect, FolderPermFlag> | undefined,
  flag: FolderPermFlag,
): boolean {
  if (role === 'admin') return true
  if (!permRow) return false
  return Boolean(permRow[flag])
}

/** 结合 D1 附件权限矩阵执行真实 RBAC 校验 */
export async function checkPaperPermission(
  db: Database,
  user: SessionUser,
  projectId: number,
  folderCode: string,
  flag: FolderPermFlag,
): Promise<boolean> {
  if (user.role === 'admin') return true
  const row = await db.query.folderPermissions.findFirst({
    where: and(
      eq(folderPermissions.projectId, projectId),
      eq(folderPermissions.folderCode, folderCode),
      eq(folderPermissions.roleKey, user.role),
    ),
  })
  return hasFolderPerm(user.role, row, flag)
}

export async function writeAuditLog(
  c: Context<AppEnv>,
  action: string,
  entity = '',
  entityId: string | number = '',
  detail = '',
  actorOverride?: { id?: number | null; username?: string; role?: string },
) {
  const user = c.get('user')
  const ipHash = await hashIp(clientIp(c), c.env.JWT_SECRET)
  await getDb(c.env.DB)
    .insert(auditLogs)
    .values({
      userId: actorOverride?.id !== undefined ? actorOverride.id : (user?.id ?? null),
      actor: actorOverride?.username ?? user?.username ?? '-',
      actorRole: actorOverride?.role ?? user?.role ?? '-',
      action,
      entity,
      entityId: String(entityId),
      detail: detail.slice(0, 500),
      ipHash,
    })
}
