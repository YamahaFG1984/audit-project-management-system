# 审翼通 AuditPro · 审计项目管理系统

基于 **Hono + Cloudflare Workers + D1 + Drizzle ORM** 的全栈审计项目管理系统，覆盖会计师事务所 / 内审部门从**项目立项分配、任务进度跟踪、人员负荷调配、项目台账、产值核算与回款、审计底稿归档与附件 RBAC 权限**到**多维经营驾驶舱与操作审计**的完整业务闭环。

## 技术选型

| 层级 | 选型 | 说明 |
| --- | --- | --- |
| 运行时 | Cloudflare Workers | 全球边缘节点、零运维部署，免费额度即可支撑线上演示 |
| Web 框架 | Hono + `@hono/zod-openapi` | 轻量、Web 标准 API、内置 JSX / JWT / CSRF / 安全响应头，自动生成 `/api/docs` Swagger UI |
| 视图与交互 | `hono/jsx` + 原生 JS + Tailwind + ECharts 5 + SheetJS | 零前端构建步骤，Element Plus 风格财务审计 B 端界面，支持真实 `.xlsx/.csv` 导入导出 |
| 数据库 | Cloudflare D1（SQLite）+ Drizzle ORM | 12 张规范化业务表，附带等效 MySQL 8.0 建表与复杂汇总统计 SQL（见 [docs/mysql-schema-and-analytics.sql](docs/mysql-schema-and-analytics.sql)） |
| 文件存储 | D1 独立 Blob 表（`working_paper_blobs`） | 元数据与二进制内容分离，支持 ≤2MB 真实底稿上传、在线动态水印预览与受控下载，零 R2 开通成本 |

## 岗位职责与系统功能对照

| 核心职责 | 本系统实现 |
| --- | --- |
| 数据库设计与复杂汇总统计 SQL | 12 张关联业务表（部门、人员、账号、项目、任务、工时分配、回款产值流水、底稿目录、底稿元数据/内容、RBAC 矩阵、审计日志）；驾驶舱/负荷/账龄全部真实 SQL 汇总，并附 [MySQL 8.0 对照脚本](docs/mysql-schema-and-analytics.sql) |
| 项目立项分配与任务进度跟踪 | 新建立项自动生成项目编号、6 步标准审计里程碑任务、项目经理初始工时、5 级底稿目录与默认权限矩阵；详情抽屉勾选任务状态自动联动项目完工进度与确认产值 |
| 审计人员项目负荷统计与调配 | 基于 `project_assignments` 汇总并发项目数、已分配工时与负荷率（超载 >100% 红线告警），支持跨人员工时转派调配并即时更新看板 |
| 产值核算与回款跟踪 | 按完工百分比确认产值、登记回款流水与发票号、自动计算应收余额与逾期预警、4 区间应收账款账龄柱图分析 |
| 审计底稿归档与附件权限管理 | 5 级标准化底稿目录、真实文件上传入库、三级复核流转、归档防篡改锁定、在线防截屏动态水印预览；角色 × 目录 × 5 维 RBAC 权限矩阵实时配置且后端严格鉴权拦截 |
| Excel 导入导出与多维可视化看板 | ECharts 5 趋势/环图/负荷/部门对比/账龄 5 大图表联动年度与部门口径；支持标准模板下载、SheetJS `.xlsx/.csv` 解析校验导入、防公式注入 UTF-8 BOM CSV 导出 |

## 安全设计

- **强制登录拦截**：未登录访问任意页面自动重定向至 `/login`，访问 `/api/v1/*` 返回 `401`；登录页不暴露测试账号或快捷填充。
- **环境变量超级管理员**：`ADMIN_USERNAME` 与 `ADMIN_PASSWORD` 通过 `.dev.vars` / `wrangler secret` 注入，常量时间校验；JWT 中携带密码指纹，修改环境变量密码后旧管理员会话自动失效。
- **业务账号生命周期管理**：`admin` 登录后可在「账号与安全审计」模块创建/编辑/启停/重置密码/删除业务角色账号（管理合伙人、项目经理、质控复核人、审计助理），停用或改密后会话即时失效。
- **密码与限流**：业务账号密码采用 PBKDF2-SHA256（10 万次迭代 + 16 字节随机盐 + 常量时间比较 + 账号不存在占位防枚举）；同 IP 15 分钟登录失败 5 次自动锁定，IP 仅存加盐哈希。
- **全站防护**：HS256 JWT `HttpOnly; SameSite=Lax; Secure` Cookie、`hono/csrf`、`hono/secure-headers`、CSV 公式注入转义、全链路安全审计日志。

