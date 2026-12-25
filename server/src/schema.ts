import { integer, sqliteTable, text, uniqueIndex, index } from "drizzle-orm/sqlite-core";

export const entries = sqliteTable("entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    color: text("color").notNull().default("#176b87"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [uniqueIndex("categories_name_unique").on(table.name)],
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    photoDataUrl: text("photo_data_url"),
    deadlineAt: integer("deadline_at", { mode: "timestamp_ms" }).notNull(),
    deadlineTimezone: text("deadline_timezone").notNull(),
    priority: text("priority", { enum: ["high", "medium", "low"] })
      .notNull(),
    status: text("status", { enum: ["todo", "in_progress", "done"] })
      .notNull()
      .default("todo"),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("tasks_deadline_idx").on(table.deadlineAt),
    index("tasks_status_idx").on(table.status),
  ],
);

export const schedules = sqliteTable(
  "schedules",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    dayOfWeek: integer("day_of_week").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("schedules_day_time_idx").on(table.dayOfWeek, table.startTime)],
);

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  appearance: text("appearance", { enum: ["light", "dark", "system"] })
    .notNull()
    .default("system"),
  defaultPriority: text("default_priority", {
    enum: ["high", "medium", "low"],
  })
    .notNull()
    .default("medium"),
  defaultCategoryId: integer("default_category_id").references(
    () => categories.id,
    { onDelete: "set null" },
  ),
  profileName: text("profile_name").notNull().default(""),
});
