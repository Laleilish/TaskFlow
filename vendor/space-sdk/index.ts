// Pengganti lokal @hatch/space-sdk (SDK internal Muse) supaya TaskFlow
// bisa jalan di luar Muse. Permukaan API-nya sama persis dengan yang
// dipakai aplikasi: defineAction, z, dan tipe ActionsModule.
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { z } from "zod";

export { z };

export interface ActionContext {
  db<S extends Record<string, unknown>>(): LibSQLDatabase<S> & {
    batch(queries: any[]): Promise<any[]>;
  };
  invalidateQueries(): void;
}

export interface ActionDefinition<
  Req extends z.ZodTypeAny,
  Res extends z.ZodTypeAny,
> {
  request: Req;
  response: Res;
  handler: (ctx: ActionContext, args: z.infer<Req>) => Promise<z.infer<Res>>;
}

export function defineAction<
  Req extends z.ZodTypeAny,
  Res extends z.ZodTypeAny,
>(def: ActionDefinition<Req, Res>): ActionDefinition<Req, Res> {
  return def;
}

export type ActionsModule = Record<string, ActionDefinition<any, any>>;
