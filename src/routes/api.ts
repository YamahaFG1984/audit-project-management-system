/**
 * 审翼通 AuditPro REST API（基于 @hono/zod-openapi）
 * - 文档 UI：/api/docs（需登录后访问）
 * - OpenAPI 规范：/api/v1/openapi.json
 */
import { swaggerUI } from '@hono/swagger-ui'
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { asc, eq } from 'drizzle-orm'
import { getDb } from '../db'
import {
  ARCHIVE_STATUSES,
  BIZ_TYPES,
  departments,
  PERM_ROLE_KEYS,
  PROJECT_STAGES,
  projects,
  REVIEW_STATUSES,
  SECURITY_LEVELS,
  staff,
  USER_ROLES,
} from '../db/schema'
import { buildCsv } from '../lib/csv'
import { escapeHtml, nowCN, todayCN } from '../lib/format'
import {
  checkPaperPermission,
  requireApiAuth,
  requirePageAuth,
  requireRoles,
  writeAuditLog,
} from '../lib/session'
import {
  getPaperWithBlob,
  getProjectArchive,
  isAllowedPaperFile,
  MAX_PAPER_SIZE_BYTES,
  toggleFolderLock,
  updateFolderPermission,
  updatePaperReview,
  uploadWorkingPaper,
} from '../services/archive'
import { getDashboardSummary } from '../services/dashboard'
import { getFinanceOverview, recordFinanceUpdate } from '../services/finance'
import {
  createProject,
  getProjectDetail,
  listProjects,
  updateProject,
  updateProjectTaskStatus,
} from '../services/projects'
import {
  createBusinessUser,
  deleteBusinessUser,
  listAuditLogs,
  listBusinessUsers,
  updateBusinessUser,
} from '../services/users'
import { getWorkloadOverview, reassignProjectWorkload } from '../services/workload'
import { ROLE_LABELS, ROLE_SCOPE_BADGE, type AppEnv } from '../types'

const api = new OpenAPIHono<AppEnv>({
  defaultHook: (result, c) => {
    if (!result.success) {
      return c.json({ error: 'invalid_request', message: '请求参数校验失败', issues: result.error.issues }, 400)
    }
  },
})

// 全部 API 与文档强制鉴权
api.use('/v1/*', requireApiAuth)
api.use('/docs', requirePageAuth)

const okJson = (description: string) => ({
  content: { 'application/json': { schema: z.any() } },
  description,
})

const errJson = (description: string) => ({
  content: { 'application/json': { schema: z.object({ error: z.string(), message: z.string().optional() }) } },
  description,
})

const IdParam = z.object({
  id: z.coerce.number().int().positive().openapi({ param: { name: 'id', in: 'path' } }),
})

const FilterQuery = z.object({
  year: z.coerce.number().int().min(2020).max(2035).default(2026).openapi({ param: { name: 'year', in: 'query' } }),
  deptId: z
    .string()
    .optional()
    .openapi({ param: { name: 'deptId', in: 'query' }, description: '部门 ID，ALL 或空表示全部' }),
})

function parseDeptId(raw?: string): number | undefined {
  if (!raw || raw === 'ALL' || raw === 'all') return undefined
  const n = Number(raw)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunk = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64)
  const out = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i)
  return out
}

// ═══ 1. 当前用户与基础字典 ═══════════════════════════════
api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/me',
    tags: ['系统认证 Auth'],
    summary: '获取当前登录用户信息与角色权限范围',
    responses: { 200: okJson('当前会话信息') },
  }),
  async (c) => {
    const user = c.get('user')
    return c.json(
      {
        user: {
          ...user,
          roleLabel: ROLE_LABELS[user.role],
          scopeBadge: ROLE_SCOPE_BADGE[user.role],
        },
      },
      200,
    )
  },
)

api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/meta',
    tags: ['基础数据 Meta'],
    summary: '获取业务部门、审计人员与业务字典',
    responses: { 200: okJson('基础字典数据') },
  }),
  async (c) => {
    const db = getDb(c.env.DB)
    const [deptList, staffList] = await Promise.all([
      db.select().from(departments).orderBy(asc(departments.sortOrder)),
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
        .where(eq(staff.status, 'active'))
        .orderBy(asc(staff.id)),
    ])
    return c.json(
      {
        departments: deptList,
        staff: staffList,
        bizTypes: BIZ_TYPES,
        stages: PROJECT_STAGES,
        archiveStatuses: ARCHIVE_STATUSES,
        reviewStatuses: REVIEW_STATUSES,
        securityLevels: SECURITY_LEVELS,
        userRoles: USER_ROLES.map((r) => ({ key: r, label: ROLE_LABELS[r] })),
      },
      200,
    )
  },
)

// ═══ 2. 经营驾驶舱 ═══════════════════════════════════════
api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/dashboard',
    tags: ['经营驾驶舱 Dashboard'],
    summary: '多维经营指标、产值回款趋势、阶段流转、负荷 TOP8 与风险预警',
    request: { query: FilterQuery },
    responses: { 200: okJson('驾驶舱汇总数据') },
  }),
  async (c) => {
    const { year, deptId } = c.req.valid('query')
    const data = await getDashboardSummary(getDb(c.env.DB), year, parseDeptId(deptId))
    return c.json(data, 200)
  },
)

