import { StatCard } from '../components'

/** 视图 3：人员负荷统计（daisyUI 5） */
export function WorkloadSection() {
  return (
    <section id="view-workload" class="hidden space-y-4">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="在编审计人员" valueId="wl-total-staff" defaultValue="-- 人" />
        <StatCard label="超负荷人员 (>100%)" valueId="wl-overload-staff" defaultValue="-- 人" valueClass="text-error" />
        <StatCard label="饱和人员 (80%-100%)" valueId="wl-saturated-staff" defaultValue="-- 人" valueClass="text-warning" />
        <StatCard label="可调配空闲人员 (<80%)" valueId="wl-free-staff" defaultValue="-- 人" valueClass="text-success" />
      </div>

      <div class="card bg-base-100 border border-base-300 shadow-xs">
        <div class="card-body p-4">
          <h3 class="font-semibold text-sm mb-1">各审计部门平均工时负荷对比</h3>
          <div id="chart-dept-workload" class="w-full h-56"></div>
        </div>
      </div>

      <div class="card bg-base-100 border border-base-300 shadow-xs">
        <div class="card-body p-4">
          <div class="flex items-center justify-between mb-2">
            <h3 class="font-semibold text-sm">审计人员并发项目负荷明细</h3>
            <span class="text-xs text-base-content/60">点击「项目调配」可将超载人员项目工时转派给空闲人员</span>
          </div>
          <div class="overflow-x-auto">
            <table class="table table-sm table-zebra">
              <thead>
                <tr>
                  <th>姓名 / 职级</th>
                  <th>所属部门</th>
                  <th>当前在审项目清单</th>
                  <th class="text-right">已分配 / 标准工时</th>
                  <th class="w-40">负荷率</th>
                  <th class="text-center">状态</th>
                  <th class="text-center">调度操作</th>
                </tr>
              </thead>
              <tbody id="workload-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
