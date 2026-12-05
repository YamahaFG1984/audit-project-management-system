/** 视图 5：审计底稿与归档 + 附件 RBAC 权限控制矩阵（daisyUI 5） */
export function ArchiveSection() {
  return (
    <section id="view-archive" class="hidden">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="card bg-base-100 border border-base-300 shadow-xs lg:col-span-4">
          <div class="card-body p-4 space-y-3">
            <fieldset class="fieldset">
              <legend class="fieldset-legend text-xs font-medium">选择审计项目</legend>
              <select
                id="archive-project-select"
                onchange="loadArchiveView()"
                class="select select-bordered select-sm w-full text-xs"
              ></select>
            </fieldset>
            <div class="border-t border-base-200 pt-3">
              <div class="flex items-center justify-between mb-2">
                <div class="text-xs font-semibold">标准化审计底稿目录树</div>
                <button
                  type="button"
                  id="btn-toggle-folder-lock"
                  onclick="toggleCurrentFolderLock()"
                  class="btn btn-xs btn-outline border-base-300 font-normal"
                >
                  锁定/解锁目录
                </button>
              </div>
              <div id="archive-tree" class="space-y-1.5"></div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-8 space-y-4">
          <div class="card bg-base-100 border border-base-300 shadow-xs">
            <div class="card-body p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 id="archive-folder-title" class="font-semibold text-sm">
                    03 实质性测试底稿
                  </h3>
                  <p class="text-[11px] text-base-content/60">
                    真实 D1 附件入库（单文件 ≤2MB），支持动态防截屏水印预览、三级复核与归档防篡改锁定
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <select id="upload-security-level" class="select select-bordered select-sm w-auto text-xs">
                    <option value="内部">内部</option>
                    <option value="机密" selected>
                      机密
                    </option>
                    <option value="绝密">绝密</option>
                  </select>
                  <label id="upload-paper-label" class="btn btn-primary btn-sm text-xs gap-1.5 cursor-pointer">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    <span>上传底稿附件</span>
                    <input id="upload-paper-input" type="file" class="hidden" onchange="handlePaperUpload(event)" />
                  </label>
                </div>
              </div>

              <div class="overflow-x-auto">
                <table class="table table-sm table-zebra">
                  <thead>
                    <tr>
                      <th>底稿文件名</th>
                      <th>大小</th>
                      <th>上传人</th>
                      <th class="text-center">三级复核</th>
                      <th class="text-center">密级</th>
                      <th class="text-center">操作</th>
                    </tr>
                  </thead>
                  <tbody id="archive-files-tbody"></tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="card bg-base-100 border border-base-300 shadow-xs">
            <div class="card-body p-4 space-y-3">
              <div>
                <h3 class="font-semibold text-sm">附件权限控制矩阵（RBAC 精细化管控）</h3>
                <p class="text-[11px] text-base-content/60">
                  由管理员或管理合伙人实时配置，后端接口严格拦截未授权预览/下载/上传/锁定并写入安全审计日志
                </p>
              </div>
              <div class="overflow-x-auto">
                <table class="table table-sm">
                  <thead>
                    <tr>
                      <th>业务角色</th>
                      <th class="text-center">查看目录</th>
                      <th class="text-center">水印预览</th>
                      <th class="text-center">下载源文件</th>
                      <th class="text-center">上传/替换</th>
                      <th class="text-center">归档锁定</th>
                    </tr>
                  </thead>
                  <tbody id="perm-matrix-tbody"></tbody>
                </table>
              </div>
              <div class="bg-base-200/70 rounded-box p-3 border border-base-300/70">
                <div class="text-[11px] font-semibold text-base-content/80 mb-1">最近底稿与权限安全日志：</div>
                <div id="perm-log-list" class="text-[11px] text-base-content/60 space-y-0.5 max-h-24 overflow-y-auto"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
