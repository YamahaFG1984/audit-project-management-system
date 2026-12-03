import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import type { Database } from '../db'
import {
  archiveFolders,
  auditLogs,
  folderPermissions,
  projects,
  workingPaperBlobs,
  workingPapers,
  type PermRoleKey,
  type ReviewStatus,
  type SecurityLevel,
} from '../db/schema'
import { nowCN } from '../lib/format'
import { checkPaperPermission } from '../lib/session'
import type { SessionUser } from '../types'

const ALLOWED_EXTS = new Set(['pdf', 'xlsx', 'xls', 'csv', 'docx', 'doc', 'png', 'jpg', 'jpeg', 'txt', 'md'])
export const MAX_PAPER_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB

export function isAllowedPaperFile(fileName: string): boolean {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  return ALLOWED_EXTS.has(ext)
}

export async function getProjectArchive(db: Database, user: SessionUser, projectId: number, folderCode?: string) {
  const project = await db.query.projects.findFirst({ where: eq(projects.id, projectId) })
  if (!project) return null

  const folders = await db
    .select()
    .from(archiveFolders)
    .where(eq(archiveFolders.projectId, projectId))
    .orderBy(asc(archiveFolders.folderCode))

  const activeFolder = folders.find((f) => f.folderCode === (folderCode || '03')) ?? folders[0]
  if (!activeFolder) return null

  const canView = await checkPaperPermission(db, user, projectId, activeFolder.folderCode, 'canView')

  const [files, perms, logs] = await Promise.all([
    canView
      ? db
          .select()
          .from(workingPapers)
          .where(eq(workingPapers.folderId, activeFolder.id))
          .orderBy(desc(workingPapers.id))
      : Promise.resolve([]),
    db
      .select()
      .from(folderPermissions)
      .where(and(eq(folderPermissions.projectId, projectId), eq(folderPermissions.folderCode, activeFolder.folderCode)))
      .orderBy(asc(folderPermissions.id)),
    db
      .select()
      .from(auditLogs)
      .where(inArray(auditLogs.action, ['permission_update', 'paper_upload', 'paper_download', 'paper_review', 'folder_lock']))
      .orderBy(desc(auditLogs.id))
      .limit(12),
  ])

  const myPermissions =
    user.role === 'admin'
      ? { canView: true, canPreview: true, canDownload: true, canUpload: true, canLock: true }
      : (() => {
          const row = perms.find((p) => p.roleKey === user.role)
          return {
            canView: Boolean(row?.canView),
            canPreview: Boolean(row?.canPreview),
            canDownload: Boolean(row?.canDownload),
            canUpload: Boolean(row?.canUpload),
            canLock: Boolean(row?.canLock),
          }
        })()

  return {
    project: {
      id: project.id,
      code: project.code,
      name: project.name,
      archiveStatus: project.archiveStatus,
    },
    folders,
    activeFolder,
    files,
    permissions: perms,
    myPermissions,
    logs,
  }
}

export async function toggleFolderLock(
  db: Database,
  projectId: number,
  folderCode: string,
  locked: boolean,
  actorName: string,
) {
  const folder = await db.query.archiveFolders.findFirst({
    where: and(eq(archiveFolders.projectId, projectId), eq(archiveFolders.folderCode, folderCode)),
  })
  if (!folder) return null

  await db
    .update(archiveFolders)
    .set({
      locked,
      lockedBy: locked ? actorName : '',
      lockedAt: locked ? nowCN() : '',
    })
    .where(eq(archiveFolders.id, folder.id))

  // 如果项目下 5 个目录全部锁定，同步项目归档状态为「已归档锁定」
  const allFolders = await db.select().from(archiveFolders).where(eq(archiveFolders.projectId, projectId))
  const allLocked = allFolders.length > 0 && allFolders.every((f) => (f.id === folder.id ? locked : f.locked))
  await db
    .update(projects)
    .set({
      archiveStatus: allLocked ? '已归档锁定' : '待补齐',
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId))

  return { folder, allLocked }
}

export async function uploadWorkingPaper(
  db: Database,
  input: {
    projectId: number
    folderCode: string
    fileName: string
    mimeType: string
    fileSize: number
    contentBase64: string
    securityLevel: SecurityLevel
    uploaderName: string
    uploaderUserId: number | null
  },
) {
  const folder = await db.query.archiveFolders.findFirst({
    where: and(eq(archiveFolders.projectId, input.projectId), eq(archiveFolders.folderCode, input.folderCode)),
  })
  if (!folder) throw new Error('底稿目录不存在')
  if (folder.locked) throw new Error('该目录已归档锁定，禁止上传或替换底稿')

  const [paper] = await db
    .insert(workingPapers)
    .values({
      projectId: input.projectId,
      folderId: folder.id,
      fileName: input.fileName,
      mimeType: input.mimeType || 'application/octet-stream',
      fileSize: input.fileSize,
      uploaderName: input.uploaderName,
      uploaderUserId: input.uploaderUserId,
      reviewStatus: '待复核',
      securityLevel: input.securityLevel,
    })
    .returning()

  await db.insert(workingPaperBlobs).values({
    paperId: paper.id,
    contentBase64: input.contentBase64,
  })

  return paper
}

export async function getPaperWithBlob(db: Database, paperId: number) {
  const [row] = await db
    .select({
      paper: workingPapers,
      folderCode: archiveFolders.folderCode,
      folderName: archiveFolders.name,
      projectCode: projects.code,
      projectName: projects.name,
      contentBase64: workingPaperBlobs.contentBase64,
    })
    .from(workingPapers)
    .innerJoin(archiveFolders, eq(workingPapers.folderId, archiveFolders.id))
    .innerJoin(projects, eq(workingPapers.projectId, projects.id))
    .leftJoin(workingPaperBlobs, eq(workingPaperBlobs.paperId, workingPapers.id))
    .where(eq(workingPapers.id, paperId))

  return row ?? null
}

export async function updatePaperReview(
  db: Database,
  paperId: number,
  reviewStatus: ReviewStatus,
  reviewerNote: string,
) {
  const [updated] = await db
    .update(workingPapers)
    .set({ reviewStatus, reviewerNote, updatedAt: new Date() })
    .where(eq(workingPapers.id, paperId))
    .returning()
  return updated ?? null
}

export async function updateFolderPermission(
  db: Database,
  projectId: number,
  folderCode: string,
  roleKey: PermRoleKey,
  permKey: 'canView' | 'canPreview' | 'canDownload' | 'canUpload' | 'canLock',
  value: boolean,
) {
  const [updated] = await db
    .update(folderPermissions)
    .set({ [permKey]: value, updatedAt: new Date() })
    .where(
      and(
        eq(folderPermissions.projectId, projectId),
        eq(folderPermissions.folderCode, folderCode),
        eq(folderPermissions.roleKey, roleKey),
      ),
    )
    .returning()
  return updated ?? null
}
