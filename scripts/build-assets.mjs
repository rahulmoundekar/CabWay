import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "dist");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const publicFiles = fs
  .readdirSync(root)
  .filter((name) => name.endsWith(".html") || name === "robots.txt" || name === "sitemap.xml");

for (const file of publicFiles) {
  fs.copyFileSync(path.join(root, file), path.join(outDir, file));
}

fs.cpSync(path.join(root, "assets"), path.join(outDir, "assets"), { recursive: true });

console.log(`Built ${publicFiles.length} root files + assets/ into dist/`);
