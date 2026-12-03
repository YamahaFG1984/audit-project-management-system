import { and, asc, desc, eq, like, or, sql } from 'drizzle-orm'
import type { Database } from '../db'
import {
  archiveFolders,
  auditLogs,
  collectionRecords,
  departments,
  folderPermissions,
  projectAssignments,
  projects,
  projectTasks,
  staff,
  type ArchiveStatus,
  type BizType,
  type ProjectStage,
} from '../db/schema'
import { calcConfirmedOutput, todayCN } from '../lib/format'

const DEFAULT_FOLDERS = [
  { code: '01', name: '01 业务承接与立项' },
  { code: '02', name: '02 审计计划与风险评估' },
  { code: '03', name: '03 实质性测试底稿' },
  { code: '04', name: '04 三级复核意见单' },
  { code: '05', name: '05 审计报告定稿与归档包' },
] as const

const DEFAULT_PERMS = [
  { roleKey: 'partner', roleLabel: '管理合伙人', canView: true, canPreview: true, canDownload: true, canUpload: true, canLock: true },
  { roleKey: 'manager', roleLabel: '项目经理', canView: true, canPreview: true, canDownload: true, canUpload: true, canLock: false },
  { roleKey: 'reviewer', roleLabel: '质控复核人', canView: true, canPreview: true, canDownload: false, canUpload: false, canLock: true },
  { roleKey: 'assistant', roleLabel: '审计助理', canView: true, canPreview: true, canDownload: false, canUpload: true, canLock: false },
  { roleKey: 'external', roleLabel: '非项目组人员', canView: false, canPreview: false, canDownload: false, canUpload: false, canLock: false },
] as const

const DEFAULT_TASKS: Array<{ stage: ProjectStage; title: string; weight: number }> = [
  { stage: '立项分配', title: '业务承接风险评估与约定书签署', weight: 10 },
  { stage: '现场外勤', title: '现场外勤与核心科目函证监盘', weight: 30 },
  { stage: '底稿编制', title: '实质性测试底稿编制与试算平衡', weight: 25 },
  { stage: '三级复核', title: '项目经理及质控部三级复核', weight: 15 },
  { stage: '报告出具', title: '审计报告征求意见与正式签发', weight: 12 },
  { stage: '归档结项', title: '底稿完整性检查与归档防篡改锁定', weight: 8 },
]

export type ProjectFilter = {
  keyword?: string
  bizType?: BizType
  stage?: ProjectStage
  archiveStatus?: ArchiveStatus
  fiscalYear?: number
  deptId?: number
}

export async function listProjects(db: Database, filter: ProjectFilter = {}) {
  const conds = []
  if (filter.fiscalYear) conds.push(eq(projects.fiscalYear, filter.fiscalYear))
  if (filter.deptId) conds.push(eq(projects.deptId, filter.deptId))
  if (filter.bizType) conds.push(eq(projects.bizType, filter.bizType))
  if (filter.stage) conds.push(eq(projects.stage, filter.stage))
  if (filter.archiveStatus) conds.push(eq(projects.archiveStatus, filter.archiveStatus))
  if (filter.keyword && filter.keyword.trim()) {
    const q = `%${filter.keyword.trim()}%`
    conds.push(or(like(projects.name, q), like(projects.code, q), like(projects.clientName, q)))
  }

  return db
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
      fiscalYear: projects.fiscalYear,
      stage: projects.stage,
      progress: projects.progress,
      contractAmount: projects.contractAmount,
      outputAmount: projects.outputAmount,
      collectedAmount: projects.collectedAmount,
      archiveStatus: projects.archiveStatus,
      startDate: projects.startDate,
      dueDate: projects.dueDate,
      overdue: projects.overdue,
    })
    .from(projects)
    .innerJoin(departments, eq(projects.deptId, departments.id))
    .innerJoin(staff, eq(projects.managerId, staff.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(projects.id))
}

