import { raw } from 'hono/html'
import type { Child } from 'hono/jsx'
import { ROLE_LABELS, ROLE_SCOPE_BADGE, type SessionUser } from '../types'
import { NavItem } from './components'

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

export function Sidebar({ isAdmin }: { isAdmin: boolean }) {
  return (
    <aside id="sidebar" class="w-60 bg-[#1D2939] text-slate-300 flex flex-col shrink-0 transition-all duration-300 z-30">
      <div class="h-16 flex items-center justify-between px-4 border-b border-slate-700/60 shrink-0">
        <div class="flex items-center gap-2.5 overflow-hidden">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-[#409EFF] to-[#1E3A8A] flex items-center justify-center shrink-0 shadow-md">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <div class="sidebar-text whitespace-nowrap">
            <div class="text-white font-bold text-base tracking-wide leading-tight">审翼通 AuditPro</div>
            <div class="text-[11px] text-slate-400">审计项目管理系统</div>
          </div>
        </div>
      </div>

      <nav class="flex-1 py-4 px-2.5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <NavItem {...item} />
        ))}

        {isAdmin && (
          <div class="pt-3 mt-3 border-t border-slate-700/60">
            <div class="sidebar-text px-3 pb-1.5 text-[10px] uppercase tracking-wider text-slate-500">系统管理</div>
            <NavItem
              id="nav-admin"
              view="admin"
              label="账号与安全审计"
              iconPath="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </div>
        )}
      </nav>

      <div class="p-3 border-t border-slate-700/60 space-y-2">
        <a
          href="/api/docs"
          target="_blank"
          class="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg bg-slate-800/50 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
        >
          <span class="sidebar-text">OpenAPI 接口文档 ↗</span>
        </a>
        <button
          type="button"
          onclick="toggleSidebar()"
          class="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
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
    <header class="min-h-[64px] py-3 px-6 bg-white border-b border-[#E4E7ED] flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-6 gap-y-2.5 shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-20">
      <div class="flex items-center gap-2 min-w-0 shrink">
        <span class="text-slate-400 hidden sm:inline whitespace-nowrap">审翼通</span>
        <span class="text-slate-300 hidden sm:inline">/</span>
        <span id="header-breadcrumb" class="font-semibold text-[#303133] whitespace-nowrap truncate">
          经营驾驶舱
        </span>
        <span
          id="role-scope-badge"
          title={ROLE_SCOPE_BADGE[user.role]}
          class="hidden 2xl:inline-flex items-center gap-1.5 ml-2 px-2.5 py-0.5 rounded-full text-xs bg-blue-50 text-[#1E3A8A] border border-blue-200 whitespace-nowrap max-w-[280px] truncate"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-[#409EFF] shrink-0"></span>
          <span class="truncate">{ROLE_SCOPE_BADGE[user.role]}</span>
        </span>
      </div>

      <div class="flex items-center gap-3 flex-wrap lg:flex-nowrap justify-end shrink-0">
        <div class="flex items-center gap-2 shrink-0">
          <select
            id="global-year"
            onchange="onGlobalFilterChange()"
            class="h-8 px-2.5 rounded-md border border-[#DCDFE6] bg-white text-xs text-[#606266] whitespace-nowrap shrink-0 focus:outline-none focus:border-[#409EFF]"
          >
            <option value="2026" selected>
              2026 年度
            </option>
            <option value="2025">2025 年度</option>
          </select>

          <select
            id="global-dept"
            onchange="onGlobalFilterChange()"
            class="h-8 px-2.5 rounded-md border border-[#DCDFE6] bg-white text-xs text-[#606266] whitespace-nowrap shrink-0 focus:outline-none focus:border-[#409EFF]"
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
              class="h-8 px-3 rounded-md bg-[#409EFF] hover:bg-[#337ECC] text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 shadow-sm transition-colors"
            >
              <span>+ 新建立项</span>
            </button>
          )}

          <button
            type="button"
            onclick="exportProjectsCSV(false)"
            class="h-8 px-3 rounded-md bg-white hover:bg-slate-50 text-[#606266] border border-[#DCDFE6] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <svg class="w-3.5 h-3.5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span class="hidden sm:inline">导出报表</span>
          </button>
        </div>

        <div class="h-4 w-[1px] bg-slate-200 hidden sm:block shrink-0"></div>

        <div class="flex items-center gap-2 shrink-0">
          <div
            title={`${user.name} (${user.username}) · ${ROLE_SCOPE_BADGE[user.role]}`}
            class="flex items-center gap-2 bg-slate-50 border border-[#DCDFE6] rounded-md px-2.5 h-8 whitespace-nowrap shrink-0"
          >
            <span class="w-5 h-5 rounded-full bg-[#1E3A8A] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {user.name.slice(0, 1)}
            </span>
            {user.name !== ROLE_LABELS[user.role] && (
              <span class="text-xs font-medium text-[#303133] hidden md:inline">{user.name}</span>
            )}
            <span class="text-[11px] px-1.5 py-0.5 rounded bg-blue-100 text-[#1E3A8A] font-medium">
              {ROLE_LABELS[user.role]}
            </span>
          </div>

          <form method="post" action="/logout" class="m-0 shrink-0">
            <button
              type="submit"
              class="h-8 px-3 rounded-md border border-[#DCDFE6] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs text-[#606266] whitespace-nowrap transition-colors"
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
    <html lang="zh-CN">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="noindex, nofollow" />
        <title>审翼通 AuditPro · 审计项目管理系统</title>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <script src="https://cdn.tailwindcss.com"></script>
        <script src="https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js"></script>
        <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
        <link rel="stylesheet" href="/static/app.css" />
        <script>{raw(`window.__CURRENT_USER__ = ${initialUserJson};`)}</script>
      </head>
      <body class="h-screen overflow-hidden flex text-sm antialiased">
        <div id="toast-container" class="fixed top-5 right-5 z-50 flex flex-col gap-2.5 pointer-events-none"></div>
        <Sidebar isAdmin={isAdmin} />
        <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
          <TopHeader user={user} canCreateOrEdit={canCreateOrEdit} />
          <main class="flex-1 overflow-y-auto p-5 space-y-5">{children}</main>
        </div>
        {overlays}
        <script src="/static/app.js"></script>
      </body>
    </html>
  )
}
