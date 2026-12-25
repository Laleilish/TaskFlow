import { defineAction, z, type ActionsModule } from '../../vendor/space-sdk/index.js';
import { asc, eq } from 'drizzle-orm';
import * as schema from './schema.js';

const priority = z.enum(['high', 'medium', 'low']);
const status = z.enum(['todo', 'in_progress', 'done']);
const appearance = z.enum(['light', 'dark', 'system']);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const scheduleDay = z.number().int().min(1).max(7);
const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const taskPhoto = z
  .string()
  .max(4_500_000)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/)
  .nullable();

const taskShape = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  photo_data_url: taskPhoto,
  deadline_at: z.string(),
  deadline_timezone: z.string(),
  priority,
  status,
  category_id: z.number().nullable(),
  category_name: z.string().nullable(),
  category_color: z.string().nullable(),
  completed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

const scheduleShape = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  day_of_week: z.number(),
  start_time: z.string(),
  end_time: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

const categoryShape = z.object({
  id: z.number(),
  name: z.string(),
  color: z.string(),
  created_at: z.string(),
});

const settingsShape = z.object({
  appearance,
  default_priority: priority,
  default_category_id: z.number().nullable(),
  profile_name: z.string(),
});

const workspaceResponse = z.object({
  tasks: z.array(taskShape),
  schedules: z.array(scheduleShape),
  categories: z.array(categoryShape),
  settings: settingsShape,
});

const okResponse = z.object({ ok: z.literal(true) });
const idResponse = z.object({ id: z.number() });

