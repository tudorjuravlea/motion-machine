// What the exchange form of a brand does not give (sizes, spacing, layout, mono font) is measured on the brand's
// slides, offline and against a clock. A deck made here states its own sizes; any other is measured as it is drawn.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { measureSlides } from '../../scripts/lib/brand-slides.mjs';
import { writeZip } from '../../scripts/lib/zip.mjs';
import { mm, readJson } from './cli-helpers.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-slides-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const page = (name, html) => { const f = join(tmp, name); mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, html); return f; };
const near = (got, want, share, what) => assert.ok(Math.abs(got - want) <= want * share, `${what}: ${got}, wanted ${want}`);

const CSS = `body{margin:0;font-family:Manrope,sans-serif} section{position:relative;width:1920px;height:1080px;padding:80px;box-sizing:border-box;display:flex;flex-direction:column;gap:24px}
h1{font:700 102px/1 Fraunces,serif;letter-spacing:-.02em;margin:0} .hook h1{font-size:154px} h2{font-size:64px;margin:0;line-height:1} p{font-size:34.5px;margin:0;line-height:1.2} small{font-size:27px} code{font:400 34.5px/1.2 "IBM Plex Mono",monospace} i{font-size:24px}`;
const slide = (title, cls = '') => `<section class="${cls}"><h1>${title}</h1><h2>A second line here</h2><p>Some words of running text, enough of them that they are plainly the body of the slide.</p><code>npm run it</code><small>Source: a note</small><i>12 of 14</i></section>`;
const stacked = `<style>${CSS}</style>${slide('Opening', 'hook')}${slide('One')}${slide('Two')}${slide('Three')}`;
const WANT = { h1: 102 / 128, h2: 0.5, body: 34.5 / 128, caption: 27 / 128, micro: 24 / 128 };

test('slides one under the other: the sizes as shares of the base, left, compact, and the mono font', async () => {
  const m = await measureSlides([page('stacked.html', stacked)]);
  assert.equal(m.slides, 4);
  for (const [k, v] of Object.entries(WANT)) near(m.scale[k], v, 0.02, k);
  near(m.scale.display, 154 / 128, 0.02, 'display');
  assert.deepEqual([m.composition.align, m.composition.density, m.mono.family], ['left', 'compact', 'IBM Plex Mono']);
  assert.ok(m.guesses.includes('scale.display'), 'one slide alone has the opening size');
  assert.ok(m.guesses.includes('composition.headlineScale'));
  for (const k of ['scale.h1', 'scale.body', 'composition.align', 'type.mono']) assert.ok(!m.guesses.includes(k), k);
});

test('a deck that shows one slide at a time, scaled to the window, is stepped with the arrow key', async () => {
  const deck = `<style>${CSS} body{overflow:hidden} .deck{width:1920px;height:1080px;zoom:1;transform:scale(.5);transform-origin:0 0} section{display:none!important} section.on{display:flex!important} </style><div class="deck">${stacked.split('</style>')[1]}</div>
  <script>const s=[...document.querySelectorAll('section')];let i=0;s[0].classList.add('on');addEventListener('keydown',e=>{if(e.key!=='ArrowRight'||i>=s.length-1)return;s[i].classList.remove('on');s[++i].classList.add('on')})</script>`;
  const m = await measureSlides([page('stepped.html', deck)]);
  assert.equal(m.slides, 4);
  for (const [k, v] of Object.entries(WANT)) near(m.scale[k], v, 0.03, k);
  const late = await measureSlides([page('late.html', deck.replace("addEventListener('keydown',e=>{", "addEventListener('keydown',async e=>{await new Promise(r=>setTimeout(r,350));"))]);
  assert.equal(late.slides, 4, 'a slide that comes late is waited for');
});

test('a centred deck is centre, one page alone is a guess, and slides that disagree are a guess', async () => {
  const centred = stacked.replaceAll('gap:24px', 'gap:80px;align-items:center;text-align:center');
  const m = await measureSlides([page('centred.html', centred)]);
  assert.deepEqual([m.composition.align, m.composition.density], ['center', 'airy']);
  const one = await measureSlides([page('one.html', `<style>${CSS}</style>${slide('Alone')}`)]);
  assert.equal(one.slides, 1);
  for (const k of ['scale.h1', 'scale.body', 'composition.align', 'type.mono']) assert.ok(one.guesses.includes(k), k);
  const mixed = `<style>${CSS}</style>${[70, 85, 105, 130].map((px, i) => slide('T').replace('<h1>', `<h1 style="font-size:${px}px;text-align:${i % 2 ? 'left' : 'center'}">`)).join('')}`;
  const d = await measureSlides([page('mixed.html', mixed)]);
  assert.ok(d.guesses.includes('scale.h1') && d.guesses.includes('composition.align'), d.guesses.join());
});

