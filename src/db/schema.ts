import { sql } from 'drizzle-orm'
import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}

export const BIZ_TYPES = ['年报审计', 'IPO专项', '税务鉴证', '内控审计'] as const
export type BizType = (typeof BIZ_TYPES)[number]

export const PROJECT_STAGES = ['立项分配', '现场外勤', '底稿编制', '三级复核', '报告出具', '归档结项'] as const
export type ProjectStage = (typeof PROJECT_STAGES)[number]

export const ARCHIVE_STATUSES = ['编制中', '待补齐', '已归档锁定'] as const
export type ArchiveStatus = (typeof ARCHIVE_STATUSES)[number]

export const REVIEW_STATUSES = ['待复核', '一级复核中', '二级复核中', '已通过', '已退回'] as const
export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

export const SECURITY_LEVELS = ['内部', '机密', '绝密'] as const
export type SecurityLevel = (typeof SECURITY_LEVELS)[number]

export const USER_ROLES = ['partner', 'manager', 'reviewer', 'assistant'] as const
export type BusinessRole = (typeof USER_ROLES)[number]

export const PERM_ROLE_KEYS = ['partner', 'manager', 'reviewer', 'assistant', 'external'] as const
export type PermRoleKey = (typeof PERM_ROLE_KEYS)[number]

/** 1. 业务部门与年度产值目标 */
export const departments = sqliteTable('departments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(),
  name: text('name').notNull().unique(),
  targetOutput2025: real('target_output_2025').notNull().default(500),
  targetOutput2026: real('target_output_2026').notNull().default(600),
  sortOrder: integer('sort_order').notNull().default(0),
})

/** 2. 在编审计人员 */
export const staff = sqliteTable(
  'staff',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    empCode: text('emp_code').notNull().unique(),
    name: text('name').notNull(),
    rank: text('rank').notNull(),
    deptId: integer('dept_id')
      .notNull()
      .references(() => departments.id, { onDelete: 'restrict' }),
    stdHours: integer('std_hours').notNull().default(160),
    status: text('status', { enum: ['active', 'inactive'] }).notNull().default('active'),
    ...timestamps,
  },
  (t) => [index('staff_dept_idx').on(t.deptId)],
)

/** 3. 系统业务账号（超级管理员由环境变量配置，此处存放由 admin 添加的业务角色账号） */
export const users = sqliteTable(
  'users',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    username: text('username').notNull().unique(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: USER_ROLES }).notNull().default('assistant'),
    staffId: integer('staff_id').references(() => staff.id, { onDelete: 'set null' }),
    deptId: integer('dept_id').references(() => departments.id, { onDelete: 'set null' }),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    lastLoginAt: integer('last_login_at', { mode: 'timestamp' }),
    ...timestamps,
  },
  (t) => [index('users_role_idx').on(t.role)],
)

/** 4. 审计项目台账主表 */
export const projects = sqliteTable(
  'projects',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    clientName: text('client_name').notNull(),
    bizType: text('biz_type', { enum: BIZ_TYPES }).notNull(),
    deptId: integer('dept_id')
      .notNull()
      .references(() => departments.id, { onDelete: 'restrict' }),
    managerId: integer('manager_id')
      .notNull()
      .references(() => staff.id, { onDelete: 'restrict' }),
    fiscalYear: integer('fiscal_year').notNull().default(2026),
    stage: text('stage', { enum: PROJECT_STAGES }).notNull().default('立项分配'),
    progress: integer('progress').notNull().default(10),
    contractAmount: real('contract_amount').notNull(),
    outputAmount: real('output_amount').notNull().default(0),
    collectedAmount: real('collected_amount').notNull().default(0),
    archiveStatus: text('archive_status', { enum: ARCHIVE_STATUSES }).notNull().default('编制中'),
    startDate: text('start_date').notNull().default('2026-01-15'),
    dueDate: text('due_date').notNull(),
    overdue: integer('overdue', { mode: 'boolean' }).notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index('projects_year_dept_idx').on(t.fiscalYear, t.deptId),
    index('projects_stage_idx').on(t.stage),
    index('projects_manager_idx').on(t.managerId),
  ],
)

/** 5. 项目任务进度跟踪与里程碑 */
export const projectTasks = sqliteTable(
  'project_tasks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    stage: text('stage', { enum: PROJECT_STAGES }).notNull(),
    title: text('title').notNull(),
    assigneeId: integer('assignee_id').references(() => staff.id, { onDelete: 'set null' }),
    status: text('status', { enum: ['todo', 'doing', 'done'] }).notNull().default('todo'),
    weight: integer('weight').notNull().default(15),
    dueDate: text('due_date').notNull().default(''),
    completedAt: text('completed_at').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('project_tasks_proj_idx').on(t.projectId)],
)

