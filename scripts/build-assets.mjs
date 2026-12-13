import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { transform } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "dist");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const publicFiles = fs
  .readdirSync(root)
  .filter(
    (name) =>
      name.endsWith(".html") ||
      name === "robots.txt" ||
      name === "sitemap.xml" ||
      name === "llms.txt" ||
      name === "_headers"
  );

for (const file of publicFiles) {
  fs.copyFileSync(path.join(root, file), path.join(outDir, file));
}

if (fs.existsSync(path.join(root, ".well-known"))) {
  fs.cpSync(path.join(root, ".well-known"), path.join(outDir, ".well-known"), { recursive: true });
}

fs.cpSync(path.join(root, "assets"), path.join(outDir, "assets"), { recursive: true });

// Minify CSS and JS inside dist/ for production PageSpeed gains
const cssPath = path.join(outDir, "assets", "css", "styles.css");
if (fs.existsSync(cssPath)) {
  const cssSrc = fs.readFileSync(cssPath, "utf8");
  const cssMin = await transform(cssSrc, { loader: "css", minify: true });
  fs.writeFileSync(cssPath, cssMin.code, "utf8");
}

const jsPath = path.join(outDir, "assets", "js", "app.js");
if (fs.existsSync(jsPath)) {
  const jsSrc = fs.readFileSync(jsPath, "utf8");
  const jsMin = await transform(jsSrc, { loader: "js", minify: true });
  fs.writeFileSync(jsPath, jsMin.code, "utf8");
}

console.log(`Built ${publicFiles.length} root files + minified CSS/JS + assets/ into dist/`);
