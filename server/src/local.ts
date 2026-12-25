// Entry point server lokal: jalankan dengan `bun ./server/src/local.ts`
// (atau `bun run start` untuk build client + serve sekaligus).
// Database SQLite lokal dibuat otomatis di data/taskflow.db (di-gitignore).
import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Actions } from './actions.js';
import * as schema from './schema.js';

const root = path.resolve(import.meta.dir, '../..');
const dataDir = path.join(root, 'data');
await mkdir(dataDir, { recursive: true });
const sqlite = new Database(path.join(dataDir, 'taskflow.db'));
sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
sqlite.exec(
  'CREATE TABLE IF NOT EXISTS __migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)',
);
const applied = new Set(
  (sqlite.query('SELECT name FROM __migrations').all() as { name: string }[]).map(
    (row) => row.name,
  ),
);
const migrationFiles = (await readdir(path.join(root, 'drizzle')))
  .filter((file) => file.endsWith('.sql'))
  .sort();
for (const file of migrationFiles) {
  if (applied.has(file)) continue;
  const sql = await readFile(path.join(root, 'drizzle', file), 'utf8');
  for (const statement of sql.split('--> statement-breakpoint')) {
    const trimmed = statement.trim();
    if (trimmed) sqlite.exec(trimmed);
  }
  sqlite.query('INSERT INTO __migrations (name, applied_at) VALUES (?, ?)').run(file, Date.now());
  console.log(`Migrasi diterapkan: ${file}`);
}

const db: any = drizzle(sqlite, { schema });
if (typeof db.batch !== 'function') {
  // Driver bun-sqlite tidak punya batch; jalankan query berurutan.
  db.batch = async (queries: any[]) => {
    const results = [];
    for (const query of queries) results.push(await query);
    return results;
  };
}
const ctx = { db: () => db, invalidateQueries: () => {} };

const port = Number(process.env.PORT ?? 3000);
Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if ((url.pathname === '/actions' || url.pathname === '/api/actions') && req.method === 'POST') {
      try {
        const { action, args } = (await req.json()) as {
          action: string;
          args?: unknown;
        };
        const def = (Actions as Record<string, any>)[action];
        if (!def) {
          return Response.json({ error: `Action tidak dikenal: ${action}` }, { status: 404 });
        }
        const parsed = def.request.parse(args ?? {});
        const result = await def.handler(ctx, parsed);
        return Response.json(result);
      } catch (err: any) {
        console.error(err);
        return Response.json({ error: err?.message ?? 'Server error' }, { status: 500 });
      }
    }
    const dist = path.join(root, 'client/dist');
    const filePath = path.join(dist, url.pathname === '/' ? 'index.html' : url.pathname);
    const file = Bun.file(filePath);
    if (await file.exists()) return new Response(file);
    return new Response(Bun.file(path.join(dist, 'index.html')));
  },
});
console.log(`TaskFlow lokal jalan di http://localhost:${port}`);