/** 6. 审计人员项目工时分配（并发负荷统计核心表） */
export const projectAssignments = sqliteTable(
  'project_assignments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    staffId: integer('staff_id')
      .notNull()
      .references(() => staff.id, { onDelete: 'cascade' }),
    projectRole: text('project_role').notNull().default('审计员'),
    assignedHours: integer('assigned_hours').notNull().default(32),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex('proj_assign_unique_idx').on(t.projectId, t.staffId),
    index('proj_assign_staff_idx').on(t.staffId),
  ],
)

/** 7. 产值确认与回款流水记录 */
export const collectionRecords = sqliteTable(
  'collection_records',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    recordType: text('record_type', { enum: ['collection', 'output_confirm'] }).notNull(),
    amount: real('amount').notNull(),
    occurredOn: text('occurred_on').notNull(), // YYYY-MM-DD
    invoiceNo: text('invoice_no').notNull().default(''),
    progressSnapshot: integer('progress_snapshot'),
    remark: text('remark').notNull().default(''),
    createdBy: text('created_by').notNull().default('system'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index('collection_proj_date_idx').on(t.projectId, t.occurredOn)],
)

/** 8. 5 级标准化审计底稿目录 */
export const archiveFolders = sqliteTable(
  'archive_folders',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    folderCode: text('folder_code').notNull(), // 01..05
    name: text('name').notNull(),
    locked: integer('locked', { mode: 'boolean' }).notNull().default(false),
    lockedBy: text('locked_by').notNull().default(''),
    lockedAt: text('locked_at').notNull().default(''),
  },
  (t) => [uniqueIndex('archive_folder_proj_code_idx').on(t.projectId, t.folderCode)],
)

/** 9. 审计底稿文件元数据与三级复核状态 */
export const workingPapers = sqliteTable(
  'working_papers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    folderId: integer('folder_id')
      .notNull()
      .references(() => archiveFolders.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type').notNull().default('application/octet-stream'),
    fileSize: integer('file_size').notNull().default(0),
    uploaderName: text('uploader_name').notNull(),
    uploaderUserId: integer('uploader_user_id'),
    reviewStatus: text('review_status', { enum: REVIEW_STATUSES }).notNull().default('待复核'),
    securityLevel: text('security_level', { enum: SECURITY_LEVELS }).notNull().default('机密'),
    reviewerNote: text('reviewer_note').notNull().default(''),
    ...timestamps,
  },
  (t) => [index('working_papers_folder_idx').on(t.folderId), index('working_papers_project_idx').on(t.projectId)],
)

/** 10. 审计底稿二进制内容（与元数据分离存储，列表查询零额外载荷） */
export const workingPaperBlobs = sqliteTable('working_paper_blobs', {
  paperId: integer('paper_id')
    .primaryKey()
    .references(() => workingPapers.id, { onDelete: 'cascade' }),
  contentBase64: text('content_base64').notNull(),
})

/** 11. 附件 RBAC 权限控制矩阵（项目 × 目录 × 角色） */
export const folderPermissions = sqliteTable(
  'folder_permissions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    folderCode: text('folder_code').notNull(),
    roleKey: text('role_key', { enum: PERM_ROLE_KEYS }).notNull(),
    roleLabel: text('role_label').notNull(),
    canView: integer('can_view', { mode: 'boolean' }).notNull().default(true),
    canPreview: integer('can_preview', { mode: 'boolean' }).notNull().default(true),
    canDownload: integer('can_download', { mode: 'boolean' }).notNull().default(false),
    canUpload: integer('can_upload', { mode: 'boolean' }).notNull().default(false),
    canLock: integer('can_lock', { mode: 'boolean' }).notNull().default(false),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex('folder_perm_unique_idx').on(t.projectId, t.folderCode, t.roleKey)],
)

/** 12. 全站安全与业务操作审计日志（兼登录暴力破解 IP 限流） */
export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id'),
    actor: text('actor').notNull(),
    actorRole: text('actor_role').notNull().default('-'),
    action: text('action').notNull(),
    entity: text('entity').notNull().default(''),
    entityId: text('entity_id').notNull().default(''),
    detail: text('detail').notNull().default(''),
    ipHash: text('ip_hash').notNull().default(''),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    index('audit_action_ip_idx').on(t.action, t.ipHash, t.createdAt),
    index('audit_created_idx').on(t.createdAt),
  ],
)

export type Department = typeof departments.$inferSelect
export type Staff = typeof staff.$inferSelect
export type User = typeof users.$inferSelect
export type Project = typeof projects.$inferSelect
export type ProjectTask = typeof projectTasks.$inferSelect
export type ProjectAssignment = typeof projectAssignments.$inferSelect
export type CollectionRecord = typeof collectionRecords.$inferSelect
export type ArchiveFolder = typeof archiveFolders.$inferSelect
export type WorkingPaper = typeof workingPapers.$inferSelect
export type FolderPermission = typeof folderPermissions.$inferSelect
export type AuditLog = typeof auditLogs.$inferSelect
