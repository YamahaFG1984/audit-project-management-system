import { StatCard } from '../components'

/** 视图 4：产值核算与回款（daisyUI 5） */
export function FinanceSection() {
  return (
    <section id="view-finance" class="hidden space-y-4">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="space-y-4">
          <StatCard label="台账合同总额" valueId="fin-contract-sum" defaultValue="¥0.0 万" />
          <div class="card bg-base-100 border border-base-300 shadow-xs">
            <div class="card-body p-4 gap-1">
              <div class="text-xs text-base-content/60">已确认产值 / 已回款总额</div>
              <div class="flex items-baseline gap-2">
                <span id="fin-output-sum" class="text-xl font-bold text-primary">
                  ¥0.0 万
                </span>
                <span class="opacity-30">/</span>
                <span id="fin-collect-sum" class="text-xl font-bold text-success">
                  ¥0.0 万
                </span>
              </div>
            </div>
          </div>
          <StatCard label="应收账款余额（已确认未回款）" valueId="fin-ar-sum" defaultValue="¥0.0 万" valueClass="text-error" />
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-xs lg:col-span-2">
          <div class="card-body p-4">
            <h3 class="font-semibold text-sm mb-1">应收账款账龄分布（万元）</h3>
            <div id="chart-ar-aging" class="w-full h-56"></div>
          </div>
        </div>
      </div>

      <div class="card bg-base-100 border border-base-300 shadow-xs">
        <div class="card-body p-4">
          <div class="flex items-center justify-between mb-2">
            <h3 class="font-semibold text-sm">项目产值确认与回款明细台账</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="table table-sm table-zebra">
              <thead>
                <tr>
                  <th>项目名称</th>
                  <th class="text-right">合同额(万)</th>
                  <th class="text-center">完工百分比</th>
                  <th class="text-right">已确认产值</th>
                  <th class="text-right">已回款金额</th>
                  <th class="text-right">应收余额</th>
                  <th class="text-center">回款状态</th>
                  <th class="text-center">操作</th>
                </tr>
              </thead>
              <tbody id="finance-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
