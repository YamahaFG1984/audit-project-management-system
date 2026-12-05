/** 视图 6：账号与安全审计（仅 admin 渲染） */
export function AdminSection() {
  return (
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
  )
}
