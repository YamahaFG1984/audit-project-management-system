/** 独立登录页面视图（daisyUI 5 corporate 主题，不暴露任何测试账号或快捷填充） */
export function LoginPage({ error, username = '', next = '' }: { error?: string; username?: string; next?: string }) {
  return (
    <html lang="zh-CN" data-theme="corporate">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="noindex, nofollow" />
        <title>登录 · 审翼通 AuditPro 审计项目管理系统</title>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link href="https://cdn.jsdelivr.net/npm/daisyui@5/daisyui.css" rel="stylesheet" type="text/css" />
        <link href="https://cdn.jsdelivr.net/npm/daisyui@5/themes.css" rel="stylesheet" type="text/css" />
        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
        <link rel="stylesheet" href="/static/app.css?v=daisyui5" />
      </head>
      <body class="min-h-screen bg-base-200 flex items-center justify-center p-4 antialiased">
        <div class="card w-full max-w-md bg-base-100 shadow-2xl border border-base-300 overflow-hidden">
          <div class="px-8 pt-8 pb-6 bg-neutral text-neutral-content">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg bg-primary text-primary-content flex items-center justify-center shrink-0 shadow">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <div>
                <h1 class="text-lg font-bold tracking-wide">审翼通 AuditPro</h1>
                <p class="text-xs opacity-80 mt-0.5">审计项目全生命周期与底稿归档管理系统</p>
              </div>
            </div>
          </div>

          <form method="post" action="/login" class="card-body p-8 gap-4">
            <div>
              <h2 class="card-title text-base">身份认证登录</h2>
              <p class="text-xs text-base-content/60 mt-1">请输入管理员或已授权的业务账号登录系统</p>
            </div>

            {error && (
              <div role="alert" class="alert alert-error alert-soft py-2.5 text-xs font-medium">
                <span>{error}</span>
              </div>
            )}

            <input type="hidden" name="next" value={next} />

            <fieldset class="fieldset">
              <legend class="fieldset-legend text-xs font-medium">登录账号</legend>
              <input
                id="username"
                name="username"
                type="text"
                required
                autocomplete="username"
                value={username}
                placeholder="请输入账号"
                class="input input-bordered w-full"
              />
            </fieldset>

            <fieldset class="fieldset">
              <legend class="fieldset-legend text-xs font-medium">登录密码</legend>
              <input
                id="password"
                name="password"
                type="password"
                required
                autocomplete="current-password"
                placeholder="请输入密码"
                class="input input-bordered w-full"
              />
            </fieldset>

            <button type="submit" class="btn btn-primary w-full mt-1">
              安全登录
            </button>

            <div class="divider my-1"></div>
            <div class="flex items-center justify-between text-[11px] text-base-content/50">
              <span>PBKDF2 + HS256 JWT 加密</span>
              <span>连续失败 5 次自动锁定</span>
            </div>
          </form>
        </div>
      </body>
    </html>
  )
}