// ═══ 3. 项目立项与台账 ═══════════════════════════════════
api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/projects',
    tags: ['项目立项与台账 Projects'],
    summary: '多条件检索审计项目台账',
    request: {
      query: z.object({
        keyword: z.string().optional(),
        bizType: z.enum(BIZ_TYPES).optional(),
        stage: z.enum(PROJECT_STAGES).optional(),
        archiveStatus: z.enum(ARCHIVE_STATUSES).optional(),
        year: z.coerce.number().int().optional(),
        deptId: z.string().optional(),
      }),
    },
    responses: { 200: okJson('项目台账列表') },
  }),
  async (c) => {
    const q = c.req.valid('query')
    const rows = await listProjects(getDb(c.env.DB), {
      keyword: q.keyword,
      bizType: q.bizType,
      stage: q.stage,
      archiveStatus: q.archiveStatus,
      fiscalYear: q.year,
      deptId: parseDeptId(q.deptId),
    })
    return c.json({ data: rows }, 200)
  },
)

const CreateProjectBody = z.object({
  code: z.string().max(32).optional(),
  name: z.string().min(2).max(160),
  clientName: z.string().min(2).max(160),
  bizType: z.enum(BIZ_TYPES),
  deptId: z.coerce.number().int().positive(),
  managerId: z.coerce.number().int().positive(),
  fiscalYear: z.coerce.number().int().min(2020).max(2035).default(2026),
  contractAmount: z.coerce.number().positive().max(100000),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  initialHours: z.coerce.number().int().min(8).max(400).default(40),
})

api.use('/v1/projects', async (c, next) => {
  if (c.req.method === 'POST') return requireRoles('admin', 'partner', 'manager')(c, next)
  await next()
})

api.openapi(
  createRoute({
    method: 'post',
    path: '/v1/projects',
    tags: ['项目立项与台账 Projects'],
    summary: '新建审计项目立项与分配（自动初始化任务、工时、5级底稿目录与权限矩阵）',
    request: { body: { content: { 'application/json': { schema: CreateProjectBody } }, required: true } },
    responses: { 201: okJson('立项成功'), 400: errJson('参数错误'), 403: errJson('无权限') },
  }),
  async (c) => {
    const body = c.req.valid('json')
    const user = c.get('user')
    try {
      const created = await createProject(getDb(c.env.DB), body, user.name)
      await writeAuditLog(c, 'project_create', 'projects', created.code, `新建立项「${created.name}」，合同额 ¥${created.contractAmount}万`)
      return c.json({ data: created }, 201)
    } catch (err) {
      const msg = err instanceof Error ? err.message : '创建项目失败'
      return c.json({ error: 'create_failed', message: msg.includes('UNIQUE') ? '项目编号已存在' : msg }, 400)
    }
  },
)

// Excel/CSV 模板下载与导出（注意路由顺序放在 {id} 之前）
api.get('/v1/projects/import-template', async (c) => {
  const csv = buildCsv(
    ['项目名称', '客户名称', '业务类型', '承办部门', '项目经理', '合同金额(万)', '计划交付日期', '年度'],
    [
      ['鼎盛汽车零部件 2026 年报审计', '鼎盛汽车工业股份', '年报审计', '审计二部', '张伟杰', 112, '2027-03-31', 2026],
      ['康泰医药研发加计扣除专项', '康泰医药集团', '税务鉴证', '财税鉴证部', '吴晓雯', 48, '2027-01-30', 2026],
    ],
  )
  c.header('Content-Type', 'text/csv; charset=utf-8')
  c.header('Content-Disposition', "attachment; filename*=UTF-8''auditpro_import_template.csv")
  return c.body(csv)
})

api.get('/v1/projects/export', async (c) => {
  const q = c.req.query()
  const rows = await listProjects(getDb(c.env.DB), {
    keyword: q.keyword,
    bizType: (BIZ_TYPES as readonly string[]).includes(q.bizType) ? (q.bizType as (typeof BIZ_TYPES)[number]) : undefined,
    stage: (PROJECT_STAGES as readonly string[]).includes(q.stage) ? (q.stage as (typeof PROJECT_STAGES)[number]) : undefined,
    archiveStatus: (ARCHIVE_STATUSES as readonly string[]).includes(q.archiveStatus)
      ? (q.archiveStatus as (typeof ARCHIVE_STATUSES)[number])
      : undefined,
    fiscalYear: q.year ? Number(q.year) : undefined,
    deptId: parseDeptId(q.deptId),
  })

  const csv = buildCsv(
    ['项目编号', '项目名称', '客户名称', '业务类型', '承办部门', '项目经理', '年度', '当前阶段', '进度(%)', '合同额(万)', '已确认产值(万)', '已回款(万)', '底稿状态', '计划交付日'],
    rows.map((p) => [
      p.code,
      p.name,
      p.clientName,
      p.bizType,
      p.deptName,
      p.managerName,
      p.fiscalYear,
      p.stage,
      p.progress,
      p.contractAmount,
      p.outputAmount,
      p.collectedAmount,
      p.archiveStatus,
      p.dueDate,
    ]),
  )

  await writeAuditLog(c, 'project_export', 'projects', 'batch', `导出项目台账报表 ${rows.length} 条`)
  c.header('Content-Type', 'text/csv; charset=utf-8')
  c.header(
    'Content-Disposition',
    `attachment; filename*=UTF-8''${encodeURIComponent(`审翼通_审计项目台账_${todayCN()}.csv`)}`,
  )
  return c.body(csv)
})

