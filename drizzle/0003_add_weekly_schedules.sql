CREATE TABLE `schedules` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `description` text DEFAULT '' NOT NULL,
  `day_of_week` integer NOT NULL,
  `start_time` text NOT NULL,
  `end_time` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  CHECK (`day_of_week` BETWEEN 1 AND 7),
  CHECK (`start_time` GLOB '[0-2][0-9]:[0-5][0-9]'),
  CHECK (`end_time` IS NULL OR `end_time` GLOB '[0-2][0-9]:[0-5][0-9]')
);
--> statement-breakpoint
CREATE INDEX `schedules_day_time_idx` ON `schedules` (`day_of_week`,`start_time`);