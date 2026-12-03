import type { BusinessRole } from './db/schema'

export type Role = 'admin' | BusinessRole

export type SessionUser = {
  id: number // 0 表示环境变量配置的超级管理员
  username: string
  name: string
  role: Role
  staffId: number | null
  deptId: number | null
  isEnvAdmin: boolean
}

export type AppEnv = {
  Bindings: CloudflareBindings & {
    JWT_SECRET: string
    ADMIN_USERNAME: string
    ADMIN_PASSWORD: string
  }
  Variables: {
    user: SessionUser
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: '系统管理员',
  partner: '管理合伙人',
  manager: '项目经理',
  reviewer: '质控复核人',
  assistant: '审计助理',
}

export const ROLE_SCOPE_BADGE: Record<Role, string> = {
  admin: '全所数据 · 账号安全与绝密底稿最高权限',
  partner: '全所经营看板 · 产值回款与绝密底稿权限',
  manager: '项目立项台账 · 产值回款与底稿管理权限',
  reviewer: '三级质控复核 · 归档锁定与审计查阅权限',
  assistant: '项目任务执行 · 水印预览与底稿上传权限',
}