const ImportRowsBody = z.object({
  rows: z
    .array(
      z.object({
        name: z.string().min(2).max(160),
        clientName: z.string().min(2).max(160),
        bizType: z.enum(BIZ_TYPES).default('年报审计'),
        deptName: z.string().min(1),
        managerName: z.string().min(1),
        contractAmount: z.coerce.number().positive(),
        dueDate: z.string().default('2027-03-31'),
        fiscalYear: z.coerce.number().int().min(2020).max(2035).default(2026),
      }),
    )
    .min(1)
    .max(100),
})

api.use('/v1/projects/import', requireRoles('admin', 'partner', 'manager'))
api.openapi(
  createRoute({
    method: 'post',
    path: '/v1/projects/import',
    tags: ['项目立项与台账 Projects'],
    summary: 'Excel / CSV 审计项目台账批量校验导入',
    request: { body: { content: { 'application/json': { schema: ImportRowsBody } }, required: true } },
    responses: { 200: okJson('导入结果'), 400: errJson('校验失败') },
  }),
  async (c) => {
    const { rows } = c.req.valid('json')
    const db = getDb(c.env.DB)
    const user = c.get('user')
    const [deptList, staffList] = await Promise.all([db.select().from(departments), db.select().from(staff)])

    const deptByName = new Map(deptList.map((d) => [d.name, d.id]))
    const staffByName = new Map(staffList.map((s) => [s.name, s.id]))

    let imported = 0
    const errors: string[] = []

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]
      const deptId = deptByName.get(r.deptName.trim()) ?? deptList[0]?.id
      const managerId = staffByName.get(r.managerName.trim()) ?? staffList[0]?.id
      if (!deptId || !managerId) {
        errors.push(`第 ${i + 1} 行：未匹配到有效部门或项目经理`)
        continue
      }
      const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(r.dueDate) ? r.dueDate : '2027-03-31'
      try {
        await createProject(
          db,
          {
            name: r.name,
            clientName: r.clientName,
            bizType: r.bizType,
            deptId,
            managerId,
            fiscalYear: r.fiscalYear,
            contractAmount: r.contractAmount,
            dueDate,
          },
          user.name,
        )
        imported++
      } catch (e) {
        errors.push(`第 ${i + 1} 行（${r.name}）：${e instanceof Error ? e.message : '写入失败'}`)
      }
    }

    await writeAuditLog(c, 'project_import', 'projects', 'batch', `批量导入审计项目成功 ${imported} 条，失败 ${errors.length} 条`)
    return c.json({ imported, failed: errors.length, errors }, 200)
  },
)

api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/projects/{id}',
    tags: ['项目立项与台账 Projects'],
    summary: '获取项目详情（任务里程碑、项目组成员、回款流水、审计日志）',
    request: { params: IdParam },
    responses: { 200: okJson('项目详情'), 404: errJson('项目不存在') },
  }),
  async (c) => {
    const { id } = c.req.valid('param')
    const detail = await getProjectDetail(getDb(c.env.DB), id)
    if (!detail) return c.json({ error: 'not_found', message: '项目不存在' }, 404)
    return c.json(detail, 200)
  },
)

api.openapi(
  createRoute({
    method: 'patch',
    path: '/v1/projects/{id}',
    tags: ['项目立项与台账 Projects'],
    summary: '更新项目阶段、完工进度或归档状态',
    request: {
      params: IdParam,
      body: {
        content: {
          'application/json': {
            schema: z.object({
              stage: z.enum(PROJECT_STAGES).optional(),
              progress: z.coerce.number().int().min(0).max(100).optional(),
              archiveStatus: z.enum(ARCHIVE_STATUSES).optional(),
              dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
              overdue: z.boolean().optional(),
            }),
          },
        },
        required: true,
      },
    },
    responses: { 200: okJson('更新成功'), 403: errJson('无权限'), 404: errJson('项目不存在') },
  }),
  async (c) => {
    const user = c.get('user')
    if (!['admin', 'partner', 'manager', 'reviewer'].includes(user.role)) {
      return c.json({ error: 'forbidden', message: '当前角色无权直接修改项目主属性' }, 403)
    }
    const { id } = c.req.valid('param')
    const body = c.req.valid('json')
    const updated = await updateProject(getDb(c.env.DB), id, body)
    if (!updated) return c.json({ error: 'not_found', message: '项目不存在' }, 404)
    await writeAuditLog(c, 'project_update', 'projects', updated.code, `更新项目状态：阶段=${updated.stage}，进度=${updated.progress}%`)
    return c.json({ data: updated }, 200)
  },
)

