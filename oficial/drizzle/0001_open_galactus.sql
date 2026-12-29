CREATE TABLE `school_entries` (
	`key` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`body` text NOT NULL,
	`version` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `school_history` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`course` text NOT NULL,
	`detail` text NOT NULL,
	`created` text NOT NULL
);
