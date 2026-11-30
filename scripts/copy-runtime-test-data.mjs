import { copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = join(ROOT, "runtime", "skills");
const BUILT = join(ROOT, "runtime", "dist");
const DATA = /\.(?:json)$/;

const walk = (dir, base = dir) => {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, base));
    else if (entry.isFile()) out.push(relative(base, full));
  }
  return out;
};

let copied = 0;
if (statSync(SKILLS).isDirectory()) {
  for (const skill of readdirSync(SKILLS)) {
    const dir = join(SKILLS, skill);
    if (!statSync(dir).isDirectory()) continue;
    for (const path of walk(dir)) {
      if (!DATA.test(path) || !path.includes("fixtures")) continue;
      const target = join(BUILT, skill, path);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(dir, path), target);
      copied += 1;
    }
  }
}
console.log(
  `copy-runtime-test-data: ${copied} fixture file${copied === 1 ? "" : "s"} beside the built tests`,
);
