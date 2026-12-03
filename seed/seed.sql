-- ============================================================================
-- 审翼通 AuditPro · 演示初始化数据
-- 注意：users 表不预置任何账号，admin 账号通过环境变量配置，
-- 其余角色账号（管理合伙人/项目经理/质控复核人/审计助理）由 admin 登录后添加。
-- ============================================================================

-- 1. 业务部门与年度产值目标（万元）
INSERT OR IGNORE INTO departments (id, code, name, target_output_2025, target_output_2026, sort_order) VALUES
  (1, 'AUDIT1', '审计一部', 980, 1100, 1),
  (2, 'AUDIT2', '审计二部', 760, 850, 2),
  (3, 'TAX',    '财税鉴证部', 520, 600, 3),
  (4, 'IC',     '内控咨询部', 400, 450, 4);

-- 2. 在编审计人员
INSERT OR IGNORE INTO staff (id, emp_code, name, rank, dept_id, std_hours, status) VALUES
  (1, 'S01', '陈明远', '高级经理',   1, 160, 'active'),
  (2, 'S02', '林思琪', '项目经理',   1, 160, 'active'),
  (3, 'S03', '吴晓雯', '税务经理',   3, 160, 'active'),
  (4, 'S04', '周志强', '内控经理',   4, 160, 'active'),
  (5, 'S05', '张伟杰', '高级审计员', 2, 160, 'active'),
  (6, 'S06', '李嘉欣', '高级审计员', 1, 160, 'active'),
  (7, 'S07', '赵子轩', '审计员',     2, 160, 'active'),
  (8, 'S08', '孙悦',   '审计助理',   3, 160, 'active');

-- 3. 审计项目台账（2026 年度 8 个 + 2025 年度 4 个对比项目）
INSERT OR IGNORE INTO projects (
  id, code, name, client_name, biz_type, dept_id, manager_id, fiscal_year,
  stage, progress, contract_amount, output_amount, collected_amount,
  archive_status, start_date, due_date, overdue
) VALUES
  -- 2026 年度
  (1, 'AUD-2026-001', '星河智能制造 2026 年报审计',     '星河智能制造股份有限公司', '年报审计', 1, 1, 2026, '三级复核', 82, 185.0, 151.7, 120.0, '待补齐',     '2026-01-12', '2027-02-28', 0),
  (2, 'AUD-2026-002', '华创生物科技 IPO 专项审计',      '华创生物科技集团',         'IPO专项',  1, 2, 2026, '现场外勤', 55, 420.0, 231.0, 168.0, '编制中',     '2026-02-05', '2027-04-15', 0),
  (3, 'AUD-2026-003', '中科新能源研发费用加计扣除税审', '中科新能源有限公司',       '税务鉴证', 3, 3, 2026, '报告出具', 94,  65.0,  61.1,  52.0, '待补齐',     '2026-03-10', '2026-12-20', 0),
  (4, 'AUD-2026-004', '瑞丰商贸集团内控评价项目',       '瑞丰商贸控股',             '内控审计', 4, 4, 2026, '底稿编制', 68,  98.0,  66.6,  30.0, '编制中',     '2026-04-08', '2026-11-15', 1),
  (5, 'AUD-2026-005', '海天物流 2026 年度财务报表审计', '海天国际物流股份',         '年报审计', 2, 5, 2026, '归档结项', 100, 140.0, 140.0, 140.0, '已归档锁定', '2026-01-20', '2026-11-30', 0),
  (6, 'AUD-2026-006', '蓝盾信息安全高新认定专项审计',   '蓝盾信息安全科技',         '税务鉴证', 3, 3, 2026, '三级复核', 88,  54.0,  47.5,  25.0, '待补齐',     '2026-05-12', '2026-11-25', 1),
  (7, 'AUD-2026-007', '盛世地产年度合并报表审计',       '盛世置业集团',             '年报审计', 2, 1, 2026, '立项分配', 15, 210.0,  31.5,  42.0, '编制中',     '2026-10-18', '2027-03-20', 0),
  (8, 'AUD-2026-008', '宏达精密科创板 IPO 申报审计',    '宏达精密仪器股份',         'IPO专项',  1, 1, 2026, '现场外勤', 45, 360.0, 162.0, 110.0, '编制中',     '2026-06-01', '2027-05-30', 0),
  -- 2025 年度历史项目
  (9,  'AUD-2025-011', '星河智能制造 2025 年报审计',     '星河智能制造股份有限公司', '年报审计', 1, 1, 2025, '归档结项', 100, 168.0, 168.0, 168.0, '已归档锁定', '2025-01-10', '2026-02-28', 0),
  (10, 'AUD-2025-012', '联创电子 2025 年度合并审计',     '联创电子集团',             '年报审计', 2, 5, 2025, '归档结项', 100, 125.0, 125.0, 118.0, '已归档锁定', '2025-02-15', '2026-03-15', 0),
  (11, 'AUD-2025-013', '远东制造 2025 汇算清缴鉴证',     '远东精密制造有限公司',     '税务鉴证', 3, 3, 2025, '归档结项', 100,  72.0,  72.0,  72.0, '已归档锁定', '2025-03-05', '2025-12-30', 0),
  (12, 'AUD-2025-014', '华润供应链 2025 内控审计',       '华润智慧供应链',           '内控审计', 4, 4, 2025, '归档结项', 100,  90.0,  90.0,  76.0, '已归档锁定', '2025-04-20', '2025-12-20', 1);

