import { StatCard } from '../components'

/** 视图 3：人员负荷统计 */
export function WorkloadSection() {
  return (
    <section id="view-workload" class="hidden space-y-4">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="在编审计人员" valueId="wl-total-staff" defaultValue="-- 人" />
        <StatCard label="超负荷人员 (>100%)" valueId="wl-overload-staff" defaultValue="-- 人" valueClass="text-rose-600" />
        <StatCard label="饱和人员 (80%-100%)" valueId="wl-saturated-staff" defaultValue="-- 人" valueClass="text-amber-500" />
        <StatCard label="可调配空闲人员 (<80%)" valueId="wl-free-staff" defaultValue="-- 人" valueClass="text-emerald-600" />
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
  )
}