export async function getProjectDetail(db: Database, projectId: number) {
  const [proj] = await db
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
      fiscalYear: projects.fiscalYear,
      stage: projects.stage,
      progress: projects.progress,
      contractAmount: projects.contractAmount,
      outputAmount: projects.outputAmount,
      collectedAmount: projects.collectedAmount,
      archiveStatus: projects.archiveStatus,
      startDate: projects.startDate,
      dueDate: projects.dueDate,
      overdue: projects.overdue,
    })
    .from(projects)
    .innerJoin(departments, eq(projects.deptId, departments.id))
    .innerJoin(staff, eq(projects.managerId, staff.id))
    .where(eq(projects.id, projectId))

  if (!proj) return null

  const [tasks, members, records, logs] = await Promise.all([
    db
      .select({
        id: projectTasks.id,
        stage: projectTasks.stage,
        title: projectTasks.title,
        assigneeId: projectTasks.assigneeId,
        assigneeName: staff.name,
        status: projectTasks.status,
        weight: projectTasks.weight,
        dueDate: projectTasks.dueDate,
        completedAt: projectTasks.completedAt,
      })
      .from(projectTasks)
      .leftJoin(staff, eq(projectTasks.assigneeId, staff.id))
      .where(eq(projectTasks.projectId, projectId))
      .orderBy(asc(projectTasks.sortOrder), asc(projectTasks.id)),
    db
      .select({
        id: projectAssignments.id,
        staffId: staff.id,
        staffName: staff.name,
        rank: staff.rank,
        projectRole: projectAssignments.projectRole,
        assignedHours: projectAssignments.assignedHours,
      })
      .from(projectAssignments)
      .innerJoin(staff, eq(projectAssignments.staffId, staff.id))
      .where(eq(projectAssignments.projectId, projectId)),
    db
      .select()
      .from(collectionRecords)
      .where(eq(collectionRecords.projectId, projectId))
      .orderBy(desc(collectionRecords.occurredOn), desc(collectionRecords.id)),
    db
      .select()
      .from(auditLogs)
      .where(or(eq(auditLogs.entityId, proj.code), eq(auditLogs.entityId, String(projectId))))
      .orderBy(desc(auditLogs.id))
      .limit(10),
  ])

  return { project: proj, tasks, members, records, logs }
}

export type CreateProjectInput = {
  code?: string
  name: string
  clientName: string
  bizType: BizType
  deptId: number
  managerId: number
  fiscalYear?: number
  stage?: ProjectStage
  progress?: number
  contractAmount: number
  collectedAmount?: number
  dueDate: string
  initialHours?: number
}

async function generateProjectCode(db: Database, year: number): Promise<string> {
  const [row] = await db
    .select({ maxId: sql<number>`coalesce(max(${projects.id}), 0)` })
    .from(projects)
  const seq = String((row?.maxId ?? 0) + 1).padStart(3, '0')
  return `AUD-${year}-${seq}`
}

export async function createProject(db: Database, input: CreateProjectInput, actorName: string) {
  const year = input.fiscalYear ?? 2026
  const code = input.code?.trim() || (await generateProjectCode(db, year))
  const progress = input.progress ?? 10
  const stage: ProjectStage = input.stage ?? '立项分配'
  const outputAmount = calcConfirmedOutput(input.contractAmount, progress)
  const collectedAmount = input.collectedAmount ?? 0
  const startDate = todayCN()

  const [created] = await db
    .insert(projects)
    .values({
      code,
      name: input.name.trim(),
      clientName: input.clientName.trim(),
      bizType: input.bizType,
      deptId: input.deptId,
      managerId: input.managerId,
      fiscalYear: year,
      stage,
      progress,
      contractAmount: input.contractAmount,
      outputAmount,
      collectedAmount,
      archiveStatus: stage === '归档结项' ? '已归档锁定' : '编制中',
      startDate,
      dueDate: input.dueDate,
      overdue: false,
    })
    .returning()

  // 初始化标准 6 步任务里程碑、经理工时分配、产值确认记录、5 级底稿目录与默认权限矩阵
  const taskRows = DEFAULT_TASKS.map((t, idx) => ({
    projectId: created.id,
    stage: t.stage,
    title: t.title,
    assigneeId: input.managerId,
    status: (idx === 0 ? 'done' : idx === 1 ? 'doing' : 'todo') as 'todo' | 'doing' | 'done',
    weight: t.weight,
    dueDate: input.dueDate,
    completedAt: idx === 0 ? startDate : '',
    sortOrder: idx + 1,
  }))

  const folderRows = DEFAULT_FOLDERS.map((f) => ({
    projectId: created.id,
    folderCode: f.code,
    name: f.name,
    locked: f.code === '01',
    lockedBy: f.code === '01' ? actorName : '',
    lockedAt: f.code === '01' ? startDate : '',
  }))

  await db.insert(projectTasks).values(taskRows)
  await db.insert(projectAssignments).values({
    projectId: created.id,
    staffId: input.managerId,
    projectRole: '项目经理',
    assignedHours: input.initialHours ?? 40,
  })
  if (outputAmount > 0) {
    await db.insert(collectionRecords).values({
      projectId: created.id,
      recordType: 'output_confirm',
      amount: outputAmount,
      occurredOn: startDate,
      progressSnapshot: progress,
      remark: '立项启动阶段产值确认',
      createdBy: actorName,
    })
  }
  if (collectedAmount > 0) {
    await db.insert(collectionRecords).values({
      projectId: created.id,
      recordType: 'collection',
      amount: collectedAmount,
      occurredOn: startDate,
      remark: '立项首期预付款',
      createdBy: actorName,
    })
  }
  await db.insert(archiveFolders).values(folderRows)
  // Cloudflare D1 单条 SQL 绑定参数上限为 100，按目录分批写入（每批 5 行）
  const permBatches = DEFAULT_FOLDERS.map((f) =>
    db.insert(folderPermissions).values(
      DEFAULT_PERMS.map((p) => ({
        projectId: created.id,
        folderCode: f.code,
        roleKey: p.roleKey,
        roleLabel: p.roleLabel,
        canView: p.canView,
        canPreview: p.canPreview,
        canDownload: p.canDownload,
        canUpload: p.canUpload,
        canLock: p.canLock,
      })),
    ),
  )
  await db.batch(permBatches as [(typeof permBatches)[number], ...(typeof permBatches)[number][]])

  return created
}