-- 4. 审计项目任务里程碑（2026 项目）
INSERT OR IGNORE INTO project_tasks (id, project_id, stage, title, assignee_id, status, weight, due_date, completed_at, sort_order) VALUES
  (1,  1, '立项分配', '业务承接风险评估与约定书签署',   1, 'done',  10, '2026-01-25', '2026-01-22', 1),
  (2,  1, '现场外勤', '年末存货监盘与银行函证发函',     6, 'done',  25, '2026-03-10', '2026-03-08', 2),
  (3,  1, '底稿编制', '收入截止性测试与应收坏账底稿',   7, 'done',  25, '2026-08-20', '2026-08-19', 3),
  (4,  1, '三级复核', '项目经理一级复核及质控三级复核', 1, 'doing', 22, '2026-12-15', '',           4),
  (5,  1, '报告出具', '出具审计报告征求意见稿与签发',   1, 'todo',  10, '2027-02-10', '',           5),
  (6,  1, '归档结项', '底稿完整归档并锁定防篡改',       6, 'todo',   8, '2027-02-28', '',           6),

  (7,  2, '立项分配', 'IPO 申报期风险评估与项目组建',   2, 'done',  15, '2026-02-20', '2026-02-18', 1),
  (8,  2, '现场外勤', '主要客户供应商走访与资金流水核查', 6, 'doing', 40, '2026-12-30', '',         2),
  (9,  2, '底稿编制', '三年一期申报报表底稿汇总',       2, 'todo',  20, '2027-02-15', '',           3),
  (10, 2, '三级复核', '内核委员会复核与问询回复',       1, 'todo',  15, '2027-03-20', '',           4),
  (11, 2, '报告出具', 'IPO 审计报告与内控鉴证签发',     2, 'todo',  10, '2027-04-15', '',           5),

  (12, 3, '立项分配', '研发项目台账收集与税审立项',     3, 'done',  15, '2026-03-20', '2026-03-18', 1),
  (13, 3, '现场外勤', '研发费用辅助账与人员工时抽核',   8, 'done',  30, '2026-06-15', '2026-06-12', 2),
  (14, 3, '底稿编制', '加计扣除归集表与差异调整底稿',   8, 'done',  25, '2026-09-20', '2026-09-18', 3),
  (15, 3, '三级复核', '税务合伙人质量复核审批',         3, 'done',  20, '2026-11-10', '2026-11-08', 4),
  (16, 3, '报告出具', '税审鉴证报告签发并交付客户',     3, 'doing', 10, '2026-12-20', '',           5),

  (17, 4, '立项分配', '内控矩阵梳理与穿行测试计划',     4, 'done',  20, '2026-04-25', '2026-04-22', 1),
  (18, 4, '现场外勤', '采购付款与销售收款循环穿行测试', 4, 'done',  35, '2026-07-30', '2026-07-28', 2),
  (19, 4, '底稿编制', '内控缺陷汇总表与整改建议底稿',   4, 'doing', 25, '2026-11-10', '',           3),
  (20, 4, '报告出具', '内控评价报告定稿签发',           4, 'todo',  20, '2026-11-15', '',           4);