api.openapi(
  createRoute({
    method: 'delete',
    path: '/v1/projects/{id}',
    tags: ['项目立项与台账 Projects'],
    summary: '删除审计项目（仅系统管理员与管理合伙人）',
    request: { params: IdParam },
    responses: { 200: okJson('删除成功'), 403: errJson('无权限'), 404: errJson('项目不存在') },
  }),
  async (c) => {
    const user = c.get('user')
    if (!['admin', 'partner'].includes(user.role)) {
      return c.json({ error: 'forbidden', message: '仅管理员或管理合伙人可删除项目' }, 403)
    }
    const { id } = c.req.valid('param')
    const [deleted] = await getDb(c.env.DB)
      .delete(projects)
      .where(eq(projects.id, id))
      .returning({ code: projects.code, name: projects.name })
    if (!deleted) return c.json({ error: 'not_found', message: '项目不存在' }, 404)
    await writeAuditLog(c, 'project_delete', 'projects', deleted.code, `删除项目「${deleted.name}」`)
    return c.json({ ok: true }, 200)
  },
)

api.openapi(
  createRoute({
    method: 'patch',
    path: '/v1/projects/{id}/tasks/{taskId}',
    tags: ['项目立项与台账 Projects'],
    summary: '更新项目里程碑任务状态（自动联动项目完工进度与确认产值）',
    request: {
      params: z.object({
        id: z.coerce.number().int().positive().openapi({ param: { name: 'id', in: 'path' } }),
        taskId: z.coerce.number().int().positive().openapi({ param: { name: 'taskId', in: 'path' } }),
      }),
      body: {
        content: {
          'application/json': { schema: z.object({ status: z.enum(['todo', 'doing', 'done']) }) },
        },
        required: true,
      },
    },
    responses: { 200: okJson('任务更新成功'), 404: errJson('任务不存在') },
  }),
  async (c) => {
    const { id, taskId } = c.req.valid('param')
    const { status } = c.req.valid('json')
    const result = await updateProjectTaskStatus(getDb(c.env.DB), id, taskId, status)
    if (!result) return c.json({ error: 'not_found', message: '任务不存在' }, 404)
    await writeAuditLog(c, 'task_update', 'project_tasks', `${id}/${taskId}`, `任务状态更新为 ${status}，项目进度同步为 ${result.progress}%`)
    return c.json({ data: result }, 200)
  },
)

// ═══ 4. 人员负荷统计与项目调配 ═══════════════════════════
api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/workload',
    tags: ['人员负荷统计 Workload'],
    summary: '获取审计人员并发项目负荷明细与部门平均负荷',
    request: { query: FilterQuery },
    responses: { 200: okJson('人员负荷数据') },
  }),
  async (c) => {
    const { year, deptId } = c.req.valid('query')
    const data = await getWorkloadOverview(getDb(c.env.DB), year, parseDeptId(deptId))
    return c.json(data, 200)
  },
)

api.use('/v1/workload/reassign', requireRoles('admin', 'partner', 'manager'))
api.openapi(
  createRoute({
    method: 'post',
    path: '/v1/workload/reassign',
    tags: ['人员负荷统计 Workload'],
    summary: '项目工时调配（将超负荷人员的项目工时转派给空闲人员）',
    request: {
      body: {
        content: {
          'application/json': {
            schema: z.object({
              fromStaffId: z.coerce.number().int().positive(),
              toStaffId: z.coerce.number().int().positive(),
              projectId: z.coerce.number().int().positive(),
              hours: z.coerce.number().int().min(8).max(200).default(32),
            }),
          },
        },
        required: true,
      },
    },
    responses: { 200: okJson('调配成功'), 400: errJson('调配失败') },
  }),
  async (c) => {
    const body = c.req.valid('json')
    try {
      const res = await reassignProjectWorkload(getDb(c.env.DB), body)
      await writeAuditLog(
        c,
        'workload_reassign',
        'project_assignments',
        res.projectCode,
        `将「${res.projectName}」${res.transferHours}h 工时由 ${res.fromName} 转派给 ${res.toName}`,
      )
      return c.json({ data: res }, 200)
    } catch (err) {
      return c.json({ error: 'reassign_failed', message: err instanceof Error ? err.message : '调配失败' }, 400)
    }
  },
)

// ═══ 5. 产值核算与回款 ═══════════════════════════════════
api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/finance',
    tags: ['产值核算与回款 Finance'],
    summary: '获取产值、回款汇总、应收账款账龄分布及项目明细',
    request: { query: FilterQuery },
    responses: { 200: okJson('财务台账数据') },
  }),
  async (c) => {
    const { year, deptId } = c.req.valid('query')
    const data = await getFinanceOverview(getDb(c.env.DB), year, parseDeptId(deptId))
    return c.json(data, 200)
  },
)

api.use('/v1/finance/*', async (c, next) => {
  if (c.req.method === 'POST') return requireRoles('admin', 'partner', 'manager')(c, next)
  await next()
})

