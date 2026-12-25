CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#176b87',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX categories_name_unique ON categories(name);
--> statement-breakpoint
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  deadline_at INTEGER NOT NULL,
  deadline_timezone TEXT NOT NULL,
  priority TEXT NOT NULL CHECK(priority IN ('high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo', 'in_progress', 'done')),
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  completed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX tasks_deadline_idx ON tasks(deadline_at);
--> statement-breakpoint
CREATE INDEX tasks_status_idx ON tasks(status);
--> statement-breakpoint
CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  appearance TEXT NOT NULL DEFAULT 'system' CHECK(appearance IN ('light', 'dark', 'system')),
  default_priority TEXT NOT NULL DEFAULT 'medium' CHECK(default_priority IN ('high', 'medium', 'low')),
  default_category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  profile_name TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
INSERT INTO settings (id, appearance, default_priority, default_category_id, profile_name)
VALUES (1, 'system', 'medium', NULL, '');