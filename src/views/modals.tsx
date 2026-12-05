import { ModalDialog, ModalFooter } from './components'

/** 右侧项目详情与任务进度抽屉 */
export function ProjectDetailDrawer() {
  return (
    <>
      <div id="project-drawer-backdrop" onclick="closeProjectDrawer()" class="fixed inset-0 bg-slate-900/30 z-40 hidden"></div>
      <div
        id="project-drawer"
        class="fixed top-0 right-0 h-full w-full max-w-lg bg-white shadow-2xl z-50 transform translate-x-full transition-transform duration-300 flex flex-col"
      >
        <div class="h-14 px-5 border-b border-[#EBEEF5] flex items-center justify-between shrink-0">
          <h3 class="font-semibold text-[#303133] text-base">审计项目详情与任务进度</h3>
          <button type="button" onclick="closeProjectDrawer()" class="text-slate-400 hover:text-slate-600 text-xl">
            &times;
          </button>
        </div>
        <div id="drawer-content" class="flex-1 overflow-y-auto p-5 space-y-5"></div>
      </div>
    </>
  )
}

/** 弹窗 1：新建立项分配 */
export function NewProjectModal() {
  return (
    <ModalDialog id="modal-new-project" title="新建审计项目立项与分配" maxWidth="max-w-lg">
      <form onsubmit="submitNewProject(event)" class="p-5 space-y-3.5 text-xs">
        <div>
          <label class="block text-[#606266] mb-1">项目名称 *</label>
          <input
            id="np-name"
            required
            type="text"
            placeholder="如：智汇医疗 2026 年度财务报表审计"
            class="w-full h-9 px-3 rounded-md border border-[#DCDFE6] focus:outline-none focus:border-[#409EFF]"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">客户名称 *</label>
            <input
              id="np-client"
              required
              type="text"
              placeholder="如：智汇医疗科技股份有限公司"
              class="w-full h-9 px-3 rounded-md border border-[#DCDFE6] focus:outline-none focus:border-[#409EFF]"
            />
          </div>
          <div>
            <label class="block text-[#606266] mb-1">业务类型</label>
            <select id="np-type" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]">
              <option value="年报审计">年报审计</option>
              <option value="IPO专项">IPO专项</option>
              <option value="税务鉴证">税务鉴证</option>
              <option value="内控审计">内控审计</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">承办部门</label>
            <select id="np-dept" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
          </div>
          <div>
            <label class="block text-[#606266] mb-1">合同金额 (万元) *</label>
            <input id="np-contract" required type="number" step="0.5" min="1" value="68" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">分配项目经理</label>
            <select id="np-manager" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
          </div>
          <div>
            <label class="block text-[#606266] mb-1">初始分配工时(h)</label>
            <input id="np-hours" type="number" min="8" max="240" value="40" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
          <div>
            <label class="block text-[#606266] mb-1">计划交付日期</label>
            <input id="np-due" required type="date" value="2027-03-31" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
        </div>
        <ModalFooter modalId="modal-new-project" submitLabel="确认立项" />
      </form>
    </ModalDialog>
  )
}

/** 弹窗 2：Excel / CSV 批量导入 */
export function ImportProjectsModal() {
  return (
    <ModalDialog id="modal-import" title="Excel / CSV 项目台账批量导入">
      <div class="p-5 space-y-4 text-xs">
        <div class="border-2 border-dashed border-blue-200 bg-blue-50/40 rounded-lg p-6 text-center space-y-3">
          <p class="text-[#303133] font-medium">选择本地 .xlsx / .xls / .csv 审计项目台账文件</p>
          <p class="text-[#909399]">支持标准模板字段自动解析与后端 Zod 校验入库</p>
          <div class="flex items-center justify-center gap-2 pt-1">
            <a
              href="/api/v1/projects/import-template"
              class="h-8 px-3 rounded-md bg-white border border-[#DCDFE6] text-[#606266] inline-flex items-center hover:bg-slate-50"
            >
              下载导入模板
            </a>
            <label class="cursor-pointer h-8 px-4 rounded-md bg-[#409EFF] hover:bg-[#337ECC] text-white font-medium inline-flex items-center">
              <span>选择文件并导入</span>
              <input id="excel-import-input" type="file" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleExcelImportFile(event)" />
            </label>
          </div>
        </div>
      </div>
    </ModalDialog>
  )
}

/** 弹窗 3：人员项目负荷调配 */
export function ReassignWorkloadModal() {
  return (
    <ModalDialog id="modal-reassign" title="审计人员项目负荷调配">
      <form onsubmit="submitReassign(event)" class="p-5 space-y-3.5 text-xs">
        <input type="hidden" id="ra-from-id" />
        <div>
          <label class="block text-[#606266] mb-1">转出人员</label>
          <input id="ra-from-name" disabled class="w-full h-9 px-3 rounded-md bg-slate-100 border border-[#DCDFE6] text-[#606266]" />
        </div>
        <div>
          <label class="block text-[#606266] mb-1">选择转出项目</label>
          <select id="ra-project" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">转出工时 (小时)</label>
            <input id="ra-hours" type="number" min="8" max="160" value="32" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
          <div>
            <label class="block text-[#606266] mb-1">接收人员（按负荷低优先）</label>
            <select id="ra-to-id" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
          </div>
        </div>
        <ModalFooter modalId="modal-reassign" submitLabel="确认调配" />
      </form>
    </ModalDialog>
  )
}

