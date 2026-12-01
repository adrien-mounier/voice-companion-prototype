// e2e/lab-shots.mjs — one screenshot of the motion lab per state, and any console error.
// A render check only: whether a movement is right is judged by eye, in the lab itself.
// Run:  node e2e/lab-shots.mjs   → qa-results/lab/<state>.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const out = path.join(process.env.QA_OUT ?? 'qa-results', 'lab');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(pathToFileURL(path.resolve('motion-lab.html')).href);

for (const st of ['hear', 'speak', 'think', 'do', 'need', 'off', 'lost', 'rest']) {
  await page.click(`[data-st="${st}"]`);
  await page.waitForTimeout(st === 'lost' ? 3200 : 4200);
  await page.screenshot({ path: path.join(out, `${st}.png`) });
}
await page.click('[data-st="do"]');
await page.click('#vEn');   // the voice over a working swarm: the size must follow the envelope
await page.waitForFunction(() => window.lab.G.speak > 0.3, null, { timeout: 9000 }).catch(() => errors.push('the voice never reached the swarm'));
await page.screenshot({ path: path.join(out, 'do-with-voice.png') });

await browser.close();
console.log(errors.length ? 'console errors:\n' + errors.join('\n') : 'no console errors');
process.exit(errors.length ? 1 : 0);
