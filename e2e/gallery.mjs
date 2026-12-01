// e2e/gallery.mjs — still frames of every presence state, one contact sheet per direction.
// A design-review aid: stills cannot show movement, they show that each state has its own form.
// Run:  node e2e/gallery.mjs            → qa-results/gallery/direction-{A,B,C}.png, band.png
//       RM=1 node e2e/gallery.mjs       → the same with reduced motion
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const out = path.join(process.env.QA_OUT ?? 'qa-results', process.env.RM ? 'gallery-reduced-motion' : 'gallery');
fs.mkdirSync(out, { recursive: true });

const STATES = [
  ['Voice off', [['input', 'off']]],
  ['Ready / listening', []],
  ['PO speaking', [['input', 'po']]],
  ['Muted + executing', [['input', 'muted'], ['work', '1']]],
  ['Processing', [['work', 'processing']]],
  ['Executing, 2 actions', [['work', '2']]],
  ['Speaking', [['playback', 'speaking']]],
  ['Speaking + executing', [['work', '1'], ['playback', 'speaking']]],
  ['Awaiting the PO', [['pending', 'approval']]],
  ['Reconnecting', [['conn', 'reconnecting']]],
  ['Unavailable', [['conn', 'unavailable']]],
];
const RESET = [['conn', 'connected'], ['pending', 'none'], ['playback', 'silent'], ['work', 'idle'], ['input', 'listening']];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(pathToFileURL(path.resolve('prototype.html')).href);
await page.click('#btnSimHide'); // the product at full size; this click also unlocks audio

const set = (pairs) => page.evaluate((ps) => ps.forEach(([d, v]) => document.querySelector(`[data-dim="${d}"][data-v="${v}"]`).click()), pairs);
const apply = async (pairs) => {
  await set(RESET); await set(pairs);
  await page.evaluate(() => document.getElementById('btnCloseDrawer').click());
  if (pairs.some(([d]) => d === 'playback')) await page.waitForFunction(() => window.vc.P.speak > 0.3, null, { timeout: 8000 }).catch(() => {});
  else await page.waitForTimeout(1500);
};
if (process.env.RM) await page.evaluate(() => { window.vc.CFG.reduced = true; });

for (const dir of (process.env.DIRECTIONS ?? 'A,B,C,D,E').split(',')) {
  await page.evaluate((d) => document.querySelector(`[data-dir="${d}"]`).click(), dir);
  const tiles = [];
  for (const [name, pairs] of STATES) {
    await apply(pairs);
    const png = await page.locator('#presence').screenshot();
    tiles.push(`<figure><img src="data:image/png;base64,${png.toString('base64')}"><figcaption>${name}</figcaption></figure>`);
  }
  const sheet = await browser.newPage({ viewport: { width: 1320, height: 760 } });
  await sheet.setContent(`<body style="margin:0;background:#04080f;color:#dcedff;font:14px system-ui"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px">${tiles.join('')}</div><style>figure{margin:0;background:#060d19}img{width:100%;display:block}figcaption{padding:3px 8px}</style>`);
  await sheet.screenshot({ path: path.join(out, `direction-${dir}.png`), fullPage: true });
  await sheet.close();
}

// the ambient view with content, product alone and beside the simulation panel
await set(RESET);
await page.evaluate(() => { const ev = [...document.querySelectorAll('#simEvents button')]; const by = (t) => ev.find((b) => b.textContent === t).click(); by('Hand over a text'); by('Hand over an image'); by('Long answer with a table'); });
await page.waitForFunction(() => window.vc.P.speak > 0.3, null, { timeout: 8000 }).catch(() => {});
await page.screenshot({ path: path.join(out, 'ambient.png') });
await page.click('#simTab');
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(out, 'ambient-with-simulation.png') });
await page.click('#btnSimHide');
await page.setViewportSize({ width: 1536, height: 864 });
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(out, 'ambient-1536.png') });
await page.setViewportSize({ width: 1280, height: 720 });

// the top band, drawer open: the presence must stay readable when small
await set(RESET); await set([['work', '2'], ['pending', 'approval']]);
await page.waitForTimeout(1500);
await page.screenshot({ path: path.join(out, 'band.png') });

await browser.close();
console.log(errors.length ? 'console errors:\n' + errors.join('\n') : 'no console errors');
console.log('gallery written to ' + out);
process.exit(errors.length ? 1 : 0);
