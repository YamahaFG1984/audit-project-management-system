import { describe, expect, it } from 'vitest'
import type { SessionUser } from '../src/types'
import { LoginPage } from '../src/views/login'
import { WorkspacePage } from '../src/views/workspace'

const adminUser: SessionUser = {
  id: 0,
  username: 'admin',
  name: '系统管理员',
  role: 'admin',
  staffId: null,
  deptId: null,
  isEnvAdmin: true,
}

const assistantUser: SessionUser = {
  id: 2,
  username: 'sunyue',
  name: '孙悦',
  role: 'assistant',
  staffId: 8,
  deptId: 3,
  isEnvAdmin: false,
}

describe('视图组件化 SSR 契约与权限裁剪测试', () => {
  it('admin 渲染完整工作台 DOM ID 与管理浮层', () => {
    const html = WorkspacePage({ user: adminUser }).toString()

    const requiredIds = [
      'sidebar',
      'header-breadcrumb',
      'role-scope-badge',
      'global-year',
      'global-dept',
      'nav-dashboard',
      'nav-projects',
      'nav-workload',
      'nav-finance',
      'nav-archive',
      'nav-admin',
      'view-dashboard',
      'view-projects',
      'view-workload',
      'view-finance',
      'view-archive',
      'view-admin',
      'chart-trend',
      'chart-stage',
      'chart-workload-top',
      'chart-dept',
      'chart-dept-workload',
      'chart-ar-aging',
      'project-drawer',
      'modal-new-project',
      'modal-import',
      'modal-reassign',
      'modal-finance',
      'modal-review',
      'modal-user',
      'theme-switcher',
    ]

    for (const id of requiredIds) {
      expect(html, `缺少关键 DOM ID: #${id}`).toContain(`id="${id}"`)
    }
    expect(html).toContain('账号与安全审计')
    expect(html).toContain('daisyui@5/daisyui.css')
    expect(html).toContain('data-theme="corporate"')
  })

  it('assistant 角色自动裁剪管理员与高权限新建弹窗节点', () => {
    const html = WorkspacePage({ user: assistantUser }).toString()

    expect(html).toContain('id="view-dashboard"')
    expect(html).toContain('id="view-archive"')
    expect(html).toContain('id="project-drawer"')
    expect(html).not.toContain('id="nav-admin"')
    expect(html).not.toContain('id="view-admin"')
    expect(html).not.toContain('id="modal-user"')
    expect(html).not.toContain('id="modal-new-project"')
    expect(html).not.toContain('id="modal-import"')
  })

  it('LoginPage 渲染正常且不包含任何测试账号填充', () => {
    const html = LoginPage({ error: '账号或密码错误', username: 'alice', next: '/' }).toString()
    expect(html).toContain('身份认证登录')
    expect(html).toContain('账号或密码错误')
    expect(html).toContain('value="alice"')
    expect(html).not.toContain('一键填充')
  })
})