api.openapi(
  createRoute({
    method: 'post',
    path: '/v1/finance/{id}/records',
    tags: ['产值核算与回款 Finance'],
    summary: '登记项目回款并按完工百分比更新确认产值',
    request: {
      params: IdParam,
      body: {
        content: {
          'application/json': {
            schema: z.object({
              addCollected: z.coerce.number().min(0).max(100000).default(0),
              newProgress: z.coerce.number().int().min(0).max(100),
              invoiceNo: z.string().max(64).optional(),
              remark: z.string().max(255).optional(),
              occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
            }),
          },
        },
        required: true,
      },
    },
    responses: { 200: okJson('入账成功'), 404: errJson('项目不存在') },
  }),
  async (c) => {
    const { id } = c.req.valid('param')
    const body = c.req.valid('json')
    const user = c.get('user')
    const res = await recordFinanceUpdate(getDb(c.env.DB), id, body, user.name)
    if (!res) return c.json({ error: 'not_found', message: '项目不存在' }, 404)
    await writeAuditLog(
      c,
      'finance_record',
      'projects',
      res.projectCode,
      `登记回款 ¥${body.addCollected}万，进度更新为 ${res.progress}%，确认产值 ¥${res.outputAmount}万`,
    )
    return c.json({ data: res }, 200)
  },
)

// ═══ 6. 审计底稿与附件 RBAC 权限 ═════════════════════════
api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/archive/{id}',
    tags: ['审计底稿与归档 Archive'],
    summary: '获取项目 5 级底稿目录树、文件列表、RBAC 权限矩阵与操作日志',
    request: {
      params: IdParam,
      query: z.object({ folderCode: z.string().optional() }),
    },
    responses: { 200: okJson('底稿目录数据'), 404: errJson('项目不存在') },
  }),
  async (c) => {
    const { id } = c.req.valid('param')
    const { folderCode } = c.req.valid('query')
    const data = await getProjectArchive(getDb(c.env.DB), c.get('user'), id, folderCode)
    if (!data) return c.json({ error: 'not_found', message: '项目不存在' }, 404)
    return c.json(data, 200)
  },
)

api.openapi(
  createRoute({
    method: 'patch',
    path: '/v1/archive/{id}/folders/{folderCode}/lock',
    tags: ['审计底稿与归档 Archive'],
    summary: '归档锁定 / 解锁指定底稿目录（受 RBAC canLock 权限控制）',
    request: {
      params: z.object({
        id: z.coerce.number().int().positive().openapi({ param: { name: 'id', in: 'path' } }),
        folderCode: z.string().min(2).max(4).openapi({ param: { name: 'folderCode', in: 'path' } }),
      }),
      body: { content: { 'application/json': { schema: z.object({ locked: z.boolean() }) } }, required: true },
    },
    responses: { 200: okJson('操作成功'), 403: errJson('无归档锁定权限'), 404: errJson('目录不存在') },
  }),
  async (c) => {
    const { id, folderCode } = c.req.valid('param')
    const { locked } = c.req.valid('json')
    const user = c.get('user')
    const db = getDb(c.env.DB)

    const allowed = await checkPaperPermission(db, user, id, folderCode, 'canLock')
    if (!allowed) return c.json({ error: 'forbidden', message: '当前角色无该目录的「归档锁定」权限' }, 403)

    const res = await toggleFolderLock(db, id, folderCode, locked, user.name)
    if (!res) return c.json({ error: 'not_found', message: '目录不存在' }, 404)

    await writeAuditLog(c, 'folder_lock', 'archive_folders', `${id}/${folderCode}`, `${locked ? '锁定' : '解锁'}底稿目录「${res.folder.name}」`)
    return c.json({ ok: true, locked, allLocked: res.allLocked }, 200)
  },
)

