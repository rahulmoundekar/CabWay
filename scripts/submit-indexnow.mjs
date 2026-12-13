import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const INDEXNOW_KEY = "933e89fb841a40a1b99b8e075442fc07";
const HOST = "cabway.in";
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const urlList = [...sitemap.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/gi)].map((m) => m[1]);

const keyCheck = await fetch(KEY_LOCATION);
if (!keyCheck.ok) {
  console.error(`Key file not reachable yet at ${KEY_LOCATION} (HTTP ${keyCheck.status}). Deploy to Cloudflare first.`);
  process.exit(1);
}

const payload = {
  host: HOST,
  key: INDEXNOW_KEY,
  keyLocation: KEY_LOCATION,
  urlList,
};

const res = await fetch("https://api.indexnow.org/IndexNow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
});

console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
const body = await res.text();
if (body) console.log(body);
if (!res.ok) process.exit(1);
