import type { Child } from 'hono/jsx'

/** 侧边栏导航项原语 */
export function NavItem({
  id,
  view,
  label,
  iconPath,
  active = false,
}: {
  id: string
  view: string
  label: string
  iconPath: string
  active?: boolean
}) {
  return (
    <button
      type="button"
      onclick={`switchView('${view}')`}
      id={id}
      class={`nav-item ${active ? 'active ' : ''}w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors`}
    >
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d={iconPath} />
      </svg>
      <span class="sidebar-text whitespace-nowrap">{label}</span>
    </button>
  )
}

/** 通用摘要指标卡片 */
export function StatCard({
  label,
  valueId,
  defaultValue = '--',
  valueClass = 'text-[#303133]',
}: {
  label: string
  valueId: string
  defaultValue?: string
  valueClass?: string
}) {
  return (
    <div class="el-card p-4">
      <div class="text-xs text-[#909399]">{label}</div>
      <div id={valueId} class={`text-2xl font-bold mt-1 ${valueClass}`}>
        {defaultValue}
      </div>
    </div>
  )
}

/** 通用模态框容器（统一遮罩、标题栏与关闭按钮） */
export function ModalDialog({
  id,
  title,
  titleId,
  maxWidth = 'max-w-md',
  children,
}: {
  id: string
  title: string
  titleId?: string
  maxWidth?: 'max-w-md' | 'max-w-lg'
  children: Child
}) {
  return (
    <div id={id} class="fixed inset-0 bg-slate-900/40 z-50 hidden items-center justify-center p-4">
      <div class={`bg-white rounded-lg shadow-xl w-full ${maxWidth} overflow-hidden`}>
        <div class="px-5 py-3.5 border-b border-[#EBEEF5] flex items-center justify-between">
          <h3 id={titleId} class="font-semibold text-[#303133]">
            {title}
          </h3>
          <button
            type="button"
            onclick={`closeModal('${id}')`}
            class="text-slate-400 hover:text-slate-600 text-xl"
          >
            &times;
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** 通用模态框底部操作栏 */
export function ModalFooter({
  modalId,
  submitLabel,
  submitClass = 'bg-[#409EFF] hover:bg-[#337ECC]',
}: {
  modalId: string
  submitLabel: string
  submitClass?: string
}) {
  return (
    <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
      <button
        type="button"
        onclick={`closeModal('${modalId}')`}
        class="h-8 px-4 rounded-md border border-[#DCDFE6] text-[#606266]"
      >
        取消
      </button>
      <button type="submit" class={`h-8 px-4 rounded-md text-white font-medium ${submitClass}`}>
        {submitLabel}
      </button>
    </div>
  )
}