// 底稿真实上传（multipart/form-data，存入 D1 working_paper_blobs）
api.post('/v1/archive/:id/folders/:folderCode/papers', async (c) => {
  const projectId = Number(c.req.param('id'))
  const folderCode = c.req.param('folderCode')
  const user = c.get('user')
  const db = getDb(c.env.DB)

  if (!Number.isInteger(projectId) || projectId <= 0) {
    return c.json({ error: 'invalid_request', message: '无效项目 ID' }, 400)
  }

  const allowed = await checkPaperPermission(db, user, projectId, folderCode, 'canUpload')
  if (!allowed) {
    return c.json({ error: 'forbidden', message: '当前角色无该目录的「上传/替换」权限' }, 403)
  }

  const form = await c.req.parseBody()
  const file = form.file
  const rawLevel = typeof form.securityLevel === 'string' ? form.securityLevel : '机密'
  const securityLevel = (SECURITY_LEVELS as readonly string[]).includes(rawLevel)
    ? (rawLevel as (typeof SECURITY_LEVELS)[number])
    : '机密'

  if (!(file instanceof File)) {
    return c.json({ error: 'invalid_request', message: '请选择要上传的底稿文件' }, 400)
  }
  if (file.size === 0) {
    return c.json({ error: 'invalid_request', message: '不能上传空文件' }, 400)
  }
  if (file.size > MAX_PAPER_SIZE_BYTES) {
    return c.json({ error: 'file_too_large', message: '演示环境单文件上限 2MB，请压缩后上传' }, 400)
  }
  if (!isAllowedPaperFile(file.name)) {
    return c.json({ error: 'unsupported_file', message: '仅支持 PDF/Excel/CSV/Word/图片/TXT 格式底稿' }, 400)
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const contentBase64 = bytesToBase64(bytes)

  try {
    const paper = await uploadWorkingPaper(db, {
      projectId,
      folderCode,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size,
      contentBase64,
      securityLevel,
      uploaderName: user.name,
      uploaderUserId: user.id,
    })
    await writeAuditLog(c, 'paper_upload', 'working_papers', paper.id, `上传底稿「${paper.fileName}」(${paper.securityLevel})至目录 ${folderCode}`)
    return c.json({ data: paper }, 201)
  } catch (err) {
    return c.json({ error: 'upload_failed', message: err instanceof Error ? err.message : '上传失败' }, 400)
  }
})

// 底稿三级复核审批
api.openapi(
  createRoute({
    method: 'patch',
    path: '/v1/papers/{id}/review',
    tags: ['审计底稿与归档 Archive'],
    summary: '底稿三级复核状态流转与复核意见填写',
    request: {
      params: IdParam,
      body: {
        content: {
          'application/json': {
            schema: z.object({
              reviewStatus: z.enum(REVIEW_STATUSES),
              reviewerNote: z.string().max(300).default(''),
            }),
          },
        },
        required: true,
      },
    },
    responses: { 200: okJson('复核已更新'), 403: errJson('无复核权限'), 404: errJson('底稿不存在') },
  }),
  async (c) => {
    const user = c.get('user')
    if (!['admin', 'partner', 'manager', 'reviewer'].includes(user.role)) {
      return c.json({ error: 'forbidden', message: '审计助理无权执行底稿复核审批' }, 403)
    }
    const { id } = c.req.valid('param')
    const { reviewStatus, reviewerNote } = c.req.valid('json')
    const updated = await updatePaperReview(getDb(c.env.DB), id, reviewStatus, reviewerNote)
    if (!updated) return c.json({ error: 'not_found', message: '底稿不存在' }, 404)
    await writeAuditLog(c, 'paper_review', 'working_papers', id, `底稿「${updated.fileName}」复核状态更新为「${reviewStatus}」`)
    return c.json({ data: updated }, 200)
  },
)

// 底稿在线动态水印预览（严格按 RBAC canPreview 校验）
api.get('/v1/papers/:id/preview', async (c) => {
  const paperId = Number(c.req.param('id'))
  const user = c.get('user')
  const db = getDb(c.env.DB)
  const item = await getPaperWithBlob(db, paperId)
  if (!item) return c.text('底稿文件不存在', 404)

  const allowed = await checkPaperPermission(db, user, item.paper.projectId, item.folderCode, 'canPreview')
  if (!allowed) {
    return c.html(
      `<!DOCTYPE html><html lang="zh-CN"><body style="font-family:sans-serif;padding:40px;color:#b91c1c;"><h3>无权预览</h3><p>当前角色（${escapeHtml(ROLE_LABELS[user.role])}）无权水印预览此目录底稿。</p></body></html>`,
      403,
    )
  }

  await writeAuditLog(c, 'paper_preview', 'working_papers', paperId, `在线水印预览底稿「${item.paper.fileName}」`)

  const wmText = `${user.name} (${user.username}) · ${ROLE_LABELS[user.role]} · ${nowCN()}`
  const wmSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="190"><text x="20" y="100" fill="rgba(30,58,138,0.12)" font-size="13" font-family="sans-serif" transform="rotate(-24 170 95)">${wmText}</text></svg>`,
  )

  const mime = item.paper.mimeType.toLowerCase()
  const ext = item.paper.fileName.split('.').pop()?.toLowerCase() ?? ''
  let previewBody = '<p style="color:#64748b">该二进制底稿不支持纯文本直接渲染，请在具备下载权限时下载源文件查阅。</p>'

  if (item.contentBase64) {
    if (mime.startsWith('text/') || ['txt', 'csv', 'md'].includes(ext)) {
      const textContent = new TextDecoder('utf-8').decode(base64ToBytes(item.contentBase64))
      if (ext === 'csv') {
        const lines = textContent.trim().split(/\r?\n/)
        const tableRows = lines
          .map((line, idx) => {
            const cells = line.split(',').map((cell) => escapeHtml(cell.replace(/^"|"$/g, '')))
            const tag = idx === 0 ? 'th' : 'td'
            return `<tr>${cells.map((cell) => `<${tag} style="border:1px solid #e2e8f0;padding:8px 10px;text-align:left;${idx === 0 ? 'background:#f8fafc;font-weight:600;' : ''}">${cell}</${tag}>`).join('')}</tr>`
          })
          .join('')
        previewBody = `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">${tableRows}</table></div>`
      } else {
        previewBody = `<pre style="white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:13px;line-height:1.75;background:#f8fafc;padding:20px;border-radius:8px;border:1px solid #e2e8f0">${escapeHtml(textContent)}</pre>`
      }
    } else if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg'].includes(ext)) {
      previewBody = `<img src="data:${escapeHtml(mime)};base64,${item.contentBase64}" style="max-width:100%;border-radius:8px;border:1px solid #e2e8f0" />`
    } else if (mime === 'application/pdf' || ext === 'pdf') {
      previewBody = `<iframe src="data:application/pdf;base64,${item.contentBase64}#toolbar=0" style="width:100%;height:72vh;border:1px solid #e2e8f0;border-radius:8px"></iframe>`
    }
  }

  return c.html(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>水印预览 · ${escapeHtml(item.paper.fileName)}</title>
  <style>
    body { margin: 0; font-family: Inter, "PingFang SC", sans-serif; background: #f1f5f9; color: #1e293b; user-select: none; }
    .topbar { background: #1D2939; color: #fff; padding: 12px 24px; display: flex; justify-content: space-between; align-items: center; font-size: 13px; }
    .badge { background: rgba(64,158,255,0.2); border: 1px solid rgba(64,158,255,0.45); padding: 2px 8px; border-radius: 999px; font-size: 11px; }
    .sheet { position: relative; max-width: 960px; margin: 24px auto; background: #fff; padding: 28px 32px; border-radius: 10px; box-shadow: 0 4px 20px rgba(15,23,42,0.08); overflow: hidden; }
    .watermark { pointer-events: none; position: fixed; inset: 0; background-image: url("data:image/svg+xml,${wmSvg}"); background-repeat: repeat; z-index: 99; }
  </style>
</head>
<body oncontextmenu="return false">
  <div class="watermark"></div>
  <div class="topbar">
    <div><strong>${escapeHtml(item.paper.fileName)}</strong> · ${escapeHtml(item.projectCode)} ${escapeHtml(item.folderName)}</div>
    <div style="display:flex;gap:10px;align-items:center">
      <span class="badge">密级：${escapeHtml(item.paper.securityLevel)}</span>
      <span class="badge">复核：${escapeHtml(item.paper.reviewStatus)}</span>
      <span style="opacity:.8">防泄密水印已开启</span>
    </div>
  </div>
  <div class="sheet">
    <div style="font-size:12px;color:#64748b;margin-bottom:16px">所属项目：${escapeHtml(item.projectName)} ｜ 上传人：${escapeHtml(item.paper.uploaderName)} ｜ 预览人：${escapeHtml(wmText)}</div>
    ${previewBody}
  </div>
</body>
</html>`)
})

// 底稿源文件下载（严格按 RBAC canDownload 校验并落审计日志）
api.get('/v1/papers/:id/download', async (c) => {
  const paperId = Number(c.req.param('id'))
  const user = c.get('user')
  const db = getDb(c.env.DB)
  const item = await getPaperWithBlob(db, paperId)
  if (!item) return c.json({ error: 'not_found', message: '底稿文件不存在' }, 404)

  const allowed = await checkPaperPermission(db, user, item.paper.projectId, item.folderCode, 'canDownload')
  if (!allowed) {
    await writeAuditLog(c, 'paper_download_denied', 'working_papers', paperId, `拦截未授权下载「${item.paper.fileName}」`)
    return c.json({ error: 'forbidden', message: `当前角色（${ROLE_LABELS[user.role]}）无权下载该目录源文件` }, 403)
  }

  await writeAuditLog(c, 'paper_download', 'working_papers', paperId, `下载底稿源文件「${item.paper.fileName}」`)
  const bytes = item.contentBase64 ? base64ToBytes(item.contentBase64) : new Uint8Array()
  c.header('Content-Type', item.paper.mimeType || 'application/octet-stream')
  c.header('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(item.paper.fileName)}`)
  return c.body(bytes)
})

// 更新附件 RBAC 权限矩阵
api.use('/v1/archive/*/folders/*/permissions', requireRoles('admin', 'partner'))
api.openapi(
  createRoute({
    method: 'patch',
    path: '/v1/archive/{id}/folders/{folderCode}/permissions',
    tags: ['审计底稿与归档 Archive'],
    summary: '实时调整目录 RBAC 附件权限矩阵（仅管理员与管理合伙人）',
    request: {
      params: z.object({
        id: z.coerce.number().int().positive().openapi({ param: { name: 'id', in: 'path' } }),
        folderCode: z.string().min(2).max(4).openapi({ param: { name: 'folderCode', in: 'path' } }),
      }),
      body: {
        content: {
          'application/json': {
            schema: z.object({
              roleKey: z.enum(PERM_ROLE_KEYS),
              permKey: z.enum(['canView', 'canPreview', 'canDownload', 'canUpload', 'canLock']),
              value: z.boolean(),
            }),
          },
        },
        required: true,
      },
    },
    responses: { 200: okJson('权限已更新'), 403: errJson('无权限'), 404: errJson('记录不存在') },
  }),
  async (c) => {
    const { id, folderCode } = c.req.valid('param')
    const { roleKey, permKey, value } = c.req.valid('json')
    const updated = await updateFolderPermission(getDb(c.env.DB), id, folderCode, roleKey, permKey, value)
    if (!updated) return c.json({ error: 'not_found', message: '权限矩阵记录不存在' }, 404)

    const permNames: Record<string, string> = {
      canView: '查看目录',
      canPreview: '水印预览',
      canDownload: '下载源文件',
      canUpload: '上传/替换',
      canLock: '归档锁定',
    }
    await writeAuditLog(
      c,
      'permission_update',
      'folder_permissions',
      `${id}/${folderCode}`,
      `${value ? '开启' : '关闭'}了「${updated.roleLabel}」对目录 ${folderCode} 的「${permNames[permKey]}」权限`,
    )
    return c.json({ data: updated }, 200)
  },
)

// ═══ 7. 系统账号与安全审计（仅 admin 可访问） ═════════════
api.use('/v1/admin/*', requireRoles('admin'))

api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/admin/users',
    tags: ['账号与安全 Admin'],
    summary: '列出所有由管理员创建的业务角色账号',
    responses: { 200: okJson('账号列表') },
  }),
  async (c) => {
    const list = await listBusinessUsers(getDb(c.env.DB))
    return c.json({ data: list }, 200)
  },
)

