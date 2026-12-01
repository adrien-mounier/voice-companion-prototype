// e2e/acceptance.mjs — the browser-checkable acceptance scenarios of PRD.md, driven in a real browser.
// Run:  node e2e/acceptance.mjs            (headless, human-paced; about 8 minutes)
//       QA_PAUSE_MS=300 node e2e/acceptance.mjs   (faster)
// Produces qa-results/acceptance-<stamp>/report.html with a screenshot per step. Exit code 0 = all passed.
// A browser proves interactions, layout and timing. It cannot prove recognition, sound comfort or
// natural speech movement: those scenarios stay with the PO (see README.md).
import { createSession } from './qa-driver.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FILE = path.resolve('prototype.html');
const DIRECTIONS = (process.env.DIRECTIONS ?? 'A,B,C,D,E').split(',');
const QUICK = !!process.env.QUICK;   // QUICK=1 DIRECTIONS=D node e2e/acceptance.mjs: only the per-direction state checks, about a minute
const qa = await createSession(QUICK ? 'direction-check' : 'acceptance', { viewport: { width: 1280, height: 720 } });
const { page, context } = qa;
const errors = [], requests = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
page.on('request', (r) => /^(file|data|blob):/.test(r.url()) || requests.push(r.url()));
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
await context.setOffline(true);

let before, n0, r0, w0, played;
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const vc = (fn, arg) => page.evaluate(fn, arg);
const wait = (ms) => page.waitForTimeout(ms);
const ev = (name) => page.locator('#simEvents').getByRole('button', { name, exact: true });
const seg = (dim, v) => page.locator(`[data-dim="${dim}"][data-v="${v}"]`).click();
const dir = (d) => page.locator(`[data-dir="${d}"]`).click();
const tones = (kind) => vc((k) => window.vc.PLAYED.filter((t) => t.kind === k).length, kind);
const msgs = () => vc(() => window.vc.MSGS.length);
const logHas = (text) => vc((t) => window.vc.LOG.some((l) => l.includes(t)), text);
const status = () => vc(() => document.getElementById('simStatus').textContent);
const isOpen = () => vc(() => document.getElementById('app').classList.contains('open'));
const leave = () => vc(() => document.documentElement.dispatchEvent(new MouseEvent('mouseleave')));
const clipText = () => vc(() => navigator.clipboard.readText());
const setCfg = (key, v) => vc(([k, val]) => { const e = document.querySelector(`#sim [data-cfg="${k}"]`); e.value = val; e.dispatchEvent(new Event('input', { bubbles: true })); }, [key, v]);
const speaking = () => page.waitForFunction(() => window.vc.P.speak > 0.3, null, { timeout: 9000 });
const quiet = async () => { await seg('conn', 'connected'); await seg('pending', 'none'); await seg('playback', 'silent'); await seg('work', 'idle'); await seg('input', 'listening'); };
const closedAfter = async (maxMs) => { const t0 = Date.now(); while (Date.now() - t0 < maxMs) { if (!(await isOpen())) return Date.now() - t0; await wait(50); } return -1; };
const sig = () => vc(() => {   // a fingerprint of the presence canvas, and how much of it is lit
  const c = document.getElementById('cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 0, lit = 0; for (let i = 3; i < d.length; i += 16) { if (d[i] > 8) lit++; h = (h * 31 + d[i] + d[i - 1] * 7) >>> 0; } return { h, lit };
});
const RETRACT = 1;   // seconds, set through the tuning slider so the retraction checks stay short
const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/* ───────── Deliverable ───────── */
await qa.check(null, 'Deliverable: one self-contained file, no external resource and no network API', async () => {
  const html = fs.readFileSync(FILE, 'utf8');
  ok(!/<script[^>]+src=|<link\b|@import|url\(\s*['"]?https?:|<(img|audio|video|iframe|source)[^>]+src=["']https?:/i.test(html), 'an external resource is referenced');
  ok(!/\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/.test(html), 'a runtime network API is used');
});
await qa.goto(pathToFileURL(FILE).href, 'Open prototype.html from disk, offline, at 1280 × 720');
await setCfg('retract', RETRACT);

/* ───────── Layout, ambient view ───────── */
await qa.expectVisible('#cv', 'Layout: the presence is on screen');
await qa.check('#app', 'Layout: the ambient view fits without scrolling and the tray is hidden while empty', async () => {
  const m = await vc(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight, tray: document.getElementById('tray').hidden }));
  ok(m.sw <= m.iw && m.sh <= m.ih, 'the page scrolls'); ok(m.tray, 'the empty tray is shown');
});

