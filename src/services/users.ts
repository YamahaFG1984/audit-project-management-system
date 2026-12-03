import { desc, eq } from 'drizzle-orm'
import type { Database } from '../db'
import { auditLogs, departments, staff, users, type BusinessRole } from '../db/schema'
import { hashPassword } from '../lib/auth'

export async function listBusinessUsers(db: Database) {
  return db
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      role: users.role,
      staffId: users.staffId,
      staffName: staff.name,
      deptId: users.deptId,
      deptName: departments.name,
      enabled: users.enabled,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .leftJoin(staff, eq(users.staffId, staff.id))
    .leftJoin(departments, eq(users.deptId, departments.id))
    .orderBy(desc(users.id))
}

export async function createBusinessUser(
  db: Database,
  input: {
    username: string
    name: string
    password: string
    role: BusinessRole
    staffId?: number | null
    deptId?: number | null
  },
) {
  const username = input.username.trim().toLowerCase()
  const passwordHash = await hashPassword(input.password)
  const [created] = await db
    .insert(users)
    .values({
      username,
      name: input.name.trim(),
      passwordHash,
      role: input.role,
      staffId: input.staffId ?? null,
      deptId: input.deptId ?? null,
      enabled: true,
    })
    .returning({
      id: users.id,
      username: users.username,
      name: users.name,
      role: users.role,
      enabled: users.enabled,
    })
  return created
}

export async function updateBusinessUser(
  db: Database,
  userId: number,
  patch: {
    name?: string
    role?: BusinessRole
    staffId?: number | null
    deptId?: number | null
    enabled?: boolean
    newPassword?: string
  },
) {
  const existing = await db.query.users.findFirst({ where: eq(users.id, userId) })
  if (!existing) return null

  const updateValues: Partial<typeof users.$inferInsert> = {
    name: patch.name?.trim() ?? existing.name,
    role: patch.role ?? existing.role,
    staffId: patch.staffId !== undefined ? patch.staffId : existing.staffId,
    deptId: patch.deptId !== undefined ? patch.deptId : existing.deptId,
    enabled: patch.enabled !== undefined ? patch.enabled : existing.enabled,
    updatedAt: new Date(),
  }

  if (patch.newPassword) {
    updateValues.passwordHash = await hashPassword(patch.newPassword)
  }

  const [updated] = await db
    .update(users)
    .set(updateValues)
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      username: users.username,
      name: users.name,
      role: users.role,
      enabled: users.enabled,
    })

  return updated
}

export async function deleteBusinessUser(db: Database, userId: number) {
  const [deleted] = await db.delete(users).where(eq(users.id, userId)).returning({
    id: users.id,
    username: users.username,
  })
  return deleted ?? null
}

export async function listAuditLogs(db: Database, limit = 80) {
  return db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(limit)
}
