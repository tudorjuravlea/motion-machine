// A frame that would be the picture before it is not photographed again (scripts/lib/browser.mjs, framePng's `reuse`;
// SPEC §8). The page says whether anything it shows could have changed since the last photograph: its markup and its
// form values are compared, and a canvas, a video or a frame that shows is never trusted. Each run of reused frames is
// checked once against a real photograph (frameHeldCheck), so a picture that changed with no sign of it stops the export.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { framePng, frameHeldCheck, frameReuse, launchBrowser } from '../../scripts/lib/browser.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex');
let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

// a stand-in piece: window.mm.seek(t) runs the step the test gives for that instant
async function open(body, seek) {
  const page = await browser.newPage({ viewport: { width: 200, height: 120 } });
  await page.setContent(`<!doctype html><html><head><style>body { margin: 0; background: white; } #box { width: 50px; height: 50px; background: black; }</style></head><body>${body}</body></html>`);
  await page.evaluate((src) => { window.mm = { seek: new Function('t', src) }; }, seek);
  return page;
}

test('an instant whose markup is the one photographed is not photographed again, and one that moved is', async () => {
  const page = await open('<div id="box"></div>', 'document.getElementById("box").style.marginLeft = `${t < 3 ? 0 : 40}px`;');
  try {
    const reuse = frameReuse();
    const pngs = [];
    for (const t of [0, 1, 2, 3, 4]) pngs.push(await framePng(page, t, { reuse }));
    await frameHeldCheck(page, reuse);
    assert.deepEqual([reuse.drawn, reuse.reused], [2, 3]);
    assert.ok(pngs[1] === pngs[0] && pngs[2] === pngs[0] && pngs[4] === pngs[3], 'the same bytes are handed on');
    assert.notEqual(sha(pngs[3]), sha(pngs[0]));
    const real = [];
    for (const t of [0, 1, 2, 3, 4]) real.push(sha(await framePng(page, t)));
    assert.deepEqual(pngs.map(sha), real, 'every frame is the frame a photograph gives');
  } finally { await page.close(); }
});

test('without `reuse` every instant is photographed', async () => {
  const page = await open('<div id="box"></div>', '');
  try {
    const a = await framePng(page, 0), b = await framePng(page, 1);
    assert.ok(a !== b);
    assert.equal(sha(a), sha(b));
  } finally { await page.close(); }
});

test('a canvas that shows is never trusted; one in a hidden scene does not stop the reuse', async () => {
  const shown = await open('<canvas id="c" width="50" height="50"></canvas>', 'const g = document.getElementById("c").getContext("2d"); g.fillStyle = "black"; g.fillRect(0, 0, 10 + t * 10, 10);');
  const hidden = await open('<section style="visibility: hidden"><canvas id="c" width="50" height="50"></canvas></section><div id="box"></div>', '');
  try {
    const a = frameReuse(), b = frameReuse(), pngs = [];
    for (const t of [0, 1, 2]) { pngs.push(sha(await framePng(shown, t, { reuse: a }))); await framePng(hidden, t, { reuse: b }); }
    await frameHeldCheck(hidden, b);
    assert.deepEqual([a.drawn, a.reused], [3, 0]);
    assert.equal(new Set(pngs).size, 3, 'the canvas drew three pictures');
    assert.deepEqual([b.drawn, b.reused], [1, 2]);
  } finally { await shown.close(); await hidden.close(); }
});

test('a field whose value changed is photographed: a value is not in the markup', async () => {
  const page = await open('<input id="f" value="">', 'document.getElementById("f").value = t < 1 ? "" : "typed";');
  try {
    const reuse = frameReuse();
    const a = await framePng(page, 0, { reuse }), b = await framePng(page, 1, { reuse });
    assert.deepEqual([reuse.drawn, reuse.reused], [2, 0]);
    assert.notEqual(sha(a), sha(b));
  } finally { await page.close(); }
});

test('a picture that changed with nothing to show for it is caught: the run\'s last frame is photographed and compared', async () => {
  // a rule written straight into the style sheet's object model: the markup and the fields say nothing of it
  const page = await open('<div id="box"></div>', 'if (t >= 2 && !window.done) { window.done = 1; document.styleSheets[0].insertRule("#box { background: red }", document.styleSheets[0].cssRules.length); }');
  try {
    const reuse = frameReuse();
    for (const t of [0, 1, 2]) await framePng(page, t, { reuse });
    assert.deepEqual([reuse.drawn, reuse.reused], [1, 2]);
    await assert.rejects(frameHeldCheck(page, reuse), /--redraw/);
  } finally { await page.close(); }
});

test('the check also runs in the middle of a page\'s work, when the picture next changes', async () => {
  const page = await open('<div id="box"></div>', 'if (t >= 1 && !window.done) { window.done = 1; document.styleSheets[0].insertRule("#box { background: red }", document.styleSheets[0].cssRules.length); } if (t >= 2) document.getElementById("box").style.marginLeft = "40px";');
  try {
    const reuse = frameReuse();
    await framePng(page, 0, { reuse });
    await framePng(page, 1, { reuse });
    await assert.rejects(framePng(page, 2, { reuse }), /--redraw/);
  } finally { await page.close(); }
});
