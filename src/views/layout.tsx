import { raw } from 'hono/html'
import type { Child } from 'hono/jsx'
import { ROLE_LABELS, ROLE_SCOPE_BADGE, type SessionUser } from '../types'
import { NavItem } from './components'

const ASSET_VER = 'daisyui5'

const NAV_ITEMS = [
  {
    id: 'nav-dashboard',
    view: 'dashboard',
    label: '经营驾驶舱',
    active: true,
    iconPath:
      'M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 12a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z',
  },
  {
    id: 'nav-projects',
    view: 'projects',
    label: '项目立项与台账',
    iconPath:
      'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01',
  },
  {
    id: 'nav-workload',
    view: 'workload',
    label: '人员负荷统计',
    iconPath:
      'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  },
  {
    id: 'nav-finance',
    view: 'finance',
    label: '产值核算与回款',
    iconPath:
      'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    id: 'nav-archive',
    view: 'archive',
    label: '审计底稿与归档',
    iconPath:
      'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4',
  },
] as const

const THEME_OPTIONS = [
  { id: 'corporate', label: '商务蓝', dot: '#4B6BFB' },
  { id: 'winter', label: '清爽蓝', dot: '#047AFF' },
  { id: 'emerald', label: '翡翠绿', dot: '#10B981' },
  { id: 'business', label: '暗夜版', dot: '#1C4E80' },
] as const

export function Sidebar({ isAdmin }: { isAdmin: boolean }) {
  return (
    <aside
      id="sidebar"
      class="w-60 bg-base-100 text-base-content border-r border-base-300 flex flex-col shrink-0 transition-all duration-300 z-30"
    >
      <div class="h-16 flex items-center justify-between px-4 border-b border-base-200 shrink-0">
        <div class="flex items-center gap-2.5 overflow-hidden">
          <div class="w-8 h-8 rounded-lg bg-primary text-primary-content flex items-center justify-center shrink-0 shadow-sm">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <div class="sidebar-text whitespace-nowrap">
            <div class="font-bold text-base tracking-wide leading-tight">审翼通 AuditPro</div>
            <div class="text-[11px] text-base-content/55">审计项目管理系统</div>
          </div>
        </div>
      </div>

      <nav class="flex-1 py-3 px-2 overflow-y-auto">
        <ul class="menu menu-sm w-full gap-1 p-0">
          {NAV_ITEMS.map((item) => (
            <NavItem {...item} />
          ))}

          {isAdmin && (
            <>
              <li class="menu-title sidebar-text mt-3 pt-3 border-t border-base-200 text-[10px] uppercase tracking-wider text-base-content/45">
                <span>系统管理</span>
              </li>
              <NavItem
                id="nav-admin"
                view="admin"
                label="账号与安全审计"
                iconPath="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </>
          )}
        </ul>
      </nav>

      <div class="p-3 border-t border-base-200 space-y-2.5 bg-base-200/40">
        {/* 2x2 可视化一键主题切换器（替代深色原生 select） */}
        <div id="theme-switcher" class="sidebar-text space-y-1.5">
          <div class="text-[10px] font-medium text-base-content/55 px-0.5">界面主题切换</div>
          <div class="grid grid-cols-2 gap-1.5">
            {THEME_OPTIONS.map((t) => (
              <button
                type="button"
                data-theme-btn={t.id}
                onclick={`setAppTheme('${t.id}')`}
                class="btn btn-xs btn-ghost border border-base-300 bg-base-100 justify-start gap-1.5 font-normal px-2"
              >
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style={`background:${t.dot}`}></span>
                <span class="truncate text-[11px]">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <a
          href="/api/docs"
          target="_blank"
          class="btn btn-xs btn-outline border-base-300 bg-base-100 w-full justify-center font-normal"
        >
          <span class="sidebar-text">OpenAPI 接口文档 ↗</span>
        </a>

        <button
          type="button"
          onclick="toggleSidebar()"
          class="btn btn-xs btn-ghost w-full justify-center text-base-content/70 hover:bg-base-200 font-normal gap-1.5"
        >
          <svg id="collapse-icon" class="w-4 h-4 transition-transform" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
          <span class="sidebar-text">收起侧边栏</span>
        </button>
      </div>
    </aside>
  )
}

export function TopHeader({ user, canCreateOrEdit }: { user: SessionUser; canCreateOrEdit: boolean }) {
  return (
    <header class="navbar bg-base-100 border-b border-base-300 min-h-16 py-2.5 px-6 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-6 gap-y-2.5 shrink-0 z-20">
      <div class="flex items-center gap-2 min-w-0 shrink">
        <div class="breadcrumbs text-sm p-0 overflow-visible">
          <ul>
            <li class="hidden sm:inline-flex text-base-content/50 whitespace-nowrap">审翼通</li>
            <li>
              <span id="header-breadcrumb" class="font-semibold text-base-content whitespace-nowrap">
                经营驾驶舱
              </span>
            </li>
          </ul>
        </div>
        <span
          id="role-scope-badge"
          title={ROLE_SCOPE_BADGE[user.role]}
          class="badge badge-soft badge-primary badge-sm hidden 2xl:inline-flex items-center gap-1.5 ml-2 whitespace-nowrap max-w-[280px] truncate"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
          <span class="truncate">{ROLE_SCOPE_BADGE[user.role]}</span>
        </span>
      </div>

      <div class="flex items-center gap-3 flex-wrap lg:flex-nowrap justify-end shrink-0">
        <div class="flex items-center gap-2 shrink-0">
          <select
            id="global-year"
            onchange="onGlobalFilterChange()"
            class="select select-bordered select-sm w-auto text-xs whitespace-nowrap shrink-0"
          >
            <option value="2026" selected>
              2026 年度
            </option>
            <option value="2025">2025 年度</option>
          </select>

          <select
            id="global-dept"
            onchange="onGlobalFilterChange()"
            class="select select-bordered select-sm w-auto text-xs whitespace-nowrap shrink-0"
          >
            <option value="ALL" selected>
              全部业务部门
            </option>
          </select>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          {canCreateOrEdit && (
            <button
              type="button"
              onclick="openNewProjectModal()"
              class="btn btn-primary btn-sm text-xs whitespace-nowrap shrink-0"
            >
              + 新建立项
            </button>
          )}

          <button
            type="button"
            onclick="exportProjectsCSV(false)"
            class="btn btn-outline btn-sm border-base-300 text-xs whitespace-nowrap shrink-0 gap-1.5"
          >
            <svg class="w-3.5 h-3.5 text-success shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span class="hidden sm:inline">导出报表</span>
          </button>
        </div>

        <div class="divider divider-horizontal mx-0 h-5 hidden sm:flex shrink-0"></div>

        <div class="flex items-center gap-2 shrink-0">
          <div
            title={`${user.name} (${user.username}) · ${ROLE_SCOPE_BADGE[user.role]}`}
            class="flex items-center gap-2 bg-base-200/70 border border-base-300 rounded-btn px-2.5 h-8 whitespace-nowrap shrink-0"
          >
            <div class="avatar avatar-placeholder">
              <div class="bg-primary text-primary-content w-5 rounded-full text-[11px] font-bold">
                <span>{user.name.slice(0, 1)}</span>
              </div>
            </div>
            {user.name !== ROLE_LABELS[user.role] && (
              <span class="text-xs font-medium text-base-content hidden md:inline">{user.name}</span>
            )}
            <span class="badge badge-soft badge-primary badge-xs font-medium">{ROLE_LABELS[user.role]}</span>
          </div>

          <form method="post" action="/logout" class="m-0 shrink-0">
            <button
              type="submit"
              class="btn btn-ghost btn-sm border border-base-300 hover:btn-error hover:text-error-content text-xs whitespace-nowrap"
            >
              退出
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}

export function WorkspaceLayout({
  user,
  isAdmin,
  canCreateOrEdit,
  overlays,
  children,
}: {
  user: SessionUser
  isAdmin: boolean
  canCreateOrEdit: boolean
  overlays: Child
  children: Child
}) {
  const initialUserJson = JSON.stringify({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role],
    scopeBadge: ROLE_SCOPE_BADGE[user.role],
    isEnvAdmin: user.isEnvAdmin,
  }).replace(/</g, '\\u003c')

  return (
    <html lang="zh-CN" data-theme="corporate">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="noindex, nofollow" />
        <title>审翼通 AuditPro · 审计项目管理系统</title>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link href="https://cdn.jsdelivr.net/npm/daisyui@5/daisyui.css" rel="stylesheet" type="text/css" />
        <link href="https://cdn.jsdelivr.net/npm/daisyui@5/themes.css" rel="stylesheet" type="text/css" />
        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
        <script src="https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js"></script>
        <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
        <link rel="stylesheet" href={`/static/app.css?v=${ASSET_VER}`} />
        <script>
          {raw(`window.__CURRENT_USER__ = ${initialUserJson};
try { var t = localStorage.getItem('auditpro_theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) {}`)}
        </script>
      </head>
      <body class="h-screen overflow-hidden flex bg-base-200 text-base-content text-sm antialiased">
        <div id="toast-container" class="toast toast-top toast-end z-50 pointer-events-none"></div>
        <Sidebar isAdmin={isAdmin} />
        <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
          <TopHeader user={user} canCreateOrEdit={canCreateOrEdit} />
          <main class="flex-1 overflow-y-auto p-5 space-y-5">{children}</main>
        </div>
        {overlays}
        <script src={`/static/app.js?v=${ASSET_VER}`}></script>
      </body>
    </html>
  )
}
