// Endpoint serverless Vercel: POST /api/actions
// (client memanggil ./actions; vercel.json me-rewrite /actions ke sini.)
//
// Database-nya Turso (SQLite cloud), diatur lewat environment variable:
//   TURSO_DATABASE_URL  contoh: libsql://taskflow-xxxx.turso.io
//   TURSO_AUTH_TOKEN    token dari dashboard/CLI Turso
// Migrasi diterapkan otomatis sekali per cold start, dicatat di tabel
// __migrations, jadi deploy pertama langsung siap tanpa setup manual.
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { Actions } from "../server/src/actions.js";
import { migrations } from "../server/src/migrations.js";
import * as schema from "../server/src/schema.js";

let ready: Promise<any> | null = null;

async function initDb(): Promise<any> {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error(
      "TURSO_DATABASE_URL belum diisi. Isi environment variable itu (dan TURSO_AUTH_TOKEN) di Vercel, lalu redeploy.",
    );
  }
  const client = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  await client.execute(
    "CREATE TABLE IF NOT EXISTS __migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
  );
  const applied = new Set(
    (await client.execute("SELECT name FROM __migrations")).rows.map(
      (row) => String(row.name),
    ),
  );
  for (const migration of migrations) {
    if (applied.has(migration.name)) continue;
    await client.batch(
      [
        ...migration.statements,
        {
          sql: "INSERT INTO __migrations (name, applied_at) VALUES (?, ?)",
          args: [migration.name, Date.now()],
        },
      ],
      "write",
    );
  }
  return drizzle(client, { schema });
}

function getDb(): Promise<any> {
  // Kalau init gagal (mis. env belum diisi), jangan cache kegagalannya:
  // request berikutnya boleh mencoba lagi setelah env diperbaiki.
  ready ??= initDb().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

export async function POST(req: Request): Promise<Response> {
  try {
    const { action, args } = (await req.json()) as {
      action: string;
      args?: unknown;
    };
    const def = (Actions as Record<string, any>)[action];
    if (!def) {
      return Response.json(
        { error: `Action tidak dikenal: ${action}` },
        { status: 404 },
      );
    }
    const db = await getDb();
    const ctx = { db: () => db, invalidateQueries: () => {} };
    const parsed = def.request.parse(args ?? {});
    const result = await def.handler(ctx, parsed);
    return Response.json(result);
  } catch (err: any) {
    console.error(err);
    return Response.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
