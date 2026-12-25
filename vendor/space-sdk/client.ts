// Pengganti lokal @hatch/space-sdk/client: RPC client yang POST
// { action, args } ke endpoint ./actions di server lokal.
import { QueryClient } from "@tanstack/react-query";
import type { z } from "zod";

export const spaceQueryClient = new QueryClient();

type ActionDef = { request: z.ZodTypeAny; response: z.ZodTypeAny };

export type ActionClient<A> = {
  [K in keyof A]: A[K] extends ActionDef
    ? (args: z.infer<A[K]["request"]>) => Promise<z.infer<A[K]["response"]>>
    : never;
};

export type ApiRequest<A, K extends keyof A> =
  A[K] extends (args: infer P) => unknown ? P : never;
export type ApiResponse<A, K extends keyof A> =
  A[K] extends (...args: never[]) => Promise<infer R> ? R : never;

export function createActionClient<A>(): ActionClient<A> {
  return new Proxy(
    {},
    {
      get: (_target, action: string) =>
        async (args: unknown) => {
          const res = await fetch("./actions", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action, args: args ?? {} }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(data?.error ?? `Request gagal (${res.status})`);
          }
          return data;
        },
    },
  ) as ActionClient<A>;
}
