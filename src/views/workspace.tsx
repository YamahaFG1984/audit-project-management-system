import { raw } from 'hono/html'
import { ROLE_LABELS, ROLE_SCOPE_BADGE, type SessionUser } from '../types'

export function WorkspacePage({ user }: { user: SessionUser }) {
  const isAdmin = user.role === 'admin'
  const canCreateOrEdit = ['admin', 'partner', 'manager'].includes(user.role)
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
        {/* Toast 容器 */}
        <div id="toast-container" class="fixed top-5 right-5 z-50 flex flex-col gap-2.5 pointer-events-none"></div>

        {/* 左侧可折叠导航栏 */}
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
            <button
              type="button"
              onclick="switchView('dashboard')"
              id="nav-dashboard"
              class="nav-item active w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 12a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />
              </svg>
              <span class="sidebar-text whitespace-nowrap">经营驾驶舱</span>
            </button>

            <button
              type="button"
              onclick="switchView('projects')"
              id="nav-projects"
              class="nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              <span class="sidebar-text whitespace-nowrap">项目立项与台账</span>
            </button>

            <button
              type="button"
              onclick="switchView('workload')"
              id="nav-workload"
              class="nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span class="sidebar-text whitespace-nowrap">人员负荷统计</span>
            </button>

            <button
              type="button"
              onclick="switchView('finance')"
              id="nav-finance"
              class="nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span class="sidebar-text whitespace-nowrap">产值核算与回款</span>
            </button>

            <button
              type="button"
              onclick="switchView('archive')"
              id="nav-archive"
              class="nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
              <span class="sidebar-text whitespace-nowrap">审计底稿与归档</span>
            </button>

            {isAdmin && (
              <div class="pt-3 mt-3 border-t border-slate-700/60">
                <div class="sidebar-text px-3 pb-1.5 text-[10px] uppercase tracking-wider text-slate-500">系统管理</div>
                <button
                  type="button"
                  onclick="switchView('admin')"
                  id="nav-admin"
                  class="nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
                >
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <span class="sidebar-text whitespace-nowrap">账号与安全审计</span>
                </button>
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

        {/* 右侧主体区域 */}
        <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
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

          {/* 主滚动工作区 */}
          <main class="flex-1 overflow-y-auto p-5 space-y-5">
            {/* ==================== VIEW 1: 经营驾驶舱 ==================== */}
            <section id="view-dashboard" class="space-y-5">
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div class="el-card p-4 flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-[#909399]">在审项目总数</span>
                    <div class="w-8 h-8 rounded-lg bg-blue-50 text-[#409EFF] flex items-center justify-center">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                  </div>
                  <div class="mt-2 flex items-baseline gap-2">
                    <span id="kpi-total-projects" class="text-2xl font-bold text-[#303133]">--</span>
                    <span class="text-xs text-[#909399]">个</span>
                    <span id="kpi-yoy-growth" class="ml-auto text-[11px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 font-medium">--</span>
                  </div>
                  <div id="kpi-project-sub" class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-[#606266]">
                    <span>外勤/底稿 <b class="text-[#409EFF]">--</b></span>
                    <span>复核中 <b class="text-amber-500">--</b></span>
                    <span class="text-rose-500 font-medium">逾期 --</span>
                  </div>
                </div>

                <div class="el-card p-4 flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-[#909399]">年度累计确认产值</span>
                    <div class="w-8 h-8 rounded-lg bg-indigo-50 text-[#1E3A8A] flex items-center justify-center">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                      </svg>
                    </div>
                  </div>
                  <div class="mt-2 flex items-baseline gap-1.5">
                    <span class="text-sm font-semibold text-[#1E3A8A]">¥</span>
                    <span id="kpi-output-val" class="text-2xl font-bold text-[#303133]">--</span>
                    <span class="text-xs text-[#909399]">万</span>
                  </div>
                  <div class="mt-3 pt-2 border-t border-slate-100">
                    <div class="flex justify-between text-[11px] mb-1">
                      <span class="text-[#909399]">年度目标达成率</span>
                      <span id="kpi-output-rate" class="font-semibold text-[#409EFF]">--%</span>
                    </div>
                    <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div id="kpi-output-bar" class="h-full bg-gradient-to-r from-[#409EFF] to-[#1E3A8A] rounded-full" style="width: 0%"></div>
                    </div>
                  </div>
                </div>

                <div class="el-card p-4 flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-[#909399]">累计回款金额与回款率</span>
                    <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <div class="mt-2 flex items-baseline gap-1.5">
                    <span class="text-sm font-semibold text-emerald-600">¥</span>
                    <span id="kpi-collect-val" class="text-2xl font-bold text-[#303133]">--</span>
                    <span class="text-xs text-[#909399]">万</span>
                    <span id="kpi-collect-rate" class="ml-auto text-xs font-bold text-emerald-600">--%</span>
                  </div>
                  <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span class="text-[#909399]">逾期应收预警</span>
                    <span id="kpi-overdue-val" class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-semibold">¥0.0 万</span>
                  </div>
                </div>

                <div class="el-card p-4 flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-[#909399]">审计人员平均负荷率</span>
                    <div class="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    </div>
                  </div>
                  <div class="mt-2 flex items-baseline gap-1.5">
                    <span id="kpi-load-rate" class="text-2xl font-bold text-[#303133]">--%</span>
                    <span id="kpi-load-tag" class="ml-auto text-[11px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 font-medium">实时计算</span>
                  </div>
                  <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span class="text-[#909399]">超载告警(&gt;100%)</span>
                    <span id="kpi-overload-count" class="text-rose-600 font-semibold cursor-pointer hover:underline" onclick="switchView('workload')">
                      -- 名高负荷人员 →
                    </span>
                  </div>
                </div>

                <div class="el-card p-4 flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-[#909399]">审计底稿归档率</span>
                    <div class="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                  </div>
                  <div class="mt-2 flex items-baseline gap-1.5">
                    <span id="kpi-archive-rate" class="text-2xl font-bold text-[#303133]">--%</span>
                    <span class="ml-auto text-[11px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 font-medium">实时归档</span>
                  </div>
                  <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span class="text-[#909399]">待补齐/待锁定</span>
                    <span id="kpi-pending-archive" class="text-amber-600 font-semibold cursor-pointer hover:underline" onclick="switchView('archive')">
                      -- 个项目待归档 →
                    </span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div class="el-card p-4 lg:col-span-2 flex flex-col">
                  <div class="flex items-center justify-between mb-3">
                    <div>
                      <h3 class="font-semibold text-[#303133] text-sm">产值核算与回款趋势分析</h3>
                      <p class="text-[11px] text-[#909399]">基于 D1 流水表实时汇总：确认产值、实际回款（万元）及回款率走势</p>
                    </div>
                    <div class="inline-flex rounded-md border border-[#DCDFE6] overflow-hidden text-xs">
                      <button type="button" id="btn-trend-month" onclick="setTrendMode('month')" class="px-2.5 py-1 bg-[#409EFF] text-white font-medium">
                        月度
                      </button>
                      <button type="button" id="btn-trend-quarter" onclick="setTrendMode('quarter')" class="px-2.5 py-1 bg-white text-[#606266] hover:bg-slate-50">
                        季度
                      </button>
                    </div>
                  </div>
                  <div id="chart-trend" class="w-full h-72"></div>
                </div>

                <div class="el-card p-4 flex flex-col">
                  <div class="mb-3">
                    <h3 class="font-semibold text-[#303133] text-sm">审计项目阶段流转分布</h3>
                    <p class="text-[11px] text-[#909399]">全流程 6 大节点在审项目占比</p>
                  </div>
                  <div id="chart-stage" class="w-full h-72"></div>
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="el-card p-4 flex flex-col">
                  <div class="flex items-center justify-between mb-3">
                    <div>
                      <h3 class="font-semibold text-[#303133] text-sm">审计人员项目负荷 TOP8 统计</h3>
                      <p class="text-[11px] text-[#909399]">红线为 100% 标准工时警戒线（超载需及时调配）</p>
                    </div>
                    <button type="button" onclick="switchView('workload')" class="text-xs text-[#409EFF] hover:underline">
                      人员调配 →
                    </button>
                  </div>
                  <div id="chart-workload-top" class="w-full h-64"></div>
                </div>

                <div class="el-card p-4 flex flex-col">
                  <div class="flex items-center justify-between mb-3">
                    <div>
                      <h3 class="font-semibold text-[#303133] text-sm">各业务部门产值与回款对比</h3>
                      <p class="text-[11px] text-[#909399]">目标产值 vs 已确认产值 vs 已回款金额（万元）</p>
                    </div>
                    <button type="button" onclick="switchView('finance')" class="text-xs text-[#409EFF] hover:underline">
                      回款台账 →
                    </button>
                  </div>
                  <div id="chart-dept" class="w-full h-64"></div>
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div class="el-card p-4 lg:col-span-2 flex flex-col">
                  <div class="flex items-center justify-between mb-3">
                    <h3 class="font-semibold text-[#303133] text-sm">重点审计项目进度与台账速览</h3>
                    <button type="button" onclick="switchView('projects')" class="text-xs text-[#409EFF] hover:underline">
                      查看全部台账 →
                    </button>
                  </div>
                  <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse el-table">
                      <thead>
                        <tr>
                          <th class="py-2.5 px-3">项目名称 / 编号</th>
                          <th class="py-2.5 px-2">业务类型</th>
                          <th class="py-2.5 px-2">负责经理</th>
                          <th class="py-2.5 px-2">当前阶段</th>
                          <th class="py-2.5 px-2 w-28">进度</th>
                          <th class="py-2.5 px-2 text-right">产值/回款率</th>
                          <th class="py-2.5 px-2 text-center">操作</th>
                        </tr>
                      </thead>
                      <tbody id="dashboard-project-tbody"></tbody>
                    </table>
                  </div>
                </div>

                <div class="el-card p-4 flex flex-col">
                  <div class="flex items-center justify-between mb-3">
                    <h3 class="font-semibold text-[#303133] text-sm">风险预警与待办事项</h3>
                    <span id="risk-todo-count" class="px-2 py-0.5 rounded-full text-[11px] bg-rose-50 text-rose-600 font-medium">
                      0 项待处理
                    </span>
                  </div>
                  <div id="risk-todo-list" class="space-y-3 flex-1"></div>
                </div>
              </div>
            </section>

            {/* ==================== VIEW 2: 项目立项与台账 ==================== */}
            <section id="view-projects" class="hidden space-y-4">
              <div class="el-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2.5">
                  <input
                    id="filter-keyword"
                    type="text"
                    oninput="debouncedLoadProjects()"
                    placeholder="搜索项目名称 / 编号 / 客户..."
                    class="h-8 w-56 px-3 rounded-md border border-[#DCDFE6] text-xs focus:outline-none focus:border-[#409EFF]"
                  />
                  <select id="filter-type" onchange="loadProjectsView()" class="h-8 px-2.5 rounded-md border border-[#DCDFE6] text-xs text-[#606266]">
                    <option value="">全部业务类型</option>
                    <option value="年报审计">年报审计</option>
                    <option value="IPO专项">IPO专项</option>
                    <option value="税务鉴证">税务鉴证</option>
                    <option value="内控审计">内控审计</option>
                  </select>
                  <select id="filter-stage" onchange="loadProjectsView()" class="h-8 px-2.5 rounded-md border border-[#DCDFE6] text-xs text-[#606266]">
                    <option value="">全部项目阶段</option>
                    <option value="立项分配">立项分配</option>
                    <option value="现场外勤">现场外勤</option>
                    <option value="底稿编制">底稿编制</option>
                    <option value="三级复核">三级复核</option>
                    <option value="报告出具">报告出具</option>
                    <option value="归档结项">归档结项</option>
                  </select>
                  <select id="filter-archive" onchange="loadProjectsView()" class="h-8 px-2.5 rounded-md border border-[#DCDFE6] text-xs text-[#606266]">
                    <option value="">全部归档状态</option>
                    <option value="已归档锁定">已归档锁定</option>
                    <option value="待补齐">待补齐</option>
                    <option value="编制中">编制中</option>
                  </select>
                  <button type="button" onclick="resetProjectFilters()" class="h-8 px-3 rounded-md border border-[#DCDFE6] text-xs text-[#606266] hover:bg-slate-50">
                    重置
                  </button>
                </div>
                <div class="flex items-center gap-2">
                  {canCreateOrEdit && (
                    <>
                      <button type="button" onclick="openNewProjectModal()" class="h-8 px-3 rounded-md bg-[#409EFF] hover:bg-[#337ECC] text-white text-xs font-medium">
                        + 新建立项分配
                      </button>
                      <button type="button" onclick="openImportModal()" class="h-8 px-3 rounded-md bg-indigo-50 text-[#1E3A8A] border border-indigo-200 hover:bg-indigo-100 text-xs font-medium">
                        Excel 批量导入
                      </button>
                    </>
                  )}
                  <button type="button" onclick="exportProjectsCSV(true)" class="h-8 px-3 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-medium">
                    导出当前筛选
                  </button>
                </div>
              </div>

              <div class="el-card p-4">
                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse el-table">
                    <thead>
                      <tr>
                        <th class="py-3 px-3">项目编号</th>
                        <th class="py-3 px-3">项目名称 / 客户</th>
                        <th class="py-3 px-2">业务类型</th>
                        <th class="py-3 px-2">部门</th>
                        <th class="py-3 px-2">项目经理</th>
                        <th class="py-3 px-2">当前阶段</th>
                        <th class="py-3 px-2 w-32">完工进度</th>
                        <th class="py-3 px-2 text-right">合同额(万)</th>
                        <th class="py-3 px-2 text-center">底稿状态</th>
                        <th class="py-3 px-3 text-center">操作</th>
                      </tr>
                    </thead>
                    <tbody id="full-projects-tbody"></tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* ==================== VIEW 3: 人员负荷统计 ==================== */}
            <section id="view-workload" class="hidden space-y-4">
              <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="el-card p-4">
                  <div class="text-xs text-[#909399]">在编审计人员</div>
                  <div id="wl-total-staff" class="text-2xl font-bold text-[#303133] mt-1">-- 人</div>
                </div>
                <div class="el-card p-4">
                  <div class="text-xs text-[#909399]">超负荷人员 (&gt;100%)</div>
                  <div id="wl-overload-staff" class="text-2xl font-bold text-rose-600 mt-1">-- 人</div>
                </div>
                <div class="el-card p-4">
                  <div class="text-xs text-[#909399]">饱和人员 (80%-100%)</div>
                  <div id="wl-saturated-staff" class="text-2xl font-bold text-amber-500 mt-1">-- 人</div>
                </div>
                <div class="el-card p-4">
                  <div class="text-xs text-[#909399]">可调配空闲人员 (&lt;80%)</div>
                  <div id="wl-free-staff" class="text-2xl font-bold text-emerald-600 mt-1">-- 人</div>
                </div>
              </div>

              <div class="el-card p-4">
                <h3 class="font-semibold text-[#303133] text-sm mb-2">各审计部门平均工时负荷对比</h3>
                <div id="chart-dept-workload" class="w-full h-56"></div>
              </div>

              <div class="el-card p-4">
                <div class="flex items-center justify-between mb-3">
                  <h3 class="font-semibold text-[#303133] text-sm">审计人员并发项目负荷明细</h3>
                  <span class="text-xs text-[#909399]">点击「项目调配」可将超载人员项目工时转派给空闲人员</span>
                </div>
                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse el-table">
                    <thead>
                      <tr>
                        <th class="py-2.5 px-3">姓名 / 职级</th>
                        <th class="py-2.5 px-2">所属部门</th>
                        <th class="py-2.5 px-2">当前在审项目清单</th>
                        <th class="py-2.5 px-2 text-right">已分配 / 标准工时</th>
                        <th class="py-2.5 px-2 w-40">负荷率</th>
                        <th class="py-2.5 px-2 text-center">状态</th>
                        <th class="py-2.5 px-3 text-center">调度操作</th>
                      </tr>
                    </thead>
                    <tbody id="workload-tbody"></tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* ==================== VIEW 4: 产值核算与回款 ==================== */}
            <section id="view-finance" class="hidden space-y-4">
              <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div class="space-y-4">
                  <div class="el-card p-4">
                    <div class="text-xs text-[#909399]">台账合同总额</div>
                    <div id="fin-contract-sum" class="text-2xl font-bold text-[#303133] mt-1">¥0.0 万</div>
                  </div>
                  <div class="el-card p-4">
                    <div class="text-xs text-[#909399]">已确认产值 / 已回款总额</div>
                    <div class="flex items-baseline gap-2 mt-1">
                      <span id="fin-output-sum" class="text-xl font-bold text-[#1E3A8A]">¥0.0 万</span>
                      <span class="text-slate-300">/</span>
                      <span id="fin-collect-sum" class="text-xl font-bold text-emerald-600">¥0.0 万</span>
                    </div>
                  </div>
                  <div class="el-card p-4">
                    <div class="text-xs text-[#909399]">应收账款余额（已确认未回款）</div>
                    <div id="fin-ar-sum" class="text-2xl font-bold text-rose-600 mt-1">¥0.0 万</div>
                  </div>
                </div>

                <div class="el-card p-4 lg:col-span-2">
                  <h3 class="font-semibold text-[#303133] text-sm mb-2">应收账款账龄分布（万元）</h3>
                  <div id="chart-ar-aging" class="w-full h-56"></div>
                </div>
              </div>

              <div class="el-card p-4">
                <div class="flex items-center justify-between mb-3">
                  <h3 class="font-semibold text-[#303133] text-sm">项目产值确认与回款明细台账</h3>
                </div>
                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse el-table">
                    <thead>
                      <tr>
                        <th class="py-2.5 px-3">项目名称</th>
                        <th class="py-2.5 px-2 text-right">合同额(万)</th>
                        <th class="py-2.5 px-2 text-center">完工百分比</th>
                        <th class="py-2.5 px-2 text-right">已确认产值</th>
                        <th class="py-2.5 px-2 text-right">已回款金额</th>
                        <th class="py-2.5 px-2 text-right">应收余额</th>
                        <th class="py-2.5 px-2 text-center">回款状态</th>
                        <th class="py-2.5 px-3 text-center">操作</th>
                      </tr>
                    </thead>
                    <tbody id="finance-tbody"></tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* ==================== VIEW 5: 审计底稿与归档 ==================== */}
            <section id="view-archive" class="hidden">
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div class="el-card p-4 lg:col-span-4 flex flex-col space-y-3">
                  <div>
                    <label class="block text-xs font-medium text-[#606266] mb-1.5">选择审计项目</label>
                    <select
                      id="archive-project-select"
                      onchange="loadArchiveView()"
                      class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6] text-xs text-[#303133] focus:outline-none focus:border-[#409EFF]"
                    ></select>
                  </div>
                  <div class="border-t border-slate-100 pt-3">
                    <div class="flex items-center justify-between mb-2">
                      <div class="text-xs font-semibold text-[#303133]">标准化审计底稿目录树</div>
                      <button
                        type="button"
                        id="btn-toggle-folder-lock"
                        onclick="toggleCurrentFolderLock()"
                        class="text-[11px] px-2 py-0.5 rounded border border-slate-200 text-[#606266] hover:bg-slate-50"
                      >
                        锁定/解锁目录
                      </button>
                    </div>
                    <div id="archive-tree" class="space-y-1.5"></div>
                  </div>
                </div>

                <div class="lg:col-span-8 space-y-4">
                  <div class="el-card p-4 space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 id="archive-folder-title" class="font-semibold text-[#303133] text-sm">
                          03 实质性测试底稿
                        </h3>
                        <p class="text-[11px] text-[#909399]">
                          真实 D1 附件入库（单文件 ≤2MB），支持动态防截屏水印预览、三级复核与归档防篡改锁定
                        </p>
                      </div>
                      <div class="flex items-center gap-2">
                        <select
                          id="upload-security-level"
                          class="h-8 px-2 rounded-md border border-[#DCDFE6] text-xs text-[#606266]"
                        >
                          <option value="内部">内部</option>
                          <option value="机密" selected>机密</option>
                          <option value="绝密">绝密</option>
                        </select>
                        <label
                          id="upload-paper-label"
                          class="cursor-pointer h-8 px-3 rounded-md bg-[#409EFF] hover:bg-[#337ECC] text-white text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          <span>上传底稿附件</span>
                          <input id="upload-paper-input" type="file" class="hidden" onchange="handlePaperUpload(event)" />
                        </label>
                      </div>
                    </div>

                    <div class="overflow-x-auto">
                      <table class="w-full text-left border-collapse el-table">
                        <thead>
                          <tr>
                            <th class="py-2 px-2">底稿文件名</th>
                            <th class="py-2 px-2">大小</th>
                            <th class="py-2 px-2">上传人</th>
                            <th class="py-2 px-2 text-center">三级复核</th>
                            <th class="py-2 px-2 text-center">密级</th>
                            <th class="py-2 px-2 text-center">操作</th>
                          </tr>
                        </thead>
                        <tbody id="archive-files-tbody"></tbody>
                      </table>
                    </div>
                  </div>

                  <div class="el-card p-4 space-y-3">
                    <div class="flex items-center justify-between">
                      <div>
                        <h3 class="font-semibold text-[#303133] text-sm">附件权限控制矩阵（RBAC 精细化管控）</h3>
                        <p class="text-[11px] text-[#909399]">
                          由管理员或管理合伙人实时配置，后端接口严格拦截未授权预览/下载/上传/锁定并写入安全审计日志
                        </p>
                      </div>
                    </div>
                    <div class="overflow-x-auto">
                      <table class="w-full text-left border-collapse el-table">
                        <thead>
                          <tr>
                            <th class="py-2 px-3">业务角色</th>
                            <th class="py-2 px-2 text-center">查看目录</th>
                            <th class="py-2 px-2 text-center">水印预览</th>
                            <th class="py-2 px-2 text-center">下载源文件</th>
                            <th class="py-2 px-2 text-center">上传/替换</th>
                            <th class="py-2 px-2 text-center">归档锁定</th>
                          </tr>
                        </thead>
                        <tbody id="perm-matrix-tbody"></tbody>
                      </table>
                    </div>
                    <div class="bg-slate-50 rounded-md p-2.5 border border-slate-200/70">
                      <div class="text-[11px] font-semibold text-[#606266] mb-1">最近底稿与权限安全日志：</div>
                      <div id="perm-log-list" class="text-[11px] text-[#909399] space-y-0.5 max-h-24 overflow-y-auto"></div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ==================== VIEW 6: 账号与安全审计（仅 admin） ==================== */}
            {isAdmin && (
              <section id="view-admin" class="hidden space-y-4">
                <div class="el-card p-4 space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 class="font-semibold text-[#303133] text-sm">业务角色账号管理</h3>
                      <p class="text-[11px] text-[#909399]">
                        超级管理员账号由环境变量注入；此处可添加「管理合伙人 / 项目经理 / 质控复核人 / 审计助理」账号，停用或改密立即踢下线
                      </p>
                    </div>
                    <button
                      type="button"
                      onclick="openUserModal()"
                      class="h-8 px-3 rounded-md bg-[#409EFF] hover:bg-[#337ECC] text-white text-xs font-medium"
                    >
                      + 新增业务账号
                    </button>
                  </div>
                  <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse el-table">
                      <thead>
                        <tr>
                          <th class="py-2.5 px-3">登录账号</th>
                          <th class="py-2.5 px-2">姓名</th>
                          <th class="py-2.5 px-2">系统角色</th>
                          <th class="py-2.5 px-2">绑定审计人员</th>
                          <th class="py-2.5 px-2">所属部门</th>
                          <th class="py-2.5 px-2 text-center">状态</th>
                          <th class="py-2.5 px-2">最近登录</th>
                          <th class="py-2.5 px-3 text-center">操作</th>
                        </tr>
                      </thead>
                      <tbody id="admin-users-tbody"></tbody>
                    </table>
                  </div>
                </div>

                <div class="el-card p-4 space-y-3">
                  <div class="flex items-center justify-between">
                    <h3 class="font-semibold text-[#303133] text-sm">全站安全与操作审计日志（最近 80 条）</h3>
                    <button type="button" onclick="loadAdminView()" class="text-xs text-[#409EFF] hover:underline">
                      刷新日志
                    </button>
                  </div>
                  <div class="overflow-x-auto max-h-96 overflow-y-auto">
                    <table class="w-full text-left border-collapse el-table">
                      <thead>
                        <tr>
                          <th class="py-2 px-3">时间</th>
                          <th class="py-2 px-2">操作人</th>
                          <th class="py-2 px-2">角色</th>
                          <th class="py-2 px-2">动作</th>
                          <th class="py-2 px-2">对象</th>
                          <th class="py-2 px-3">详情</th>
                        </tr>
                      </thead>
                      <tbody id="admin-logs-tbody"></tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>

        {/* ==================== RIGHT DRAWER: 项目详情 ==================== */}
        <div id="project-drawer-backdrop" onclick="closeProjectDrawer()" class="fixed inset-0 bg-slate-900/30 z-40 hidden"></div>
        <div
          id="project-drawer"
          class="fixed top-0 right-0 h-full w-full max-w-lg bg-white shadow-2xl z-50 transform translate-x-full transition-transform duration-300 flex flex-col"
        >
          <div class="h-14 px-5 border-b border-[#EBEEF5] flex items-center justify-between shrink-0">
            <h3 class="font-semibold text-[#303133] text-base">审计项目详情与任务进度</h3>
            <button type="button" onclick="closeProjectDrawer()" class="text-slate-400 hover:text-slate-600 text-xl">
              &times;
            </button>
          </div>
          <div id="drawer-content" class="flex-1 overflow-y-auto p-5 space-y-5"></div>
        </div>

        {/* ==================== MODAL 1: 新建立项分配 ==================== */}
        <div id="modal-new-project" class="fixed inset-0 bg-slate-900/40 z-50 hidden items-center justify-center p-4">
          <div class="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden">
            <div class="px-5 py-3.5 border-b border-[#EBEEF5] flex items-center justify-between">
              <h3 class="font-semibold text-[#303133]">新建审计项目立项与分配</h3>
              <button type="button" onclick="closeModal('modal-new-project')" class="text-slate-400 hover:text-slate-600 text-xl">
                &times;
              </button>
            </div>
            <form onsubmit="submitNewProject(event)" class="p-5 space-y-3.5 text-xs">
              <div>
                <label class="block text-[#606266] mb-1">项目名称 *</label>
                <input
                  id="np-name"
                  required
                  type="text"
                  placeholder="如：智汇医疗 2026 年度财务报表审计"
                  class="w-full h-9 px-3 rounded-md border border-[#DCDFE6] focus:outline-none focus:border-[#409EFF]"
                />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#606266] mb-1">客户名称 *</label>
                  <input
                    id="np-client"
                    required
                    type="text"
                    placeholder="如：智汇医疗科技股份有限公司"
                    class="w-full h-9 px-3 rounded-md border border-[#DCDFE6] focus:outline-none focus:border-[#409EFF]"
                  />
                </div>
                <div>
                  <label class="block text-[#606266] mb-1">业务类型</label>
                  <select id="np-type" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]">
                    <option value="年报审计">年报审计</option>
                    <option value="IPO专项">IPO专项</option>
                    <option value="税务鉴证">税务鉴证</option>
                    <option value="内控审计">内控审计</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#606266] mb-1">承办部门</label>
                  <select id="np-dept" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
                </div>
                <div>
                  <label class="block text-[#606266] mb-1">合同金额 (万元) *</label>
                  <input id="np-contract" required type="number" step="0.5" min="1" value="68" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
              </div>
              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block text-[#606266] mb-1">分配项目经理</label>
                  <select id="np-manager" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
                </div>
                <div>
                  <label class="block text-[#606266] mb-1">初始分配工时(h)</label>
                  <input id="np-hours" type="number" min="8" max="240" value="40" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
                <div>
                  <label class="block text-[#606266] mb-1">计划交付日期</label>
                  <input id="np-due" required type="date" value="2027-03-31" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
              </div>
              <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button type="button" onclick="closeModal('modal-new-project')" class="h-8 px-4 rounded-md border border-[#DCDFE6] text-[#606266]">
                  取消
                </button>
                <button type="submit" class="h-8 px-4 rounded-md bg-[#409EFF] hover:bg-[#337ECC] text-white font-medium">
                  确认立项
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ==================== MODAL 2: Excel 批量导入 ==================== */}
        <div id="modal-import" class="fixed inset-0 bg-slate-900/40 z-50 hidden items-center justify-center p-4">
          <div class="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div class="px-5 py-3.5 border-b border-[#EBEEF5] flex items-center justify-between">
              <h3 class="font-semibold text-[#303133]">Excel / CSV 项目台账批量导入</h3>
              <button type="button" onclick="closeModal('modal-import')" class="text-slate-400 hover:text-slate-600 text-xl">
                &times;
              </button>
            </div>
            <div class="p-5 space-y-4 text-xs">
              <div class="border-2 border-dashed border-blue-200 bg-blue-50/40 rounded-lg p-6 text-center space-y-3">
                <p class="text-[#303133] font-medium">选择本地 .xlsx / .xls / .csv 审计项目台账文件</p>
                <p class="text-[#909399]">支持标准模板字段自动解析与后端 Zod 校验入库</p>
                <div class="flex items-center justify-center gap-2 pt-1">
                  <a
                    href="/api/v1/projects/import-template"
                    class="h-8 px-3 rounded-md bg-white border border-[#DCDFE6] text-[#606266] inline-flex items-center hover:bg-slate-50"
                  >
                    下载导入模板
                  </a>
                  <label class="cursor-pointer h-8 px-4 rounded-md bg-[#409EFF] hover:bg-[#337ECC] text-white font-medium inline-flex items-center">
                    <span>选择文件并导入</span>
                    <input id="excel-import-input" type="file" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleExcelImportFile(event)" />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== MODAL 3: 人员项目调配 ==================== */}
        <div id="modal-reassign" class="fixed inset-0 bg-slate-900/40 z-50 hidden items-center justify-center p-4">
          <div class="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div class="px-5 py-3.5 border-b border-[#EBEEF5] flex items-center justify-between">
              <h3 class="font-semibold text-[#303133]">审计人员项目负荷调配</h3>
              <button type="button" onclick="closeModal('modal-reassign')" class="text-slate-400 hover:text-slate-600 text-xl">
                &times;
              </button>
            </div>
            <form onsubmit="submitReassign(event)" class="p-5 space-y-3.5 text-xs">
              <input type="hidden" id="ra-from-id" />
              <div>
                <label class="block text-[#606266] mb-1">转出人员</label>
                <input id="ra-from-name" disabled class="w-full h-9 px-3 rounded-md bg-slate-100 border border-[#DCDFE6] text-[#606266]" />
              </div>
              <div>
                <label class="block text-[#606266] mb-1">选择转出项目</label>
                <select id="ra-project" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#606266] mb-1">转出工时 (小时)</label>
                  <input id="ra-hours" type="number" min="8" max="160" value="32" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
                <div>
                  <label class="block text-[#606266] mb-1">接收人员（按负荷低优先）</label>
                  <select id="ra-to-id" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
                </div>
              </div>
              <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button type="button" onclick="closeModal('modal-reassign')" class="h-8 px-4 rounded-md border border-[#DCDFE6] text-[#606266]">
                  取消
                </button>
                <button type="submit" class="h-8 px-4 rounded-md bg-[#409EFF] text-white font-medium">
                  确认调配
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ==================== MODAL 4: 登记回款 / 更新产值 ==================== */}
        <div id="modal-finance" class="fixed inset-0 bg-slate-900/40 z-50 hidden items-center justify-center p-4">
          <div class="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div class="px-5 py-3.5 border-b border-[#EBEEF5] flex items-center justify-between">
              <h3 class="font-semibold text-[#303133]">登记回款 / 更新产值确认</h3>
              <button type="button" onclick="closeModal('modal-finance')" class="text-slate-400 hover:text-slate-600 text-xl">
                &times;
              </button>
            </div>
            <form onsubmit="submitFinanceUpdate(event)" class="p-5 space-y-3.5 text-xs">
              <input type="hidden" id="fin-proj-id" />
              <div>
                <label class="block text-[#606266] mb-1">项目名称</label>
                <input id="fin-proj-name" disabled class="w-full h-9 px-3 rounded-md bg-slate-100 border border-[#DCDFE6]" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#606266] mb-1">本次新增回款 (万元)</label>
                  <input id="fin-add-collect" type="number" step="0.5" min="0" value="15" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
                <div>
                  <label class="block text-[#606266] mb-1">更新完工百分比 (%)</label>
                  <input id="fin-new-progress" type="number" min="0" max="100" value="85" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#606266] mb-1">发票号（可选）</label>
                  <input id="fin-invoice" type="text" placeholder="如：INV-2026-028" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
                <div>
                  <label class="block text-[#606266] mb-1">备注</label>
                  <input id="fin-remark" type="text" placeholder="阶段进度款" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                </div>
              </div>
              <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button type="button" onclick="closeModal('modal-finance')" class="h-8 px-4 rounded-md border border-[#DCDFE6] text-[#606266]">
                  取消
                </button>
                <button type="submit" class="h-8 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium">
                  保存入账
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ==================== MODAL 5: 三级复核审批 ==================== */}
        <div id="modal-review" class="fixed inset-0 bg-slate-900/40 z-50 hidden items-center justify-center p-4">
          <div class="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div class="px-5 py-3.5 border-b border-[#EBEEF5] flex items-center justify-between">
              <h3 class="font-semibold text-[#303133]">底稿三级复核审批</h3>
              <button type="button" onclick="closeModal('modal-review')" class="text-slate-400 hover:text-slate-600 text-xl">
                &times;
              </button>
            </div>
            <form onsubmit="submitPaperReview(event)" class="p-5 space-y-3.5 text-xs">
              <input type="hidden" id="rv-paper-id" />
              <div>
                <label class="block text-[#606266] mb-1">底稿文件名</label>
                <input id="rv-paper-name" disabled class="w-full h-9 px-3 rounded-md bg-slate-100 border border-[#DCDFE6]" />
              </div>
              <div>
                <label class="block text-[#606266] mb-1">复核流转结论</label>
                <select id="rv-status" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]">
                  <option value="待复核">待复核</option>
                  <option value="一级复核中">一级复核中</option>
                  <option value="二级复核中">二级复核中</option>
                  <option value="已通过">已通过</option>
                  <option value="已退回">已退回</option>
                </select>
              </div>
              <div>
                <label class="block text-[#606266] mb-1">质控复核意见</label>
                <textarea id="rv-note" rows={3} placeholder="填写复核意见或整改要求..." class="w-full p-2.5 rounded-md border border-[#DCDFE6]"></textarea>
              </div>
              <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button type="button" onclick="closeModal('modal-review')" class="h-8 px-4 rounded-md border border-[#DCDFE6] text-[#606266]">
                  取消
                </button>
                <button type="submit" class="h-8 px-4 rounded-md bg-[#409EFF] text-white font-medium">
                  提交复核
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ==================== MODAL 6: 新增/编辑业务账号（仅 admin） ==================== */}
        {isAdmin && (
          <div id="modal-user" class="fixed inset-0 bg-slate-900/40 z-50 hidden items-center justify-center p-4">
            <div class="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
              <div class="px-5 py-3.5 border-b border-[#EBEEF5] flex items-center justify-between">
                <h3 id="modal-user-title" class="font-semibold text-[#303133]">
                  新增业务角色账号
                </h3>
                <button type="button" onclick="closeModal('modal-user')" class="text-slate-400 hover:text-slate-600 text-xl">
                  &times;
                </button>
              </div>
              <form onsubmit="submitUserForm(event)" class="p-5 space-y-3.5 text-xs">
                <input type="hidden" id="u-id" />
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[#606266] mb-1">登录账号 *</label>
                    <input
                      id="u-username"
                      required
                      type="text"
                      placeholder="如：chenmy"
                      class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]"
                    />
                  </div>
                  <div>
                    <label class="block text-[#606266] mb-1">显示姓名 *</label>
                    <input
                      id="u-name"
                      required
                      type="text"
                      placeholder="如：陈明远"
                      class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]"
                    />
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[#606266] mb-1">业务角色 *</label>
                    <select id="u-role" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]">
                      <option value="partner">管理合伙人</option>
                      <option value="manager">项目经理</option>
                      <option value="reviewer">质控复核人</option>
                      <option value="assistant">审计助理</option>
                    </select>
                  </div>
                  <div>
                    <label id="u-password-label" class="block text-[#606266] mb-1">
                      初始密码（至少8位）*
                    </label>
                    <input id="u-password" type="password" placeholder="至少 8 位密码" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[#606266] mb-1">绑定审计人员（可选）</label>
                    <select id="u-staff" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
                  </div>
                  <div>
                    <label class="block text-[#606266] mb-1">所属部门（可选）</label>
                    <select id="u-dept" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
                  </div>
                </div>
                <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
                  <button type="button" onclick="closeModal('modal-user')" class="h-8 px-4 rounded-md border border-[#DCDFE6] text-[#606266]">
                    取消
                  </button>
                  <button type="submit" class="h-8 px-4 rounded-md bg-[#409EFF] text-white font-medium">
                    保存账号
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <script src="/static/app.js"></script>
      </body>
    </html>
  )
}
