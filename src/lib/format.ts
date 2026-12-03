/** 业务日期与财务核算纯函数（北京时间 UTC+8） */

export function todayCN(): string {
  return new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10)
}

export function nowCN(): string {
  return new Date(Date.now() + 8 * 3600_000).toISOString().replace('T', ' ').slice(0, 19)
}

export function round1(n: number): number {
  return Math.round((n + Number.EPSILON) * 10) / 10
}

/** 按完工百分比确认产值（万元） */
export function calcConfirmedOutput(contractAmount: number, progress: number): number {
  const clamped = Math.max(0, Math.min(100, progress))
  return round1((contractAmount * clamped) / 100)
}

/** 计算应收账款账龄区间 */
export type AgingBucket = '30天内' | '31-90天' | '91-180天' | '180天以上'

export function classifyAgingBucket(days: number): AgingBucket {
  if (days <= 30) return '30天内'
  if (days <= 90) return '31-90天'
  if (days <= 180) return '91-180天'
  return '180天以上'
}

export function daysBetween(startIso: string, endIso: string): number {
  const s = Date.parse(startIso)
  const e = Date.parse(endIso)
  if (Number.isNaN(s) || Number.isNaN(e)) return 0
  return Math.max(0, Math.floor((e - s) / 86_400_000))
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
