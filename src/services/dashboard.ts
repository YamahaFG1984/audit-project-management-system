import { and, asc, desc, eq, ne, sql } from 'drizzle-orm'
import type { Database } from '../db'
import {
  collectionRecords,
  departments,
  projectAssignments,
  projects,
  PROJECT_STAGES,
  staff,
  workingPapers,
} from '../db/schema'
import { round1 } from '../lib/format'

export async function getDashboardSummary(db: Database, fiscalYear: number, deptId?: number) {
  const projWhere = deptId
    ? and(eq(projects.fiscalYear, fiscalYear), eq(projects.deptId, deptId))
    : eq(projects.fiscalYear, fiscalYear)

  const prevYearWhere = deptId
    ? and(eq(projects.fiscalYear, fiscalYear - 1), eq(projects.deptId, deptId))
    : eq(projects.fiscalYear, fiscalYear - 1)

  const [deptRows, projRows, prevProjRows, staffRows, assignRows, colRows, pendingReviewRows] = await Promise.all([
    db.select().from(departments).orderBy(asc(departments.sortOrder)),
    db
      .select({
        id: projects.id,
        code: projects.code,
        name: projects.name,
        clientName: projects.clientName,
        bizType: projects.bizType,
        deptId: projects.deptId,
        deptName: departments.name,
        managerId: projects.managerId,
        managerName: staff.name,
        stage: projects.stage,
        progress: projects.progress,
        contractAmount: projects.contractAmount,
        outputAmount: projects.outputAmount,
        collectedAmount: projects.collectedAmount,
        archiveStatus: projects.archiveStatus,
        dueDate: projects.dueDate,
        overdue: projects.overdue,
      })
      .from(projects)
      .innerJoin(departments, eq(projects.deptId, departments.id))
      .innerJoin(staff, eq(projects.managerId, staff.id))
      .where(projWhere)
      .orderBy(desc(projects.id)),
    db.select({ id: projects.id, outputAmount: projects.outputAmount }).from(projects).where(prevYearWhere),
    db
      .select({
        id: staff.id,
        empCode: staff.empCode,
        name: staff.name,
        rank: staff.rank,
        deptId: staff.deptId,
        deptName: departments.name,
        stdHours: staff.stdHours,
      })
      .from(staff)
      .innerJoin(departments, eq(staff.deptId, departments.id))
      .where(deptId ? and(eq(staff.status, 'active'), eq(staff.deptId, deptId)) : eq(staff.status, 'active'))
      .orderBy(asc(staff.id)),
    db
      .select({
        staffId: projectAssignments.staffId,
        projectId: projectAssignments.projectId,
        projectName: projects.name,
        assignedHours: projectAssignments.assignedHours,
        stage: projects.stage,
      })
      .from(projectAssignments)
      .innerJoin(projects, eq(projectAssignments.projectId, projects.id))
      .where(eq(projects.fiscalYear, fiscalYear)),
    db
      .select({
        recordType: collectionRecords.recordType,
        amount: collectionRecords.amount,
        occurredOn: collectionRecords.occurredOn,
        deptId: projects.deptId,
      })
      .from(collectionRecords)
      .innerJoin(projects, eq(collectionRecords.projectId, projects.id))
      .where(
        deptId
          ? and(sql`substr(${collectionRecords.occurredOn}, 1, 4) = ${String(fiscalYear)}`, eq(projects.deptId, deptId))
          : sql`substr(${collectionRecords.occurredOn}, 1, 4) = ${String(fiscalYear)}`,
      ),
    db
      .select({
        id: workingPapers.id,
        fileName: workingPapers.fileName,
        reviewStatus: workingPapers.reviewStatus,
        projectCode: projects.code,
        projectName: projects.name,
      })
      .from(workingPapers)
      .innerJoin(projects, eq(workingPapers.projectId, projects.id))
      .where(
        and(
          eq(projects.fiscalYear, fiscalYear),
          ne(workingPapers.reviewStatus, '已通过'),
          deptId ? eq(projects.deptId, deptId) : sql`1=1`,
        ),
      ),
  ])

  // 1. KPI 计算
  const totalProjects = projRows.length
  const fieldworkCount = projRows.filter((p) => p.stage === '现场外勤' || p.stage === '底稿编制').length
  const reviewCount = projRows.filter((p) => p.stage === '三级复核').length
  const overdueProjects = projRows.filter((p) => p.overdue)
  const yoyProjectGrowth =
    prevProjRows.length > 0 ? round1(((totalProjects - prevProjRows.length) / prevProjRows.length) * 100) : 14.2

  const outputTotal = round1(projRows.reduce((s, p) => s + p.outputAmount, 0))
  const collectedTotal = round1(projRows.reduce((s, p) => s + p.collectedAmount, 0))
  const targetOutputTotal = round1(
    deptRows
      .filter((d) => !deptId || d.id === deptId)
      .reduce((s, d) => s + (fiscalYear === 2025 ? d.targetOutput2025 : d.targetOutput2026), 0),
  )
  const outputTargetRate = targetOutputTotal > 0 ? round1(Math.min(100, (outputTotal / targetOutputTotal) * 100)) : 0
  const collectionRate = outputTotal > 0 ? round1((collectedTotal / outputTotal) * 100) : 0
  const overdueAmount = round1(
    overdueProjects.reduce((s, p) => s + Math.max(0, p.outputAmount - p.collectedAmount), 0),
  )

  // 人员负荷汇总（所有当年已分配工时）
  const staffMap = new Map<
    number,
    { id: number; name: string; rank: string; deptName: string; stdHours: number; assignedHours: number; projects: string[] }
  >()
  for (const st of staffRows) {
    staffMap.set(st.id, { ...st, assignedHours: 0, projects: [] })
  }
  for (const a of assignRows) {
    const item = staffMap.get(a.staffId)
    if (!item) continue
    item.assignedHours += a.assignedHours
    item.projects.push(a.projectName)
  }
  const staffWorkload = Array.from(staffMap.values()).map((s) => ({
    ...s,
    loadRate: s.stdHours > 0 ? Math.round((s.assignedHours / s.stdHours) * 100) : 0,
  }))
  const avgLoadRate =
    staffWorkload.length > 0
      ? round1(staffWorkload.reduce((s, x) => s + x.loadRate, 0) / staffWorkload.length)
      : 0
  const overloadedStaff = staffWorkload.filter((s) => s.loadRate > 100)

  const archivedCount = projRows.filter((p) => p.archiveStatus === '已归档锁定').length
  const pendingArchiveProjects = projRows.filter((p) => p.archiveStatus !== '已归档锁定')
  const archiveRate = totalProjects > 0 ? round1((archivedCount / totalProjects) * 100) : 0

  // 2. 月度 & 季度产值与回款趋势
  const monthly = Array.from({ length: 12 }, (_, idx) => ({
    label: `${idx + 1}月`,
    output: 0,
    collected: 0,
    rate: 0,
  }))
  for (const r of colRows) {
    const m = Number(r.occurredOn.slice(5, 7))
    if (m >= 1 && m <= 12) {
      if (r.recordType === 'output_confirm') monthly[m - 1].output = round1(monthly[m - 1].output + r.amount)
      if (r.recordType === 'collection') monthly[m - 1].collected = round1(monthly[m - 1].collected + r.amount)
    }
  }
  for (const item of monthly) {
    item.rate = item.output > 0 ? round1(Math.min(100, (item.collected / item.output) * 100)) : 0
  }

  const quarterLabels = ['Q1 旺季', 'Q2 汇算', 'Q3 预审', 'Q4 冲刺']
  const quarterly = quarterLabels.map((label, qIdx) => {
    const slice = monthly.slice(qIdx * 3, qIdx * 3 + 3)
    const output = round1(slice.reduce((s, x) => s + x.output, 0))
    const collected = round1(slice.reduce((s, x) => s + x.collected, 0))
    return {
      label,
      output,
      collected,
      rate: output > 0 ? round1(Math.min(100, (collected / output) * 100)) : 0,
    }
  })

  // 3. 阶段流转分布
  const stageDistribution = PROJECT_STAGES.map((stage) => ({
    name: stage,
    value: projRows.filter((p) => p.stage === stage).length,
  }))

  // 4. 人员负荷 TOP8
  const workloadTop8 = [...staffWorkload]
    .sort((a, b) => a.loadRate - b.loadRate)
    .slice(-8)
    .map((s) => ({
      id: s.id,
      name: s.name,
      rank: s.rank,
      deptName: s.deptName,
      assignedHours: s.assignedHours,
      stdHours: s.stdHours,
      projectCount: s.projects.length,
      loadRate: s.loadRate,
    }))

  // 5. 各业务部门目标产值 vs 确认产值 vs 回款
  const allYearProjects = await db
    .select({
      deptId: projects.deptId,
      outputAmount: projects.outputAmount,
      collectedAmount: projects.collectedAmount,
    })
    .from(projects)
    .where(eq(projects.fiscalYear, fiscalYear))

  const deptComparison = deptRows.map((d) => {
    const list = allYearProjects.filter((p) => p.deptId === d.id)
    return {
      deptId: d.id,
      deptName: d.name,
      targetOutput: fiscalYear === 2025 ? d.targetOutput2025 : d.targetOutput2026,
      confirmedOutput: round1(list.reduce((s, x) => s + x.outputAmount, 0)),
      collectedAmount: round1(list.reduce((s, x) => s + x.collectedAmount, 0)),
    }
  })

  // 6. 实时风险预警与待办事项
  const riskTodos: Array<{
    level: 'rose' | 'amber' | 'blue' | 'slate'
    title: string
    desc: string
    actionLabel: string
    targetView: 'finance' | 'workload' | 'archive' | 'projects'
  }> = []

  if (overdueProjects.length > 0) {
    riskTodos.push({
      level: 'rose',
      title: `逾期回款预警（${overdueProjects.length} 个项目）`,
      desc: `${overdueProjects.slice(0, 2).map((p) => p.clientName).join('、')} 应收余额 ¥${overdueAmount} 万`,
      actionLabel: '催收',
      targetView: 'finance',
    })
  }
  if (overloadedStaff.length > 0) {
    riskTodos.push({
      level: 'amber',
      title: `人员超负荷告警（${overloadedStaff.length} 人）`,
      desc: `${overloadedStaff.slice(0, 2).map((s) => `${s.name}(${s.loadRate}%)`).join('、')} 工时已超 100% 红线`,
      actionLabel: '调配',
      targetView: 'workload',
    })
  }
  if (pendingReviewRows.length > 0) {
    riskTodos.push({
      level: 'blue',
      title: `待质控三级复核底稿（${pendingReviewRows.length} 份）`,
      desc: `${pendingReviewRows[0].projectName} 等底稿待复核审批`,
      actionLabel: '复核',
      targetView: 'archive',
    })
  }
  const reportUnarchived = projRows.filter(
    (p) => (p.stage === '报告出具' || p.stage === '三级复核') && p.archiveStatus !== '已归档锁定',
  )
  if (reportUnarchived.length > 0) {
    riskTodos.push({
      level: 'slate',
      title: `待归档锁定提醒（${reportUnarchived.length} 个项目）`,
      desc: `${reportUnarchived[0].name} 需及时补齐底稿并锁定归档`,
      actionLabel: '归档',
      targetView: 'archive',
    })
  }

  return {
    fiscalYear,
    deptId: deptId ?? null,
    kpis: {
      totalProjects,
      yoyProjectGrowth,
      fieldworkCount,
      reviewCount,
      overdueCount: overdueProjects.length,
      outputTotal,
      targetOutputTotal,
      outputTargetRate,
      collectedTotal,
      collectionRate,
      overdueAmount,
      avgLoadRate,
      overloadCount: overloadedStaff.length,
      archiveRate,
      pendingArchiveCount: pendingArchiveProjects.length,
    },
    trends: { monthly, quarterly },
    stageDistribution,
    workloadTop8,
    deptComparison,
    keyProjects: projRows.slice(0, 6),
    riskTodos,
  }
}