-- 5. 审计人员项目工时分配（驱动人员负荷率与超载告警真实汇总）
INSERT OR IGNORE INTO project_assignments (id, project_id, staff_id, project_role, assigned_hours) VALUES
  -- 陈明远: 72 + 60 + 64 = 196h (123% 超负荷)
  (1,  1, 1, '项目经理', 72),
  (2,  7, 1, '项目经理', 60),
  (3,  8, 1, '项目经理', 64),
  -- 林思琪: 104 + 80 = 184h (115% 超负荷)
  (4,  2, 2, '项目经理', 104),
  (5,  8, 2, '主审',     80),
  -- 吴晓雯: 88 + 84 = 172h (108% 超负荷)
  (6,  3, 3, '项目经理', 88),
  (7,  6, 3, '项目经理', 84),
  -- 周志强: 96 + 56 = 152h (95% 饱和)
  (8,  4, 4, '项目经理', 96),
  (9,  7, 4, '内控专家', 56),
  -- 张伟杰: 84 + 60 = 144h (90% 饱和)
  (10, 5, 5, '项目经理', 84),
  (11, 7, 5, '主审',     60),
  -- 李嘉欣: 76 + 60 = 136h (85% 饱和)
  (12, 1, 6, '高级审计员', 76),
  (13, 2, 6, '高级审计员', 60),
  -- 赵子轩: 60 + 48 = 108h (68% 空闲)
  (14, 1, 7, '审计员',   60),
  (15, 5, 7, '审计员',   48),
  -- 孙悦: 52 + 44 = 96h (60% 空闲)
  (16, 3, 8, '审计助理', 52),
  (17, 6, 8, '审计助理', 44);

