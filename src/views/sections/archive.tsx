/** 视图 5：审计底稿与归档 + 附件 RBAC 权限控制矩阵 */
export function ArchiveSection() {
  return (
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
                <select id="upload-security-level" class="h-8 px-2 rounded-md border border-[#DCDFE6] text-xs text-[#606266]">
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
  )
}