api.openapi(
  createRoute({
    method: 'post',
    path: '/v1/admin/users',
    tags: ['账号与安全 Admin'],
    summary: '新增业务角色账号（管理合伙人 / 项目经理 / 质控复核人 / 审计助理）',
    request: {
      body: {
        content: {
          'application/json': {
            schema: z.object({
              username: z
                .string()
                .min(3)
                .max(40)
                .regex(/^[a-zA-Z0-9._-]+$/, '账号仅允许字母、数字、点、下划线与连字符'),
              name: z.string().min(2).max(40),
              password: z.string().min(8, '密码至少 8 位').max(64),
              role: z.enum(USER_ROLES),
              staffId: z.coerce.number().int().positive().nullable().optional(),
              deptId: z.coerce.number().int().positive().nullable().optional(),
            }),
          },
        },
        required: true,
      },
    },
    responses: { 201: okJson('创建成功'), 400: errJson('参数错误或账号已存在') },
  }),
  async (c) => {
    const body = c.req.valid('json')
    if (body.username.trim().toLowerCase() === (c.env.ADMIN_USERNAME || 'admin').trim().toLowerCase()) {
      return c.json({ error: 'reserved_username', message: '不能与环境变量管理员账号同名' }, 400)
    }
    try {
      const created = await createBusinessUser(getDb(c.env.DB), body)
      await writeAuditLog(c, 'user_create', 'users', created.id, `新增账号 ${created.username}（${ROLE_LABELS[created.role]}）`)
      return c.json({ data: created }, 201)
    } catch (err) {
      const msg = err instanceof Error ? err.message : '创建账号失败'
      return c.json({ error: 'create_user_failed', message: msg.includes('UNIQUE') ? '该登录账号已存在' : msg }, 400)
    }
  },
)

