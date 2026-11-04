#!/usr/bin/env node
// Render an HTML file to PDF with headless Chromium.
// Local <img> files are inlined as data URIs first, so the PDF never depends on paths.
// Engine: Playwright if one is already installed (nothing is downloaded), else the
// Chrome/Edge/Chromium binary's own --print-to-pdf.
//
// Usage: node html-to-pdf.mjs <input.html> <output.pdf> [--playwright-from <dir>] [--browser <path>]

import { createRequire } from "node:module";
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const playwrightFrom = option("--playwright-from");
const browserOption = option("--browser");
const [input, output] = args;
if (!input || !output) {
  console.error("Usage: node html-to-pdf.mjs <input.html> <output.pdf> [--playwright-from <dir>] [--browser <path>]");
  process.exit(2);
}

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

const htmlDir = dirname(resolve(input));
const missing = [];
const remote = [];
const html = readFileSync(input, "utf8").replace(
  /(<img\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi,
  (match, before, quote, src) => {
    if (/^data:/i.test(src)) return match;
    if (/^https?:/i.test(src)) {
      remote.push(src);
      return match;
    }
    const file = resolve(htmlDir, decodeURI(src.replace(/^file:\/\/\/?/i, "")));
    const type = MIME[extname(file).toLowerCase()];
    if (!existsSync(file) || !type) {
      missing.push(src);
      return match;
    }
    return `${before}${quote}data:${type};base64,${readFileSync(file).toString("base64")}${quote}`;
  },
);
if (missing.length) {
  console.error(`Images not found or not an image type: ${missing.join(", ")}`);
  process.exit(1);
}
if (remote.length) console.warn(`Warning: remote images are fetched at render time: ${remote.join(", ")}`);

const out = resolve(output);

async function viaPlaywright() {
  for (const base of [playwrightFrom, process.cwd()].filter(Boolean)) {
    const require = createRequire(join(resolve(base), "noop.js"));
    for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
      let chromium;
      try {
        ({ chromium } = require(name));
      } catch {
        continue;
      }
      try {
        const browser = await chromium.launch();
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.pdf({ path: out, printBackground: true, preferCSSPageSize: true });
        await browser.close();
        return `Playwright (${name} from ${resolve(base)})`;
      } catch (error) {
        console.warn(`Playwright (${name}) found but could not render: ${error.message.split("\n")[0]}`);
      }
    }
  }
  return null;
}

function viaBrowserBinary() {
  const candidates = [
    browserOption,
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/microsoft-edge",
  ].filter(Boolean);
  const binary = candidates.find((path) => existsSync(path));
  if (!binary) return null;
  const temp = join(tmpdir(), `html-to-pdf-${process.pid}.html`);
  writeFileSync(temp, html);
  try {
    const result = spawnSync(
      binary,
      ["--headless", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${out}`, pathToFileURL(temp).href],
      { timeout: 120_000, stdio: "pipe" },
    );
    if (result.error) throw result.error;
  } finally {
    rmSync(temp, { force: true });
  }
  return `browser binary (${binary})`;
}

if (existsSync(out)) rmSync(out);
const engine = (await viaPlaywright()) ?? viaBrowserBinary();
if (!engine) {
  console.error("No renderer: no Playwright install found and no Chrome, Edge or Chromium binary. Pass --browser <path>.");
  process.exit(1);
}
if (!existsSync(out) || statSync(out).size === 0) {
  console.error(`Rendering with ${engine} produced no PDF.`);
  process.exit(1);
}
console.log(`Wrote ${out} (${Math.round(statSync(out).size / 1024)} KB) with ${engine}.`);
