/** 视图 1：经营驾驶舱（daisyUI 5 card + join + progress + table） */
export function DashboardSection() {
  return (
    <section id="view-dashboard" class="space-y-5">
      {/* 5 KPI 卡片 */}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4 justify-between gap-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-base-content/60">在审项目总数</span>
              <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
            </div>
            <div class="flex items-baseline gap-2">
              <span id="kpi-total-projects" class="text-2xl font-bold">
                --
              </span>
              <span class="text-xs text-base-content/50">个</span>
              <span id="kpi-yoy-growth" class="badge badge-soft badge-success badge-xs ml-auto font-medium">
                --
              </span>
            </div>
            <div id="kpi-project-sub" class="pt-2.5 border-t border-base-200 flex items-center justify-between text-[11px] text-base-content/70">
              <span>
                外勤/底稿 <b class="text-primary">--</b>
              </span>
              <span>
                复核中 <b class="text-warning">--</b>
              </span>
              <span class="text-error font-medium">逾期 --</span>
            </div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4 justify-between gap-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-base-content/60">年度累计确认产值</span>
              <div class="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
            </div>
            <div class="flex items-baseline gap-1.5">
              <span class="text-sm font-semibold text-primary">¥</span>
              <span id="kpi-output-val" class="text-2xl font-bold">
                --
              </span>
              <span class="text-xs text-base-content/50">万</span>
            </div>
            <div class="pt-2 border-t border-base-200">
              <div class="flex justify-between text-[11px] mb-1">
                <span class="text-base-content/60">年度目标达成率</span>
                <span id="kpi-output-rate" class="font-semibold text-primary">
                  --%
                </span>
              </div>
              <progress id="kpi-output-bar" class="progress progress-primary w-full h-1.5" value="0" max="100"></progress>
            </div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4 justify-between gap-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-base-content/60">累计回款金额与回款率</span>
              <div class="w-8 h-8 rounded-lg bg-success/10 text-success flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div class="flex items-baseline gap-1.5">
              <span class="text-sm font-semibold text-success">¥</span>
              <span id="kpi-collect-val" class="text-2xl font-bold">
                --
              </span>
              <span class="text-xs text-base-content/50">万</span>
              <span id="kpi-collect-rate" class="ml-auto text-xs font-bold text-success">
                --%
              </span>
            </div>
            <div class="pt-2.5 border-t border-base-200 flex items-center justify-between text-[11px]">
              <span class="text-base-content/60">逾期应收预警</span>
              <span id="kpi-overdue-val" class="badge badge-soft badge-error badge-xs font-semibold">
                ¥0.0 万
              </span>
            </div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4 justify-between gap-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-base-content/60">审计人员平均负荷率</span>
              <div class="w-8 h-8 rounded-lg bg-warning/10 text-warning flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
            </div>
            <div class="flex items-baseline gap-1.5">
              <span id="kpi-load-rate" class="text-2xl font-bold">
                --%
              </span>
              <span id="kpi-load-tag" class="badge badge-soft badge-warning badge-xs ml-auto font-medium">
                实时计算
              </span>
            </div>
            <div class="pt-2.5 border-t border-base-200 flex items-center justify-between text-[11px]">
              <span class="text-base-content/60">超载告警(&gt;100%)</span>
              <button type="button" id="kpi-overload-count" class="link link-error font-semibold" onclick="switchView('workload')">
                -- 名高负荷人员 →
              </button>
            </div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4 justify-between gap-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-base-content/60">审计底稿归档率</span>
              <div class="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            </div>
            <div class="flex items-baseline gap-1.5">
              <span id="kpi-archive-rate" class="text-2xl font-bold">
                --%
              </span>
              <span class="badge badge-soft badge-success badge-xs ml-auto font-medium">实时归档</span>
            </div>
            <div class="pt-2.5 border-t border-base-200 flex items-center justify-between text-[11px]">
              <span class="text-base-content/60">待补齐/待锁定</span>
              <button type="button" id="kpi-pending-archive" class="link link-warning font-semibold" onclick="switchView('archive')">
                -- 个项目待归档 →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 图表行 1：产值回款趋势 + 阶段分布 */}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="card bg-base-100 border border-base-300 shadow-xs lg:col-span-2">
          <div class="card-body p-4">
            <div class="flex items-center justify-between mb-2">
              <div>
                <h3 class="font-semibold text-sm">产值核算与回款趋势分析</h3>
                <p class="text-[11px] text-base-content/60">基于 D1 流水表实时汇总：确认产值、实际回款（万元）及回款率走势</p>
              </div>
              <div class="join">
                <button type="button" id="btn-trend-month" onclick="setTrendMode('month')" class="join-item btn btn-xs btn-primary">
                  月度
                </button>
                <button type="button" id="btn-trend-quarter" onclick="setTrendMode('quarter')" class="join-item btn btn-xs btn-outline border-base-300">
                  季度
                </button>
              </div>
            </div>
            <div id="chart-trend" class="w-full h-72"></div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4">
            <div class="mb-2">
              <h3 class="font-semibold text-sm">审计项目阶段流转分布</h3>
              <p class="text-[11px] text-base-content/60">全流程 6 大节点在审项目占比</p>
            </div>
            <div id="chart-stage" class="w-full h-72"></div>
          </div>
        </div>
      </div>

      {/* 图表行 2：人员负荷 TOP8 + 部门产值对比 */}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4">
            <div class="flex items-center justify-between mb-2">
              <div>
                <h3 class="font-semibold text-sm">审计人员项目负荷 TOP8 统计</h3>
                <p class="text-[11px] text-base-content/60">红线为 100% 标准工时警戒线（超载需及时调配）</p>
              </div>
              <button type="button" onclick="switchView('workload')" class="link link-primary text-xs">
                人员调配 →
              </button>
            </div>
            <div id="chart-workload-top" class="w-full h-64"></div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4">
            <div class="flex items-center justify-between mb-2">
              <div>
                <h3 class="font-semibold text-sm">各业务部门产值与回款对比</h3>
                <p class="text-[11px] text-base-content/60">目标产值 vs 已确认产值 vs 已回款金额（万元）</p>
              </div>
              <button type="button" onclick="switchView('finance')" class="link link-primary text-xs">
                回款台账 →
              </button>
            </div>
            <div id="chart-dept" class="w-full h-64"></div>
          </div>
        </div>
      </div>

      {/* 底部行：重点项目速览 + 风险预警待办 */}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="card bg-base-100 border border-base-300 shadow-xs lg:col-span-2">
          <div class="card-body p-4">
            <div class="flex items-center justify-between mb-2">
              <h3 class="font-semibold text-sm">重点审计项目进度与台账速览</h3>
              <button type="button" onclick="switchView('projects')" class="link link-primary text-xs">
                查看全部台账 →
              </button>
            </div>
            <div class="overflow-x-auto">
              <table class="table table-sm table-zebra">
                <thead>
                  <tr>
                    <th>项目名称 / 编号</th>
                    <th>业务类型</th>
                    <th>负责经理</th>
                    <th>当前阶段</th>
                    <th class="w-28">进度</th>
                    <th class="text-right">产值/回款率</th>
                    <th class="text-center">操作</th>
                  </tr>
                </thead>
                <tbody id="dashboard-project-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs">
          <div class="card-body p-4">
            <div class="flex items-center justify-between mb-2">
              <h3 class="font-semibold text-sm">风险预警与待办事项</h3>
              <span id="risk-todo-count" class="badge badge-soft badge-error badge-sm font-medium">
                0 项待处理
              </span>
            </div>
            <div id="risk-todo-list" class="space-y-2.5 flex-1"></div>
          </div>
        </div>
      </div>
    </section>
  )
}