api.openapi(
  createRoute({
    method: 'patch',
    path: '/v1/admin/users/{id}',
    tags: ['账号与安全 Admin'],
    summary: '编辑业务账号角色、启停状态或重置密码',
    request: {
      params: IdParam,
      body: {
        content: {
          'application/json': {
            schema: z.object({
              name: z.string().min(2).max(40).optional(),
              role: z.enum(USER_ROLES).optional(),
              staffId: z.coerce.number().int().positive().nullable().optional(),
              deptId: z.coerce.number().int().positive().nullable().optional(),
              enabled: z.boolean().optional(),
              newPassword: z.string().min(8).max(64).optional(),
            }),
          },
        },
        required: true,
      },
    },
    responses: { 200: okJson('更新成功'), 404: errJson('账号不存在') },
  }),
  async (c) => {
    const { id } = c.req.valid('param')
    const body = c.req.valid('json')
    const updated = await updateBusinessUser(getDb(c.env.DB), id, body)
    if (!updated) return c.json({ error: 'not_found', message: '账号不存在' }, 404)
    await writeAuditLog(
      c,
      'user_update',
      'users',
      id,
      `更新账号 ${updated.username}（角色=${ROLE_LABELS[updated.role]}，状态=${updated.enabled ? '启用' : '停用'}${body.newPassword ? '，已重置密码' : ''}）`,
    )
    return c.json({ data: updated }, 200)
  },
)

api.openapi(
  createRoute({
    method: 'delete',
    path: '/v1/admin/users/{id}',
    tags: ['账号与安全 Admin'],
    summary: '删除业务账号（会话即时失效）',
    request: { params: IdParam },
    responses: { 200: okJson('删除成功'), 404: errJson('账号不存在') },
  }),
  async (c) => {
    const { id } = c.req.valid('param')
    const deleted = await deleteBusinessUser(getDb(c.env.DB), id)
    if (!deleted) return c.json({ error: 'not_found', message: '账号不存在' }, 404)
    await writeAuditLog(c, 'user_delete', 'users', id, `删除业务账号 ${deleted.username}`)
    return c.json({ ok: true }, 200)
  },
)

api.openapi(
  createRoute({
    method: 'get',
    path: '/v1/admin/audit-logs',
    tags: ['账号与安全 Admin'],
    summary: '查询全站操作与安全审计日志',
    responses: { 200: okJson('审计日志列表') },
  }),
  async (c) => {
    const logs = await listAuditLogs(getDb(c.env.DB), 80)
    return c.json({ data: logs }, 200)
  },
)

// OpenAPI 3.1 文档与 Swagger UI
api.doc31('/v1/openapi.json', {
  openapi: '3.1.0',
  info: {
    title: '审翼通 AuditPro REST API',
    version: '1.0.0',
    description: '审计项目管理系统全栈接口文档（Hono + Cloudflare Workers + D1 + Drizzle ORM）。所有接口均需通过登录 Cookie 鉴权并受 RBAC 角色与附件矩阵保护。',
  },
})

api.get('/docs', swaggerUI({ url: '/api/v1/openapi.json', title: '审翼通 AuditPro API 文档' }))

export default api
