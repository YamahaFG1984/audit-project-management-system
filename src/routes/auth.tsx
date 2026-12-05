import { and, count, eq, gte } from 'drizzle-orm'
import { Hono } from 'hono'
import { getDb } from '../db'
import { auditLogs, users } from '../db/schema'
import {
  adminPasswordFingerprint,
  DUMMY_PASSWORD_HASH,
  hashIp,
  verifyEnvAdmin,
  verifyPassword,
} from '../lib/auth'
import { clientIp, formValues, renderHtml } from '../lib/http'
import { endSession, resolveSessionUser, safeNext, startSession } from '../lib/session'
import type { AppEnv } from '../types'
import { LoginPage } from '../views/login'

const auth = new Hono<AppEnv>()
const MAX_LOGIN_FAILS = 5

auth.get('/login', async (c) => {
  const existing = await resolveSessionUser(c)
  if (existing) return c.redirect('/', 303)
  c.header('Cache-Control', 'no-store')
  c.header('X-Robots-Tag', 'noindex, nofollow')
  return renderHtml(c, <LoginPage next={c.req.query('next') ?? ''} />)
})

auth.post('/login', async (c) => {
  const v = await formValues(c)
  const username = (v.username ?? '').trim()
  const password = v.password ?? ''
  const next = v.next ?? ''
  const db = getDb(c.env.DB)
  const ipHash = await hashIp(clientIp(c), c.env.JWT_SECRET)

  // 1. IP 暴力破解限流：15 分钟内失败 5 次即锁定
  const since = new Date(Date.now() - 15 * 60_000)
  const [fails] = await db
    .select({ n: count() })
    .from(auditLogs)
    .where(and(eq(auditLogs.action, 'login_failed'), eq(auditLogs.ipHash, ipHash), gte(auditLogs.createdAt, since)))

  if (fails.n >= MAX_LOGIN_FAILS) {
    return renderHtml(c, <LoginPage error="登录失败次数过多，请 15 分钟后再试" username={username} next={next} />, 429)
  }

  // 2. 优先校验环境变量配置的超级管理员账号
  const isEnvAdmin = await verifyEnvAdmin(username, password, c.env.ADMIN_USERNAME, c.env.ADMIN_PASSWORD)
  if (isEnvAdmin) {
    const ver = await adminPasswordFingerprint(c.env.ADMIN_PASSWORD, c.env.JWT_SECRET)
    await startSession(
      c,
      {
        id: 0,
        username: c.env.ADMIN_USERNAME,
        name: '系统管理员',
        role: 'admin',
        staffId: null,
        deptId: null,
        isEnvAdmin: true,
      },
      ver,
    )
    await db.insert(auditLogs).values({
      userId: 0,
      actor: c.env.ADMIN_USERNAME,
      actorRole: 'admin',
      action: 'login',
      entity: 'session',
      detail: '环境变量超级管理员登录成功',
      ipHash,
    })
    return c.redirect(safeNext(next), 303)
  }

  // 3. 校验数据库业务账号（不存在时仍执行 PBKDF2 占位哈希，防止时间侧信道枚举）
  const normalized = username.toLowerCase()
  const user = await db.query.users.findFirst({ where: eq(users.username, normalized) })
  const passOk = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH)

  if (!user || !passOk) {
    await db.insert(auditLogs).values({
      actor: normalized || '-',
      actorRole: '-',
      action: 'login_failed',
      entity: 'session',
      detail: '用户名或密码校验失败',
      ipHash,
    })
    return renderHtml(c, <LoginPage error="账号或密码错误" username={username} next={next} />, 401)
  }

  if (!user.enabled) {
    await db.insert(auditLogs).values({
      userId: user.id,
      actor: user.username,
      actorRole: user.role,
      action: 'login_failed',
      entity: 'session',
      detail: '已停用账号尝试登录被拦截',
      ipHash,
    })
    return renderHtml(c, <LoginPage error="该账号已被管理员停用，请联系系统管理员" username={username} next={next} />, 403)
  }

  await startSession(
    c,
    {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      staffId: user.staffId ?? null,
      deptId: user.deptId ?? null,
      isEnvAdmin: false,
    },
    user.passwordHash.slice(-16),
  )

  await db.batch([
    db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id)),
    db.insert(auditLogs).values({
      userId: user.id,
      actor: user.username,
      actorRole: user.role,
      action: 'login',
      entity: 'session',
      detail: `${user.name} 登录系统`,
      ipHash,
    }),
  ])

  return c.redirect(safeNext(next), 303)
})

auth.post('/logout', async (c) => {
  const user = await resolveSessionUser(c)
  if (user) {
    const ipHash = await hashIp(clientIp(c), c.env.JWT_SECRET)
    await getDb(c.env.DB).insert(auditLogs).values({
      userId: user.id,
      actor: user.username,
      actorRole: user.role,
      action: 'logout',
      entity: 'session',
      detail: `${user.name} 主动退出登录`,
      ipHash,
    })
  }
  endSession(c)
  return c.redirect('/login', 303)
})

export default auth
