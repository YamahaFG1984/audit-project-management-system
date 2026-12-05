/** 视图 2：项目立项与台账 */
export function ProjectsSection({ canCreateOrEdit }: { canCreateOrEdit: boolean }) {
  return (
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
  )
}
