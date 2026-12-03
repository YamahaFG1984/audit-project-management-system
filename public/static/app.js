(() => {
  const CURRENT_USER = window.__CURRENT_USER__ || { role: 'assistant', name: '用户' }
  const state = {
    currentView: 'dashboard',
    trendMode: 'month',
    sidebarCollapsed: false,
    meta: { departments: [], staff: [] },
    dashboard: null,
    projects: [],
    workload: null,
    finance: null,
    archiveProjectId: null,
    archiveFolderCode: '03',
    archiveData: null,
    adminUsers: [],
    charts: {},
  }

  const VIEW_TITLES = {
    dashboard: '经营驾驶舱',
    projects: '项目立项与台账',
    workload: '人员负荷统计',
    finance: '产值核算与回款',
    archive: '审计底稿与归档',
    admin: '账号与安全审计',
  }

  const ROLE_LABELS = {
    admin: '系统管理员',
    partner: '管理合伙人',
    manager: '项目经理',
    reviewer: '质控复核人',
    assistant: '审计助理',
  }

  const ACTION_LABELS = {
    login: '登录成功',
    login_failed: '登录失败',
    logout: '退出登录',
    project_create: '新建立项',
    project_update: '更新项目',
    project_delete: '删除项目',
    project_import: '批量导入',
    project_export: '导出报表',
    task_update: '更新任务',
    workload_reassign: '人员调配',
    finance_record: '产值/回款入账',
    paper_upload: '上传底稿',
    paper_preview: '水印预览',
    paper_download: '下载底稿',
    paper_download_denied: '拦截下载',
    paper_review: '三级复核',
    folder_lock: '目录锁定',
    permission_update: '修改权限矩阵',
    user_create: '新增账号',
    user_update: '更新账号',
    user_delete: '删除账号',
  }

  // ==================== 通用工具 ====================
  function esc(v) {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function fmtSize(bytes) {
    if (!bytes) return '0 B'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  }

  function fmtTime(ts) {
    if (!ts) return '-'
    const d = new Date(ts)
    if (Number.isNaN(d.getTime())) return String(ts)
    return d.toLocaleString('zh-CN', { hour12: false })
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container')
    const colors = {
      success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      info: 'bg-blue-50 border-blue-200 text-[#1E3A8A]',
      warning: 'bg-amber-50 border-amber-200 text-amber-700',
      error: 'bg-rose-50 border-rose-200 text-rose-700',
    }
    const toast = document.createElement('div')
    toast.className = `toast-enter pointer-events-auto px-4 py-2.5 rounded-lg border shadow-md text-xs font-medium flex items-center gap-2 ${colors[type] || colors.info}`
    toast.textContent = message
    container.appendChild(toast)
    setTimeout(() => {
      toast.style.opacity = '0'
      toast.style.transition = 'opacity 0.25s'
      setTimeout(() => toast.remove(), 250)
    }, 3000)
  }

  async function apiFetch(url, options = {}) {
    const init = { credentials: 'same-origin', ...options }
    if (init.body && !(init.body instanceof FormData)) {
      init.headers = { 'Content-Type': 'application/json', ...(init.headers || {}) }
      if (typeof init.body !== 'string') init.body = JSON.stringify(init.body)
    }
    const res = await fetch(url, init)
    if (res.status === 401) {
      window.location.href = '/login'
      throw new Error('会话已失效，请重新登录')
    }
    const ct = res.headers.get('content-type') || ''
    const data = ct.includes('application/json') ? await res.json() : await res.text()
    if (!res.ok) {
      const msg = (data && data.message) || (data && data.error) || `请求失败 (${res.status})`
      throw new Error(msg)
    }
    return data
  }

  function getGlobalFilters() {
    return {
      year: document.getElementById('global-year').value,
      deptId: document.getElementById('global-dept').value,
    }
  }

  function openModal(id) {
    const el = document.getElementById(id)
    if (!el) return
    el.classList.remove('hidden')
    el.classList.add('flex')
  }

  function closeModal(id) {
    const el = document.getElementById(id)
    if (!el) return
    el.classList.add('hidden')
    el.classList.remove('flex')
  }

  // ==================== 导航与全局筛选 ====================
  async function switchView(view) {
    if (view === 'admin' && CURRENT_USER.role !== 'admin') return
    state.currentView = view
    Object.keys(VIEW_TITLES).forEach((k) => {
      const sec = document.getElementById(`view-${k}`)
      const nav = document.getElementById(`nav-${k}`)
      if (sec) sec.classList.toggle('hidden', k !== view)
      if (nav) nav.classList.toggle('active', k === view)
    })
    document.getElementById('header-breadcrumb').textContent = VIEW_TITLES[view] || ''

    try {
      if (view === 'dashboard') await loadDashboardView()
      else if (view === 'projects') await loadProjectsView()
      else if (view === 'workload') await loadWorkloadView()
      else if (view === 'finance') await loadFinanceView()
      else if (view === 'archive') await loadArchiveView()
      else if (view === 'admin') await loadAdminView()
    } catch (err) {
      showToast(err.message, 'error')
    }

    setTimeout(() => Object.values(state.charts).forEach((c) => c && c.resize()), 80)
  }

  function toggleSidebar() {
    state.sidebarCollapsed = !state.sidebarCollapsed
    const sb = document.getElementById('sidebar')
    sb.classList.toggle('w-60', !state.sidebarCollapsed)
    sb.classList.toggle('w-16', state.sidebarCollapsed)
    document.querySelectorAll('.sidebar-text').forEach((el) => el.classList.toggle('hidden', state.sidebarCollapsed))
    document.getElementById('collapse-icon').classList.toggle('rotate-180', state.sidebarCollapsed)
    setTimeout(() => Object.values(state.charts).forEach((c) => c && c.resize()), 320)
  }

  async function onGlobalFilterChange() {
    const { year, deptId } = getGlobalFilters()
    const deptName =
      deptId === 'ALL'
        ? '全部业务部门'
        : state.meta.departments.find((d) => String(d.id) === String(deptId))?.name || deptId
    await switchView(state.currentView)
    showToast(`已切换数据口径：${year}年度 · ${deptName}`, 'info')
  }

  // ==================== 基础字典初始化 ====================
  async function loadMeta() {
    const data = await apiFetch('/api/v1/meta')
    state.meta = data

    const globalDept = document.getElementById('global-dept')
    globalDept.innerHTML =
      '<option value="ALL">全部业务部门</option>' +
      data.departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')

    const npDept = document.getElementById('np-dept')
    if (npDept) {
      npDept.innerHTML = data.departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')
    }

    const npMgr = document.getElementById('np-manager')
    if (npMgr) {
      npMgr.innerHTML = data.staff
        .map((s) => `<option value="${s.id}">${esc(s.name)} (${esc(s.rank)})</option>`)
        .join('')
    }

    const uStaff = document.getElementById('u-staff')
    if (uStaff) {
      uStaff.innerHTML =
        '<option value="">不绑定</option>' +
        data.staff.map((s) => `<option value="${s.id}">${esc(s.name)} (${esc(s.rank)})</option>`).join('')
    }
    const uDept = document.getElementById('u-dept')
    if (uDept) {
      uDept.innerHTML =
        '<option value="">不指定</option>' +
        data.departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')
    }
  }

  // ==================== VIEW 1: 经营驾驶舱 ====================
  async function loadDashboardView() {
    const { year, deptId } = getGlobalFilters()
    const data = await apiFetch(`/api/v1/dashboard?year=${encodeURIComponent(year)}&deptId=${encodeURIComponent(deptId)}`)
    state.dashboard = data
    const k = data.kpis

    document.getElementById('kpi-total-projects').textContent = k.totalProjects
    document.getElementById('kpi-yoy-growth').textContent = `${k.yoyProjectGrowth >= 0 ? '+' : ''}${k.yoyProjectGrowth}% 同比`
    document.getElementById('kpi-project-sub').innerHTML = `
      <span>外勤/底稿 <b class="text-[#409EFF]">${k.fieldworkCount}</b></span>
      <span>复核中 <b class="text-amber-500">${k.reviewCount}</b></span>
      <span class="text-rose-500 font-medium">逾期 ${k.overdueCount}</span>
    `
    document.getElementById('kpi-output-val').textContent = k.outputTotal.toLocaleString()
    document.getElementById('kpi-output-rate').textContent = `${k.outputTargetRate}%`
    document.getElementById('kpi-output-bar').style.width = `${Math.min(100, k.outputTargetRate)}%`
    document.getElementById('kpi-collect-val').textContent = k.collectedTotal.toLocaleString()
    document.getElementById('kpi-collect-rate').textContent = `${k.collectionRate}%`
    document.getElementById('kpi-overdue-val').textContent = `¥${k.overdueAmount.toFixed(1)} 万`
    document.getElementById('kpi-load-rate').textContent = `${k.avgLoadRate}%`
    document.getElementById('kpi-load-tag').textContent = k.avgLoadRate >= 90 ? '旺季饱和' : k.avgLoadRate >= 75 ? '正常运转' : '资源充裕'
    document.getElementById('kpi-overload-count').textContent = `${k.overloadCount} 名高负荷人员 →`
    document.getElementById('kpi-archive-rate').textContent = `${k.archiveRate}%`
    document.getElementById('kpi-pending-archive').textContent = `${k.pendingArchiveCount} 个项目待归档 →`

    renderDashboardCharts()
    renderDashboardTables()
  }

  function setTrendMode(mode) {
    state.trendMode = mode
    document.getElementById('btn-trend-month').className =
      mode === 'month' ? 'px-2.5 py-1 bg-[#409EFF] text-white font-medium' : 'px-2.5 py-1 bg-white text-[#606266] hover:bg-slate-50'
    document.getElementById('btn-trend-quarter').className =
      mode === 'quarter' ? 'px-2.5 py-1 bg-[#409EFF] text-white font-medium' : 'px-2.5 py-1 bg-white text-[#606266] hover:bg-slate-50'
    renderTrendChart()
  }

  function renderTrendChart() {
    if (!window.echarts || !state.dashboard) return
    const dom = document.getElementById('chart-trend')
    if (!state.charts.trend) state.charts.trend = echarts.init(dom)
    const seriesList = state.trendMode === 'month' ? state.dashboard.trends.monthly : state.dashboard.trends.quarterly

    state.charts.trend.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      legend: { bottom: 0, textStyle: { fontSize: 11 } },
      grid: { top: 20, left: 45, right: 45, bottom: 35 },
      xAxis: { type: 'category', data: seriesList.map((x) => x.label), axisLine: { lineStyle: { color: '#DCDFE6' } } },
      yAxis: [
        { type: 'value', name: '万元', nameTextStyle: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed', color: '#EBEEF5' } } },
        { type: 'value', name: '回款率%', min: 0, max: 100, nameTextStyle: { fontSize: 11 }, splitLine: { show: false } },
      ],
      series: [
        { name: '确认产值', type: 'bar', barMaxWidth: 18, itemStyle: { color: '#409EFF', borderRadius: [3, 3, 0, 0] }, data: seriesList.map((x) => x.output) },
        { name: '实际回款', type: 'bar', barMaxWidth: 18, itemStyle: { color: '#10B981', borderRadius: [3, 3, 0, 0] }, data: seriesList.map((x) => x.collected) },
        { name: '回款率', type: 'line', yAxisIndex: 1, smooth: true, itemStyle: { color: '#F59E0B' }, data: seriesList.map((x) => x.rate) },
      ],
    })
  }

  function renderDashboardCharts() {
    if (!window.echarts || !state.dashboard) return
    renderTrendChart()

    if (!state.charts.stage) state.charts.stage = echarts.init(document.getElementById('chart-stage'))
    state.charts.stage.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c}个 ({d}%)' },
      legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 11 } },
      color: ['#94A3B8', '#409EFF', '#6366F1', '#F59E0B', '#10B981', '#1E3A8A'],
      series: [
        {
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['50%', '43%'],
          label: { show: false },
          data: state.dashboard.stageDistribution,
        },
      ],
    })

    if (!state.charts.wlTop) state.charts.wlTop = echarts.init(document.getElementById('chart-workload-top'))
    const top8 = state.dashboard.workloadTop8
    state.charts.wlTop.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const p = params[0]
          const st = top8[p.dataIndex]
          if (!st) return ''
          return `<b>${esc(st.name)} (${esc(st.rank)})</b><br/>负荷率：${st.loadRate}%<br/>工时：${st.assignedHours}h / ${st.stdHours}h<br/>在审项目：${st.projectCount}个`
        },
      },
      grid: { top: 15, left: 65, right: 35, bottom: 20 },
      xAxis: { type: 'value', max: Math.max(130, ...top8.map((x) => x.loadRate + 15)), axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { type: 'dashed', color: '#EBEEF5' } } },
      yAxis: { type: 'category', data: top8.map((s) => s.name) },
      series: [
        {
          type: 'bar',
          barWidth: 14,
          data: top8.map((s) => ({
            value: s.loadRate,
            itemStyle: {
              color: s.loadRate > 100 ? '#F56C6C' : s.loadRate >= 85 ? '#E6A23C' : '#409EFF',
              borderRadius: [0, 3, 3, 0],
            },
          })),
          markLine: { symbol: 'none', lineStyle: { color: '#F56C6C', type: 'dashed' }, data: [{ xAxis: 100, name: '100%警戒线' }] },
        },
      ],
    })

    if (!state.charts.dept) state.charts.dept = echarts.init(document.getElementById('chart-dept'))
    const depts = state.dashboard.deptComparison
    state.charts.dept.setOption({
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, textStyle: { fontSize: 11 } },
      grid: { top: 20, left: 45, right: 20, bottom: 35 },
      xAxis: { type: 'category', data: depts.map((d) => d.deptName) },
      yAxis: { type: 'value', name: '万元', splitLine: { lineStyle: { type: 'dashed', color: '#EBEEF5' } } },
      series: [
        { name: '目标产值', type: 'bar', barMaxWidth: 16, itemStyle: { color: '#CBD5E1' }, data: depts.map((d) => d.targetOutput) },
        { name: '已确认产值', type: 'bar', barMaxWidth: 16, itemStyle: { color: '#409EFF' }, data: depts.map((d) => d.confirmedOutput) },
        { name: '已回款金额', type: 'bar', barMaxWidth: 16, itemStyle: { color: '#10B981' }, data: depts.map((d) => d.collectedAmount) },
      ],
    })
  }

  function renderDashboardTables() {
    const tbody = document.getElementById('dashboard-project-tbody')
    const list = state.dashboard.keyProjects || []
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="py-8 text-center text-slate-400">当前筛选条件下暂无项目</td></tr>'
    } else {
      tbody.innerHTML = list
        .map((p) => {
          const rate = p.contractAmount > 0 ? Math.round((p.collectedAmount / p.contractAmount) * 100) : 0
          return `
            <tr>
              <td class="py-2.5 px-3">
                <div class="font-medium text-[#303133]">${esc(p.name)}</div>
                <div class="text-[11px] text-[#909399]">${esc(p.code)}</div>
              </td>
              <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded bg-blue-50 text-[#409EFF] text-[11px]">${esc(p.bizType)}</span></td>
              <td class="py-2.5 px-2 text-[#606266]">${esc(p.managerName)}</td>
              <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded bg-slate-100 text-[#606266] text-[11px]">${esc(p.stage)}</span></td>
              <td class="py-2.5 px-2">
                <div class="flex items-center gap-1.5">
                  <div class="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-[#409EFF]" style="width:${p.progress}%"></div></div>
                  <span class="text-[11px] text-[#606266]">${p.progress}%</span>
                </div>
              </td>
              <td class="py-2.5 px-2 text-right">
                <div class="font-medium text-[#303133]">¥${Number(p.outputAmount).toFixed(1)}万</div>
                <div class="text-[11px] ${rate < 50 ? 'text-rose-500' : 'text-emerald-600'}">回款 ${rate}%</div>
              </td>
              <td class="py-2.5 px-2 text-center">
                <button type="button" onclick="openProjectDrawer(${p.id})" class="text-xs text-[#409EFF] hover:underline">详情</button>
              </td>
            </tr>`
        })
        .join('')
    }

    const todos = state.dashboard.riskTodos || []
    document.getElementById('risk-todo-count').textContent = `${todos.length} 项待处理`
    const styleMap = {
      rose: 'bg-rose-50/70 border-rose-100 text-rose-700',
      amber: 'bg-amber-50/70 border-amber-100 text-amber-700',
      blue: 'bg-blue-50/70 border-blue-100 text-[#1E3A8A]',
      slate: 'bg-slate-50 border-slate-200 text-[#303133]',
    }
    const btnMap = {
      rose: 'text-rose-600 border-rose-200 hover:bg-rose-50',
      amber: 'text-amber-600 border-amber-200 hover:bg-amber-50',
      blue: 'text-[#409EFF] border-blue-200 hover:bg-blue-50',
      slate: 'text-[#606266] border-slate-200 hover:bg-slate-100',
    }
    document.getElementById('risk-todo-list').innerHTML = todos.length
      ? todos
          .map(
            (t) => `
          <div class="p-3 rounded-lg border flex items-start justify-between gap-2 ${styleMap[t.level] || styleMap.slate}">
            <div>
              <div class="text-xs font-semibold">${esc(t.title)}</div>
              <div class="text-[11px] opacity-80 mt-0.5">${esc(t.desc)}</div>
            </div>
            <button type="button" onclick="switchView('${t.targetView}')" class="shrink-0 px-2 py-1 rounded bg-white border text-[11px] ${btnMap[t.level] || btnMap.slate}">${esc(t.actionLabel)}</button>
          </div>`,
          )
          .join('')
      : '<div class="py-8 text-center text-xs text-slate-400">当前无风险预警事项</div>'
  }

  // ==================== VIEW 2: 项目立项与台账 ====================
  let filterTimer = null
  function debouncedLoadProjects() {
    clearTimeout(filterTimer)
    filterTimer = setTimeout(loadProjectsView, 220)
  }

  function buildProjectFilterQuery(useFilters) {
    const { year, deptId } = getGlobalFilters()
    const params = new URLSearchParams()
    params.set('year', year)
    if (deptId && deptId !== 'ALL') params.set('deptId', deptId)
    if (useFilters) {
      const kw = (document.getElementById('filter-keyword')?.value || '').trim()
      const bizType = document.getElementById('filter-type')?.value || ''
      const stage = document.getElementById('filter-stage')?.value || ''
      const arch = document.getElementById('filter-archive')?.value || ''
      if (kw) params.set('keyword', kw)
      if (bizType) params.set('bizType', bizType)
      if (stage) params.set('stage', stage)
      if (arch) params.set('archiveStatus', arch)
    }
    return params.toString()
  }

  async function loadProjectsView() {
    const res = await apiFetch(`/api/v1/projects?${buildProjectFilterQuery(true)}`)
    state.projects = res.data || []
    const tbody = document.getElementById('full-projects-tbody')
    const canDelete = ['admin', 'partner'].includes(CURRENT_USER.role)

    if (!state.projects.length) {
      tbody.innerHTML = '<tr><td colspan="10" class="py-10 text-center text-slate-400">未检索到匹配的审计项目</td></tr>'
      return
    }

    tbody.innerHTML = state.projects
      .map(
        (p) => `
      <tr>
        <td class="py-2.5 px-3 font-mono text-xs text-[#606266]">${esc(p.code)}</td>
        <td class="py-2.5 px-3">
          <div class="font-medium text-[#303133]">${esc(p.name)}</div>
          <div class="text-[11px] text-[#909399]">${esc(p.clientName)}</div>
        </td>
        <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded bg-blue-50 text-[#409EFF] text-[11px]">${esc(p.bizType)}</span></td>
        <td class="py-2.5 px-2 text-[#606266]">${esc(p.deptName)}</td>
        <td class="py-2.5 px-2 text-[#303133]">${esc(p.managerName)}</td>
        <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded bg-slate-100 text-[#606266] text-[11px]">${esc(p.stage)}</span></td>
        <td class="py-2.5 px-2">
          <div class="flex items-center gap-1.5">
            <div class="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-[#409EFF]" style="width:${p.progress}%"></div></div>
            <span class="text-[11px]">${p.progress}%</span>
          </div>
        </td>
        <td class="py-2.5 px-2 text-right font-medium">¥${Number(p.contractAmount).toFixed(1)}</td>
        <td class="py-2.5 px-2 text-center">
          <span class="px-2 py-0.5 rounded text-[11px] ${p.archiveStatus === '已归档锁定' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}">${esc(p.archiveStatus)}</span>
        </td>
        <td class="py-2.5 px-3 text-center space-x-2">
          <button type="button" onclick="openProjectDrawer(${p.id})" class="text-xs text-[#409EFF] hover:underline">详情</button>
          ${canDelete ? `<button type="button" onclick="deleteProjectById(${p.id}, '${esc(p.name)}')" class="text-xs text-rose-500 hover:underline">删除</button>` : ''}
        </td>
      </tr>`,
      )
      .join('')
  }

  function resetProjectFilters() {
    document.getElementById('filter-keyword').value = ''
    document.getElementById('filter-type').value = ''
    document.getElementById('filter-stage').value = ''
    document.getElementById('filter-archive').value = ''
    loadProjectsView()
  }

  function openNewProjectModal() {
    openModal('modal-new-project')
  }

  function openImportModal() {
    openModal('modal-import')
  }

  async function submitNewProject(e) {
    e.preventDefault()
    try {
      const { year } = getGlobalFilters()
      const payload = {
        name: document.getElementById('np-name').value.trim(),
        clientName: document.getElementById('np-client').value.trim(),
        bizType: document.getElementById('np-type').value,
        deptId: Number(document.getElementById('np-dept').value),
        managerId: Number(document.getElementById('np-manager').value),
        contractAmount: Number(document.getElementById('np-contract').value),
        initialHours: Number(document.getElementById('np-hours').value) || 40,
        dueDate: document.getElementById('np-due').value,
        fiscalYear: Number(year),
      }
      const res = await apiFetch('/api/v1/projects', { method: 'POST', body: payload })
      closeModal('modal-new-project')
      e.target.reset()
      showToast(`立项成功：${res.data.code} ${res.data.name} 已入库并初始化 5 级底稿目录`, 'success')
      await switchView(state.currentView)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function deleteProjectById(id, name) {
    if (!confirm(`确认永久删除审计项目「${name}」及其关联任务和底稿？`)) return
    try {
      await apiFetch(`/api/v1/projects/${id}`, { method: 'DELETE' })
      showToast(`已删除项目「${name}」`, 'info')
      await loadProjectsView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function handleExcelImportFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      if (!window.XLSX) throw new Error('Excel 解析组件加载中，请稍后重试')
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' })
      if (!rawRows.length) throw new Error('文件中未读取到有效数据行')

      const mapped = rawRows
        .map((r) => ({
          name: String(r['项目名称'] || r.name || '').trim(),
          clientName: String(r['客户名称'] || r.clientName || '').trim(),
          bizType: String(r['业务类型'] || r.bizType || '年报审计').trim(),
          deptName: String(r['承办部门'] || r.deptName || '审计一部').trim(),
          managerName: String(r['项目经理'] || r.managerName || '陈明远').trim(),
          contractAmount: Number(r['合同金额(万)'] || r['合同额(万)'] || r.contractAmount || 50),
          dueDate: String(r['计划交付日期'] || r.dueDate || '2027-03-31').trim().slice(0, 10),
          fiscalYear: Number(r['年度'] || r.fiscalYear || document.getElementById('global-year').value),
        }))
        .filter((r) => r.name && r.clientName)

      if (!mapped.length) throw new Error('未识别到包含「项目名称」「客户名称」的有效列，请先下载模板参考')

      const res = await apiFetch('/api/v1/projects/import', { method: 'POST', body: { rows: mapped } })
      closeModal('modal-import')
      showToast(`导入完成：成功 ${res.imported} 条${res.failed ? `，失败 ${res.failed} 条` : ''}`, res.failed ? 'warning' : 'success')
      await loadProjectsView()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      e.target.value = ''
    }
  }

  function exportProjectsCSV(useFilters = false) {
    const qs = buildProjectFilterQuery(useFilters)
    window.location.href = `/api/v1/projects/export?${qs}`
    showToast('正在生成 Excel 兼容台账报表并记录导出审计日志...', 'info')
  }

  // ==================== 项目详情抽屉 & 任务进度 ====================
  async function openProjectDrawer(id) {
    try {
      const data = await apiFetch(`/api/v1/projects/${id}`)
      const p = data.project
      const canEditStage = ['admin', 'partner', 'manager', 'reviewer'].includes(CURRENT_USER.role)
      const stages = ['立项分配', '现场外勤', '底稿编制', '三级复核', '报告出具', '归档结项']

      document.getElementById('drawer-content').innerHTML = `
        <div class="p-4 rounded-lg bg-slate-50 border border-slate-200/70 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-mono text-xs text-[#909399]">${esc(p.code)}</span>
            <span class="px-2 py-0.5 rounded bg-blue-50 text-[#409EFF] text-xs font-medium">${esc(p.stage)}</span>
          </div>
          <div class="font-bold text-base text-[#303133]">${esc(p.name)}</div>
          <div class="text-xs text-[#606266]">客户：${esc(p.clientName)} · 部门：${esc(p.deptName)} · 经理：${esc(p.managerName)}</div>
          ${
            canEditStage
              ? `<div class="pt-2 flex items-center gap-2">
                  <span class="text-[11px] text-[#909399]">调整阶段:</span>
                  <select onchange="quickUpdateProjectStage(${p.id}, this.value)" class="h-7 px-2 rounded border border-[#DCDFE6] bg-white text-xs">
                    ${stages.map((s) => `<option value="${s}" ${s === p.stage ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </div>`
              : ''
          }
        </div>

        <div class="grid grid-cols-3 gap-2.5 text-center">
          <div class="p-3 rounded-lg border border-[#EBEEF5]"><div class="text-[11px] text-[#909399]">合同额</div><div class="font-bold text-[#303133] mt-1">¥${Number(p.contractAmount).toFixed(1)}万</div></div>
          <div class="p-3 rounded-lg border border-[#EBEEF5]"><div class="text-[11px] text-[#909399]">已确认产值</div><div class="font-bold text-[#1E3A8A] mt-1">¥${Number(p.outputAmount).toFixed(1)}万</div></div>
          <div class="p-3 rounded-lg border border-[#EBEEF5]"><div class="text-[11px] text-[#909399]">已回款</div><div class="font-bold text-emerald-600 mt-1">¥${Number(p.collectedAmount).toFixed(1)}万</div></div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-2.5">
            <h4 class="font-semibold text-xs text-[#303133]">任务进度与审计里程碑（勾选自动重算产值）</h4>
            <span class="text-xs font-semibold text-[#409EFF]">${p.progress}%</span>
          </div>
          <div class="space-y-2">
            ${(data.tasks || [])
              .map(
                (t) => `
              <div class="p-2.5 rounded-lg border border-[#EBEEF5] flex items-center justify-between gap-2 text-xs">
                <div>
                  <div class="font-medium text-[#303133]">${esc(t.title)}</div>
                  <div class="text-[11px] text-[#909399]">${esc(t.stage)} · 权重 ${t.weight}% ${t.assigneeName ? `· 负责人 ${esc(t.assigneeName)}` : ''}</div>
                </div>
                <select onchange="updateTaskStatus(${p.id}, ${t.id}, this.value)" class="h-7 px-2 rounded border border-[#DCDFE6] text-[11px] bg-white">
                  <option value="todo" ${t.status === 'todo' ? 'selected' : ''}>未开始</option>
                  <option value="doing" ${t.status === 'doing' ? 'selected' : ''}>进行中</option>
                  <option value="done" ${t.status === 'done' ? 'selected' : ''}>已完成</option>
                </select>
              </div>`,
              )
              .join('')}
          </div>
        </div>

        <div>
          <h4 class="font-semibold text-xs text-[#303133] mb-2">项目组成员与分配工时</h4>
          <div class="flex flex-wrap gap-1.5">
            ${(data.members || [])
              .map(
                (m) => `<span class="px-2 py-1 rounded bg-slate-100 text-xs text-[#606266]">${esc(m.staffName)} (${esc(m.projectRole)} · ${m.assignedHours}h)</span>`,
              )
              .join('') || '<span class="text-xs text-slate-400">暂无成员记录</span>'}
          </div>
        </div>

        <div>
          <h4 class="font-semibold text-xs text-[#303133] mb-2">近期回款与产值确认流水</h4>
          <div class="space-y-1.5 text-xs">
            ${(data.records || [])
              .slice(0, 6)
              .map(
                (r) => `
              <div class="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-50 border border-slate-100">
                <span>${esc(r.occurredOn)} · ${r.recordType === 'collection' ? '回款入账' : '产值确认'} · ${esc(r.remark)}</span>
                <b class="${r.recordType === 'collection' ? 'text-emerald-600' : 'text-[#1E3A8A]'}">¥${Number(r.amount).toFixed(1)}万</b>
              </div>`,
              )
              .join('') || '<div class="text-slate-400">暂无流水</div>'}
          </div>
        </div>
      `

      document.getElementById('project-drawer-backdrop').classList.remove('hidden')
      document.getElementById('project-drawer').classList.remove('translate-x-full')
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function quickUpdateProjectStage(projectId, stage) {
    try {
      await apiFetch(`/api/v1/projects/${projectId}`, { method: 'PATCH', body: { stage } })
      showToast(`项目阶段已更新为「${stage}」`, 'success')
      await openProjectDrawer(projectId)
      if (state.currentView === 'projects') await loadProjectsView()
      if (state.currentView === 'dashboard') await loadDashboardView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function updateTaskStatus(projectId, taskId, status) {
    try {
      const res = await apiFetch(`/api/v1/projects/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        body: { status },
      })
      showToast(`任务已更新，项目进度自动联动为 ${res.data.progress}%（${res.data.stage}）`, 'success')
      await openProjectDrawer(projectId)
      if (state.currentView === 'projects') await loadProjectsView()
      if (state.currentView === 'dashboard') await loadDashboardView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  function closeProjectDrawer() {
    document.getElementById('project-drawer-backdrop').classList.add('hidden')
    document.getElementById('project-drawer').classList.add('translate-x-full')
  }

  // ==================== VIEW 3: 人员负荷统计 ====================
  async function loadWorkloadView() {
    const { year, deptId } = getGlobalFilters()
    const data = await apiFetch(`/api/v1/workload?year=${encodeURIComponent(year)}&deptId=${encodeURIComponent(deptId)}`)
    state.workload = data

    document.getElementById('wl-total-staff').textContent = `${data.summary.totalStaff} 人`
    document.getElementById('wl-overload-staff').textContent = `${data.summary.overloadCount} 人`
    document.getElementById('wl-saturated-staff').textContent = `${data.summary.saturatedCount} 人`
    document.getElementById('wl-free-staff').textContent = `${data.summary.freeCount} 人`

    const canReassign = ['admin', 'partner', 'manager'].includes(CURRENT_USER.role)
    document.getElementById('workload-tbody').innerHTML = data.staffList
      .map((s) => {
        const badge =
          s.loadRate > 100
            ? 'bg-rose-50 text-rose-600'
            : s.loadRate >= 80
              ? 'bg-amber-50 text-amber-600'
              : 'bg-emerald-50 text-emerald-600'
        const barColor = s.loadRate > 100 ? 'bg-rose-500' : s.loadRate >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
        return `
          <tr>
            <td class="py-2.5 px-3"><span class="font-medium text-[#303133]">${esc(s.name)}</span> <span class="text-[11px] text-[#909399]">(${esc(s.rank)})</span></td>
            <td class="py-2.5 px-2 text-[#606266]">${esc(s.deptName)}</td>
            <td class="py-2.5 px-2">
              <div class="flex flex-wrap gap-1">
                ${s.projects
                  .map((pr) => `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-[11px] text-[#606266]">${esc(pr.projectName)} (${pr.assignedHours}h)</span>`)
                  .join('') || '<span class="text-[11px] text-slate-400">暂无在审分配</span>'}
              </div>
            </td>
            <td class="py-2.5 px-2 text-right font-mono text-xs">${s.assignedHours}h / ${s.stdHours}h</td>
            <td class="py-2.5 px-2">
              <div class="flex items-center gap-2">
                <div class="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden"><div class="h-full ${barColor}" style="width:${Math.min(100, s.loadRate)}%"></div></div>
                <span class="text-xs font-semibold w-10 text-right">${s.loadRate}%</span>
              </div>
            </td>
            <td class="py-2.5 px-2 text-center"><span class="px-2 py-0.5 rounded text-[11px] font-medium ${badge}">${esc(s.status)}</span></td>
            <td class="py-2.5 px-3 text-center">
              ${
                canReassign
                  ? `<button type="button" onclick="openReassignModal(${s.id})" class="text-xs text-[#409EFF] hover:underline">项目调配</button>`
                  : '<span class="text-[11px] text-slate-400">只读</span>'
              }
            </td>
          </tr>`
      })
      .join('')

    if (window.echarts) {
      if (!state.charts.deptWl) state.charts.deptWl = echarts.init(document.getElementById('chart-dept-workload'))
      state.charts.deptWl.setOption({
        tooltip: { trigger: 'axis' },
        grid: { top: 20, left: 45, right: 20, bottom: 25 },
        xAxis: { type: 'category', data: data.deptAverages.map((d) => d.deptName) },
        yAxis: { type: 'value', max: 140, axisLabel: { formatter: '{value}%' } },
        series: [
          {
            type: 'bar',
            barMaxWidth: 36,
            data: data.deptAverages.map((d) => ({
              value: d.avgLoadRate,
              itemStyle: { color: d.avgLoadRate > 100 ? '#F56C6C' : '#409EFF', borderRadius: [4, 4, 0, 0] },
            })),
            markLine: { symbol: 'none', lineStyle: { color: '#F56C6C', type: 'dashed' }, data: [{ yAxis: 100 }] },
          },
        ],
      })
    }
  }

  function openReassignModal(staffId) {
    const st = state.workload?.staffList.find((x) => x.id === staffId)
    if (!st || !st.projects.length) return showToast('该人员暂无可转出的在审项目工时', 'warning')
    document.getElementById('ra-from-id').value = st.id
    document.getElementById('ra-from-name').value = `${st.name} (${st.deptName} · 当前 ${st.loadRate}%)`
    document.getElementById('ra-project').innerHTML = st.projects
      .map((p) => `<option value="${p.projectId}">${esc(p.projectName)} (已分配 ${p.assignedHours}h)</option>`)
      .join('')
    const candidates = [...state.workload.staffList]
      .filter((x) => x.id !== staffId)
      .sort((a, b) => a.loadRate - b.loadRate)
    document.getElementById('ra-to-id').innerHTML = candidates
      .map((s) => `<option value="${s.id}">${esc(s.name)} (${esc(s.deptName)} · 当前 ${s.loadRate}%)</option>`)
      .join('')
    openModal('modal-reassign')
  }

  async function submitReassign(e) {
    e.preventDefault()
    try {
      const res = await apiFetch('/api/v1/workload/reassign', {
        method: 'POST',
        body: {
          fromStaffId: Number(document.getElementById('ra-from-id').value),
          toStaffId: Number(document.getElementById('ra-to-id').value),
          projectId: Number(document.getElementById('ra-project').value),
          hours: Number(document.getElementById('ra-hours').value) || 32,
        },
      })
      closeModal('modal-reassign')
      showToast(`调配成功：「${res.data.projectName}」${res.data.transferHours}h 已由 ${res.data.fromName} 转派给 ${res.data.toName}`, 'success')
      await loadWorkloadView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  // ==================== VIEW 4: 产值核算与回款 ====================
  async function loadFinanceView() {
    const { year, deptId } = getGlobalFilters()
    const data = await apiFetch(`/api/v1/finance?year=${encodeURIComponent(year)}&deptId=${encodeURIComponent(deptId)}`)
    state.finance = data

    document.getElementById('fin-contract-sum').textContent = `¥${data.summary.contractSum.toFixed(1)} 万`
    document.getElementById('fin-output-sum').textContent = `¥${data.summary.outputSum.toFixed(1)} 万`
    document.getElementById('fin-collect-sum').textContent = `¥${data.summary.collectedSum.toFixed(1)} 万`
    document.getElementById('fin-ar-sum').textContent = `¥${data.summary.arSum.toFixed(1)} 万`

    const canRecord = ['admin', 'partner', 'manager'].includes(CURRENT_USER.role)
    document.getElementById('finance-tbody').innerHTML = data.projects
      .map((p) => {
        const badge =
          p.status === '已结清'
            ? 'bg-emerald-50 text-emerald-600'
            : p.status === '逾期预警'
              ? 'bg-rose-50 text-rose-600'
              : 'bg-blue-50 text-[#409EFF]'
        return `
          <tr>
            <td class="py-2.5 px-3 font-medium text-[#303133]">${esc(p.name)}</td>
            <td class="py-2.5 px-2 text-right">¥${Number(p.contractAmount).toFixed(1)}</td>
            <td class="py-2.5 px-2 text-center">${p.progress}%</td>
            <td class="py-2.5 px-2 text-right font-medium text-[#1E3A8A]">¥${Number(p.outputAmount).toFixed(1)}</td>
            <td class="py-2.5 px-2 text-right font-medium text-emerald-600">¥${Number(p.collectedAmount).toFixed(1)}</td>
            <td class="py-2.5 px-2 text-right ${p.arBalance > 30 ? 'text-rose-600 font-semibold' : ''}">¥${Number(p.arBalance).toFixed(1)}</td>
            <td class="py-2.5 px-2 text-center"><span class="px-2 py-0.5 rounded text-[11px] ${badge}">${esc(p.status)}</span></td>
            <td class="py-2.5 px-3 text-center">
              ${
                canRecord
                  ? `<button type="button" onclick="openFinanceModal(${p.id})" class="text-xs text-[#409EFF] hover:underline">登记回款</button>`
                  : '<span class="text-[11px] text-slate-400">只读</span>'
              }
            </td>
          </tr>`
      })
      .join('')

    if (window.echarts) {
      if (!state.charts.arAging) state.charts.arAging = echarts.init(document.getElementById('chart-ar-aging'))
      const colors = ['#409EFF', '#6366F1', '#F59E0B', '#F56C6C']
      state.charts.arAging.setOption({
        tooltip: { trigger: 'axis' },
        grid: { top: 20, left: 45, right: 20, bottom: 25 },
        xAxis: { type: 'category', data: data.aging.map((a) => a.label) },
        yAxis: { type: 'value', name: '万元' },
        series: [
          {
            type: 'bar',
            barMaxWidth: 40,
            data: data.aging.map((a, idx) => ({ value: a.amount, itemStyle: { color: colors[idx] || '#409EFF', borderRadius: [4, 4, 0, 0] } })),
          },
        ],
      })
    }
  }

  function openFinanceModal(projectId) {
    const p = state.finance?.projects.find((x) => x.id === projectId)
    if (!p) return
    document.getElementById('fin-proj-id').value = p.id
    document.getElementById('fin-proj-name').value = p.name
    document.getElementById('fin-add-collect').value = 15
    document.getElementById('fin-new-progress').value = p.progress
    document.getElementById('fin-invoice').value = ''
    document.getElementById('fin-remark').value = ''
    openModal('modal-finance')
  }

  async function submitFinanceUpdate(e) {
    e.preventDefault()
    try {
      const id = Number(document.getElementById('fin-proj-id').value)
      const res = await apiFetch(`/api/v1/finance/${id}/records`, {
        method: 'POST',
        body: {
          addCollected: Number(document.getElementById('fin-add-collect').value) || 0,
          newProgress: Number(document.getElementById('fin-new-progress').value) || 0,
          invoiceNo: document.getElementById('fin-invoice').value.trim(),
          remark: document.getElementById('fin-remark').value.trim(),
        },
      })
      closeModal('modal-finance')
      showToast(`入账成功：${res.data.projectName} 确认产值 ¥${res.data.outputAmount}万，累计回款 ¥${res.data.collectedAmount}万`, 'success')
      await loadFinanceView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  // ==================== VIEW 5: 审计底稿与归档 ====================
  async function loadArchiveView() {
    const sel = document.getElementById('archive-project-select')
    if (!sel.options.length) {
      const projRes = await apiFetch('/api/v1/projects')
      const list = projRes.data || []
      sel.innerHTML = list.map((p) => `<option value="${p.id}">${esc(p.code)} · ${esc(p.name)}</option>`).join('')
      if (!state.archiveProjectId && list.length) state.archiveProjectId = list[0].id
    }
    const projectId = Number(sel.value || state.archiveProjectId)
    if (!projectId) return
    state.archiveProjectId = projectId

    const data = await apiFetch(`/api/v1/archive/${projectId}?folderCode=${encodeURIComponent(state.archiveFolderCode)}`)
    state.archiveData = data

    document.getElementById('archive-tree').innerHTML = data.folders
      .map(
        (f) => `
      <button type="button" onclick="selectArchiveFolder('${esc(f.folderCode)}')" class="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs transition-colors ${
        data.activeFolder.folderCode === f.folderCode ? 'bg-blue-50 text-[#409EFF] font-semibold' : 'text-[#606266] hover:bg-slate-50'
      }">
        <span>📁 ${esc(f.name)}</span>
        ${f.locked ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600">已锁定</span>' : '<span class="text-[10px] text-slate-400">可编辑</span>'}
      </button>`,
      )
      .join('')

    document.getElementById('archive-folder-title').textContent = data.activeFolder.name
    const lockBtn = document.getElementById('btn-toggle-folder-lock')
    lockBtn.textContent = data.activeFolder.locked ? '解锁该目录' : '归档锁定该目录'
    lockBtn.disabled = !data.myPermissions.canLock
    lockBtn.classList.toggle('opacity-40', !data.myPermissions.canLock)

    const uploadLabel = document.getElementById('upload-paper-label')
    const canUploadNow = data.myPermissions.canUpload && !data.activeFolder.locked
    uploadLabel.classList.toggle('opacity-40', !canUploadNow)
    uploadLabel.classList.toggle('pointer-events-none', !canUploadNow)

    const canReview = ['admin', 'partner', 'manager', 'reviewer'].includes(CURRENT_USER.role)
    const filesTbody = document.getElementById('archive-files-tbody')

    if (!data.myPermissions.canView) {
      filesTbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-rose-500">当前角色无权查看该目录底稿</td></tr>'
    } else if (!data.files.length) {
      filesTbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-slate-400">当前目录暂无底稿文件，可点击右上角上传</td></tr>'
    } else {
      filesTbody.innerHTML = data.files
        .map(
          (f) => `
        <tr>
          <td class="py-2 px-2">
            <div class="font-medium text-[#303133]">${esc(f.fileName)}</div>
            ${f.reviewerNote ? `<div class="text-[10px] text-[#909399]">复核意见：${esc(f.reviewerNote)}</div>` : ''}
          </td>
          <td class="py-2 px-2 text-[#909399]">${fmtSize(f.fileSize)}</td>
          <td class="py-2 px-2 text-[#606266]">${esc(f.uploaderName)}</td>
          <td class="py-2 px-2 text-center">
            <span class="px-1.5 py-0.5 rounded text-[11px] ${
              f.reviewStatus === '已通过'
                ? 'bg-emerald-50 text-emerald-600'
                : f.reviewStatus === '已退回'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-amber-50 text-amber-600'
            }">${esc(f.reviewStatus)}</span>
          </td>
          <td class="py-2 px-2 text-center">
            <span class="px-1.5 py-0.5 rounded text-[11px] ${f.securityLevel === '绝密' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-[#1E3A8A]'}">${esc(f.securityLevel)}</span>
          </td>
          <td class="py-2 px-2 text-center space-x-2 whitespace-nowrap">
            <button type="button" onclick="previewPaper(${f.id})" class="text-xs text-[#409EFF] hover:underline">水印预览</button>
            <button type="button" onclick="downloadPaper(${f.id}, '${esc(f.fileName)}')" class="text-xs text-emerald-600 hover:underline">下载</button>
            ${canReview ? `<button type="button" onclick="openReviewModal(${f.id}, '${esc(f.fileName)}', '${esc(f.reviewStatus)}', '${esc(f.reviewerNote || '')}')" class="text-xs text-amber-600 hover:underline">复核</button>` : ''}
          </td>
        </tr>`,
        )
        .join('')
    }

    const canEditMatrix = ['admin', 'partner'].includes(CURRENT_USER.role)
    document.getElementById('perm-matrix-tbody').innerHTML = data.permissions
      .map(
        (row) => `
      <tr>
        <td class="py-2 px-3 font-medium text-[#303133]">${esc(row.roleLabel)}</td>
        ${['canView', 'canPreview', 'canDownload', 'canUpload', 'canLock']
          .map(
            (k) => `
          <td class="py-2 px-2 text-center">
            <input type="checkbox" ${row[k] ? 'checked' : ''} ${canEditMatrix ? '' : 'disabled'}
              onchange="togglePermission('${esc(row.roleKey)}', '${k}', this.checked)"
              class="w-4 h-4 accent-[#409EFF] ${canEditMatrix ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}" />
          </td>`,
          )
          .join('')}
      </tr>`,
      )
      .join('')

    document.getElementById('perm-log-list').innerHTML = (data.logs || [])
      .map((l) => `<div>[${esc(fmtTime(l.createdAt))}] ${esc(l.actor)}：${esc(l.detail)}</div>`)
      .join('') || '<div>暂无安全日志</div>'
  }

  async function selectArchiveFolder(folderCode) {
    state.archiveFolderCode = folderCode
    await loadArchiveView()
  }

  async function toggleCurrentFolderLock() {
    if (!state.archiveData) return
    const nextLocked = !state.archiveData.activeFolder.locked
    try {
      await apiFetch(`/api/v1/archive/${state.archiveProjectId}/folders/${state.archiveFolderCode}/lock`, {
        method: 'PATCH',
        body: { locked: nextLocked },
      })
      showToast(nextLocked ? '该底稿目录已归档锁定防篡改' : '已解锁该底稿目录', 'success')
      await loadArchiveView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function handlePaperUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('securityLevel', document.getElementById('upload-security-level').value)
      await apiFetch(`/api/v1/archive/${state.archiveProjectId}/folders/${state.archiveFolderCode}/papers`, {
        method: 'POST',
        body: fd,
      })
      showToast(`底稿上传成功：${file.name} 已加密存入 D1 归档库`, 'success')
      await loadArchiveView()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      e.target.value = ''
    }
  }

  function previewPaper(paperId) {
    window.open(`/api/v1/papers/${paperId}/preview`, '_blank', 'noopener')
  }

  async function downloadPaper(paperId, fileName) {
    try {
      const res = await fetch(`/api/v1/papers/${paperId}/download`, { credentials: 'same-origin' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.message || '无下载权限')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)
      showToast(`已记录下载审计日志并下载：${fileName}`, 'success')
      await loadArchiveView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  function openReviewModal(paperId, fileName, reviewStatus, note) {
    document.getElementById('rv-paper-id').value = paperId
    document.getElementById('rv-paper-name').value = fileName
    document.getElementById('rv-status').value = reviewStatus
    document.getElementById('rv-note').value = note
    openModal('modal-review')
  }

  async function submitPaperReview(e) {
    e.preventDefault()
    try {
      const paperId = Number(document.getElementById('rv-paper-id').value)
      await apiFetch(`/api/v1/papers/${paperId}/review`, {
        method: 'PATCH',
        body: {
          reviewStatus: document.getElementById('rv-status').value,
          reviewerNote: document.getElementById('rv-note').value.trim(),
        },
      })
      closeModal('modal-review')
      showToast('三级复核结论已保存', 'success')
      await loadArchiveView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function togglePermission(roleKey, permKey, value) {
    try {
      await apiFetch(`/api/v1/archive/${state.archiveProjectId}/folders/${state.archiveFolderCode}/permissions`, {
        method: 'PATCH',
        body: { roleKey, permKey, value },
      })
      showToast('附件 RBAC 权限矩阵已持久化并写入审计日志', 'info')
      await loadArchiveView()
    } catch (err) {
      showToast(err.message, 'error')
      await loadArchiveView()
    }
  }

  // ==================== VIEW 6: 账号与安全审计（admin 专属） ====================
  async function loadAdminView() {
    if (CURRENT_USER.role !== 'admin') return
    const [usersRes, logsRes] = await Promise.all([
      apiFetch('/api/v1/admin/users'),
      apiFetch('/api/v1/admin/audit-logs'),
    ])
    state.adminUsers = usersRes.data || []

    const uTbody = document.getElementById('admin-users-tbody')
    if (!state.adminUsers.length) {
      uTbody.innerHTML = '<tr><td colspan="8" class="py-8 text-center text-slate-400">暂无业务角色账号，点击右上角「新增业务账号」为合伙人/经理/复核人/助理开通账号</td></tr>'
    } else {
      uTbody.innerHTML = state.adminUsers
        .map(
          (u) => `
        <tr>
          <td class="py-2.5 px-3 font-mono text-xs text-[#303133]">${esc(u.username)}</td>
          <td class="py-2.5 px-2 font-medium text-[#303133]">${esc(u.name)}</td>
          <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded bg-blue-50 text-[#1E3A8A] text-[11px]">${esc(ROLE_LABELS[u.role] || u.role)}</span></td>
          <td class="py-2.5 px-2 text-[#606266]">${esc(u.staffName || '-')}</td>
          <td class="py-2.5 px-2 text-[#606266]">${esc(u.deptName || '-')}</td>
          <td class="py-2.5 px-2 text-center">
            <span class="px-2 py-0.5 rounded text-[11px] ${u.enabled ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}">${u.enabled ? '已启用' : '已停用'}</span>
          </td>
          <td class="py-2.5 px-2 text-[11px] text-[#909399]">${esc(fmtTime(u.lastLoginAt))}</td>
          <td class="py-2.5 px-3 text-center space-x-2 whitespace-nowrap">
            <button type="button" onclick="openUserModal(${u.id})" class="text-xs text-[#409EFF] hover:underline">编辑/改密</button>
            <button type="button" onclick="toggleUserEnabled(${u.id}, ${!u.enabled})" class="text-xs text-amber-600 hover:underline">${u.enabled ? '停用' : '启用'}</button>
            <button type="button" onclick="deleteUser(${u.id}, '${esc(u.username)}')" class="text-xs text-rose-500 hover:underline">删除</button>
          </td>
        </tr>`,
        )
        .join('')
    }

    const logs = logsRes.data || []
    document.getElementById('admin-logs-tbody').innerHTML = logs
      .map(
        (l) => `
      <tr>
        <td class="py-2 px-3 text-[11px] text-[#909399] whitespace-nowrap">${esc(fmtTime(l.createdAt))}</td>
        <td class="py-2 px-2 font-mono text-xs text-[#303133]">${esc(l.actor)}</td>
        <td class="py-2 px-2 text-xs text-[#606266]">${esc(ROLE_LABELS[l.actorRole] || l.actorRole)}</td>
        <td class="py-2 px-2"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-[11px] text-[#303133]">${esc(ACTION_LABELS[l.action] || l.action)}</span></td>
        <td class="py-2 px-2 text-[11px] text-[#909399]">${esc(l.entity)}${l.entityId ? ` / ${esc(l.entityId)}` : ''}</td>
        <td class="py-2 px-3 text-xs text-[#606266]">${esc(l.detail)}</td>
      </tr>`,
      )
      .join('')
  }

  function openUserModal(userId) {
    const existing = userId ? state.adminUsers.find((u) => u.id === userId) : null
    document.getElementById('modal-user-title').textContent = existing ? `编辑账号：${existing.username}` : '新增业务角色账号'
    document.getElementById('u-id').value = existing ? existing.id : ''
    const usernameEl = document.getElementById('u-username')
    usernameEl.value = existing ? existing.username : ''
    usernameEl.disabled = Boolean(existing)
    document.getElementById('u-name').value = existing ? existing.name : ''
    document.getElementById('u-role').value = existing ? existing.role : 'manager'
    document.getElementById('u-password').value = ''
    document.getElementById('u-password').required = !existing
    document.getElementById('u-password-label').textContent = existing ? '重置密码（留空不修改）' : '初始密码（至少8位）*'
    document.getElementById('u-staff').value = existing?.staffId ? String(existing.staffId) : ''
    document.getElementById('u-dept').value = existing?.deptId ? String(existing.deptId) : ''
    openModal('modal-user')
  }

  async function submitUserForm(e) {
    e.preventDefault()
    try {
      const id = document.getElementById('u-id').value
      const staffVal = document.getElementById('u-staff').value
      const deptVal = document.getElementById('u-dept').value
      const passwordVal = document.getElementById('u-password').value

      if (id) {
        const body = {
          name: document.getElementById('u-name').value.trim(),
          role: document.getElementById('u-role').value,
          staffId: staffVal ? Number(staffVal) : null,
          deptId: deptVal ? Number(deptVal) : null,
        }
        if (passwordVal) body.newPassword = passwordVal
        await apiFetch(`/api/v1/admin/users/${id}`, { method: 'PATCH', body })
        showToast('账号信息已更新', 'success')
      } else {
        await apiFetch('/api/v1/admin/users', {
          method: 'POST',
          body: {
            username: document.getElementById('u-username').value.trim(),
            name: document.getElementById('u-name').value.trim(),
            role: document.getElementById('u-role').value,
            password: passwordVal,
            staffId: staffVal ? Number(staffVal) : null,
            deptId: deptVal ? Number(deptVal) : null,
          },
        })
        showToast('新业务角色账号创建成功', 'success')
      }
      closeModal('modal-user')
      await loadAdminView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function toggleUserEnabled(id, enabled) {
    try {
      await apiFetch(`/api/v1/admin/users/${id}`, { method: 'PATCH', body: { enabled } })
      showToast(enabled ? '账号已启用' : '账号已停用并强制下线', 'info')
      await loadAdminView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function deleteUser(id, username) {
    if (!confirm(`确认删除业务账号「${username}」？删除后该账号会话将立即失效。`)) return
    try {
      await apiFetch(`/api/v1/admin/users/${id}`, { method: 'DELETE' })
      showToast(`账号 ${username} 已删除`, 'info')
      await loadAdminView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  // ==================== 暴露给全局事件处理器 ====================
  Object.assign(window, {
    switchView,
    toggleSidebar,
    onGlobalFilterChange,
    setTrendMode,
    debouncedLoadProjects,
    loadProjectsView,
    resetProjectFilters,
    openNewProjectModal,
    openImportModal,
    closeModal,
    submitNewProject,
    deleteProjectById,
    handleExcelImportFile,
    exportProjectsCSV,
    openProjectDrawer,
    closeProjectDrawer,
    quickUpdateProjectStage,
    updateTaskStatus,
    openReassignModal,
    submitReassign,
    openFinanceModal,
    submitFinanceUpdate,
    loadArchiveView,
    selectArchiveFolder,
    toggleCurrentFolderLock,
    handlePaperUpload,
    previewPaper,
    downloadPaper,
    openReviewModal,
    submitPaperReview,
    togglePermission,
    loadAdminView,
    openUserModal,
    submitUserForm,
    toggleUserEnabled,
    deleteUser,
  })

  // ==================== 初始化 ====================
  window.addEventListener('DOMContentLoaded', async () => {
    try {
      await loadMeta()
      await loadDashboardView()
    } catch (err) {
      showToast(err.message, 'error')
    }
  })

  window.addEventListener('resize', () => {
    Object.values(state.charts).forEach((c) => c && c.resize())
  })
})()