export async function updateProject(
  db: Database,
  projectId: number,
  patch: {
    stage?: ProjectStage
    progress?: number
    archiveStatus?: ArchiveStatus
    dueDate?: string
    overdue?: boolean
  },
) {
  const existing = await db.query.projects.findFirst({ where: eq(projects.id, projectId) })
  if (!existing) return null

  const nextProgress = patch.progress !== undefined ? Math.max(0, Math.min(100, patch.progress)) : existing.progress
  const nextOutput = calcConfirmedOutput(existing.contractAmount, nextProgress)

  const [updated] = await db
    .update(projects)
    .set({
      stage: patch.stage ?? existing.stage,
      progress: nextProgress,
      outputAmount: nextOutput,
      archiveStatus: patch.archiveStatus ?? existing.archiveStatus,
      dueDate: patch.dueDate ?? existing.dueDate,
      overdue: patch.overdue !== undefined ? patch.overdue : existing.overdue,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId))
    .returning()

  return updated
}

export async function updateProjectTaskStatus(
  db: Database,
  projectId: number,
  taskId: number,
  status: 'todo' | 'doing' | 'done',
) {
  const task = await db.query.projectTasks.findFirst({
    where: and(eq(projectTasks.id, taskId), eq(projectTasks.projectId, projectId)),
  })
  if (!task) return null

  await db
    .update(projectTasks)
    .set({
      status,
      completedAt: status === 'done' ? todayCN() : '',
    })
    .where(eq(projectTasks.id, taskId))

  // 根据任务权重重算项目进度与当前阶段
  const allTasks = await db
    .select()
    .from(projectTasks)
    .where(eq(projectTasks.projectId, projectId))
    .orderBy(asc(projectTasks.sortOrder))

  const totalWeight = allTasks.reduce((s, t) => s + t.weight, 0) || 100
  const earnedWeight = allTasks.reduce((s, t) => s + (t.status === 'done' ? t.weight : t.status === 'doing' ? t.weight * 0.45 : 0), 0)
  const nextProgress = Math.min(100, Math.round((earnedWeight / totalWeight) * 100))

  const activeTask = allTasks.find((t) => t.status === 'doing') ?? allTasks.find((t) => t.status === 'todo') ?? allTasks[allTasks.length - 1]
  const nextStage: ProjectStage = nextProgress >= 100 ? '归档结项' : (activeTask?.stage ?? '立项分配')

  const proj = await db.query.projects.findFirst({ where: eq(projects.id, projectId) })
  if (proj) {
    await db
      .update(projects)
      .set({
        progress: nextProgress,
        stage: nextStage,
        outputAmount: calcConfirmedOutput(proj.contractAmount, nextProgress),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, projectId))
  }

  return { progress: nextProgress, stage: nextStage }
}
