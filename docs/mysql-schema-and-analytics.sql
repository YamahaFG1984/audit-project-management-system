-- ============================================================================
-- 审翼通 AuditPro · 审计项目管理系统
-- MySQL 8.0 规范业务库表设计（DDL）与核心复杂汇总统计 SQL
-- 说明：线上演示运行于 Cloudflare D1 (SQLite)，本文件提供等效 MySQL 8.0
-- 生产迁移脚本与核心多维聚合查询（产值趋势、人员负荷、部门达成、应收账龄）。
-- ============================================================================

CREATE DATABASE IF NOT EXISTS auditpro DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE auditpro;

-- 1. 业务部门与年度产值目标
CREATE TABLE departments (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(32) NOT NULL UNIQUE COMMENT '部门编码',
  name VARCHAR(64) NOT NULL UNIQUE COMMENT '部门名称',
  target_output_2025 DECIMAL(12,2) NOT NULL DEFAULT 500.00 COMMENT '2025目标产值(万元)',
  target_output_2026 DECIMAL(12,2) NOT NULL DEFAULT 600.00 COMMENT '2026目标产值(万元)',
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB COMMENT='业务部门表';

-- 2. 审计人员表
CREATE TABLE staff (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  emp_code VARCHAR(32) NOT NULL UNIQUE COMMENT '工号',
  name VARCHAR(64) NOT NULL COMMENT '姓名',
  rank_title VARCHAR(64) NOT NULL COMMENT '职级',
  dept_id BIGINT UNSIGNED NOT NULL,
  std_hours INT NOT NULL DEFAULT 160 COMMENT '月标准工时',
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_staff_dept (dept_id),
  CONSTRAINT fk_staff_dept FOREIGN KEY (dept_id) REFERENCES departments(id)
) ENGINE=InnoDB COMMENT='审计人员档案表';

-- 3. 审计项目台账主表
CREATE TABLE projects (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(32) NOT NULL UNIQUE COMMENT '项目编号，如 AUD-2026-001',
  name VARCHAR(160) NOT NULL COMMENT '项目名称',
  client_name VARCHAR(160) NOT NULL COMMENT '被审计单位',
  biz_type ENUM('年报审计','IPO专项','税务鉴证','内控审计') NOT NULL,
  dept_id BIGINT UNSIGNED NOT NULL,
  manager_id BIGINT UNSIGNED NOT NULL,
  fiscal_year SMALLINT NOT NULL DEFAULT 2026,
  stage ENUM('立项分配','现场外勤','底稿编制','三级复核','报告出具','归档结项') NOT NULL DEFAULT '立项分配',
  progress TINYINT UNSIGNED NOT NULL DEFAULT 10 COMMENT '完工百分比 0-100',
  contract_amount DECIMAL(12,2) NOT NULL COMMENT '合同额(万元)',
  output_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT '已确认产值(万元)',
  collected_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT '已回款金额(万元)',
  archive_status ENUM('编制中','待补齐','已归档锁定') NOT NULL DEFAULT '编制中',
  start_date DATE NOT NULL,
  due_date DATE NOT NULL COMMENT '计划交付日期',
  overdue TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否逾期预警',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_projects_year_dept (fiscal_year, dept_id),
  INDEX idx_projects_stage (stage),
  INDEX idx_projects_manager (manager_id),
  CONSTRAINT fk_proj_dept FOREIGN KEY (dept_id) REFERENCES departments(id),
  CONSTRAINT fk_proj_mgr FOREIGN KEY (manager_id) REFERENCES staff(id)
) ENGINE=InnoDB COMMENT='审计项目台账表';

-- 4. 人员项目工时分配表（并发负荷核心表）
CREATE TABLE project_assignments (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  staff_id BIGINT UNSIGNED NOT NULL,
  project_role VARCHAR(32) NOT NULL DEFAULT '审计员',
  assigned_hours INT NOT NULL DEFAULT 32 COMMENT '分配工时(小时)',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_proj_staff (project_id, staff_id),
  INDEX idx_assign_staff (staff_id),
  CONSTRAINT fk_assign_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='审计人员项目工时分配表';

-- 5. 产值确认与回款流水表
CREATE TABLE collection_records (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  record_type ENUM('collection','output_confirm') NOT NULL,
  amount DECIMAL(12,2) NOT NULL COMMENT '发生额(万元)',
  occurred_on DATE NOT NULL COMMENT '入账日期',
  invoice_no VARCHAR(64) NOT NULL DEFAULT '',
  progress_snapshot TINYINT UNSIGNED NULL,
  remark VARCHAR(255) NOT NULL DEFAULT '',
  created_by VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_col_proj_date (project_id, occurred_on),
  CONSTRAINT fk_col_proj FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='产值确认与回款流水表';

-- ============================================================================
-- 核心复杂汇总统计 SQL 示例
-- ============================================================================

-- 【统计 1】年度月度产值确认、回款金额及回款率趋势分析（含 12 月补零 CTE）
WITH RECURSIVE months AS (
  SELECT 1 AS m
  UNION ALL
  SELECT m + 1 FROM months WHERE m < 12
),
monthly_agg AS (
  SELECT
    MONTH(cr.occurred_on) AS m,
    SUM(CASE WHEN cr.record_type = 'output_confirm' THEN cr.amount ELSE 0 END) AS output_val,
    SUM(CASE WHEN cr.record_type = 'collection' THEN cr.amount ELSE 0 END) AS collect_val
  FROM collection_records cr
  INNER JOIN projects p ON p.id = cr.project_id
  WHERE YEAR(cr.occurred_on) = 2026
    -- 可选部门筛选: AND p.dept_id = ?
  GROUP BY MONTH(cr.occurred_on)
)
SELECT
  CONCAT(months.m, '月') AS period_label,
  ROUND(COALESCE(a.output_val, 0), 1) AS output_amount,
  ROUND(COALESCE(a.collect_val, 0), 1) AS collected_amount,
  CASE
    WHEN COALESCE(a.output_val, 0) > 0
      THEN ROUND(COALESCE(a.collect_val, 0) / a.output_val * 100, 1)
    ELSE 0
  END AS collection_rate
FROM months
LEFT JOIN monthly_agg a ON a.m = months.m
ORDER BY months.m;

-- 【统计 2】审计人员并发项目负荷率排行与超载分级（窗口函数 + 聚合）
SELECT
  s.emp_code,
  s.name,
  s.rank_title,
  d.name AS dept_name,
  COUNT(DISTINCT CASE WHEN p.stage <> '归档结项' THEN pa.project_id END) AS active_project_cnt,
  COALESCE(SUM(CASE WHEN p.stage <> '归档结项' THEN pa.assigned_hours ELSE 0 END), 0) AS assigned_hours,
  s.std_hours,
  ROUND(COALESCE(SUM(CASE WHEN p.stage <> '归档结项' THEN pa.assigned_hours ELSE 0 END), 0) / s.std_hours * 100, 1) AS load_rate,
  CASE
    WHEN COALESCE(SUM(CASE WHEN p.stage <> '归档结项' THEN pa.assigned_hours ELSE 0 END), 0) > s.std_hours THEN '超负荷'
    WHEN COALESCE(SUM(CASE WHEN p.stage <> '归档结项' THEN pa.assigned_hours ELSE 0 END), 0) >= s.std_hours * 0.8 THEN '饱和'
    ELSE '空闲'
  END AS load_status,
  DENSE_RANK() OVER (
    ORDER BY COALESCE(SUM(CASE WHEN p.stage <> '归档结项' THEN pa.assigned_hours ELSE 0 END), 0) / s.std_hours DESC
  ) AS load_rank
FROM staff s
INNER JOIN departments d ON d.id = s.dept_id
LEFT JOIN project_assignments pa ON pa.staff_id = s.id
LEFT JOIN projects p ON p.id = pa.project_id AND p.fiscal_year = 2026
WHERE s.status = 'active'
GROUP BY s.id, d.name
ORDER BY load_rate DESC;

-- 【统计 3】各业务部门产值目标达成率与回款率多维对比
SELECT
  d.name AS dept_name,
  d.target_output_2026 AS target_output,
  COUNT(p.id) AS project_count,
  ROUND(COALESCE(SUM(p.contract_amount), 0), 1) AS contract_total,
  ROUND(COALESCE(SUM(p.output_amount), 0), 1) AS output_total,
  ROUND(COALESCE(SUM(p.collected_amount), 0), 1) AS collected_total,
  ROUND(COALESCE(SUM(p.output_amount), 0) / NULLIF(d.target_output_2026, 0) * 100, 1) AS target_achieve_rate,
  ROUND(COALESCE(SUM(p.collected_amount), 0) / NULLIF(SUM(p.output_amount), 0) * 100, 1) AS collection_rate
FROM departments d
LEFT JOIN projects p ON p.dept_id = d.id AND p.fiscal_year = 2026
GROUP BY d.id
ORDER BY d.sort_order;

-- 【统计 4】应收账款账龄分布（按未回款余额 + 最近一次确认/到期天数分段）
SELECT
  aging_bucket,
  ROUND(SUM(ar_balance), 1) AS total_ar
FROM (
  SELECT
    GREATEST(p.output_amount - p.collected_amount, 0) AS ar_balance,
    CASE
      WHEN DATEDIFF(CURDATE(), COALESCE(MAX(cr.occurred_on), p.start_date)) <= 30 THEN '30天内'
      WHEN DATEDIFF(CURDATE(), COALESCE(MAX(cr.occurred_on), p.start_date)) <= 90 THEN '31-90天'
      WHEN DATEDIFF(CURDATE(), COALESCE(MAX(cr.occurred_on), p.start_date)) <= 180 THEN '91-180天'
      ELSE '180天以上'
    END AS aging_bucket
  FROM projects p
  LEFT JOIN collection_records cr ON cr.project_id = p.id
  WHERE p.output_amount > p.collected_amount
  GROUP BY p.id
) t
GROUP BY aging_bucket;
