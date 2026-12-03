import { describe, expect, it } from 'vitest'
import {
  adminPasswordFingerprint,
  hashPassword,
  verifyEnvAdmin,
  verifyPassword,
} from '../src/lib/auth'
import { buildCsv, escapeCsvCell } from '../src/lib/csv'
import { calcConfirmedOutput, classifyAgingBucket, daysBetween } from '../src/lib/format'
import { hasFolderPerm, safeNext } from '../src/lib/session'

describe('认证与密码安全', () => {
  it('PBKDF2 密码哈希与校验（含防错检验）', async () => {
    const hash = await hashPassword('AuditPro!2026')
    expect(hash.startsWith('pbkdf2$100000$')).toBe(true)
    expect(await verifyPassword('AuditPro!2026', hash)).toBe(true)
    expect(await verifyPassword('WrongPass!2026', hash)).toBe(false)
    expect(await verifyPassword('AuditPro!2026', 'invalid-format')).toBe(false)
  })

  it('环境变量管理员校验与密码指纹变更失效', async () => {
    expect(await verifyEnvAdmin('admin', 'Secret!2026', 'admin', 'Secret!2026')).toBe(true)
    expect(await verifyEnvAdmin('admin', 'wrong', 'admin', 'Secret!2026')).toBe(false)
    expect(await verifyEnvAdmin('other', 'Secret!2026', 'admin', 'Secret!2026')).toBe(false)
    expect(await verifyEnvAdmin('admin', 'Secret!2026', undefined, undefined)).toBe(false)

    const fp1 = await adminPasswordFingerprint('Secret!2026', 'jwt-secret')
    const fp2 = await adminPasswordFingerprint('NewSecret!2026', 'jwt-secret')
    expect(fp1).not.toBe(fp2)
    expect(fp1.length).toBe(16)
  })

  it('防开放重定向校验', () => {
    expect(safeNext('/')).toBe('/')
    expect(safeNext('/api/docs')).toBe('/api/docs')
    expect(safeNext('//evil.example.com')).toBe('/')
    expect(safeNext('https://evil.example.com')).toBe('/')
    expect(safeNext('/login')).toBe('/')
  })
})

describe('财务产值核算与账龄计算', () => {
  it('按完工百分比核算确认产值', () => {
    expect(calcConfirmedOutput(185, 82)).toBe(151.7)
    expect(calcConfirmedOutput(420, 55)).toBe(231)
    expect(calcConfirmedOutput(100, 120)).toBe(100)
    expect(calcConfirmedOutput(100, -10)).toBe(0)
  })

  it('应收账款账龄四区间分类', () => {
    expect(classifyAgingBucket(0)).toBe('30天内')
    expect(classifyAgingBucket(30)).toBe('30天内')
    expect(classifyAgingBucket(31)).toBe('31-90天')
    expect(classifyAgingBucket(90)).toBe('31-90天')
    expect(classifyAgingBucket(120)).toBe('91-180天')
    expect(classifyAgingBucket(200)).toBe('180天以上')
    expect(daysBetween('2026-10-01', '2026-10-31')).toBe(30)
  })
})

describe('CSV 导出与公式注入防护', () => {
  it('转义双引号并对 = + - @ 前缀防公式注入', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"')
    expect(escapeCsvCell('+1+1')).toBe('"\'+1+1"')
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"')
    expect(escapeCsvCell('星河智能制造')).toBe('"星河智能制造"')

    const csv = buildCsv(['名称', '公式'], [['项目A', '=1+1']])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"\'=1+1"')
  })
})

describe('附件 RBAC 权限矩阵判定', () => {
  const assistantPerm = {
    canView: true,
    canPreview: true,
    canDownload: false,
    canUpload: true,
    canLock: false,
  }

  it('超级管理员恒有最高权限，业务角色严格遵循矩阵', () => {
    expect(hasFolderPerm('admin', undefined, 'canDownload')).toBe(true)
    expect(hasFolderPerm('admin', assistantPerm, 'canLock')).toBe(true)

    expect(hasFolderPerm('assistant', assistantPerm, 'canPreview')).toBe(true)
    expect(hasFolderPerm('assistant', assistantPerm, 'canUpload')).toBe(true)
    expect(hasFolderPerm('assistant', assistantPerm, 'canDownload')).toBe(false)
    expect(hasFolderPerm('assistant', assistantPerm, 'canLock')).toBe(false)
    expect(hasFolderPerm('assistant', undefined, 'canView')).toBe(false)
  })
})
