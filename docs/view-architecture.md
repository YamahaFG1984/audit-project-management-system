# 审翼通 AuditPro · 视图层组件化架构设计文档

## 1. 背景与重构动机

首版实现中，[src/views/workspace.tsx](../src/views/workspace.tsx) 单个文件承载了 HTML 文档壳、侧边栏、顶部导航栏、6 大业务视图以及 7 个弹窗/抽屉，代码量达到 **1,147 行**；同时 [src/routes/auth.tsx](../src/routes/auth.tsx) 将 `LoginPage` JSX 模板与登录鉴权路由逻辑耦合在一起。

虽然 Hono JSX 在服务端编译渲染（零客户端框架运行时开销），但过长的单文件视图存在以下工程问题：
- **关注点混杂**：布局导航、业务视图、表单弹窗、路由逻辑交织，修改局部样式（例如顶栏间距）需要在一千多行文件中定位。
- **重复模板多**：侧边栏菜单项（6 处）、模态框遮罩与标题栏（6 处）、统计摘要卡片（7 处）存在大量重复结构。
- **团队协作与评审不便**：单一视图文件不利于多人并行维护不同业务模块，也不利于面试或代码评审快速理解模块边界。

---

## 2. 分层设计原则

本次重构遵循 **「路由与视图分离、布局与业务解耦、重复结构原子化、DOM 契约零破坏」** 四项原则，将 `src/views/` 划分为 4 个清晰层级：

```mermaid
flowchart TD
  Routes["路由层 src/routes/<br/>auth.tsx / app.tsx"] --> Pages["页面入口层<br/>login.tsx / workspace.tsx"]
  Pages --> Layout["布局骨架层<br/>layout.tsx (WorkspaceLayout / Sidebar / TopHeader)"]
  Pages --> Sections["业务视图层 src/views/sections/<br/>dashboard / projects / workload / finance / archive / admin"]
  Pages --> Modals["浮层交互层<br/>modals.tsx (DetailDrawer + 6 Modals)"]
  Layout --> Primitives["基础原语层<br/>components.tsx (NavItem / ModalDialog / ModalFooter / StatCard)"]
  Sections --> Primitives
  Modals --> Primitives
```

### 各层职责边界

| 层级 | 文件 | 职责说明 |
| --- | --- | --- |
| **基础原语层** | `src/views/components.tsx` | 抽离高频复用且无业务逻辑的纯展示组件：`NavItem`（侧边栏菜单项）、`ModalDialog`（统一遮罩与标题栏）、`ModalFooter`（统一取消/确认操作栏）、`StatCard`（指标摘要卡） |
| **布局骨架层** | `src/views/layout.tsx` | 负责 `<html>/<head>/<body>`、全局 Toast 容器、`window.__CURRENT_USER__` 注入、`Sidebar` 侧边栏与 `TopHeader` 顶栏，通过 `children` 和 `overlays` 插槽承载内容 |
| **业务视图层** | `src/views/sections/*.tsx` | 按 6 个业务领域独立拆分（驾驶舱、项目台账、人员负荷、产值回款、底稿归档、账号安全），每个文件控制在 70~180 行，修改单个业务模块互不影响 |
| **浮层交互层** | `src/views/modals.tsx` | 集中管理项目详情抽屉 `ProjectDetailDrawer` 及 6 个业务弹窗（新建立项、Excel 导入、人员调配、回款登记、三级复核、账号管理），统一复用 `ModalDialog` |
| **页面入口层** | `src/views/workspace.tsx`、`src/views/login.tsx` | `workspace.tsx` 退化为 ~40 行总装配组件；`login.tsx` 承接原 `auth.tsx` 中的登录页模板，使 `src/routes/auth.tsx` 专注认证与限流逻辑 |

---

## 3. 目标目录结构