## 本地开发

```bash
npm install
cp .dev.vars.example .dev.vars     # 编辑 JWT_SECRET / ADMIN_USERNAME / ADMIN_PASSWORD
npm run db:migrate:local           # 执行 D1 本地建表迁移
npm run db:seed:local              # 导入演示业务数据（不含默认业务用户）
npm run dev                        # 启动本地服务：http://localhost:8787
```

- 登录入口：`http://localhost:8787/login`
- OpenAPI 文档（需登录后访问）：`http://localhost:8787/api/docs`

## 部署到 Cloudflare

Cloudflare 免费版即可完整运行本项目（Workers + D1 + Static Assets，无需绑卡开通 R2）。以下所有命令均在项目根目录执行。

### 1. 登录 Cloudflare

- **方式 A（本机有浏览器）**：
  ```bash
  npx wrangler login
  ```
- **方式 B（远程 Linux 服务器无浏览器，使用 API Token）**：
  前往 Cloudflare 控制台 → 右上角头像 → **My Profile → API Tokens → Create Token**，确认令牌至少勾选以下权限：
  - **Account** → `D1: Edit` / `D1: Read`（创建、迁移与写入 D1 数据库必需；默认 Workers 模板不含此项，缺少会报 `code: 10000`）
  - **Account** → `Workers Scripts: Edit` / `Read`
  - **Account** → `Workers Observability: Edit`
  - **Account** → `Account Settings: Read`
  - **User** → `User Details: Read`、`Memberships: Read`
  - **Zone**（如需自定义域名路由）→ `Workers Routes: Edit`

  保存后在终端导入并校验：
  ```bash
  export CLOUDFLARE_API_TOKEN="你的_API_TOKEN"
  npx wrangler whoami
  ```

### 2. 创建远程 D1 数据库并配置 `wrangler.jsonc`

```bash
npx wrangler d1 create auditpro-db
```

> **注意**：当终端询问 `? Would you like Wrangler to add it on your behalf? › (Y/n)` 时请输入 **`n`**（Wrangler 自动生成的默认 binding 为 `auditpro_db`，而本项目代码使用 `DB`）。请手动将输出的 `database_id` 填入 `wrangler.jsonc` 中 `d1_databases[0].database_id`。

### 3. 执行远程建表迁移与演示数据初始化

```bash
npm run db:migrate:remote    # 提示确认时输入 y
npm run db:seed:remote       # 写入业务演示数据（users 表保持为空，不预置明文账号）
```

### 4. 发布 Worker 服务

```bash
npm run deploy
```

发布成功后终端会打印线上访问地址，例如：`https://auditpro-system.<你的子域名>.workers.dev`。

### 5. 注入生产环境密钥（Secret）

以下 3 条命令将敏感配置加密写入 Cloudflare 云端（相当于线上版 `.dev.vars`，不进入代码仓库，写入后实时生效）：

```bash
# 1. 自动生成 32 字节随机字符串并写入 JWT_SECRET（用于 JWT Cookie 签名与 IP 哈希加盐，无需记忆）
openssl rand -base64 32 | npx wrangler secret put JWT_SECRET

# 2. 交互输入超级管理员登录账号（如 admin）
npx wrangler secret put ADMIN_USERNAME

# 3. 交互输入超级管理员强密码（输入时不回显；后续重新执行可改密并自动使旧管理员会话失效）
npx wrangler secret put ADMIN_PASSWORD
```

### 6. 上线验证与后续维护

1. 访问线上地址，确认未登录时自动跳转至 `/login`。
2. 使用第 5 步设置的 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 登录系统。
3. 进入左侧 **「账号与安全审计」**，按需创建「管理合伙人 / 项目经理 / 质控复核人 / 审计助理」账号，并可打开 `/api/docs` 查看 Swagger OpenAPI 文档。
4. **绑定自有域名（可选）**：Cloudflare 控制台 → **Workers & Pages** → `auditpro-system` → **Settings → Domains & Routes → Add Custom Domain**。
5. **后续迭代更新**：修改代码后只需重新运行 `npm run deploy`；如新增了 Drizzle 迁移文件，先执行 `npm run db:migrate:remote` 再部署。