-- 6. 产值确认与回款流水（覆盖 2025/2026 各月，驱动月/季趋势与应收账龄统计）
INSERT OR IGNORE INTO collection_records (id, project_id, record_type, amount, occurred_on, invoice_no, progress_snapshot, remark, created_by) VALUES
  -- 2026 年度产值确认与回款流水
  (1,  1, 'output_confirm', 65.0,  '2026-01-28', '',            35, '立项与预审阶段产值确认', '陈明远'),
  (2,  1, 'collection',     60.0,  '2026-02-10', 'INV-2026-001', NULL, '首期预付款入账',       '财务部'),
  (3,  2, 'output_confirm', 110.0, '2026-02-25', '',            26, 'IPO 尽调阶段确认产值',   '林思琪'),
  (4,  2, 'collection',     98.0,  '2026-03-12', 'INV-2026-002', NULL, '第一期合同款回款',     '财务部'),
  (5,  5, 'output_confirm', 140.0, '2026-03-28', '',            100, '海天物流年报全额确认',  '张伟杰'),
  (6,  5, 'collection',     140.0, '2026-04-15', 'INV-2026-003', NULL, '全额结清回款',         '财务部'),
  (7,  3, 'output_confirm', 42.0,  '2026-04-22', '',            65, '外勤核查完成确认产值',   '吴晓雯'),
  (8,  3, 'collection',     35.0,  '2026-05-09', 'INV-2026-004', NULL, '一期款到账',           '财务部'),
  (9,  4, 'output_confirm', 66.6,  '2026-05-20', '',            68, '内控穿行测试产值确认',   '周志强'),
  (10, 4, 'collection',     30.0,  '2026-06-05', 'INV-2026-005', NULL, '首期款入账（尾款逾期）','财务部'),
  (11, 8, 'output_confirm', 92.0,  '2026-06-28', '',            26, '科创板首轮核查产值确认', '陈明远'),
  (12, 8, 'collection',     68.0,  '2026-07-18', 'INV-2026-006', NULL, '首期签约款回款',       '财务部'),
  (13, 6, 'output_confirm', 47.5,  '2026-08-14', '',            88, '高新专项复核阶段确认',   '吴晓雯'),
  (14, 6, 'collection',     25.0,  '2026-08-26', 'INV-2026-007', NULL, '阶段款入账（余款逾期）','财务部'),
  (15, 2, 'output_confirm', 121.0, '2026-09-22', '',            55, '华创 IPO 外勤阶段产值',  '林思琪'),
  (16, 2, 'collection',     70.0,  '2026-10-12', 'INV-2026-008', NULL, '二期进度款到账',       '财务部'),
  (17, 1, 'output_confirm', 86.7,  '2026-10-28', '',            82, '三级复核阶段产值确认',   '陈明远'),
  (18, 1, 'collection',     60.0,  '2026-11-08', 'INV-2026-009', NULL, '中期进度款回款',       '财务部'),
  (19, 7, 'output_confirm', 31.5,  '2026-11-12', '',            15, '立项启动确认产值',       '陈明远'),
  (20, 7, 'collection',     42.0,  '2026-11-16', 'INV-2026-010', NULL, '20% 签约预付款到账',   '财务部'),
  (21, 8, 'output_confirm', 70.0,  '2026-11-22', '',            45, '外勤阶段追加产值确认',   '陈明远'),
  (22, 8, 'collection',     42.0,  '2026-11-28', 'INV-2026-011', NULL, '进度回款到账',         '财务部'),
  (23, 3, 'output_confirm', 19.1,  '2026-12-01', '',            94, '报告出具阶段产值确认',   '吴晓雯'),
  (24, 3, 'collection',     17.0,  '2026-12-02', 'INV-2026-012', NULL, '报告交付前二期款',     '财务部'),
  -- 2025 年度汇总流水
  (25, 9,  'output_confirm', 168.0, '2025-03-20', '', 100, '2025年报产值确认', '陈明远'),
  (26, 9,  'collection',     168.0, '2025-04-12', 'INV-2025-011', NULL, '全额回款', '财务部'),
  (27, 10, 'output_confirm', 125.0, '2025-06-18', '', 100, '2025合并审计确认', '张伟杰'),
  (28, 10, 'collection',     118.0, '2025-07-22', 'INV-2025-012', NULL, '阶段回款', '财务部'),
  (29, 11, 'output_confirm',  72.0, '2025-09-10', '', 100, '2025汇算清缴确认', '吴晓雯'),
  (30, 11, 'collection',      72.0, '2025-09-25', 'INV-2025-013', NULL, '全额回款', '财务部'),
  (31, 12, 'output_confirm',  90.0, '2025-11-15', '', 100, '2025内控审计确认', '周志强'),
  (32, 12, 'collection',      76.0, '2025-12-05', 'INV-2025-014', NULL, '部分回款', '财务部');

-- 7. 5 级标准化审计底稿目录（为每个项目生成 01~05 目录）
INSERT OR IGNORE INTO archive_folders (project_id, folder_code, name, locked, locked_by, locked_at)
SELECT p.id, f.code, f.name,
  CASE WHEN p.archive_status = '已归档锁定' OR f.code IN ('01', '02') THEN 1 ELSE 0 END,
  CASE WHEN p.archive_status = '已归档锁定' OR f.code IN ('01', '02') THEN '质控复核部' ELSE '' END,
  CASE WHEN p.archive_status = '已归档锁定' OR f.code IN ('01', '02') THEN '2026-11-28 16:00' ELSE '' END
FROM projects p
CROSS JOIN (
  SELECT '01' AS code, '01 业务承接与立项' AS name
  UNION ALL SELECT '02', '02 审计计划与风险评估'
  UNION ALL SELECT '03', '03 实质性测试底稿'
  UNION ALL SELECT '04', '04 三级复核意见单'
  UNION ALL SELECT '05', '05 审计报告定稿与归档包'
) f;

