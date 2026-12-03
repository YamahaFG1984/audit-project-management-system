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

const auth = new Hono<AppEnv>()
const MAX_LOGIN_FAILS = 5

function LoginPage({ error, username = '', next = '' }: { error?: string; username?: string; next?: string }) {
  return (
    <html lang="zh-CN">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="noindex, nofollow" />
        <title>登录 · 审翼通 AuditPro 审计项目管理系统</title>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <script src="https://cdn.tailwindcss.com"></script>
        <link rel="stylesheet" href="/static/app.css" />
      </head>
      <body class="min-h-screen bg-gradient-to-br from-[#0F172A] via-[#1D2939] to-[#1E3A8A] flex items-center justify-center p-4 antialiased">
        <div class="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div class="px-8 pt-8 pb-6 bg-gradient-to-r from-[#1D2939] to-[#1E3A8A] text-white">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <div>
                <h1 class="text-lg font-bold tracking-wide">审翼通 AuditPro</h1>
                <p class="text-xs text-blue-100/80 mt-0.5">审计项目全生命周期与底稿归档管理系统</p>
              </div>
            </div>
          </div>

          <form method="post" action="/login" class="p-8 space-y-5">
            <div>
              <h2 class="text-base font-semibold text-[#303133]">身份认证登录</h2>
              <p class="text-xs text-[#909399] mt-1">请输入管理员或已授权的业务账号登录系统</p>
            </div>

            {error && (
              <div class="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <input type="hidden" name="next" value={next} />

            <div class="space-y-1.5">
              <label for="username" class="block text-xs font-medium text-[#606266]">
                登录账号
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                autocomplete="username"
                value={username}
                placeholder="请输入账号"
                class="w-full h-10 px-3.5 rounded-lg border border-[#DCDFE6] text-sm text-[#303133] focus:outline-none focus:border-[#409EFF] focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>

            <div class="space-y-1.5">
              <label for="password" class="block text-xs font-medium text-[#606266]">
                登录密码
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autocomplete="current-password"
                placeholder="请输入密码"
                class="w-full h-10 px-3.5 rounded-lg border border-[#DCDFE6] text-sm text-[#303133] focus:outline-none focus:border-[#409EFF] focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>

            <button
              type="submit"
              class="w-full h-10 rounded-lg bg-[#409EFF] hover:bg-[#337ECC] text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              安全登录
            </button>

            <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-[#909399]">
              <span>PBKDF2 + HS256 JWT 会话加密</span>
              <span>连续失败 5 次自动锁定</span>
            </div>
          </form>
        </div>
      </body>
    </html>
  )
}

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
