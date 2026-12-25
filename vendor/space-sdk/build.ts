// Pengganti lokal @hatch/space-sdk/build: bundle client pakai Bun.build
// + plugin Tailwind, lalu tulis index.html hasil build ke client/dist.
import tailwind from "bun-plugin-tailwind";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export async function buildClient(): Promise<void> {
  const root = process.cwd();
  const result = await Bun.build({
    entrypoints: [path.join(root, "client/src/main.tsx")],
    outdir: path.join(root, "client/dist"),
    target: "browser",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [tailwind],
  });
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error("Build client gagal");
  }
  const js = result.outputs.find((o) => o.path.endsWith(".js"));
  const css = result.outputs.find((o) => o.path.endsWith(".css"));
  if (!js) throw new Error("Output JS tidak ditemukan");
  let html = await readFile(path.join(root, "client/index.html"), "utf8");
  const tags = [
    `<script src="./${path.basename(js.path)}" type="module"></script>`,
    css ? `<link rel="stylesheet" href="./${path.basename(css.path)}" />` : "",
  ]
    .filter(Boolean)
    .join("\n    ");
  html = html.replace(
    '<script src="./src/main.tsx" type="module"></script>',
    tags,
  );
  await writeFile(path.join(root, "client/dist/index.html"), html);
  console.log("Client ter-build ke client/dist");
}