-- 8. 预置示例审计底稿（归属 AUD-2026-001，均可真实在线水印预览与下载）
INSERT OR IGNORE INTO working_papers (
  id, project_id, folder_id, file_name, mime_type, file_size, uploader_name, review_status, security_level, reviewer_note
) VALUES
  (1, 1, (SELECT id FROM archive_folders WHERE project_id=1 AND folder_code='01'), '业务约定书_星河智能2026.txt',        'text/plain; charset=utf-8', 255, '陈明远', '已通过',     '机密', '约定书条款与盖章件核对无误'),
  (2, 1, (SELECT id FROM archive_folders WHERE project_id=1 AND folder_code='02'), '总体审计策略与风险评估表.csv',      'text/csv; charset=utf-8',   358, '林思琪', '已通过',     '内部', '重要性水平测算符合准则'),
  (3, 1, (SELECT id FROM archive_folders WHERE project_id=1 AND folder_code='03'), '货币资金银行函证汇总底稿.csv',      'text/csv; charset=utf-8',   316, '李嘉欣', '二级复核中', '绝密', '待核对网银截止流水'),
  (4, 1, (SELECT id FROM archive_folders WHERE project_id=1 AND folder_code='03'), '应收账款账龄与坏账测算表.csv',      'text/csv; charset=utf-8',   284, '赵子轩', '已通过',     '机密', '坏账计提充分'),
  (5, 1, (SELECT id FROM archive_folders WHERE project_id=1 AND folder_code='03'), '主营业务收入截止性测试.csv',        'text/csv; charset=utf-8',   342, '李嘉欣', '待复核',     '绝密', ''),
  (6, 1, (SELECT id FROM archive_folders WHERE project_id=1 AND folder_code='04'), '项目经理与质控三级复核意见单.txt',  'text/plain; charset=utf-8', 410, '陈明远', '二级复核中', '机密', '质控意见待闭环回复'),
  (7, 1, (SELECT id FROM archive_folders WHERE project_id=1 AND folder_code='05'), '审计报告征求意见稿_v2.txt',         'text/plain; charset=utf-8', 562, '陈明远', '待复核',     '绝密', '待三级复核通过后签发');

