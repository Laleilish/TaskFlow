// Migrasi database, disalin persis dari folder drizzle/ supaya bisa
// diterapkan otomatis di Turso saat function pertama kali jalan
// (filesystem Vercel tidak persisten dan file .sql tidak ikut ter-bundle).
// Kalau menambah migrasi baru di drizzle/, tambahkan juga di sini.

export const migrations: { name: string; statements: string[] }[] = [
  {
    name: "0001_initial.sql",
    statements: [
      "CREATE TABLE entries (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  text TEXT NOT NULL,\n  created_at INTEGER NOT NULL\n);",
    ],
  },
  {
    name: "0002_create_taskflow_data_model.sql",
    statements: [
      "CREATE TABLE categories (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  name TEXT NOT NULL,\n  color TEXT NOT NULL DEFAULT '#176b87',\n  created_at INTEGER NOT NULL\n);",
      "CREATE UNIQUE INDEX categories_name_unique ON categories(name);",
      "CREATE TABLE tasks (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  title TEXT NOT NULL,\n  description TEXT NOT NULL DEFAULT '',\n  deadline_at INTEGER NOT NULL,\n  deadline_timezone TEXT NOT NULL,\n  priority TEXT NOT NULL CHECK(priority IN ('high', 'medium', 'low')),\n  status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo', 'in_progress', 'done')),\n  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,\n  completed_at INTEGER,\n  created_at INTEGER NOT NULL,\n  updated_at INTEGER NOT NULL\n);",
      "CREATE INDEX tasks_deadline_idx ON tasks(deadline_at);",
      "CREATE INDEX tasks_status_idx ON tasks(status);",
      "CREATE TABLE settings (\n  id INTEGER PRIMARY KEY CHECK(id = 1),\n  appearance TEXT NOT NULL DEFAULT 'system' CHECK(appearance IN ('light', 'dark', 'system')),\n  default_priority TEXT NOT NULL DEFAULT 'medium' CHECK(default_priority IN ('high', 'medium', 'low')),\n  default_category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,\n  profile_name TEXT NOT NULL DEFAULT ''\n);",
      "INSERT INTO settings (id, appearance, default_priority, default_category_id, profile_name)\nVALUES (1, 'system', 'medium', NULL, '');",
    ],
  },
  {
    name: "0003_add_weekly_schedules.sql",
    statements: [
      "CREATE TABLE `schedules` (\n  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,\n  `title` text NOT NULL,\n  `description` text DEFAULT '' NOT NULL,\n  `day_of_week` integer NOT NULL,\n  `start_time` text NOT NULL,\n  `end_time` text,\n  `created_at` integer NOT NULL,\n  `updated_at` integer NOT NULL,\n  CHECK (`day_of_week` BETWEEN 1 AND 7),\n  CHECK (`start_time` GLOB '[0-2][0-9]:[0-5][0-9]'),\n  CHECK (`end_time` IS NULL OR `end_time` GLOB '[0-2][0-9]:[0-5][0-9]')\n);",
      "CREATE INDEX `schedules_day_time_idx` ON `schedules` (`day_of_week`,`start_time`);",
    ],
  },
  {
    name: "0004_add_task_photo_attachments.sql",
    statements: [
      "ALTER TABLE `tasks` ADD `photo_data_url` text;",
    ],
  },
];
