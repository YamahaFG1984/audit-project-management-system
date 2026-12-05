/** 视图 6：账号与安全审计（仅 admin 渲染，daisyUI 5） */
export function AdminSection() {
  return (
    <section id="view-admin" class="hidden space-y-4">
      <div class="card bg-base-100 border border-base-300 shadow-xs">
        <div class="card-body p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-semibold text-sm">业务角色账号管理</h3>
              <p class="text-[11px] text-base-content/60">
                超级管理员账号由环境变量注入；此处可添加「管理合伙人 / 项目经理 / 质控复核人 / 审计助理」账号，停用或改密立即踢下线
              </p>
            </div>
            <button type="button" onclick="openUserModal()" class="btn btn-primary btn-sm text-xs">
              + 新增业务账号
            </button>
          </div>
          <div class="overflow-x-auto">
            <table class="table table-sm table-zebra">
              <thead>
                <tr>
                  <th>登录账号</th>
                  <th>姓名</th>
                  <th>系统角色</th>
                  <th>绑定审计人员</th>
                  <th>所属部门</th>
                  <th class="text-center">状态</th>
                  <th>最近登录</th>
                  <th class="text-center">操作</th>
                </tr>
              </thead>
              <tbody id="admin-users-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card bg-base-100 border border-base-300 shadow-xs">
        <div class="card-body p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-semibold text-sm">全站安全与操作审计日志（最近 80 条）</h3>
            <button type="button" onclick="loadAdminView()" class="btn btn-ghost btn-xs text-primary">
              刷新日志
            </button>
          </div>
          <div class="overflow-x-auto max-h-96 overflow-y-auto">
            <table class="table table-xs table-pin-rows table-zebra">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>操作人</th>
                  <th>角色</th>
                  <th>动作</th>
                  <th>对象</th>
                  <th>详情</th>
                </tr>
              </thead>
              <tbody id="admin-logs-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