/** 弹窗 4：登记回款 / 更新产值确认 */
export function FinanceRecordModal() {
  return (
    <ModalDialog id="modal-finance" title="登记回款 / 更新产值确认">
      <form onsubmit="submitFinanceUpdate(event)" class="p-5 space-y-3.5 text-xs">
        <input type="hidden" id="fin-proj-id" />
        <div>
          <label class="block text-[#606266] mb-1">项目名称</label>
          <input id="fin-proj-name" disabled class="w-full h-9 px-3 rounded-md bg-slate-100 border border-[#DCDFE6]" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">本次新增回款 (万元)</label>
            <input id="fin-add-collect" type="number" step="0.5" min="0" value="15" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
          <div>
            <label class="block text-[#606266] mb-1">更新完工百分比 (%)</label>
            <input id="fin-new-progress" type="number" min="0" max="100" value="85" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">发票号（可选）</label>
            <input id="fin-invoice" type="text" placeholder="如：INV-2026-028" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
          <div>
            <label class="block text-[#606266] mb-1">备注</label>
            <input id="fin-remark" type="text" placeholder="阶段进度款" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
        </div>
        <ModalFooter modalId="modal-finance" submitLabel="保存入账" submitClass="bg-emerald-600 hover:bg-emerald-700" />
      </form>
    </ModalDialog>
  )
}

/** 弹窗 5：底稿三级复核审批 */
export function PaperReviewModal() {
  return (
    <ModalDialog id="modal-review" title="底稿三级复核审批">
      <form onsubmit="submitPaperReview(event)" class="p-5 space-y-3.5 text-xs">
        <input type="hidden" id="rv-paper-id" />
        <div>
          <label class="block text-[#606266] mb-1">底稿文件名</label>
          <input id="rv-paper-name" disabled class="w-full h-9 px-3 rounded-md bg-slate-100 border border-[#DCDFE6]" />
        </div>
        <div>
          <label class="block text-[#606266] mb-1">复核流转结论</label>
          <select id="rv-status" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]">
            <option value="待复核">待复核</option>
            <option value="一级复核中">一级复核中</option>
            <option value="二级复核中">二级复核中</option>
            <option value="已通过">已通过</option>
            <option value="已退回">已退回</option>
          </select>
        </div>
        <div>
          <label class="block text-[#606266] mb-1">质控复核意见</label>
          <textarea id="rv-note" rows={3} placeholder="填写复核意见或整改要求..." class="w-full p-2.5 rounded-md border border-[#DCDFE6]"></textarea>
        </div>
        <ModalFooter modalId="modal-review" submitLabel="提交复核" />
      </form>
    </ModalDialog>
  )
}

/** 弹窗 6：新增/编辑业务账号（仅 admin） */
export function AdminUserModal() {
  return (
    <ModalDialog id="modal-user" title="新增业务角色账号" titleId="modal-user-title">
      <form onsubmit="submitUserForm(event)" class="p-5 space-y-3.5 text-xs">
        <input type="hidden" id="u-id" />
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">登录账号 *</label>
            <input id="u-username" required type="text" placeholder="如：chenmy" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
          <div>
            <label class="block text-[#606266] mb-1">显示姓名 *</label>
            <input id="u-name" required type="text" placeholder="如：陈明远" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">业务角色 *</label>
            <select id="u-role" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]">
              <option value="partner">管理合伙人</option>
              <option value="manager">项目经理</option>
              <option value="reviewer">质控复核人</option>
              <option value="assistant">审计助理</option>
            </select>
          </div>
          <div>
            <label id="u-password-label" class="block text-[#606266] mb-1">
              初始密码（至少8位）*
            </label>
            <input id="u-password" type="password" placeholder="至少 8 位密码" class="w-full h-9 px-3 rounded-md border border-[#DCDFE6]" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[#606266] mb-1">绑定审计人员（可选）</label>
            <select id="u-staff" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
          </div>
          <div>
            <label class="block text-[#606266] mb-1">所属部门（可选）</label>
            <select id="u-dept" class="w-full h-9 px-2.5 rounded-md border border-[#DCDFE6]"></select>
          </div>
        </div>
        <ModalFooter modalId="modal-user" submitLabel="保存账号" />
      </form>
    </ModalDialog>
  )
}

/** 聚合全部工作台抽屉与弹窗（按角色按需裁剪高权限浮层） */
export function WorkspaceOverlays({ isAdmin, canCreateOrEdit }: { isAdmin: boolean; canCreateOrEdit: boolean }) {
  return (
    <>
      <ProjectDetailDrawer />
      {canCreateOrEdit && (
        <>
          <NewProjectModal />
          <ImportProjectsModal />
          <ReassignWorkloadModal />
          <FinanceRecordModal />
        </>
      )}
      <PaperReviewModal />
      {isAdmin && <AdminUserModal />}
    </>
  )
}
