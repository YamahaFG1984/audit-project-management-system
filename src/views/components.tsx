import type { Child } from 'hono/jsx'

/** 侧边栏导航项（daisyUI menu item） */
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
    <li>
      <button
        type="button"
        onclick={`switchView('${view}')`}
        id={id}
        class={`nav-item ${active ? 'active ' : ''}flex items-center gap-3 py-2.5 px-3 rounded-lg font-medium`}
      >
        <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d={iconPath} />
        </svg>
        <span class="sidebar-text whitespace-nowrap">{label}</span>
      </button>
    </li>
  )
}

/** 通用摘要指标卡片（daisyUI card） */
export function StatCard({
  label,
  valueId,
  defaultValue = '--',
  valueClass = 'text-base-content',
}: {
  label: string
  valueId: string
  defaultValue?: string
  valueClass?: string
}) {
  return (
    <div class="card bg-base-100 border border-base-300 shadow-xs">
      <div class="card-body p-4 gap-1">
        <div class="text-xs text-base-content/60">{label}</div>
        <div id={valueId} class={`text-2xl font-bold ${valueClass}`}>
          {defaultValue}
        </div>
      </div>
    </div>
  )
}

/** 通用模态框容器（daisyUI 5 modal + modal-box + modal-backdrop） */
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
    <div id={id} class="modal" role="dialog">
      <div class={`modal-box p-0 w-full ${maxWidth} overflow-hidden border border-base-300 shadow-2xl`}>
        <div class="px-5 py-3.5 border-b border-base-200 bg-base-100 flex items-center justify-between">
          <h3 id={titleId} class="font-semibold text-base text-base-content">
            {title}
          </h3>
          <button
            type="button"
            onclick={`closeModal('${id}')`}
            class="btn btn-ghost btn-xs btn-circle text-base-content/60"
            aria-label="关闭"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
      <div class="modal-backdrop bg-neutral/40" onclick={`closeModal('${id}')`}></div>
    </div>
  )
}

/** 通用模态框底部操作栏（daisyUI btn） */
export function ModalFooter({
  modalId,
  submitLabel,
  submitClass = 'btn-primary',
}: {
  modalId: string
  submitLabel: string
  submitClass?: string
}) {
  return (
    <div class="pt-3 flex justify-end gap-2 border-t border-base-200">
      <button type="button" onclick={`closeModal('${modalId}')`} class="btn btn-ghost btn-sm border border-base-300">
        取消
      </button>
      <button type="submit" class={`btn btn-sm ${submitClass}`}>
        {submitLabel}
      </button>
    </div>
  )
}