INSERT OR IGNORE INTO working_paper_blobs (paper_id, content_base64) VALUES
  (1, '5a6h57+86YCaIEF1ZGl0UHJvIC0g5a6h6K6h5Lia5Yqh57qm5a6a5LmmCumhueebrue8luWPt++8mkFVRC0yMDI2LTAwMQrooqvlrqHorqHljZXkvY3vvJrmmJ/msrPmmbrog73liLbpgKDogqHku73mnInpmZDlhazlj7gK5Lia5Yqh57G75Z6L77yaMjAyNuW5tOW6pui0ouWKoeaKpeihqOWuoeiuoQrnrb7nuqbph5Hpop3vvJoxODUuMCDkuIflhYMK562+5a2X5rOo5YaM5Lya6K6h5biI77ya6ZmI5piO6L+c77yI6auY57qn57uP55CG77yJCuS6pOS7mOiKgueCue+8mjIwMjctMDItMjgK5L+d5a+G562J57qn77ya5py65a+GCg=='),
  (2, '56eR55uuLOmjjumZqeetiee6pyzph43opoHmgKfmsLTlubMo5LiH5YWDKSzlrqHorqHlupTlr7nnqIvluo8s6LSf6LSj5Lq6Cui0p+W4gei1hOmHkSzpq5gsNTAuMCzlhajpg6jpk7booYzotKbmiLflj5Hlh73lubbmoLjlr7nnvZHpk7bmtYHmsLQs5p2O5ZiJ5qyjCuW6lOaUtui0puasvizpq5gsODAuMCzotKbpvoTph43nrpcr5pyf5ZCO5Zue5qy+5rWL6K+VK+Wdj+i0puiuoeaPkOWkjeaguCzotbXlrZDovakK6JCl5Lia5pS25YWlLOmrmCwxMjAuMCzmiKrmraLmgKfmtYvor5Ur5oq95qC35qC45a+5562+5pS25Y2V5LiO5Y+R56WoLOmZiOaYjui/nArlrZjotKfot4zku7cs5LitLDYwLjAs5bm05pyr55uR55uYK+W6k+m+hOWIhuaekCvlj6/lj5jnjrDlh4DlgLzmtYvnrpcs5p6X5oCd55CqCg=='),
  (3, '6ZO26KGM6LSm5oi3LOW8gOaIt+ihjCzotKbpnaLkvZnpop0o5LiH5YWDKSzlh73or4Hlm57lh73kvZnpop0o5LiH5YWDKSzlt67lvIIs5aSN5qC457uT6K66CjYyMjIwMjEwMDE4ODIxMDEs5bel5ZWG6ZO26KGM6auY5paw5pSv6KGMLDQyODAuNTAsNDI4MC41MCwwLjAwLOebuOespgo2MjE0ODMwMDk5MTI0NDAyLOaLm+WVhumTtuihjOenkeWIm+aUr+ihjCwxOTY1LjIwLDE5NjUuMjAsMC4wMCznm7jnrKYKNjIyODQ4MDAxMTIyOTkzMSzlhpzkuJrpk7booYzlt6XkuJrlm63mlK/ooYwsODQyLjEwLDg0Mi4xMCwwLjAwLOebuOespgo='),
  (4, '5a6i5oi35ZCN56ewLOi0pumdouS9meminSjkuIflhYMpLDHlubTku6XlhoUsMS0y5bm0LDLlubTku6XkuIos5Z2P6LSm5YeG5aSHKOS4h+WFgyks5qC45p+l57uT6K66CuWNjuS4nOacuueUtembhuWboiw2MjAuMCw1MjAuMCwxMDAuMCwwLjAsNDYuMCzlt7Llj5Hlh73noa7orqQK5YyX5pa56L2o5Lqk6KOF5aSHLDQ4NS4wLDQ4NS4wLDAuMCwwLjAsMjQuMjUs5pyf5ZCO5bey5Zue5qy+ODAlCueRnuazsOeyvuWvhuaooeWFtywxOTAuMCw4MC4wLDYwLjAsNTAuMCw1Ni4wLOWNlemhuea1i+ivleiuoeaPkOWFheWIhgo='),
  (5, '5Yet6K+B5Y+3LOWFpei0puaXpeacnyzlrqLmiLflkI3np7As5ZCI5ZCM6YeR6aKdKOS4h+WFgyks5Ye65bqT562+5pS25pel5pyfLOaYr+WQpui3qOacnyzlrqHorqHnu5PorroKSlotMjAyNjEyLTA4MSwyMDI2LTEyLTI4LOWNjuS4nOacuueUtembhuWboiwxNDUuMCwyMDI2LTEyLTI3LOWQpizmlLblhaXnoa7orqTmnJ/pl7Tlh4bnoa4KSlotMjAyNjEyLTA5NSwyMDI2LTEyLTMwLOWNl+aWueiHquWKqOWMliw5Mi41LDIwMjYtMTItMzAs5ZCmLOW3suaguOWvueetvuaUtuWNleS4jueJqea1geWNlQpKWi0yMDI2MTItMTA0LDIwMjYtMTItMzEs5oGS6L6+5pm66YCgLDY4LjAsMjAyNy0wMS0wMyzmmK8s5bu66K6u5a6h6K6h6LCD5pW05Yay5Zue6IezMjAyN+W5tAo='),
  (6, '5a6h57+86YCaIEF1ZGl0UHJvIC0g5LiJ57qn5aSN5qC45oSP6KeB5Y2VCumhueebru+8muaYn+ays+aZuuiDveWItumAoCAyMDI2IOW5tOaKpeWuoeiuoSAoQVVELTIwMjYtMDAxKQrkuIDnuqflpI3moLjvvIjpobnnm67nu4/nkIYg6ZmI5piO6L+c77yJ77ya5a6e6LSo5oCn56iL5bqP5omn6KGM5a6M5pW077yM5a2Y6LSn55uR55uY5q+U5L6L6L6+IDc4JeOAggrkuoznuqflpI3moLjvvIjpg6jpl6jnu4/nkIbvvInvvJrlu7rorq7ooaXlhYXkuLvokKXkuJrliqHmlLblhaXmiKrmraLmgKfmtYvor5XmoLfmnKwgNSDnrJTvvIzlubbmoLjlr7nmgZLovr7mmbrpgKDot6jmnJ/osIPmlbTliIblvZXjgIIK5LiJ57qn5aSN5qC477yI6LSo5o6n6YOo77yJ77ya5b6F6aG555uu57uE5LiK5Lyg6LCD5pW05ZCO6K+V566X5bmz6KGh6KGo5ZCO562+5Y+R5peg5L+d55WZ5oSP6KeB5oql5ZGK44CCCg=='),
  (7, '5a6h57+86YCaIEF1ZGl0UHJvIC0g5a6h6K6h5oql5ZGK5b6B5rGC5oSP6KeB56i/ICh2MikK6Ie05pif5rKz5pm66IO95Yi26YCg6IKh5Lu95pyJ6ZmQ5YWs5Y+45YWo5L2T6IKh5Lic77yaCuaIkeS7rOWuoeiuoeS6huaYn+ays+aZuuiDveWItumAoOiCoeS7veaciemZkOWFrOWPuOi0ouWKoeaKpeihqO+8jOWMheaLrDIwMjblubQxMuaciDMx5pel55qE5ZCI5bm25Y+K5q+N5YWs5Y+46LWE5Lqn6LSf5YC66KGo77yMMjAyNuW5tOW6pueahOWQiOW5tuWPiuavjeWFrOWPuOWIqea2puihqOOAgeeOsOmHkea1gemHj+ihqOOAgeaJgOacieiAheadg+ebiuWPmOWKqOihqOS7peWPiuebuOWFs+i0ouWKoeaKpeihqOmZhOazqOOAggrmiJHku6zorqTkuLrvvIzlkI7pmYTnmoTotKLliqHmiqXooajlnKjmiYDmnInph43lpKfmlrnpnaLmjInnhafkvIHkuJrkvJrorqHlh4bliJnnmoTop4TlrprnvJbliLbvvIzlhazlhYHlj43mmKDkuobotLXlhazlj7gyMDI25bm0MTLmnIgzMeaXpeeahOi0ouWKoeeKtuWGteS7peWPijIwMjblubTluqbnmoTnu4/okKXmiJDmnpzlkoznjrDph5HmtYHph4/jgIIK');

