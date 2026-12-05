import type { SessionUser } from '../types'
import { WorkspaceLayout } from './layout'
import { WorkspaceOverlays } from './modals'
import { AdminSection } from './sections/admin'
import { ArchiveSection } from './sections/archive'
import { DashboardSection } from './sections/dashboard'
import { FinanceSection } from './sections/finance'
import { ProjectsSection } from './sections/projects'
import { WorkloadSection } from './sections/workload'

/** 工作台总装配页面：按当前登录角色组合布局、业务视图与交互浮层 */
export function WorkspacePage({ user }: { user: SessionUser }) {
  const isAdmin = user.role === 'admin'
  const canCreateOrEdit = ['admin', 'partner', 'manager'].includes(user.role)

  return (
    <WorkspaceLayout
      user={user}
      isAdmin={isAdmin}
      canCreateOrEdit={canCreateOrEdit}
      overlays={<WorkspaceOverlays isAdmin={isAdmin} canCreateOrEdit={canCreateOrEdit} />}
    >
      <DashboardSection />
      <ProjectsSection canCreateOrEdit={canCreateOrEdit} />
      <WorkloadSection />
      <FinanceSection />
      <ArchiveSection />
      {isAdmin && <AdminSection />}
    </WorkspaceLayout>
  )
}
