#!/usr/bin/env node
/**
 * Render the share card and favicon from the site's own brand.
 *
 * These are the two assets a template cannot ship generically: the layout is
 * function and belongs to every client, the words and colours are semantics and
 * come from BUSINESS. So the renderer lives in core-shaped code and the output
 * differs per site.
 *
 * Rendered in Chromium rather than drawn by hand, so the card uses the site's
 * real typefaces and the result is regenerable when the strapline changes.
 * The faces are the same self-hosted files the site serves, embedded as data
 * URIs, so rendering needs no network at all.
 *
 *   node scripts/render-brand-assets.mjs
 */

import { chromium } from "@playwright/test";

import { launchOptions } from "./lib/chromium.mjs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

import { BUSINESS } from "../src/lib/business.ts";

const OUT = resolve(import.meta.dirname, "../public");
mkdirSync(OUT, { recursive: true });

// The site's own tokens (src/styles.css): navy ground, brass hairline.
const NAVY = "#0f1c2e";
const NAVY_DEEP = "#0a1422";
const BRASS = "#b08d57";
const BRASS_LIGHT = "#d3b784";
const MUTED = "#a9b4c4";

const require = createRequire(import.meta.url);
const font = (file) =>
  `data:font/woff2;base64,${readFileSync(require.resolve(file)).toString("base64")}`;
const FACES = `
  @font-face { font-family: "Archivo Variable"; font-weight: 100 900; font-stretch: 62% 125%;
    src: url(${font("@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2")}) format("woff2"); }
  @font-face { font-family: "Instrument Sans Variable"; font-weight: 400 700;
    src: url(${font("@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2")}) format("woff2"); }`;

const card = `<!doctype html><html><head><meta charset="utf-8">
<style>
  ${FACES}
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:1200px; height:630px; color:#fff;
         background:linear-gradient(180deg, ${NAVY} 0%, ${NAVY_DEEP} 100%);
         font-family:"Instrument Sans Variable", ui-sans-serif, system-ui, sans-serif;
         display:flex; flex-direction:column; justify-content:center;
         padding:88px 96px; position:relative; overflow:hidden; }
  .eyebrow { font-size:26px; color:${BRASS_LIGHT}; font-weight:500; }
  h1 { font-family:"Archivo Variable", sans-serif; font-weight:620; font-stretch:125%;
       font-size:84px; letter-spacing:.04em; line-height:1; margin:28px 0 0; }
  .prop { font-size:34px; line-height:1.35; color:#dfe5ee; margin-top:34px; max-width:17em; }
  .foot { position:absolute; left:96px; right:96px; bottom:72px; display:flex; gap:40px;
          font-size:23px; color:${MUTED}; padding-top:26px;
          border-top:1px solid rgba(255,255,255,.14); }
  .brass { position:absolute; left:0; right:0; bottom:0; height:4px; background:${BRASS}; }
</style></head><body>
  <p class="eyebrow">${BUSINESS.descriptor}</p>
  <h1>${BUSINESS.name.toUpperCase()}</h1>
  <p class="prop">${BUSINESS.proposition}</p>
  <div class="foot"><span>${BUSINESS.phoneDisplay}</span><span>${BUSINESS.siteUrl.replace(/^https?:\/\//, "")}</span></div>
  <div class="brass"></div>
</body></html>`;

/** The favicon: the initials on navy over a brass bar, legible at 16px. */
const mark = `<!doctype html><html><head><meta charset="utf-8">
<style>
  ${FACES}
  * { margin:0; padding:0; }
  body { width:256px; height:256px; background:${NAVY}; display:flex; position:relative;
         align-items:center; justify-content:center;
         font-family:"Archivo Variable", ui-sans-serif, system-ui, sans-serif; }
  span { color:#fff; font-weight:640; font-stretch:108%; font-size:116px; letter-spacing:-.01em; margin-top:-16px; }
  i { position:absolute; left:52px; right:52px; bottom:46px; height:14px; background:${BRASS}; }
</style></head><body><span>DP</span><i></i></body></html>`;

/**
 * An ICO wrapping a single PNG.
 *
 * Windows has accepted PNG payloads inside ICO since Vista, so no bitmap
 * encoder is needed. Header is 6 bytes, one 16-byte directory entry, then the
 * PNG itself.
 */
function icoFromPng(png, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // one image
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size >= 256 ? 0 : size, 0); // 0 means 256
  entry.writeUInt8(size >= 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2); // palette
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // colour planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(header.length + entry.length, 12);
  return Buffer.concat([header, entry, png]);
}

const browser = await chromium.launch(launchOptions());

const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
await page.setContent(card, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready).catch(() => {});
writeFileSync(resolve(OUT, "og-image.jpg"), await page.screenshot({ type: "jpeg", quality: 90 }));
console.log("  public/og-image.jpg  1200x630");

const icon = await browser.newPage({ viewport: { width: 256, height: 256 } });
await icon.setContent(mark, { waitUntil: "load" });
await icon.evaluate(() => document.fonts.ready).catch(() => {});
const png = await icon.screenshot({ type: "png" });
writeFileSync(resolve(OUT, "favicon.ico"), icoFromPng(png, 256));
writeFileSync(resolve(OUT, "apple-touch-icon.png"), png);
console.log("  public/favicon.ico   256x256 (png-in-ico)");
console.log("  public/apple-touch-icon.png");

await browser.close();
