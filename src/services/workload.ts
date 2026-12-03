import { and, asc, eq } from 'drizzle-orm'
import type { Database } from '../db'
import { departments, projectAssignments, projects, staff } from '../db/schema'

export async function getWorkloadOverview(db: Database, fiscalYear: number, deptId?: number) {
  const [deptRows, staffRows, assignRows] = await Promise.all([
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
      .where(deptId ? and(eq(staff.status, 'active'), eq(staff.deptId, deptId)) : eq(staff.status, 'active'))
      .orderBy(asc(staff.id)),
    db
      .select({
        assignmentId: projectAssignments.id,
        projectId: projects.id,
        projectCode: projects.code,
        projectName: projects.name,
        staffId: projectAssignments.staffId,
        projectRole: projectAssignments.projectRole,
        assignedHours: projectAssignments.assignedHours,
      })
      .from(projectAssignments)
      .innerJoin(projects, eq(projectAssignments.projectId, projects.id))
      .where(eq(projects.fiscalYear, fiscalYear)),
  ])

  const staffList = staffRows.map((s) => {
    const items = assignRows.filter((a) => a.staffId === s.id)
    const assignedHours = items.reduce((sum, x) => sum + x.assignedHours, 0)
    const loadRate = s.stdHours > 0 ? Math.round((assignedHours / s.stdHours) * 100) : 0
    const status = loadRate > 100 ? '超负荷' : loadRate >= 80 ? '饱和' : '空闲'
    return {
      ...s,
      assignedHours,
      loadRate,
      status,
      projects: items.map((x) => ({
        assignmentId: x.assignmentId,
        projectId: x.projectId,
        projectCode: x.projectCode,
        projectName: x.projectName,
        projectRole: x.projectRole,
        assignedHours: x.assignedHours,
      })),
    }
  })

  const overloadCount = staffList.filter((s) => s.loadRate > 100).length
  const saturatedCount = staffList.filter((s) => s.loadRate <= 100 && s.loadRate >= 80).length
  const freeCount = staffList.length - overloadCount - saturatedCount

  // 各部门平均负荷（计算全部部门用于对比柱图）
  const allStaff = await db
    .select({ id: staff.id, deptId: staff.deptId, stdHours: staff.stdHours })
    .from(staff)
    .where(eq(staff.status, 'active'))

  const deptAverages = deptRows.map((d) => {
    const members = allStaff.filter((s) => s.deptId === d.id)
    if (!members.length) return { deptId: d.id, deptName: d.name, avgLoadRate: 0 }
    const totalRate = members.reduce((sum, m) => {
      const hrs = assignRows.filter((a) => a.staffId === m.id).reduce((h, x) => h + x.assignedHours, 0)
      return sum + (m.stdHours > 0 ? (hrs / m.stdHours) * 100 : 0)
    }, 0)
    return {
      deptId: d.id,
      deptName: d.name,
      avgLoadRate: Math.round(totalRate / members.length),
    }
  })

  return {
    summary: {
      totalStaff: staffList.length,
      overloadCount,
      saturatedCount,
      freeCount,
    },
    deptAverages,
    staffList: staffList.sort((a, b) => b.loadRate - a.loadRate),
  }
}

export async function reassignProjectWorkload(
  db: Database,
  input: { fromStaffId: number; toStaffId: number; projectId: number; hours: number },
) {
  if (input.fromStaffId === input.toStaffId) {
    throw new Error('转出人员与接收人员不能相同')
  }

  const fromAssign = await db.query.projectAssignments.findFirst({
    where: and(eq(projectAssignments.staffId, input.fromStaffId), eq(projectAssignments.projectId, input.projectId)),
  })
  if (!fromAssign) {
    throw new Error('未找到该人员在此项目上的工时分配记录')
  }

  const transferHours = Math.max(8, Math.min(fromAssign.assignedHours, input.hours))
  const remainHours = fromAssign.assignedHours - transferHours

  if (remainHours <= 0) {
    await db.delete(projectAssignments).where(eq(projectAssignments.id, fromAssign.id))
  } else {
    await db
      .update(projectAssignments)
      .set({ assignedHours: remainHours })
      .where(eq(projectAssignments.id, fromAssign.id))
  }

  const toAssign = await db.query.projectAssignments.findFirst({
    where: and(eq(projectAssignments.staffId, input.toStaffId), eq(projectAssignments.projectId, input.projectId)),
  })

  if (toAssign) {
    await db
      .update(projectAssignments)
      .set({ assignedHours: toAssign.assignedHours + transferHours })
      .where(eq(projectAssignments.id, toAssign.id))
  } else {
    await db.insert(projectAssignments).values({
      projectId: input.projectId,
      staffId: input.toStaffId,
      projectRole: fromAssign.projectRole,
      assignedHours: transferHours,
    })
  }

  const [fromStaff, toStaff, proj] = await Promise.all([
    db.query.staff.findFirst({ where: eq(staff.id, input.fromStaffId) }),
    db.query.staff.findFirst({ where: eq(staff.id, input.toStaffId) }),
    db.query.projects.findFirst({ where: eq(projects.id, input.projectId) }),
  ])

  return {
    transferHours,
    fromName: fromStaff?.name ?? String(input.fromStaffId),
    toName: toStaff?.name ?? String(input.toStaffId),
    projectName: proj?.name ?? String(input.projectId),
    projectCode: proj?.code ?? String(input.projectId),
  }
}