-- 9. 默认附件 RBAC 权限矩阵（项目 × 目录 × 5 类业务角色）
INSERT OR IGNORE INTO folder_permissions (
  project_id, folder_code, role_key, role_label, can_view, can_preview, can_download, can_upload, can_lock
)
SELECT f.project_id, f.folder_code, r.role_key, r.role_label, r.v, r.p, r.d, r.u, r.l
FROM archive_folders f
CROSS JOIN (
  SELECT 'partner'   AS role_key, '管理合伙人'   AS role_label, 1 AS v, 1 AS p, 1 AS d, 1 AS u, 1 AS l
  UNION ALL SELECT 'manager',   '项目经理',     1, 1, 1, 1, 0
  UNION ALL SELECT 'reviewer',  '质控复核人',   1, 1, 0, 0, 1
  UNION ALL SELECT 'assistant', '审计助理',     1, 1, 0, 1, 0
  UNION ALL SELECT 'external',  '非项目组人员', 0, 0, 0, 0, 0
) r;

-- 10. 初始安全审计日志
INSERT OR IGNORE INTO audit_logs (id, actor, actor_role, action, entity, entity_id, detail) VALUES
  (1, 'system', 'admin', 'permission_update', 'folder_permissions', 'AUD-2026-001/03', '初始化「质控复核人」对 03 实质性测试底稿 的「归档锁定」权限为允许');
