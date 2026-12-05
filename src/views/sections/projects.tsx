/** 视图 2：项目立项与台账（daisyUI 5 card + input/select + table） */
export function ProjectsSection({ canCreateOrEdit }: { canCreateOrEdit: boolean }) {
  return (
    <section id="view-projects" class="hidden space-y-4">
      <div class="card bg-base-100 border border-base-300 shadow-xs">
        <div class="card-body p-4 flex-row flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <input
              id="filter-keyword"
              type="text"
              oninput="debouncedLoadProjects()"
              placeholder="搜索项目名称 / 编号 / 客户..."
              class="input input-bordered input-sm w-56 text-xs"
            />
            <select id="filter-type" onchange="loadProjectsView()" class="select select-bordered select-sm w-auto text-xs">
              <option value="">全部业务类型</option>
              <option value="年报审计">年报审计</option>
              <option value="IPO专项">IPO专项</option>
              <option value="税务鉴证">税务鉴证</option>
              <option value="内控审计">内控审计</option>
            </select>
            <select id="filter-stage" onchange="loadProjectsView()" class="select select-bordered select-sm w-auto text-xs">
              <option value="">全部项目阶段</option>
              <option value="立项分配">立项分配</option>
              <option value="现场外勤">现场外勤</option>
              <option value="底稿编制">底稿编制</option>
              <option value="三级复核">三级复核</option>
              <option value="报告出具">报告出具</option>
              <option value="归档结项">归档结项</option>
            </select>
            <select id="filter-archive" onchange="loadProjectsView()" class="select select-bordered select-sm w-auto text-xs">
              <option value="">全部归档状态</option>
              <option value="已归档锁定">已归档锁定</option>
              <option value="待补齐">待补齐</option>
              <option value="编制中">编制中</option>
            </select>
            <button type="button" onclick="resetProjectFilters()" class="btn btn-ghost btn-sm border border-base-300 text-xs">
              重置
            </button>
          </div>

          <div class="flex items-center gap-2">
            {canCreateOrEdit && (
              <>
                <button type="button" onclick="openNewProjectModal()" class="btn btn-primary btn-sm text-xs">
                  + 新建立项分配
                </button>
                <button type="button" onclick="openImportModal()" class="btn btn-soft btn-secondary btn-sm text-xs">
                  Excel 批量导入
                </button>
              </>
            )}
            <button type="button" onclick="exportProjectsCSV(true)" class="btn btn-soft btn-success btn-sm text-xs">
              导出当前筛选
            </button>
          </div>
        </div>
      </div>

      <div class="card bg-base-100 border border-base-300 shadow-xs">
        <div class="card-body p-4">
          <div class="overflow-x-auto">
            <table class="table table-sm table-zebra">
              <thead>
                <tr>
                  <th>项目编号</th>
                  <th>项目名称 / 客户</th>
                  <th>业务类型</th>
                  <th>部门</th>
                  <th>项目经理</th>
                  <th>当前阶段</th>
                  <th class="w-32">完工进度</th>
                  <th class="text-right">合同额(万)</th>
                  <th class="text-center">底稿状态</th>
                  <th class="text-center">操作</th>
                </tr>
              </thead>
              <tbody id="full-projects-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