function cleanText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export const Actions = {
  getWorkspace: defineAction({
    request: z.object({}),
    response: workspaceResponse,
    async handler(ctx): Promise<z.infer<typeof workspaceResponse>> {
      const db = ctx.db<typeof schema>();
      const taskRows = await db
        .select({
          task: schema.tasks,
          categoryName: schema.categories.name,
          categoryColor: schema.categories.color,
        })
        .from(schema.tasks)
        .leftJoin(schema.categories, eq(schema.tasks.categoryId, schema.categories.id))
        .orderBy(asc(schema.tasks.deadlineAt), asc(schema.tasks.id));
      const scheduleRows = await db
        .select()
        .from(schema.schedules)
        .orderBy(
          asc(schema.schedules.dayOfWeek),
          asc(schema.schedules.startTime),
          asc(schema.schedules.id),
        );
      const categoryRows = await db
        .select()
        .from(schema.categories)
        .orderBy(asc(schema.categories.name));
      const settingsRows = await db
        .select()
        .from(schema.settings)
        .where(eq(schema.settings.id, 1))
        .limit(1);
      const prefs = settingsRows[0];

      return {
        tasks: taskRows.map(({ task, categoryName, categoryColor }) => ({
          id: task.id,
          title: task.title,
          description: task.description,
          photo_data_url: task.photoDataUrl,
          deadline_at: task.deadlineAt.toISOString(),
          deadline_timezone: task.deadlineTimezone,
          priority: task.priority,
          status: task.status,
          category_id: task.categoryId,
          category_name: categoryName,
          category_color: categoryColor,
          completed_at: task.completedAt?.toISOString() ?? null,
          created_at: task.createdAt.toISOString(),
          updated_at: task.updatedAt.toISOString(),
        })),
        schedules: scheduleRows.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          day_of_week: item.dayOfWeek,
          start_time: item.startTime,
          end_time: item.endTime,
          created_at: item.createdAt.toISOString(),
          updated_at: item.updatedAt.toISOString(),
        })),
        categories: categoryRows.map((item) => ({
          id: item.id,
          name: item.name,
          color: item.color,
          created_at: item.createdAt.toISOString(),
        })),
        settings: {
          appearance: prefs?.appearance ?? 'system',
          default_priority: prefs?.defaultPriority ?? 'medium',
          default_category_id: prefs?.defaultCategoryId ?? null,
          profile_name: prefs?.profileName ?? '',
        },
      };
    },
  }),

  createSchedule: defineAction({
    request: z.object({
      title: z.string().min(1).max(160),
      description: z.string().max(1000).default(''),
      day_of_week: scheduleDay,
      start_time: clockTime,
      end_time: clockTime.nullable().default(null),
    }),
    response: idResponse,
    async handler(ctx, args): Promise<z.infer<typeof idResponse>> {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      const rows = await db
        .insert(schema.schedules)
        .values({
          title: cleanText(args.title),
          description: args.description.trim(),
          dayOfWeek: args.day_of_week,
          startTime: args.start_time,
          endTime: args.end_time,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: schema.schedules.id });
      const inserted = rows[0];
      if (!inserted) throw new Error('Schedule could not be saved');
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateSchedule: defineAction({
    request: z.object({
      id: z.number().int().positive(),
      title: z.string().min(1).max(160),
      description: z.string().max(1000),
      day_of_week: scheduleDay,
      start_time: clockTime,
      end_time: clockTime.nullable(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.schedules)
        .set({
          title: cleanText(args.title),
          description: args.description.trim(),
          dayOfWeek: args.day_of_week,
          startTime: args.start_time,
          endTime: args.end_time,
          updatedAt: new Date(),
        })
        .where(eq(schema.schedules.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  moveSchedule: defineAction({
    request: z.object({ id: z.number().int().positive(), day_of_week: scheduleDay }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.schedules)
        .set({ dayOfWeek: args.day_of_week, updatedAt: new Date() })
        .where(eq(schema.schedules.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteSchedule: defineAction({
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.schedules).where(eq(schema.schedules.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createTask: defineAction({
    request: z.object({
      title: z.string().min(1).max(160),
      description: z.string().max(2000).default(''),
      photo_data_url: taskPhoto.default(null),
      deadline_at: z.string().datetime(),
      deadline_timezone: z.string().min(1).max(80),
      priority,
      status: status.default('todo'),
      category_id: z.number().int().positive().nullable().default(null),
      category_name: z.string().max(60).optional(),
      category_color: color.optional(),
    }),
    response: idResponse,
    async handler(ctx, args): Promise<z.infer<typeof idResponse>> {
      const db = ctx.db<typeof schema>();
      let categoryId = args.category_id;
      const newCategoryName = cleanText(args.category_name ?? '');
      if (!categoryId && newCategoryName) {
        const existing = await db.select().from(schema.categories);
        const match = existing.find(
          (item) => item.name.toLocaleLowerCase() === newCategoryName.toLocaleLowerCase(),
        );
        if (match) {
          categoryId = match.id;
        } else {
          const categoryRows = await db
            .insert(schema.categories)
            .values({ name: newCategoryName, color: args.category_color ?? '#176b87' })
            .returning({ id: schema.categories.id });
          categoryId = categoryRows[0]?.id ?? null;
        }
      }

      const now = new Date();
      const rows = await db
        .insert(schema.tasks)
        .values({
          title: cleanText(args.title),
          description: args.description.trim(),
          photoDataUrl: args.photo_data_url,
          deadlineAt: new Date(args.deadline_at),
          deadlineTimezone: args.deadline_timezone,
          priority: args.priority,
          status: args.status,
          categoryId,
          completedAt: args.status === 'done' ? now : null,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: schema.tasks.id });
      const inserted = rows[0];
      if (!inserted) throw new Error('Task could not be saved');
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateTask: defineAction({
    request: z.object({
      id: z.number().int().positive(),
      title: z.string().min(1).max(160),
      description: z.string().max(2000),
      photo_data_url: taskPhoto,
      deadline_at: z.string().datetime(),
      deadline_timezone: z.string().min(1).max(80),
      priority,
      status,
      category_id: z.number().int().positive().nullable(),
      category_name: z.string().max(60).optional(),
      category_color: color.optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      let categoryId = args.category_id;
      const newCategoryName = cleanText(args.category_name ?? '');
      if (!categoryId && newCategoryName) {
        const existing = await db.select().from(schema.categories);
        const match = existing.find(
          (item) => item.name.toLocaleLowerCase() === newCategoryName.toLocaleLowerCase(),
        );
        if (match) {
          categoryId = match.id;
        } else {
          const categoryRows = await db
            .insert(schema.categories)
            .values({ name: newCategoryName, color: args.category_color ?? '#176b87' })
            .returning({ id: schema.categories.id });
          categoryId = categoryRows[0]?.id ?? null;
        }
      }
      const previousRows = await db
        .select({ status: schema.tasks.status, completedAt: schema.tasks.completedAt })
        .from(schema.tasks)
        .where(eq(schema.tasks.id, args.id))
        .limit(1);
      const previous = previousRows[0];
      const completedAt = args.status === 'done' ? (previous?.completedAt ?? new Date()) : null;
      await db
        .update(schema.tasks)
        .set({
          title: cleanText(args.title),
          description: args.description.trim(),
          photoDataUrl: args.photo_data_url,
          deadlineAt: new Date(args.deadline_at),
          deadlineTimezone: args.deadline_timezone,
          priority: args.priority,
          status: args.status,
          categoryId,
          completedAt,
          updatedAt: new Date(),
        })
        .where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setTaskStatus: defineAction({
    request: z.object({ id: z.number().int().positive(), status }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.tasks)
        .set({
          status: args.status,
          completedAt: args.status === 'done' ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  rescheduleTask: defineAction({
    request: z.object({
      id: z.number().int().positive(),
      deadline_at: z.string().datetime(),
      deadline_timezone: z.string().min(1).max(80),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.tasks)
        .set({
          deadlineAt: new Date(args.deadline_at),
          deadlineTimezone: args.deadline_timezone,
          updatedAt: new Date(),
        })
        .where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteTask: defineAction({
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.tasks).where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createCategory: defineAction({
    request: z.object({ name: z.string().min(1).max(60), color }),
    response: idResponse,
    async handler(ctx, args): Promise<z.infer<typeof idResponse>> {
      const db = ctx.db<typeof schema>();
      const name = cleanText(args.name);
      const existing = await db.select().from(schema.categories);
      const match = existing.find(
        (item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      );
      if (match) return { id: match.id };
      const rows = await db
        .insert(schema.categories)
        .values({ name, color: args.color })
        .returning({ id: schema.categories.id });
      const inserted = rows[0];
      if (!inserted) throw new Error('Category could not be saved');
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  deleteCategory: defineAction({
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.batch([
        db
          .update(schema.tasks)
          .set({ categoryId: null, updatedAt: new Date() })
          .where(eq(schema.tasks.categoryId, args.id)),
        db
          .update(schema.settings)
          .set({ defaultCategoryId: null })
          .where(eq(schema.settings.defaultCategoryId, args.id)),
        db.delete(schema.categories).where(eq(schema.categories.id, args.id)),
      ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateSettings: defineAction({
    request: z.object({
      appearance,
      default_priority: priority,
      default_category_id: z.number().int().positive().nullable(),
      profile_name: z.string().max(80),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.settings)
        .set({
          appearance: args.appearance,
          defaultPriority: args.default_priority,
          defaultCategoryId: args.default_category_id,
          profileName: cleanText(args.profile_name),
        })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;

export type Actions = typeof Actions;
