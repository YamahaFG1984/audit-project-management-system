CREATE TABLE `archive_folders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`folder_code` text NOT NULL,
	`name` text NOT NULL,
	`locked` integer DEFAULT false NOT NULL,
	`locked_by` text DEFAULT '' NOT NULL,
	`locked_at` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `archive_folder_proj_code_idx` ON `archive_folders` (`project_id`,`folder_code`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer,
	`actor` text NOT NULL,
	`actor_role` text DEFAULT '-' NOT NULL,
	`action` text NOT NULL,
	`entity` text DEFAULT '' NOT NULL,
	`entity_id` text DEFAULT '' NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`ip_hash` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_action_ip_idx` ON `audit_logs` (`action`,`ip_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `audit_created_idx` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `collection_records` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`record_type` text NOT NULL,
	`amount` real NOT NULL,
	`occurred_on` text NOT NULL,
	`invoice_no` text DEFAULT '' NOT NULL,
	`progress_snapshot` integer,
	`remark` text DEFAULT '' NOT NULL,
	`created_by` text DEFAULT 'system' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `collection_proj_date_idx` ON `collection_records` (`project_id`,`occurred_on`);--> statement-breakpoint
CREATE TABLE `departments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`target_output_2025` real DEFAULT 500 NOT NULL,
	`target_output_2026` real DEFAULT 600 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `departments_code_unique` ON `departments` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `departments_name_unique` ON `departments` (`name`);--> statement-breakpoint
CREATE TABLE `folder_permissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`folder_code` text NOT NULL,
	`role_key` text NOT NULL,
	`role_label` text NOT NULL,
	`can_view` integer DEFAULT true NOT NULL,
	`can_preview` integer DEFAULT true NOT NULL,
	`can_download` integer DEFAULT false NOT NULL,
	`can_upload` integer DEFAULT false NOT NULL,
	`can_lock` integer DEFAULT false NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `folder_perm_unique_idx` ON `folder_permissions` (`project_id`,`folder_code`,`role_key`);--> statement-breakpoint
CREATE TABLE `project_assignments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`staff_id` integer NOT NULL,
	`project_role` text DEFAULT '审计员' NOT NULL,
	`assigned_hours` integer DEFAULT 32 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`staff_id`) REFERENCES `staff`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `proj_assign_unique_idx` ON `project_assignments` (`project_id`,`staff_id`);--> statement-breakpoint
CREATE INDEX `proj_assign_staff_idx` ON `project_assignments` (`staff_id`);--> statement-breakpoint
CREATE TABLE `project_tasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`stage` text NOT NULL,
	`title` text NOT NULL,
	`assignee_id` integer,
	`status` text DEFAULT 'todo' NOT NULL,
	`weight` integer DEFAULT 15 NOT NULL,
	`due_date` text DEFAULT '' NOT NULL,
	`completed_at` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignee_id`) REFERENCES `staff`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `project_tasks_proj_idx` ON `project_tasks` (`project_id`);--> statement-breakpoint
CREATE TABLE `projects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`client_name` text NOT NULL,
	`biz_type` text NOT NULL,
	`dept_id` integer NOT NULL,
	`manager_id` integer NOT NULL,
	`fiscal_year` integer DEFAULT 2026 NOT NULL,
	`stage` text DEFAULT '立项分配' NOT NULL,
	`progress` integer DEFAULT 10 NOT NULL,
	`contract_amount` real NOT NULL,
	`output_amount` real DEFAULT 0 NOT NULL,
	`collected_amount` real DEFAULT 0 NOT NULL,
	`archive_status` text DEFAULT '编制中' NOT NULL,
	`start_date` text DEFAULT '2026-01-15' NOT NULL,
	`due_date` text NOT NULL,
	`overdue` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`dept_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`manager_id`) REFERENCES `staff`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `projects_code_unique` ON `projects` (`code`);--> statement-breakpoint
CREATE INDEX `projects_year_dept_idx` ON `projects` (`fiscal_year`,`dept_id`);--> statement-breakpoint
CREATE INDEX `projects_stage_idx` ON `projects` (`stage`);--> statement-breakpoint
CREATE INDEX `projects_manager_idx` ON `projects` (`manager_id`);--> statement-breakpoint
CREATE TABLE `staff` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`emp_code` text NOT NULL,
	`name` text NOT NULL,
	`rank` text NOT NULL,
	`dept_id` integer NOT NULL,
	`std_hours` integer DEFAULT 160 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`dept_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `staff_emp_code_unique` ON `staff` (`emp_code`);--> statement-breakpoint
CREATE INDEX `staff_dept_idx` ON `staff` (`dept_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`name` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text DEFAULT 'assistant' NOT NULL,
	`staff_id` integer,
	`dept_id` integer,
	`enabled` integer DEFAULT true NOT NULL,
	`last_login_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`staff_id`) REFERENCES `staff`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`dept_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);--> statement-breakpoint
CREATE INDEX `users_role_idx` ON `users` (`role`);--> statement-breakpoint
CREATE TABLE `working_paper_blobs` (
	`paper_id` integer PRIMARY KEY NOT NULL,
	`content_base64` text NOT NULL,
	FOREIGN KEY (`paper_id`) REFERENCES `working_papers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `working_papers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`folder_id` integer NOT NULL,
	`file_name` text NOT NULL,
	`mime_type` text DEFAULT 'application/octet-stream' NOT NULL,
	`file_size` integer DEFAULT 0 NOT NULL,
	`uploader_name` text NOT NULL,
	`uploader_user_id` integer,
	`review_status` text DEFAULT '待复核' NOT NULL,
	`security_level` text DEFAULT '机密' NOT NULL,
	`reviewer_note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`folder_id`) REFERENCES `archive_folders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `working_papers_folder_idx` ON `working_papers` (`folder_id`);--> statement-breakpoint
CREATE INDEX `working_papers_project_idx` ON `working_papers` (`project_id`);