if (!QUICK) {
/* ───────── Scenario 3 · latest message and history ───────── */
await qa.click(ev('Long answer with a table'), 'S3: the agent gives a long answer with a table');
await qa.check('#latestText', 'S3: the ambient preview is shortened to three lines at most', async () => {
  const m = await vc(() => { const e = document.getElementById('latestText'); return { clamped: e.scrollHeight > e.clientHeight + 2, lines: Math.round(e.clientHeight / parseFloat(getComputedStyle(e).lineHeight)) }; });
  ok(m.clamped, 'the preview is not shortened'); ok(m.lines <= 3, `the preview takes ${m.lines} lines`);
});
await qa.click('#btnCopyLatest', 'S3: Copy on the shortened latest message');
await qa.check('#btnCopyLatest', 'S3: the clipboard holds the complete text, table and link included', async () => {
  const t = await clipText();
  ok(t.startsWith("Here's the sprint 14 status") && t.includes('| Payment export | Blocked') && t.includes('https://example.com/board/sprint-14'), 'clipboard holds: ' + t.slice(0, 90));
});
await qa.click(ev('Agent speaks (FR) + email'), 'S3: more history, a French answer with an email');
await qa.click(ev('Agent speaks (EN) + chart'), 'S3: more history, an English answer with a chart');
await qa.click(ev('Long answer with a table'), 'S3: more history');
await qa.click('#btnShowAll', 'S3: Show all opens the drawer on the history');
await qa.expectVisible('#history table', 'S3: the history keeps the formatted answer (table)');
await qa.expectVisible('#history a[href^="https://example.com"]', 'S3: the history keeps links');
await qa.check('#history', 'S3: the PO scrolls up to an older exchange', async () => {
  await vc(() => { document.getElementById('history').scrollTop = 0; }); await wait(250);
  before = await vc(() => ({ top: document.getElementById('history').scrollTop, first: document.querySelector('.msg').getBoundingClientRect().top, stick: window.vc.UI.stick }));
  ok(!before.stick, 'the history does not overflow, so there is nothing to scroll');
});
await qa.click(ev('Agent speaks (EN) + chart'), 'S3: a new message arrives while the PO reads');
await qa.check('#btnNewMsg', 'S3: the reading position holds and “New message” appears', async () => {
  const m = await vc(() => ({ top: document.getElementById('history').scrollTop, first: document.querySelector('.msg').getBoundingClientRect().top, btn: !document.getElementById('btnNewMsg').hidden }));
  ok(m.top === before.top && m.first === before.first, 'the passage moved'); ok(m.btn, '“New message” is not shown');
});
await qa.click('#btnCloseDrawer', 'S3: close the drawer while reading an older exchange');
await qa.click('#btnShowAll', 'S3: reopen it');
await qa.check('#history', 'S3: closing kept the reading position', async () => ok(await vc(() => document.getElementById('history').scrollTop) === before.top, 'the reading position was lost'));
await qa.click('#btnNewMsg', 'S3: “New message” leads back to the latest');
await qa.check('#history', 'S3: the history shows the latest message', async () => {
  ok(await vc(() => { const h = document.getElementById('history'); return h.scrollHeight - h.scrollTop - h.clientHeight < 4 && document.getElementById('btnNewMsg').hidden; }), 'the history is not at the latest message');
});
await qa.check('#history', 'S3: a new message does not move a passage being selected', async () => {
  const top = await vc(() => { const h = document.getElementById('history'), p = h.querySelector('.msg:last-child .body'); const r = document.createRange(); r.selectNodeContents(p); getSelection().removeAllRanges(); getSelection().addRange(r); return h.scrollTop; });
  await ev('Agent speaks (FR) + email').click(); await wait(300);
  const m = await vc(() => ({ top: document.getElementById('history').scrollTop, btn: !document.getElementById('btnNewMsg').hidden }));
  await vc(() => getSelection().removeAllRanges());
  ok(m.top === top, 'the selected passage moved'); ok(m.btn, '“New message” is not shown');
});
await qa.click('#btnNewMsg', 'S3: back to the latest');
await quiet();
await qa.click('#btnCloseDrawer', 'S3: close the drawer');

/* ───────── Scenario 4 · draft ───────── */
await qa.check('#draftAtts', 'S4: pasting a text outside any field opens the drawer and adds it to the draft', async () => {
  await vc(() => navigator.clipboard.writeText('ERROR 4021 at the export step\nrow 12: invalid date\nrow 13: invalid date'));
  await page.locator('#app').click({ position: { x: 200, y: 260 } });
  await page.keyboard.press('Control+V'); await wait(400);
  ok(await isOpen(), 'the drawer did not open'); ok(await vc(() => window.vc.DRAFT.atts.length === 1 && window.vc.DRAFT.atts[0].kind === 'text'), 'the pasted text is not in the draft');
});
await qa.check('#draftAtts', 'S4: pasting a clipboard image adds it to the same draft', async () => {
  await vc(async () => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d');
    x.fillStyle = '#24466a'; x.fillRect(0, 0, 320, 180); x.fillStyle = '#fff'; x.font = '24px sans-serif'; x.fillText('pasted screenshot', 60, 96);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': await new Promise((r) => c.toBlob(r, 'image/png')) })]);
  });
  await page.keyboard.press('Control+V'); await wait(400);
  ok(await vc(() => window.vc.DRAFT.atts.length === 2 && window.vc.DRAFT.atts[1].kind === 'image'), 'the pasted image is not in the draft');
});
await qa.check('#btnAttach', 'S4: an image chosen with the visible Attach button joins the draft', async () => {
  const png = path.join(qa.runDir, 'attached.png'); fs.writeFileSync(png, Buffer.from(PNG_1PX, 'base64'));
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#btnAttach')]);
  await chooser.setFiles(png); await wait(300);
  ok(await vc(() => window.vc.DRAFT.atts.length === 3), 'the attached image is not in the draft');
});
await qa.check('#draftAtts', 'S4: an image dropped on the window joins the draft', async () => {
  await vc(async () => {
    const c = document.createElement('canvas'); c.width = c.height = 48; const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const dt = new DataTransfer(); dt.items.add(new File([blob], 'dropped.png', { type: 'image/png' }));
    const app = document.getElementById('app');
    app.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
    app.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  await wait(300);
  ok(await vc(() => window.vc.DRAFT.atts.length === 4), 'the dropped image is not in the draft');
  ok(await page.locator('#draftAtts .att').count() === 4 && await page.locator('#draftAtts [data-rm]').count() === 4, 'a preview or its remove control is missing');
});
await qa.click('#draftAtts .att:nth-child(4) [data-rm]', 'S4: remove the dropped image');
await qa.click('#draftAtts .att:nth-child(3) [data-rm]', 'S4: remove the attached image');
await qa.fill('#draftText', 'Explain these errors and propose a fix.', 'S4: add an instruction');
await qa.check('#draft', 'S4: leaving the window keeps the drawer open and the draft intact', async () => {
  await leave(); await wait(RETRACT * 1000 + 1500);
  ok(await isOpen(), 'the drawer retracted over a draft');
  ok(await vc(() => window.vc.DRAFT.atts.length === 2 && document.getElementById('draftText').value === 'Explain these errors and propose a fix.'), 'the draft changed');
});
await qa.click('#btnCloseDrawer', 'S4: close the drawer by hand');
await qa.click('#btnWrite', 'S4: come back with Write');
await qa.check('#draft', 'S4: closing kept the draft', async () => ok(await vc(() => window.vc.DRAFT.atts.length === 2 && document.getElementById('draftText').value.startsWith('Explain')), 'the draft was lost'));
await qa.check('#history', 'S4: Ctrl+Enter sends everything as one message, with one receipt tone', async () => {
  n0 = await msgs(); r0 = await tones('receipt');
  await page.locator('#draftText').press('Control+Enter'); await wait(1300);
  const m = await vc(() => { const m = window.vc.MSGS.findLast((x) => x.who === 'you'); return { n: window.vc.MSGS.length, atts: m.atts.length, text: m.text, empty: window.vc.DRAFT.atts.length === 0 && document.getElementById('draftText').value === '', st: document.getElementById('draftStatus').textContent }; });
  ok(m.n === n0 + 1, `expected one new message, got ${m.n - n0}`); ok(m.atts === 2 && m.text.includes('ERROR 4021') && m.text.includes('Explain these errors'), 'the message does not hold the text, the image and the instruction');
  ok(m.empty, 'the draft was not cleared'); ok(m.st.includes('received by the agent'), 'acceptance is not shown: ' + m.st);
  ok(await tones('receipt') === r0 + 1, 'expected exactly one receipt tone');
});
await wait(6000);   // the simulated agent acknowledges aloud, then the turn ends
await qa.fill('#draftText', 'Second message, to be refused once.', 'S4: a second draft');
await vc(() => document.getElementById('chkFail').click());
await qa.click('#btnSend', 'S4: Send, with a simulated failure');
await qa.check('#draftStatus', 'S4: the failure is shown, the draft is kept, nothing was sent and no tone played', async () => {
  await wait(300);
  const m = await vc(() => ({ st: document.getElementById('draftStatus').textContent, txt: document.getElementById('draftText').value, n: window.vc.MSGS.filter((x) => x.who === 'you').length }));
  ok(m.st.includes('Not delivered'), 'the failure is not shown: ' + m.st); ok(m.txt.startsWith('Second message'), 'the draft was lost');
  ok(await tones('receipt') === r0 + 1, 'a receipt tone played for a refused message');
  n0 = m.n;
});
await qa.click('#btnRetrySend', 'S4: Retry');
await qa.check('#history', 'S4: the retry sends one message with one receipt tone', async () => {
  await wait(700);
  ok(await vc(() => window.vc.MSGS.filter((x) => x.who === 'you').length) === n0 + 1, 'the retry did not send exactly one message');
  ok(await tones('receipt') === r0 + 2, 'expected exactly one receipt tone for the retried message');
});
await wait(6000);
await qa.click(ev('Paste an image into the draft'), 'S4: a draft is open (simulated pasted screenshot)');
await qa.click(ev('Speak an instruction'), 'S4: the PO speaks an instruction that contains the word “send”');
await qa.check('#draftText', 'S4: the spoken instruction joins the draft; the pause after it sends nothing', async () => {
  n0 = await msgs(); await wait(6500);
  const txt = await vc(() => document.getElementById('draftText').value);
  ok(txt.includes("Don't send anything"), 'the spoken instruction is not in the draft: ' + txt); ok(await msgs() === n0, 'something was sent');
  ok(await isOpen(), 'the drawer closed over the draft');
});
r0 = await tones('receipt');
await qa.click(ev('Speak the send phrase'), 'S4: the PO says the fixed send phrase');
await qa.check('#history', 'S4: the send phrase sends image and instruction as one message', async () => {
  await wait(2400);
  const m = await vc(() => { const m = window.vc.MSGS.findLast((x) => x.who === 'you'); return { atts: m.atts?.length, text: m.text }; });
  ok(m.atts === 1 && m.text.includes("Don't send anything"), 'the draft was not sent as one message'); ok(await tones('receipt') === r0 + 1, 'expected one receipt tone');
});
await wait(6000);
await qa.click(ev('Speak the send phrase'), 'S4: the same phrase with no draft open');
await qa.check('#simLog', 'S4: without a draft, the phrase is ordinary speech and sends nothing', async () => {
  n0 = await msgs(); await wait(1800); ok(await logHas('no draft is open'), 'the phrase was not treated as ordinary speech');
});
r0 = await tones('receipt'); n0 = await vc(() => window.vc.MSGS.filter((x) => x.who === 'you').length);
await qa.click(ev('PO speaks (EN)'), 'S4: hands-free speech with no draft open');
await qa.check('#history', 'S4: the utterance is submitted directly at its end, with one receipt tone', async () => {
  await wait(5200);
  ok(await vc(() => window.vc.MSGS.filter((x) => x.who === 'you').length) === n0 + 1, 'the utterance was not submitted'); ok(await tones('receipt') === r0 + 1, 'expected one receipt tone');
});
await wait(5000); await quiet();
await qa.click('#btnCloseDrawer', 'S4: close the drawer');

/* ───────── Scenario 5 · tray ───────── */
await qa.expectVisible('#tray', 'S5: the tray shows what the agent handed over (an email text and a chart image)');
await qa.click('.chip [data-a="copy"].main', 'S5: one click on the email item');
await qa.check('#tray', 'S5: the email text is in the clipboard', async () => { const t = await clipText(); ok(t.startsWith('Objet : Revue de sprint 14') && t.includes('Example Bank'), 'clipboard holds: ' + t.slice(0, 60)); });
await qa.click('.chip button[data-a="copy"]:not(.main)', 'S5: one click on the chart’s copy control');
await qa.check('#tray', 'S5: the chart image is in the clipboard', async () => {
  await wait(300); const types = await vc(async () => (await navigator.clipboard.read()).flatMap((i) => i.types));
  ok(types.includes('image/png'), 'clipboard types: ' + types.join(','));
});
await qa.check('.chip a[data-a="dl"]', 'S5: one click downloads the chart', async () => {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.chip a[data-a="dl"]')]);
  ok(dl.suggestedFilename() === 'sprint-14-burndown.png', 'downloaded as ' + dl.suggestedFilename());
});
await qa.click('.chip [data-a="open"]', 'S5: open the chart');
await qa.check('#imgBig', 'S5: the chart opens at a useful size', async () => {
  await wait(300); const m = await vc(() => { const i = document.getElementById('imgBig'); return { nw: i.naturalWidth, w: i.getBoundingClientRect().width, open: document.getElementById('dlgImage').open }; });
  ok(m.open && m.nw === 1200 && m.w >= 600, `image ${m.nw}px shown at ${Math.round(m.w)}px`);
});
await qa.click('#dlgImage form button:not([type])', 'S5: close the chart');
await qa.click('.chip [data-a="view"]', 'S5: view the email text before pasting it');
await qa.expectVisible('#txtArea', 'S5: the text is shown in full');
await qa.click('#dlgText form button:not([type])', 'S5: close the text');
await vc(() => document.getElementById('chkClip').click());
await qa.click('.chip [data-a="copy"].main', 'S5: copy the email while the clipboard refuses (simulated)');
await qa.check('#txtArea', 'S5: a visible alternative appears: the text selected in a box, ready to copy', async () => {
  const m = await vc(() => { const t = document.getElementById('txtArea'); return { open: document.getElementById('dlgText').open, warn: !document.getElementById('txtWarn').hidden, all: t.selectionStart === 0 && t.selectionEnd === t.value.length && t.value.length > 100, focus: document.activeElement === t }; });
  ok(m.open && m.warn && m.all && m.focus, JSON.stringify(m));
});
await qa.click('#dlgText form button:not([type])', 'S5: close');
await qa.click('.chip button[data-a="copy"]:not(.main)', 'S5: copy the chart while the clipboard refuses (simulated)');
await qa.check('#imgDl', 'S5: a visible alternative appears: the image with its download, focused', async () => {
  const m = await vc(() => ({ open: document.getElementById('dlgImage').open, warn: !document.getElementById('imgWarn').hidden, focus: document.activeElement.id }));
  ok(m.open && m.warn && m.focus === 'imgDl', JSON.stringify(m));
});
await qa.click('#dlgImage form button:not([type])', 'S5: close');
await vc(() => document.getElementById('chkClip').click());
await qa.click('.chip:first-child [data-a="rm"]', 'S5: dismiss one item');
await qa.check('#tray', 'S5: one item left', async () => ok(await page.locator('.chip').count() === 1, 'the item was not dismissed'));
await qa.click(ev('Hand over a text'), 'S5: the agent hands the email over again');
await qa.click('#btnTrayClear', 'S5: dismiss everything at once');
await qa.check('#app', 'S5: the empty tray hides', async () => ok(await vc(() => document.getElementById('tray').hidden), 'the tray is still shown'));

/* ───────── Scenario 6 · retraction ───────── */
await qa.click('#btnShowAll', `S6: open an empty, unpinned drawer (retraction delay set to ${RETRACT} s)`);
await qa.check('#app', 'S6: moving inside the window never starts the retraction', async () => { await page.mouse.move(300, 300); await page.mouse.move(500, 400); await wait(RETRACT * 1000 + 1200); ok(await isOpen(), 'the drawer retracted'); });
await qa.check('#app', 'S6: once the pointer has left, the drawer retracts after the delay', async () => {
  await leave(); const ms = await closedAfter(RETRACT * 1000 + 2500);
  ok(ms >= RETRACT * 1000 - 250 && ms <= RETRACT * 1000 + 700, `retracted after ${ms} ms`);
});
await qa.click('#btnShowAll', 'S6: open again');
await qa.check('#app', 'S6: the pointer coming back cancels the retraction', async () => { await leave(); await wait(RETRACT * 500); await page.mouse.move(420, 380); await wait(RETRACT * 1000 + 800); ok(await isOpen(), 'the drawer retracted'); });
await qa.click('#btnPin', 'S6: pin the drawer');
await qa.check('#btnPin', 'S6: a pinned drawer stays open after the pointer left', async () => { await leave(); await wait(RETRACT * 1000 + 1500); ok(await isOpen(), 'the pinned drawer retracted'); });
await qa.click('#btnPin', 'S6: unpin');
await qa.check('#app', 'S6: unpinning restores the retraction', async () => { await leave(); ok(await closedAfter(RETRACT * 1000 + 2500) > 0, 'the drawer did not retract'); });
await qa.click('#btnWrite', 'S6: open on the draft field');
await qa.check('#draftText', 'S6: a field with focus keeps the drawer open; without focus it retracts', async () => {
  await leave(); await wait(RETRACT * 1000 + 1500); ok(await isOpen(), 'the drawer retracted under a focused field');
  await vc(() => document.activeElement.blur()); ok(await closedAfter(RETRACT * 1000 + 2500) > 0, 'the drawer did not retract after the field lost focus');
});
await qa.click('#btnShowAll', 'S6: open again');
await qa.check('#history', 'S6: selected text keeps the drawer open', async () => {
  await vc(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.msg .body')); getSelection().removeAllRanges(); getSelection().addRange(r); });
  await leave(); await wait(RETRACT * 1000 + 1500); ok(await isOpen(), 'the drawer retracted over a selection');
  await vc(() => getSelection().removeAllRanges()); ok(await closedAfter(RETRACT * 1000 + 2500) > 0, 'the drawer did not retract once the selection was cleared');
});
await qa.click('#btnShowAll', 'S6: open again');
await qa.check('#history', 'S6: an image being inspected keeps the drawer open', async () => {
  await page.locator('#history img').first().click(); await wait(200); ok(await vc(() => document.getElementById('dlgImage').open), 'the image did not open');
  await leave(); await wait(RETRACT * 1000 + 1500); ok(await isOpen(), 'the drawer retracted under an inspected image');
  await page.click('#dlgImage form button:not([type])'); await leave(); ok(await closedAfter(RETRACT * 1000 + 2500) > 0, 'the drawer did not retract after the image was closed');
});
await qa.check('#drawer', 'S6 + S7: an unspoken approval opens the drawer by itself, keeps the focus where it was, leaves the draft alone, and plays the waiting tone', async () => {
  w0 = await tones('waiting');
  const draft = (v) => vc((v) => { const t = document.getElementById('draftText'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await draft('half-written'); ok(!(await isOpen()), 'the drawer should be closed before the request');
  await ev('Approval request').focus(); await page.keyboard.press('Enter'); await wait(700);
  const m = await vc(() => ({ open: document.getElementById('app').classList.contains('open'), focus: document.activeElement.textContent, card: !document.getElementById('request').hidden, draft: document.getElementById('draftText').value }));
  await draft('');
  ok(m.open, 'the drawer did not open'); ok(m.focus === 'Approval request', 'the focus moved to: ' + m.focus); ok(m.card, 'the request is not shown'); ok(m.draft === 'half-written', 'the draft was touched');
  ok(await tones('waiting') === w0 + 1, 'the waiting tone did not play exactly once'); ok(await status() === 'Waiting for your approval', 'status: ' + await status());
});
await qa.check('#request', 'S6: a pending request keeps the drawer open after the pointer left', async () => { await leave(); await wait(RETRACT * 1000 + 1500); ok(await isOpen(), 'the drawer retracted under a pending request'); });
await qa.click('#request [data-ans="approve"]', 'S6: approve through the request’s own answer path');
await qa.check('#app', 'S6: once answered, the drawer retracts after the pointer left', async () => { await leave(); ok(await closedAfter(RETRACT * 1000 + 2500) > 0, 'the drawer did not retract'); ok(await vc(() => !window.vc.S.pending), 'the request is still pending'); });
await wait(6500);   // the simulated command runs, the agent says it is done

/* ───────── Scenario 7 · sounds ───────── */
await qa.click(ev('Spoken question'), 'S7: the agent asks a spoken question in French');
await qa.check('#request', 'S7: the drawer opens and no waiting tone plays for a spoken question', async () => {
  await wait(900); ok(await isOpen(), 'the drawer did not open'); ok(await tones('waiting') === w0 + 1, 'a waiting tone played for a spoken question');
  ok(await logHas('spoken question · no waiting tone'), 'the log does not record the silent question');
  ok((await page.locator('#request').textContent()).includes('Quelle date pour la démo'), 'the question is not shown');
});
await qa.fill('#ansText', 'Jeudi 17, 14 h', 'S7: type the answer in the request’s own field');
await qa.check('#history', 'S7: Enter answers the request: one message, one receipt tone', async () => {
  r0 = await tones('receipt'); n0 = await msgs(); await page.locator('#ansText').press('Enter'); await wait(500);
  ok(await vc(() => !window.vc.S.pending), 'the question is still pending'); ok(await msgs() === n0 + 1, 'the answer is not in the history'); ok(await tones('receipt') === r0 + 1, 'expected one receipt tone');
});
await wait(5500);
await qa.click(ev('Replay the last acceptance'), 'S7: the same acceptance is replayed (simulated retry or progress update)');
await qa.check('#simLog', 'S7: a replayed acceptance plays no second receipt tone', async () => { await wait(400); ok(await tones('receipt') === r0 + 1, 'a second receipt tone played'); ok(await logHas('no second tone'), 'the replay is not recorded'); });
await qa.check('#simLog', 'S7: a reconnection replays the history without any receipt tone', async () => {
  await seg('conn', 'reconnecting'); await wait(500); await seg('conn', 'connected'); await wait(500);
  ok(await tones('receipt') === r0 + 1, 'a receipt tone played on reconnection'); ok(await logHas('history replayed · no receipt tone'), 'the replay is not recorded');
});
await qa.check('#simLog', 'S7: a tone never masks speech: it waits for a pause in the clip', async () => {
  await ev('Long answer with a table').click(); await speaking();
  const k = await vc(() => window.vc.PLAYED.length);
  await vc(() => document.getElementById('btnShowAll').click()); await page.fill('#draftText', 'While you speak.'); await page.locator('#draftText').press('Control+Enter');
  await page.waitForFunction((k) => window.vc.PLAYED.length > k, k, { timeout: 25000 });
  const t = await vc((k) => window.vc.PLAYED[k], k);
  ok(t.kind === 'receipt' && (!t.speaking || t.quietMs >= 120), 'the tone played over speech: ' + JSON.stringify(t));
});
await quiet();
await qa.check('#sim [data-tone="receipt"]', 'S7: three candidates per tone with an audition control, a volume for each tone and a global toggle', async () => {
  for (const kind of ['receipt', 'waiting']) {
    ok(await page.locator(`#sim [data-tone="${kind}"] button`).count() === 3, `${kind}: three candidates expected`);
    ok(await page.locator(`#sim [data-cfg="${kind}Vol"]`).count() === 1, `${kind}: volume missing`);
    await page.locator(`#sim [data-tone="${kind}"] button`).nth(1).click(); await wait(450);
    ok(await page.locator(`#sim [data-tone="${kind}"] button`).nth(1).getAttribute('aria-pressed') === 'true', `${kind}: the audition did not select the candidate`);
  }
  ok(await page.locator('#sim [data-cfg="sound"]').count() === 1, 'the global sound toggle is missing');
});
await vc(() => document.getElementById('btnCloseDrawer').click());

}

/* ───────── Scenario 8 · edge states, per direction ───────── */
const STATES = [   // [label, simulation buttons, announced status, moving?]
  ['Voice off', [['input', 'off']], 'Voice off', null],
  ['Ready / listening', [], 'Listening', true],
  ['PO speaking', [['input', 'po']], 'Hearing you', true],
  ['Muted', [['input', 'muted']], 'Ready, microphone muted', true],
  ['Processing', [['work', 'processing']], 'Processing your message', true],
  ['Executing, 2 actions', [['work', '2']], 'Running 2 actions', true],
  ['Speaking', [['playback', 'speaking']], 'Speaking', true],
  ['Speaking + executing', [['work', '1'], ['playback', 'speaking']], 'Speaking while 1 action runs', true],
  ['Awaiting the PO', [['pending', 'approval']], 'Waiting for your approval', true],
  ['Reconnecting', [['conn', 'reconnecting']], 'Voice connection lost, reconnecting', false],
  ['Unavailable', [['conn', 'unavailable']], 'Voice unavailable', false],
];
for (const d of DIRECTIONS) {
  await dir(d);
  for (const [label, pairs, expected, moving] of STATES) {
    await quiet(); for (const [dim, v] of pairs) await seg(dim, v);
    await vc(() => document.getElementById('btnCloseDrawer').click());
    if (label.startsWith('Speaking')) await speaking(); else await wait(moving === false ? 4000 : 1400);   // a lost connection takes a few seconds to come to rest
    await qa.check('#presence', `S8 · ${d} · ${label}: announced as “${expected}”, ${moving === false ? 'a static interrupted form' : 'its own form on screen'}`, async () => {
      ok(await status() === expected, 'status: ' + await status());
      ok(await vc(() => document.getElementById('sr').textContent) === expected, 'the screen-reader status differs');
      const a = await sig(); await wait(350); const b = await sig();
      ok(a.lit > 150, 'the presence is almost empty');
      if (moving === true) ok(a.h !== b.h, 'the presence does not move'); if (moving === false) ok(a.h === b.h, 'the interrupted form moves');
      const cue = await vc(() => !document.getElementById('mutedCue').hidden), notice = await vc(() => document.getElementById('notice').hidden ? '' : document.getElementById('notice').textContent);
      ok(cue === (label === 'Muted'), 'microphone cue: ' + cue);
      if (label === 'Reconnecting') ok(notice.includes('Reconnecting') && notice.includes('Retry now'), 'notice: ' + notice);
      else if (label === 'Unavailable') ok(notice.includes('unavailable') && notice.includes('Reconnect'), 'notice: ' + notice);
      else ok(notice === '', 'unexpected notice: ' + notice);
    });
  }
}
if (!QUICK) {
await qa.click('#btnRetry', 'S8: the recovery control of the unavailable state');
await qa.check('#app', 'S8: recovery goes through reconnecting and back to connected', async () => { ok(await status() === 'Voice connection lost, reconnecting', 'status: ' + await status()); await wait(2200); ok(await status() === 'Listening', 'status: ' + await status()); });
await qa.check('#presence', 'S8: the speaking movement follows the clip’s envelope, pauses included', async () => {
  await ev('Long answer with a table').click(); await speaking();
  const lv = []; for (let i = 0; i < 110; i++) { lv.push(await vc(() => window.vc.P.speak)); await wait(60); }
  const first = lv.findIndex((v) => v < 0.05), later = lv.slice(first).some((v) => v > 0.3);
  ok(Math.max(...lv) > 0.4, 'the envelope stays low'); ok(first > 0 && later, 'no pause followed by speech was seen in the envelope');
});
await qa.check('#presence', 'S8: interruption: speaking over the agent stops playback and its movement at once', async () => {
  await speaking();
  const m = await vc(() => { [...document.querySelectorAll('#simEvents button')].find((b) => b.textContent === 'PO interrupts').click(); return { speaking: window.vc.S.speaking, speak: window.vc.P.speak, po: window.vc.S.poSpeaking }; });
  ok(m.speaking === false && m.speak === 0, 'playback or its movement continued: ' + JSON.stringify(m)); ok(m.po, 'the presence did not move to listening');
  ok(await status() === 'Hearing you', 'status: ' + await status());
});
await wait(7500); await quiet();
await qa.check('#micMsg', 'S8: the real microphone: refused here, said so in the panel, everything else keeps working', async () => {
  await page.locator('#chkMic').click(); await wait(1200);
  const msg = await page.locator('#micMsg').textContent();
  ok(/refused the microphone|Microphone on/.test(msg), 'no microphone message: ' + msg);
  await seg('work', '1'); ok(await status() === 'Running 1 action', 'the prototype stopped responding'); await seg('work', 'idle');
});
await qa.check('#app', 'S8: keyboard only: every ambient control is reached with Tab and shows a visible focus', async () => {
  await vc(() => document.activeElement.blur()); const seen = [], bare = [];
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press('Tab');
    const f = await vc(() => { const e = document.activeElement, s = getComputedStyle(e); if (e === document.body) return null; return { key: e.id || e.dataset.cfg || e.dataset.dir || e.dataset.ev || e.textContent.trim().slice(0, 24) || e.tagName, ring: e.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }; });
    if (!f) continue;                 // the focus passed through the page itself while wrapping around
    if (f.key === seen[0]) break;     // back on the first control: one full turn
    seen.push(f.key); if (!f.ring) bare.push(f.key);
  }
  for (const id of ['btnSettings', 'btnMic', 'btnVoice', 'btnCopyLatest', 'btnShowAll', 'btnWrite', 'btnPlay', 'chkFail', 'receiptVol', 'retract', 'reduced', 'chkMic', 'btnQuiz', 'btnCopyCfg', 'A', 'B', 'C', 'D', 'E']) ok(seen.includes(id), `Tab never reached ${id}`);
  ok(!seen.includes('draftText'), 'the closed drawer is reachable'); ok(bare.length === 0, 'no visible focus on: ' + bare.join(', '));
});
await qa.check('#drawer', 'S8: keyboard only: open the drawer, reach its controls, write, send and close', async () => {
  await page.locator('#btnShowAll').focus(); await page.keyboard.press('Enter'); await wait(500); ok(await isOpen(), 'Enter did not open the drawer');
  const seen = []; await page.locator('#tabHistory').focus();
  for (let i = 0; i < 80 && !seen.includes('btnAttach'); i++) { seen.push(await vc(() => document.activeElement.id)); await page.keyboard.press('Tab'); }   // the history's own Copy buttons and links sit in between
  for (const id of ['tabHistory', 'tabTraces', 'btnPin', 'btnCloseDrawer', 'history', 'draftText', 'btnAttach']) ok(seen.includes(id), `Tab never reached ${id}: ${seen.join(' ')}`);
  await page.locator('#draftText').focus(); await page.keyboard.type('Sent from the keyboard.'); n0 = await msgs(); await page.keyboard.press('Control+Enter'); await wait(900); ok(await msgs() === n0 + 1, 'Ctrl+Enter did not send');
  await page.keyboard.press('Escape'); await wait(300); ok(!(await isOpen()), 'Esc did not close the drawer'); ok(await vc(() => document.activeElement.id) === 'btnShowAll', 'the focus was lost on close');
  await page.locator('#btnVoice').focus(); await page.keyboard.press('Space'); ok(await status().then((s) => s.includes('oice off')), 'Space did not stop the voice'); await page.keyboard.press('Space');
});
await wait(6000); await quiet();
await qa.click('#btnShowAll', 'Layout: open the drawer');
await qa.click('#tabTraces', 'Layout: task traces live in a secondary surface of the drawer');
await qa.expectVisible('#traces .tr', 'Layout: detailed task traces are available away from the ambient view');
await qa.click('#tabHistory', 'Layout: back to the history');
await qa.click('#btnCloseDrawer', 'Layout: close the drawer');
await qa.click('#btnSettings', 'Layout: settings open in a secondary surface');
await qa.expectVisible('#dlgSettings [data-cfg="sound"]', 'Layout: the settings surface holds the sound toggle and both volumes');
await qa.click('#dlgSettings form button', 'Layout: close the settings');

}

/* ───────── Scenario 8 · reduced motion ───────── */
await page.locator('#sim [data-cfg="reduced"]').click();
const RM_STATES = STATES.filter(([l]) => !['Muted', 'Reconnecting', 'Unavailable'].includes(l));
for (const d of DIRECTIONS) {
  await dir(d);
  await qa.check('#presence', `S8 · ${d} · reduced motion: every state is a still form, each different from the others, with its status text`, async () => {
    const forms = {};
    for (const [label, pairs, expected] of RM_STATES) {
      await quiet(); for (const [dim, v] of pairs) await seg(dim, v);
      await vc(() => document.getElementById('btnCloseDrawer').click()); await wait(700);
      const a = await sig(); await wait(450); const b = await sig();
      ok(a.h === b.h, `${label} still moves`); ok(a.lit > 150, `${label} is almost empty`);
      ok(await vc(() => document.getElementById('sr').textContent) === expected, `${label}: status text is “${await status()}”`);
      const twin = Object.keys(forms).find((k) => forms[k] === a.h); ok(!twin, `${label} looks exactly like ${twin}`); forms[label] = a.h;
    }
  });
}
await quiet(); await page.locator('#sim [data-cfg="reduced"]').click();

if (!QUICK) {
/* ───────── Quiz mechanics (recognition itself is the PO's to judge) ───────── */
await dir('B');
await qa.click('#btnQuiz', 'Quiz: start the quiz for direction B');
await qa.check('#quizCard', 'Quiz: every product label and the simulation panel are hidden', async () => {
  const shown = await vc(() => ['topbar', 'latest', 'tray', 'notice', 'drawer', 'sim', 'simTab', 'mutedCue'].filter((id) => getComputedStyle(document.getElementById(id)).display !== 'none'));
  ok(shown.length === 0, 'still shown: ' + shown.join(', ')); ok((await page.locator('#quizCard').textContent()).includes('pass 1 of 2'), 'the first pass is not introduced');
});
const truth = () => vc(() => { const s = window.vc.S; return s.pending ? 4 : s.speaking || window.vc.P.speak > 0 ? (s.tools ? 3 : 0) : s.tools ? 2 : 1; });
const pass = async (p, wrongAt) => {
  await page.locator('#quizCard button').first().click(); const played = [];
  for (let n = 0; n < 10; n++) {
    await page.waitForFunction(() => !document.querySelector('#quizAns button').disabled, null, { timeout: 9000 }); await wait(500);
    const t = await truth(); played.push(t);
    if (p === 1) { await page.waitForFunction(() => document.getElementById('quizHud').textContent.includes('your answer?'), null, { timeout: 9000 }); }   // pass 2: answer after the cue
    await page.keyboard.press(String((n === wrongAt ? (t + 1) % 5 : t) + 1));
    await page.waitForFunction((n) => document.getElementById('quizHud').textContent.includes(`draw ${n + 2} of 10`) || !document.getElementById('quizCard').hidden, n, { timeout: 9000 });
  }
  return played;
};
await qa.check('#quizAns', 'Quiz: pass 1, ten draws answered with the keys 1 to 5 as soon as recognized', async () => {
  played = await pass(0, -1);
  ok([0, 1, 2, 3, 4].every((s) => played.filter((x) => x === s).length === 2), 'the five states were not each drawn twice: ' + played.join(''));
  ok((await page.locator('#quizCard').textContent()).includes('Pass 2 of 2'), 'the second pass is not introduced');
});
await qa.check('#quizAns', 'Quiz: pass 2, answers given after the cue, one of them deliberately wrong', async () => { played = await pass(1, 3); });
await qa.check('#quizCard', 'Quiz: the end shows the score of each pass and the confusion, for the direction tested', async () => {
  const t = (await page.locator('#quizCard').innerText()).replace(/\s+/g, ' ');
  ok(t.includes('direction B (Rings)') && t.includes('looking straight: 10/10') && t.includes('corner of the eye: 9/10') && t.includes('Success'), 'results: ' + t);
  ok(/taken for .*: 1× corner of the eye/.test(t), 'the confusion is not listed: ' + t);
});
await qa.click(page.locator('#quizCard button', { hasText: 'Close' }), 'Quiz: close; the product view and the panel come back');
await qa.expectVisible('#quizLast', 'Quiz: the result stays readable in the simulation panel');

/* ───────── Fictional session: one full unattended loop ───────── */
await dir('A'); await setCfg('retract', RETRACT);
await qa.click('#btnPlay', 'Session: play the fictional session (it runs unattended, pointer outside the window)');
await qa.check('#app', 'Session: one loop passes through every state, fills the tray, and plays exactly one receipt tone per accepted message', async () => {
  r0 = await tones('receipt'); w0 = await tones('waiting'); await leave();
  await vc(() => { window.__seen = new Set(); window.__auto = false; window.__t = setInterval(() => { window.__seen.add(document.getElementById('simStatus').textContent); if (window.vc.S.pending && document.getElementById('app').classList.contains('open')) window.__auto = true; }, 80); });
  await page.waitForFunction(() => document.getElementById('simStep').textContent.includes('8/8'), null, { timeout: 420000, polling: 500 }); await wait(1500);
  const m = await vc(() => ({ seen: [...window.__seen], auto: window.__auto, tray: window.vc.TRAY.map((t) => t.title), you: window.vc.MSGS.filter((x) => x.who === 'you').map((x) => x.text), langs: [...new Set(window.vc.MSGS.map((x) => x.lang).filter(Boolean))] }));
  const need = ['Listening', 'Hearing you', 'Processing your message', 'Running 1 action', 'Running 2 actions', 'Speaking', 'Speaking while 1 action runs', 'Waiting for your approval', 'Waiting for your answer', 'Running 1 action, microphone muted', 'Voice connection lost, reconnecting', 'Voice off'];
  const missing = need.filter((s) => !m.seen.includes(s)); ok(missing.length === 0, 'never seen: ' + missing.join(' | ') + ' — seen: ' + m.seen.join(' | '));
  ok(m.auto, 'the drawer did not open by itself for a request'); ok(m.tray.length === 3, 'tray: ' + m.tray.join(', ')); ok(m.langs.includes('fr') && m.langs.includes('en'), 'the session is not bilingual');
  ok(await tones('waiting') === w0 + 1, `waiting tones: ${await tones('waiting') - w0}, expected 1`);
  ok(await tones('receipt') === r0 + 8, `receipt tones: ${await tones('receipt') - r0}, expected 8 (one per accepted PO message; the approval click is not a message)`);
});
await qa.check('#simStep', 'Session: the session loops back to its first step', async () => {
  await page.waitForFunction(() => document.getElementById('simStep').textContent.includes('1/8'), null, { timeout: 60000, polling: 500 });
});
await qa.click('#btnStop', 'Session: stop');
await vc(() => clearInterval(window.__t));

/* ───────── Layout at both target sizes, product alone ───────── */
await qa.click('#btnSimHide', 'Layout: hide the simulation panel, the product is alone on screen');
await vc(() => { const by = (t) => [...document.querySelectorAll('#simEvents button')].find((b) => b.textContent === t).click(); by('Hand over a text'); by('Hand over an image'); by('Long answer with a table'); });
for (const [w, h] of [[1280, 720], [1536, 864]]) {
  await page.setViewportSize({ width: w, height: h }); await vc(() => document.getElementById('btnCloseDrawer').click()); await wait(700);
  await qa.check('#app', `Layout ${w} × ${h}: ambient view: bar, presence, latest message and tray stack without overlap or scrolling`, async () => {
    const m = await vc(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(); const p = r('presence'), l = r('latest'), t = r('tray'), b = r('btnSettings'); return { stack: b.bottom <= p.top + 1 && p.bottom <= l.top + 1 && l.bottom <= t.top + 1 && t.bottom <= innerHeight, ph: p.height, scroll: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth }; });
    ok(m.stack, 'the ambient blocks overlap'); ok(!m.scroll, 'the page scrolls'); ok(m.ph >= h * 0.55, `the presence is only ${Math.round(m.ph)} px tall`);
  });
  await vc(() => document.getElementById('btnShowAll').click()); await wait(800);
  await qa.check('#drawer', `Layout ${w} × ${h}: drawer open: compact band with the moving presence and the tray, a tall history, the draft on screen`, async () => {
    const a = await sig(); await wait(350); const b = await sig();
    const m = await vc(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(); const p = r('presence'), d = r('drawer'), t = r('tray'), hi = r('history'), dr = r('draft'), mic = r('btnMic'); return { band: d.top, pin: p.bottom <= d.top && t.bottom <= d.top && t.top >= 0, apart: t.left >= p.right && t.right <= mic.left, hist: hi.height, draft: dr.bottom <= innerHeight + 1 }; });
    ok(m.band <= 96, `the band is ${m.band} px tall`); ok(m.pin, 'presence or tray leaves the band'); ok(m.apart, 'the tray overlaps the presence or the buttons'); ok(m.draft, 'the draft leaves the screen');
    ok(m.hist >= h * 0.55, `the history is only ${Math.round(m.hist)} px tall`); ok(a.h !== b.h, 'the presence stopped moving in the band');
  });
}
await page.setViewportSize({ width: 1280, height: 720 });

}

/* ───────── Whole run ───────── */
await qa.check(null, 'No console error and no network request during the whole run', async () => {
  ok(errors.length === 0, 'console errors: ' + errors.join(' | ')); ok(requests.length === 0, 'network requests: ' + requests.join(' | '));
});

const passed = await qa.finish();
process.exit(passed ? 0 : 1);
