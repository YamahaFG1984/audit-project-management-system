import { and, desc, eq } from 'drizzle-orm'
import type { Database } from '../db'
import { collectionRecords, departments, projects, staff } from '../db/schema'
import {
  calcConfirmedOutput,
  classifyAgingBucket,
  daysBetween,
  round1,
  todayCN,
  type AgingBucket,
} from '../lib/format'

export async function getFinanceOverview(db: Database, fiscalYear: number, deptId?: number) {
  const where = deptId
    ? and(eq(projects.fiscalYear, fiscalYear), eq(projects.deptId, deptId))
    : eq(projects.fiscalYear, fiscalYear)

  const [projRows, recordRows] = await Promise.all([
    db
      .select({
        id: projects.id,
        code: projects.code,
        name: projects.name,
        clientName: projects.clientName,
        deptName: departments.name,
        managerName: staff.name,
        stage: projects.stage,
        progress: projects.progress,
        contractAmount: projects.contractAmount,
        outputAmount: projects.outputAmount,
        collectedAmount: projects.collectedAmount,
        startDate: projects.startDate,
        dueDate: projects.dueDate,
        overdue: projects.overdue,
      })
      .from(projects)
      .innerJoin(departments, eq(projects.deptId, departments.id))
      .innerJoin(staff, eq(projects.managerId, staff.id))
      .where(where)
      .orderBy(desc(projects.id)),
    db
      .select({
        projectId: collectionRecords.projectId,
        occurredOn: collectionRecords.occurredOn,
        recordType: collectionRecords.recordType,
      })
      .from(collectionRecords),
  ])

  const today = todayCN()
  const agingMap: Record<AgingBucket, number> = {
    '30天内': 0,
    '31-90天': 0,
    '91-180天': 0,
    '180天以上': 0,
  }

  const items = projRows.map((p) => {
    const arBalance = round1(Math.max(0, p.outputAmount - p.collectedAmount))
    if (arBalance > 0) {
      const projRecs = recordRows.filter((r) => r.projectId === p.id && r.recordType === 'output_confirm')
      const baseDate = projRecs.length
        ? projRecs.map((r) => r.occurredOn).sort()[0] // 最早未结清确认日
        : p.startDate
      const ageDays = daysBetween(baseDate, today)
      const bucket = classifyAgingBucket(ageDays)
      agingMap[bucket] = round1(agingMap[bucket] + arBalance)
    }

    const status =
      p.collectedAmount >= p.contractAmount
        ? '已结清'
        : p.overdue
          ? '逾期预警'
          : '回款中'

    return {
      ...p,
      arBalance,
      collectionRate: p.contractAmount > 0 ? Math.round((p.collectedAmount / p.contractAmount) * 100) : 0,
      status,
    }
  })

  const contractSum = round1(items.reduce((s, x) => s + x.contractAmount, 0))
  const outputSum = round1(items.reduce((s, x) => s + x.outputAmount, 0))
  const collectedSum = round1(items.reduce((s, x) => s + x.collectedAmount, 0))
  const arSum = round1(items.reduce((s, x) => s + x.arBalance, 0))

  return {
    summary: { contractSum, outputSum, collectedSum, arSum },
    aging: (Object.keys(agingMap) as AgingBucket[]).map((label) => ({ label, amount: agingMap[label] })),
    projects: items,
  }
}

export async function recordFinanceUpdate(
  db: Database,
  projectId: number,
  input: { addCollected: number; newProgress: number; invoiceNo?: string; remark?: string; occurredOn?: string },
  actorName: string,
) {
  const proj = await db.query.projects.findFirst({ where: eq(projects.id, projectId) })
  if (!proj) return null

  const occurredOn = input.occurredOn || todayCN()
  const nextProgress = Math.max(0, Math.min(100, Math.round(input.newProgress)))
  const nextOutput = calcConfirmedOutput(proj.contractAmount, nextProgress)
  const outputDelta = round1(nextOutput - proj.outputAmount)
  const nextCollected = round1(proj.collectedAmount + Math.max(0, input.addCollected))
  const nextOverdue = nextCollected >= nextOutput ? false : proj.overdue

  await db
    .update(projects)
    .set({
      progress: nextProgress,
      outputAmount: nextOutput,
      collectedAmount: nextCollected,
      overdue: nextOverdue,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId))

  if (input.addCollected > 0) {
    await db.insert(collectionRecords).values({
      projectId,
      recordType: 'collection',
      amount: round1(input.addCollected),
      occurredOn,
      invoiceNo: input.invoiceNo?.trim() ?? '',
      remark: input.remark?.trim() || '回款登记入账',
      createdBy: actorName,
    })
  }

  if (outputDelta > 0) {
    await db.insert(collectionRecords).values({
      projectId,
      recordType: 'output_confirm',
      amount: outputDelta,
      occurredOn,
      progressSnapshot: nextProgress,
      remark: `完工进度更新至 ${nextProgress}% 确认产值`,
      createdBy: actorName,
    })
  }

  return {
    projectCode: proj.code,
    projectName: proj.name,
    progress: nextProgress,
    outputAmount: nextOutput,
    collectedAmount: nextCollected,
  }
}
