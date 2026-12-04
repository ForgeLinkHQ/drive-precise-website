#!/usr/bin/env node
/**
 * Copy the Drive Precise app's web build into this site at /app.
 *
 *   node scripts/customer-app-sync.mjs ../drive-precise-app
 *
 * The customer screens are built once, in the app's repository, and served
 * here: the account, the one-tap links from texts and emails, booking and the
 * Car Club are the same code on the phone and on the web. Run this from a
 * committed app tree (it refuses uncommitted changes), then commit public/app.
 *
 * The build carries no addresses or keys. /app/config.js, served by this site
 * from its own environment, hands them to it at load time.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const app = resolve(process.argv[2] ?? "../drive-precise-app");
const site = resolve(new URL("..", import.meta.url).pathname);
const target = join(site, "public", "app");

if (!existsSync(join(app, "app.config.ts"))) {
  console.error(`No Drive Precise app at ${app}`);
  process.exit(1);
}
const dirty = execFileSync("git", ["-C", app, "status", "--porcelain"], {
  encoding: "utf8",
}).trim();
if (dirty && !process.argv.includes("--allow-dirty")) {
  console.error(
    "The app has uncommitted changes. Build from a committed tree, or pass --allow-dirty to try it out.",
  );
  process.exit(1);
}
const commit = execFileSync("git", ["-C", app, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

const out = mkdtempSync(join(tmpdir(), "dp-app-web-"));
const env = { ...process.env, DP_WEB_BASE_URL: "/app" };
// Nothing environment-specific may be baked in; config.js supplies it.
for (const key of Object.keys(env)) if (key.startsWith("EXPO_PUBLIC_")) delete env[key];
execFileSync("npx", ["expo", "export", "--platform", "web", "--output-dir", out], {
  cwd: app,
  env,
  stdio: "inherit",
});

const index = join(out, "index.html");
const html = readFileSync(index, "utf8");
if (!html.includes("<script"))
  throw new Error("The exported page has no script tag to load the settings before.");
writeFileSync(index, html.replace("<script", '<script src="/app/config.js"></script><script'));
writeFileSync(join(out, "VERSION"), `${commit}\n`);

rmSync(target, { recursive: true, force: true });
cpSync(out, target, { recursive: true });
rmSync(out, { recursive: true, force: true });
console.log(`public/app ← drive-precise-app ${commit.slice(0, 7)}`);
