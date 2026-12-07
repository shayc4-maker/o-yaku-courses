#!/usr/bin/env node
/**
 * Captures the real O-YAKU site, state by state, for the explainer video.
 *
 *   node capture/record.mjs <built-site-dir> <out-dir>
 *
 * Writes full-page JPEG snapshots plus timeline.json: for each shot its file, page height and
 * the page-coordinate boxes of the elements the video's cursor and camera need. No outside
 * network: every non-localhost request is aborted. The flow follows the current site exactly:
 * home as a guest → header "התחברות לפטרון" → (Patreon stands in by redirect) → back on the
 * home page as a member ("גישה מלאה לאתר") → juniper question →
 * five server stages → answer with grouped sources.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(process.env.PLAYWRIGHT_REQUIRE_FROM || '/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const { serve } = await import(path.join(path.dirname(fileURLToPath(import.meta.url)), 'server.mjs'));

const [root, out] = process.argv.slice(2).map((p) => p && path.resolve(p));
if (!root || !out) throw Error('usage: record.mjs <built-site-dir> <out-dir>');
mkdirSync(out, { recursive: true });

const QUESTION = process.env.CAPTURE_QUESTION || 'מתי אפשר לעשות הברכת אוויר לנשירים?';
const PORT = Number(process.env.CAPTURE_PORT || 8765);
const W = Number(process.env.CAPTURE_W || 1600), H = Number(process.env.CAPTURE_H || 888), DPR = Number(process.env.CAPTURE_DPR || 2);

const server = await serve(root, PORT);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
const errors = [];
await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : (errors.push('blocked ' + r.request().url()), r.abort())));
page.on('pageerror', (e) => errors.push('pageerror ' + e.message));

const shots = [];
const box = async (locator) => {
  const b = await locator.first().boundingBox();
  if (!b) return null;
  const sy = await page.evaluate(() => window.scrollY);
  return { x: Math.round(b.x), y: Math.round(b.y + sy), w: Math.round(b.width), h: Math.round(b.height) };
};
async function shot(name, boxes = {}) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const resolved = {};
  for (const [k, loc] of Object.entries(boxes)) resolved[k] = await box(loc);
  const file = `${String(shots.length).padStart(3, '0')}-${name}.jpg`;
  await page.screenshot({ path: path.join(out, file), fullPage: true, type: 'jpeg', quality: 90, animations: 'disabled', caret: 'initial' });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  shots.push({ name, file, height, boxes: resolved, url: page.url() });
  console.log('shot', file, height);
}

const input = () => page.getByRole('textbox', { name: 'השאלה שלכם על בונסאי' });
const submit = () => page.locator('.oy-home-question-form button[type="submit"]');

// 1. Home, logged out (header: "לא מחובר" + "התחברות לפטרון").
const connection = page.getByRole('group', { name: 'חיבור לפטרון' });
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
await connection.getByText('לא מחובר').waitFor();
await shot('home', { headerLogin: connection.getByRole('button'), connection, input: input(), submit: submit(), questionArea: page.locator('.oy-home-m-ask, .oy-home-hero') });

// 2. Header login → (redirect stands in for Patreon) → back on the same page as a member.
await connection.getByRole('button', { name: 'התחברות לפטרון' }).click();
await page.waitForURL((u) => !u.search.includes('patreon_ticket') && !u.pathname.includes('/sb/'), { timeout: 15000 });
await connection.getByText('גישה מלאה לאתר').waitFor();
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForLoadState('networkidle');
await shot('home-member', { connection, input: input(), submit: submit(), questionArea: page.locator('.oy-home-m-ask, .oy-home-hero') });

const QUICK = ['מתי מעתיקים אולמוס?', 'איך בונים צמרת בערער?', 'איך גוזמים אורן?'];
async function ask(q, tag, typed) {
  if (typed) {
    await input().click();
    for (let i = 1; i <= q.length; i++) {
      await input().fill(q.slice(0, i));
      await shot(`${tag}-type-${String(i).padStart(2, '0')}`, i === q.length ? { input: input(), submit: submit() } : {});
    }
  } else {
    await input().fill(q);
    await shot(`${tag}-typed`, { input: input(), submit: submit() });
  }
  await submit().click();
  const qaStatus = page.locator('.oy-home-qa [role="status"]');
  await qaStatus.waitFor();
  if (typed) await shot(`${tag}-stage-sent`, { waiting: qaStatus });
  for (const stage of ['approved', 'retrieval', 'selection', 'generation', 'references']) {
    await page.evaluate(() => window.__advance());
    await page.waitForFunction((s) => window.__qaState === s, stage);
    if (typed) { await page.waitForTimeout(150); await shot(`${tag}-stage-${stage}`, { waiting: page.locator('ol[aria-label="שלבי הכנת התשובה"]') }); }
  }
  await page.evaluate(() => window.__advance());
  await page.getByText('מקורות התשובה').waitFor();
  const links = page.getByRole('link', { name: /צפייה בפטראון/ });
  await shot(`${tag}-answer`, { answer: page.locator('.oy-home-answer'), sourcesHeading: page.getByText('מקורות התשובה'), source1Link: links.nth(0) });
}
await ask(QUESTION, 'main', true);
for (const [i, q] of QUICK.entries()) {
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await connection.getByText('גישה מלאה לאתר').waitFor();
  await ask(q, `q${i + 1}`, false);
}

writeFileSync(path.join(out, 'timeline.json'), JSON.stringify({ viewport: { w: W, h: H, dpr: DPR }, question: QUESTION, shots, errors }, null, 1));
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no errors');
await browser.close();
server.close();
