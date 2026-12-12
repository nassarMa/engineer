// Builds the single-page preview into ./preview: index.html plus its assets,
// all on relative paths, so the folder opens from anywhere (a private preview
// link, a zip, a sub-path) with no server. Routes live in the hash: #/ar/p/<slug>.
// Assets move from _next/ to assets/, because some hosts (Claude artifacts
// among them) reserve names that start with "_".
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const env = { ...process.env, NEXT_PUBLIC_PREVIEW: "1" };
execFileSync("next", ["build"], { stdio: "inherit", env });

const from = ".next-preview";
const out = "preview";
rmSync(out, { recursive: true, force: true });
for (const dir of ["chunks", "media"]) {
  cpSync(join(from, "_next/static", dir), join(out, "assets/static", dir), { recursive: true });
}

// Public files (product renders, the print sequence) sit next to index.html.
for (const dir of ["renders", "print"]) {
  cpSync(join("public", dir), join(out, dir), { recursive: true });
}

const relink = (text) => text.replaceAll("./_next/", "./assets/");
writeFileSync(join(out, "index.html"), relink(readFileSync(join(from, "index.html"), "utf8")));
const chunks = join(out, "assets/static/chunks");
for (const name of readdirSync(chunks).filter((n) => n.endsWith(".js"))) {
  const file = join(chunks, name);
  const text = readFileSync(file, "utf8");
  if (text.includes("./_next/")) writeFileSync(file, relink(text));
}
console.log(`preview ready: ${out}/index.html`);
