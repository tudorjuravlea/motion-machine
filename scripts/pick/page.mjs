// The two pages a person chooses on, as one self-contained HTML string each (no outside file, so a page can be sent and opened
// anywhere): the picker (`mm pick`) and the storyboard with options (`mm storyboard`). Both wear the brand: its canvas, ink, accent
// and faces. Plain data in, text out. Everything that comes from a file goes through `esc`, `attr` or `data`.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attr, esc } from '../lib/brand-sheet-page.mjs';
import { findFontSrc } from '../lib/cli.mjs';
import { CHOICE_SKETCHES, FORMAT_SKETCHES, mix, pens } from './sketches.mjs';
import { GROUPS, requestText } from './choices.mjs';

const hex = (c, fallback) => (/^#[0-9a-f]{6}$/i.test(String(c)) ? c : fallback);
/** The four colours a page is drawn in, from a composed style. */
export const coloursOf = (style) => ({ canvas: hex(style.color?.canvas, '#ffffff'), ink: hex(style.color?.ink, '#171614'), accent: hex(style.color?.accent, '#171614'), accentInk: hex(style.color?.accentInk, '#ffffff') });

/** JSON that is safe inside a script element. */
const data = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/** The brand's faces as @font-face rules with the files inside them: the display face in its weight, the text face in two. A missing file is left out. */
export function faces(style, styleFile) {
  const out = [];
  for (const [role, keep] of [['display', 1], ['text', 2], ['mono', 1]]) {
    const face = style.type?.[role];
    if (!face) continue;
    const weights = [...new Set((face.files ?? []).map((f) => f.weight ?? face.weight))].sort((a, b) => Math.abs(a - face.weight) - Math.abs(b - face.weight)).slice(0, keep);
    for (const f of (face.files ?? []).filter((x) => weights.includes(x.weight ?? face.weight) && x.style !== 'italic')) {
      const abs = findFontSrc(f.src, styleFile);
      if (!abs) continue;
      const kind = /\.woff2$/i.test(abs) ? 'woff2' : /\.woff$/i.test(abs) ? 'woff' : 'truetype';
      out.push(`@font-face{font-family:"pk-${role}";font-weight:${Number(f.weight ?? face.weight) || 400};font-display:block;src:url(data:font/${kind === 'truetype' ? 'ttf' : kind};base64,${readFileSync(abs).toString('base64')}) format("${kind}")${/^[U+0-9A-Fa-f,\s?-]+$/.test(f.unicodeRange ?? '') ? `;unicode-range:${f.unicodeRange}` : ''}}`);
    }
  }
  return out.join('\n');
}

const css = (c, style) => `
:root{--bg:${c.canvas};--ink:${c.ink};--accent:${c.accent};--accent-ink:${c.accentInk};--soft:${mix(c.ink, c.canvas, 0.3)};--rule:${mix(c.canvas, c.ink, 0.22)};--tint:${mix(c.canvas, c.ink, 0.05)};--display-w:${Number(style.type?.display?.weight) || 700}}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "pk-text",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
h1,h2{font-family:"pk-display","pk-text",system-ui,sans-serif;font-weight:var(--display-w);letter-spacing:-.01em;text-wrap:balance}
h1{font-size:clamp(30px,4.4vw,46px);line-height:1.08;margin:0 0 10px}
h2{font-size:25px;line-height:1.2;margin:0}
p{margin:0}
.soft{color:var(--soft)}
.page{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:48px;max-width:1360px;margin:0 auto;padding:40px 28px 80px}
.side{position:sticky;top:24px;align-self:start;max-height:calc(100vh - 48px);overflow:auto;display:grid;gap:14px;padding:4px}
fieldset{border:0;margin:0;padding:34px 0 0}
legend{padding:0;float:left;width:100%;margin-bottom:14px}
legend + *{clear:both}
.grid{display:grid;gap:26px 20px;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr))}
.grid.small{grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr));gap:20px 16px}
.pick{display:block;cursor:pointer;position:relative}
.art{display:grid;gap:4px;border-radius:6px;outline:2px solid transparent;outline-offset:4px;transition:outline-color .12s}
.art.three{grid-template-columns:repeat(3,minmax(0,1fr))}
.art svg,.art img{display:block;width:100%;height:auto;border-radius:3px;box-shadow:0 0 0 1px var(--rule)}
.art.wide svg:first-child:not(:only-child){grid-column:1/-1}.art.wide{grid-template-columns:1fr 1fr}.art.one{grid-template-columns:1fr}
.pick:hover .art{outline-color:var(--rule)}
.pick:has(input:checked) .art{outline:3px solid var(--accent)}
.pick:has(input:focus-visible) .art{outline:3px solid var(--ink)}
.name{display:flex;gap:9px;align-items:flex-start;margin-top:12px;font-weight:700;line-height:1.3}
input[type=radio]{appearance:none;width:20px;height:20px;flex:none;margin:1px 0 0;border:2px solid var(--ink);border-radius:50%;background:var(--bg);cursor:pointer}
input[type=radio]:checked{border-color:var(--accent);background:radial-gradient(circle,var(--accent) 0 5px,transparent 5.6px)}
input[type=radio]:focus-visible{outline:none}
.pick p{font-size:14.5px;line-height:1.42;margin-top:4px;color:var(--soft);padding-left:29px}
.line{display:flex;flex-wrap:wrap;gap:10px 24px}.line .name{margin:0;font-weight:400}
.field{display:grid;gap:6px;font-weight:700}
.field span{font-weight:400;color:var(--soft);font-size:14.5px}
textarea,input[type=text]{width:100%;font:inherit;font-weight:400;color:inherit;background:var(--bg);border:1.5px solid var(--soft);border-radius:6px;padding:10px 12px}
textarea:focus-visible,input[type=text]:focus-visible,button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
pre{margin:0;white-space:pre-wrap;font:inherit;font-size:15px;line-height:1.5;background:var(--tint);border-radius:6px;padding:16px 18px}
button{font:inherit;font-weight:700;min-height:48px;padding:0 20px;border-radius:6px;border:2px solid var(--ink);background:var(--bg);color:var(--ink);cursor:pointer}
button.main{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
button:disabled{opacity:.45;cursor:default}
.said{min-height:1.5em;font-weight:700}
.f-display{font-family:"pk-display",sans-serif}.f-serif{font-family:Georgia,serif}.f-mono{font-family:"pk-mono",ui-monospace,monospace}
[hidden]{display:none!important}
.row{padding:38px 0 0}.row + .row{margin-top:38px;border-top:1px solid var(--rule)}
.row h2{margin-bottom:4px}.row .say{max-width:68ch;margin-bottom:16px;color:var(--soft)}
.three-up{display:grid;gap:22px;grid-template-columns:repeat(3,minmax(0,1fr))}
.shot{position:relative;display:block}.shot img{position:absolute;inset:0;opacity:0}.shot img:last-child{position:static}.shot img.on{opacity:1}.shot:not(:has(.on)) img:last-child{opacity:1}
.note{margin-top:16px;max-width:68ch}
@media(max-width:940px){.page{grid-template-columns:minmax(0,1fr);gap:28px;padding:26px 18px 40px}.side{position:static;max-height:none}.three-up{gap:12px}}
@media(max-width:560px){.three-up{grid-template-columns:minmax(0,1fr)}.three-up .art{max-width:260px}}
@media(prefers-reduced-motion:reduce){.art{transition:none}}
`;

const shell = ({ title, style, styleFile, body, script }) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
${faces(style, styleFile)}
${css(coloursOf(style), style)}</style></head><body>
${body}
<script type="module">
${script}
</script></body></html>
`;

const svg = (inner, wide, label) => `<svg viewBox="0 0 ${wide ? '160 90' : '90 160'}" role="img" aria-label="${attr(label)}">${inner}</svg>`;

/** What both pages do with the answer: send it to the local server that showed the page, or copy it when the page was opened as a file. */
const SEND = `
const said = document.querySelector('.said'), send = document.querySelector('#send');
const local = location.protocol === 'http:' && document.documentElement.dataset.served === 'yes';
if (!local && send) send.hidden = true;
const copy = async (text) => { try { await navigator.clipboard.writeText(text); said.textContent = 'Copied. Paste it to your agent.'; } catch { said.textContent = 'Select the text and copy it.'; } };
const post = async (body) => {
  send.disabled = true;
  try {
    const r = await fetch('/picks', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error();
    said.textContent = 'Sent. You can close this page; your agent goes on from here.';
  } catch { said.textContent = 'It could not be sent. Copy it instead.'; send.disabled = false; }
};`;

/** The picker. `formats` is [{ name, title, line, fits }], the shipped ones that have a sketch. */
export function pickerPage({ style, styleFile, brand, formats }) {
  const c = coloursOf(style), plain = pens(c);
  const card = (group, id, checked, art, title, line, extra = '') => `<label class="pick"${extra}>${art}<span class="name"><input type="radio" name="${attr(group)}" value="${attr(id)}"${checked ? ' checked' : ''}><span>${esc(title)}</span></span>${line ? `<p>${esc(line)}</p>` : ''}</label>`;
  const styles = formats.map((f) => {
    const s = FORMAT_SKETCHES[f.name], frames = s.frames(pens(c, s));
    return card('style', f.name, false, `<span class="art ${s.wide ? 'wide' : 'three'}">${frames.map((x, i) => svg(x, s.wide, `${f.title}, picture ${i + 1} of 3`)).join('')}</span>`, f.title, f.line, ` data-filmed="${f.fits.footage === 'required' ? 'yes' : 'no'}"`);
  }).join('');
  const groups = GROUPS.map((g) => {
    const art = CHOICE_SKETCHES[g.id];
    const options = g.options.map((o, i) => {
      const frames = art?.[o.id]?.(plain);
      if (!art) return `<label class="name"><input type="radio" name="${g.id}" value="${o.id}"${i ? '' : ' checked'}>${esc(o.title)}</label>`;
      const blank = `<span class="art one">${svg(plain.wb(plain.W) + plain.P('M56 45H104', plain.L, 3), true, '')}</span>`;
      return card(g.id, o.id, !i, frames ? `<span class="art ${frames.length > 1 ? 'wide' : 'one'}">${(frames.length > 1 ? [frames[2], frames[0], frames[1]] : frames).map((x) => svg(x, true, o.title)).join('')}</span>` : blank, o.title, o.line);
    }).join('');
    return `<fieldset><legend><h2>${esc(g.title)}</h2><p class="soft">${esc(g.ask)}</p></legend><div class="${art ? 'grid small' : 'line'}">${options}</div></fieldset>`;
  }).join('\n');
  const inner = readFileSync(fileURLToPath(new URL('./choices.mjs', import.meta.url)), 'utf8').replace(/^export /gm, '');
  const body = `<form class="page" onsubmit="return false"><main>
<h1>What should we make?</h1>
<p class="soft" style="max-width:60ch">Choose by looking. Every picture is drawn in ${brand ? `the ${esc(brand)} colours` : 'your colours'}. Leave anything on “As the style does it” and it is decided for you.</p>
<fieldset style="display:grid;gap:18px;max-width:640px">
<label class="field">What is it about, and for whom?<textarea name="about" rows="2" placeholder="Our new booking page, for people who run small hotels"></textarea></label>
<label class="field">What should people do at the end?<input type="text" name="action" placeholder="Start a free month"></label>
</fieldset>
<fieldset><legend><h2>Style</h2><p class="soft">How the film is built: how it opens, its typical moment, how it ends.</p></legend>
<div class="line" style="margin-bottom:22px" role="radiogroup" aria-label="Show"><label class="name"><input type="radio" name="show" value="all" checked>All</label><label class="name"><input type="radio" name="show" value="yes">I have a recording of a person</label><label class="name"><input type="radio" name="show" value="no">Nobody on camera</label></div>
<div class="grid">${styles}</div></fieldset>
${groups}
</main>
<aside class="side" aria-label="Your request"><h2>Your request</h2><pre id="request" aria-live="polite"></pre>
<button type="button" class="main" id="send">Send to my agent</button><button type="button" id="copy">Copy the request</button><p class="said" role="status"></p></aside></form>`;
  const script = `${inner}
const DATA = { brand: ${data(brand)}, formats: ${data(formats)}, groups: GROUPS };
const form = document.querySelector('form'), request = document.querySelector('#request');
const read = () => Object.fromEntries(new FormData(form));
const show = () => {
  const { show: which, ...picks } = read();
  for (const el of document.querySelectorAll('[data-filmed]')) el.hidden = which !== 'all' && el.dataset.filmed !== which;
  request.textContent = requestText(DATA, picks);
};
${SEND}
form.addEventListener('input', show);
document.querySelector('#copy').onclick = () => copy(request.textContent);
send.onclick = () => { const { show: _, ...picks } = read(); post(picks); };
show();`;
  return shell({ title: 'What should we make?', style, styleFile, body, script });
}

/**
 * The storyboard with options: one row a scene, its options side by side. `rows` is [{ id, about, say, options: [{ id, title, why,
 * cut, seconds, frames: [data URI] }] }]; the last frame of an option is its finished picture, and the others play when it is pointed at.
 */
export function storyboardPage({ style, styleFile, title, rows }) {
  const body = `<form class="page" onsubmit="return false"><main><h1>${esc(title)}</h1>
<p class="soft" style="max-width:60ch">One row for each scene. Pick the picture you want; point at one to see it move. These are real frames in your colours.</p>
${rows.map((r, i) => `<fieldset class="row"><legend><h2>${i + 1}. ${esc(r.about)}</h2></legend>${r.say ? `<p class="say">Said: ${esc(r.say)}</p>` : ''}<div class="three-up">${r.options.map((o) => `<label class="pick"><span class="art one"><span class="shot">${o.frames.map((f, k) => `<img src="${attr(f)}" alt="${k === o.frames.length - 1 ? attr(`${o.title}: ${o.why ?? ''}`) : ''}">`).join('')}</span></span><span class="name"><input type="radio" name="${attr(r.id)}" value="${attr(o.id)}"${r.options.length === 1 ? ' checked' : ''}><span>${esc(o.title)}</span></span><p>${esc([o.why, `${o.seconds} s`].filter(Boolean).join(' · '))}</p></label>`).join('')}</div>
<label class="field note"><span>Want something else here? Say it in your words.</span><input type="text" name="note:${attr(r.id)}"></label></fieldset>`).join('\n')}
</main><aside class="side" aria-label="Your choices"><h2>Your film</h2><pre id="request" aria-live="polite"></pre>
<button type="button" class="main" id="send">Make this film</button><button type="button" id="copy">Copy my choices</button><p class="said" role="status"></p></aside></form>`;
  const script = `
const ROWS = ${data(rows.map((r) => ({ id: r.id, about: r.about, options: r.options.map(({ id, title: t, seconds }) => ({ id, title: t, seconds })) })))};
const form = document.querySelector('form'), request = document.querySelector('#request');
${SEND}
const read = () => { const f = new FormData(form); return { picks: Object.fromEntries(ROWS.map((r) => [r.id, f.get(r.id)])), notes: Object.fromEntries(ROWS.map((r) => [r.id, String(f.get('note:' + r.id) ?? '').trim()]).filter(([, n]) => n)) }; };
const show = () => {
  const { picks, notes } = read();
  let seconds = 0, open = 0;
  const lines = ROWS.map((r, i) => {
    const o = r.options.find((x) => x.id === picks[r.id]);
    if (o) seconds += o.seconds; else if (!notes[r.id]) open += 1;
    return (i + 1) + '. ' + (o ? o.title : notes[r.id] ? 'Something else' : 'Not chosen yet') + (notes[r.id] ? ' (' + notes[r.id] + ')' : '');
  });
  request.textContent = lines.join('\\n') + '\\n\\n' + Math.round(seconds * 10) / 10 + ' seconds' + (open ? ', ' + open + ' to choose' : '');
  send.disabled = open > 0;
};
form.addEventListener('input', show);
document.querySelector('#copy').onclick = () => copy(request.textContent);
send.onclick = () => post(read());
for (const shot of document.querySelectorAll('.shot')) {
  const frames = [...shot.querySelectorAll('img')], pick = shot.closest('.pick');
  let timer = null, at = 0;
  const stop = () => { clearInterval(timer); timer = null; for (const f of frames) f.classList.remove('on'); };
  const step = () => { frames.forEach((f, i) => f.classList.toggle('on', i === at)); at = (at + 1) % frames.length; };
  if (frames.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { pick.onpointerenter = () => { at = 0; step(); timer = setInterval(step, 650); }; pick.onpointerleave = stop; }
}
show();`;
  return shell({ title, style, styleFile, body, script });
}