```text
src/views/
├── components.tsx          # 通用无状态 JSX 原语（NavItem / ModalDialog / ModalFooter / StatCard）
├── layout.tsx              # 页面壳、Sidebar、TopHeader
├── login.tsx               # 独立登录页视图（从 routes/auth.tsx 抽离）
├── modals.tsx              # 项目详情抽屉 + 6 个业务模态框
├── workspace.tsx           # 工作台总装配入口（组合 Layout + Sections + Overlays）
└── sections/
    ├── dashboard.tsx       # 经营驾驶舱（5 KPI + 4 ECharts 容器 + 速览表 + 预警待办）
    ├── projects.tsx        # 项目立项与台账（多维筛选 + 操作栏 + 台账表）
    ├── workload.tsx        # 人员负荷统计（4 统计卡 + 部门柱图 + 并发负荷明细表）
    ├── finance.tsx         # 产值核算与回款（3 财务汇总卡 + 账龄图 + 明细台账）
    ├── archive.tsx         # 审计底稿与归档（目录树 + 上传 + 文件表 + RBAC 权限矩阵）
    └── admin.tsx           # 账号与安全审计（业务账号表 + 全站审计日志表）
```

---

## 4. 前后端 DOM 契约与权限渲染边界

### 4.1 DOM ID 零破坏契约
前端脚本 [public/static/app.js](../public/static/app.js) 通过固定 DOM ID 与 `window.*` 事件处理函数绑定交互。重构**严禁变更任何已有 DOM ID 与全局回调名**：
- **视图容器**：`#view-dashboard`、`#view-projects`、`#view-workload`、`#view-finance`、`#view-archive`、`#view-admin`
- **导航与全局控件**：`#sidebar`、`#collapse-icon`、`#nav-*`、`#header-breadcrumb`、`#role-scope-badge`、`#global-year`、`#global-dept`、`#toast-container`
- **图表挂载点**：`#chart-trend`、`#chart-stage`、`#chart-workload-top`、`#chart-dept`、`#chart-dept-workload`、`#chart-ar-aging`
- **表格与列表容器**：`#dashboard-project-tbody`、`#risk-todo-list`、`#full-projects-tbody`、`#workload-tbody`、`#finance-tbody`、`#archive-tree`、`#archive-files-tbody`、`#perm-matrix-tbody`、`#perm-log-list`、`#admin-users-tbody`、`#admin-logs-tbody`
- **抽屉与弹窗**：`#project-drawer`、`#project-drawer-backdrop`、`#drawer-content`、`#modal-new-project`、`#modal-import`、`#modal-reassign`、`#modal-finance`、`#modal-review`、`#modal-user`

### 4.2 双层权限控制保持不变
- **服务端视图裁剪**：`WorkspacePage` 根据当前登录会话 `user.role` 计算 `isAdmin` 与 `canCreateOrEdit` 并向下透传；非 `admin` 角色不会在 HTML 中下发 `#nav-admin`、`#view-admin` 和 `#modal-user` 节点。
- **后端 API 强鉴权**：所有敏感写操作与下载仍由 `requireRoles` 与 `checkPaperPermission` 强制拦截，避免仅靠前端隐藏按钮产生越权风险。

---

## 5. 验证策略

1. **静态类型检查**：执行 `npm run typecheck` 确保 Hono JSX Props 与 `Child` 类型 100% 通过严格模式校验。
2. **新增视图 SSR 回归测试**：在 [test/core.test.ts](../test/core.test.ts) 中新增 `WorkspacePage` 与 `LoginPage` 的直接渲染断言：
   - 验证 `admin` 角色渲染出的 HTML 包含全部核心视图、图表、弹窗 DOM ID 以及 `账号与安全审计` 区块。
   - 验证 `assistant` 角色渲染出的 HTML **不包含** `#view-admin`、`#modal-user`、`#modal-new-project` 等高权限节点。
   - 验证 `LoginPage` 渲染结果不包含任何测试账号提示或快捷填充。
3. **运行测试套件**：执行 `npm run test` 确保全部单元测试与 SSR 视图测试通过。