test('a deck made here states its sizes; nonsense in their place is not taken', async () => {
  const vars = (body) => `<style>:root{--mm-size-display:153.6px;--mm-size-h1:102.4px;--mm-size-h2:64px;--mm-size-body:${body};--mm-size-caption:26.88px;--mm-size-micro:24.32px;--mm-headline-scale:1.1;--mm-density:.6;--mm-align:start;--mm-font-mono:"IBM Plex Mono";--mm-space-0:4px;--mm-space-1:8px;--mm-space-2:16px;--mm-space-3:24px;--mm-space-4:32px} .mm-stage{width:1920px;height:1080px} body{margin:0}</style><div class="mm-stage"><section class="mm-scene"><h1>Hi</h1></section><section class="mm-scene"><p>There</p></section></div>`;
  const m = await measureSlides([page('own.html', vars('34.56px'))]);
  assert.deepEqual(m.scale, { display: 1.32, h1: 0.88, h2: 0.5, body: 0.27, caption: 0.21, micro: 0.19 });
  assert.deepEqual(m.space, [4, 8, 16, 24, 32]);
  assert.deepEqual([m.composition, m.mono.family, m.slides], [{ align: 'left', headlineScale: 1, density: 'compact' }, 'IBM Plex Mono', 2]);
  assert.deepEqual(m.guesses, ['composition.headlineScale']);
  const bad = await measureSlides([page('bent.html', vars('90000px'))]);
  assert.ok(bad === null || bad.scale.body === undefined || bad.scale.body <= 2);
});

test('nothing to measure is null; the network and files outside the folder are out of reach; a page that never ends is stopped', async () => {
  assert.equal(await measureSlides([page('empty.html', '<p></p>')]), null);
  let asked = 0;
  const server = createServer((q, r) => { asked++; r.end('x'); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/x`;
  writeFileSync(join(tmp, 'secret.txt'), 'secret');
  try {
    const m = await measureSlides([page('in/net.html', `<style>${CSS}</style><img src="${url}"><script>fetch('${url}').catch(()=>{});fetch('../secret.txt').then(r=>r.ok&&r.text()).then(t=>{if(t)document.querySelector('h1').textContent=t})</script>${slide('Quiet')}`)]);
    assert.ok(m);
    assert.equal(asked, 0);
    assert.doesNotMatch(JSON.stringify(m), /secret/);
  } finally { server.close(); }
  const at = Date.now();
  assert.equal(await measureSlides([page('loop.html', `<h1>x</h1><script>addEventListener('load',()=>{for(;;);})</script>`)], { limit: 3000 }), null);
  assert.ok(Date.now() - at < 15000);
});

test('import measures the slides given, or those the zip holds, never effects/', () => {
  const lock = JSON.stringify({ meta: { name: 'Deck Co' }, tokens: { colors: { light: { background: '#FFFFFF', ink: '#111111', accent: '#B5451B' }, dark: {} }, typography: { display: { family: 'Fraunces', weight: 700 }, body: { family: 'Manrope', weight: 400 } } }, fonts: [] });
  const zip = (name, files) => { const f = join(tmp, name); writeFileSync(f, writeZip(new Map(Object.entries({ 'design-lock.json': lock, ...files }).map(([k, v]) => [k, Buffer.from(v)])))); return f; };
  const given = join(tmp, 'given');
  const a = mm(['brand', 'import', zip('a.zip', {}), given, '--slides', page('stacked.html', stacked)]);
  assert.equal(a.status, 0, a.out);
  assert.match(a.out, /4 slides/);
  const b = readJson(join(given, 'brand.json'));
  near(b.scale.h1, WANT.h1, 0.05, 'h1');
  assert.equal(b.composition.density, 'compact');
  assert.ok(b.ask.includes('composition.headlineScale') && !b.ask.includes('scale.h1'));
  assert.match(readFileSync(join(given, 'notes.md'), 'utf8'), /4 slides/);
  const held = mm(['brand', 'import', zip('b.zip', { 'slides/deck.html': stacked, 'effects/x.html': stacked.replaceAll('102px', '40px') }), join(tmp, 'held')]);
  assert.equal(held.status, 0, held.out);
  assert.match(held.out, /4 slides/);
  const only = mm(['brand', 'import', zip('c.zip', { 'effects/x.html': stacked }), join(tmp, 'only')]);
  assert.equal(only.status, 0, only.out);
  assert.match(only.out, /--slides/);
  assert.equal(mm(['brand', 'import', zip('d.zip', {}), join(tmp, 'gone'), '--slides', join(tmp, 'nowhere')]).status, 2);
});
