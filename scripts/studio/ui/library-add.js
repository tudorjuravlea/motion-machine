// The library's Add view: a new element for the scene at hand. Each place it could go is a card that plays the
// scene with it; "Add it" is one set of edits, so one undo. Where it may go is decided in ../compose.js.
import { additions, KINDS } from '../compose.js';
import { scenePreview } from '../library-pick.js';
import { h, parseNum } from './dom.js';
import { field, pictureField } from './library-form.js';

const WORDS = { words: 'The words', button: 'What the button says', number: 'How it is written', chart: 'What the chart shows' };

/** `env`: { film(), index(), lib(), cards, list, detail, give(story, of), onUse, onAdded, toast }. */
export function createAdd(env) {
  const A = { kind: 'words', text: '', value: '', source: '', sample: false, asset: null, chosen: 0, offers: [] };
  let timer = 0;
  const scene = () => env.film().story.scenes[env.index()];
  const at = () => { const f = env.film(), s = f.model.scenes[env.index()]; return f.story.kind === 'deck' ? 0 : Math.max(0, f.t - s.start); };
  const needs = () => (['words', 'button'].includes(A.kind) && !A.text.trim() ? 'Type the words first.' : A.kind === 'picture' && !A.asset ? 'Choose the picture first.' : ['number', 'chart'].includes(A.kind) && !A.sample && !A.source.trim() ? 'Say where the number is from, or tick "only a sample".' : A.kind === 'number' && parseNum(A.value) === null ? 'Type the number.' : null);

  function offers() {
    const f = env.film(), lacks = needs();
    A.offers = [];
    if (!lacks) { try { A.offers = additions(f.story, { scene: scene().id, kind: A.kind, layouts: env.lib().layouts, format: f.format, at: at(), text: A.text.trim(), asset: A.asset, source: A.source, sample: A.sample, ...(A.kind === 'number' ? { value: parseNum(A.value) } : {}) }); } catch (e) { return e.reason ?? e.message; } }
    A.chosen = Math.min(A.chosen, Math.max(0, A.offers.length - 1));
    return lacks;
  }
  function drawOffers(into) {
    env.cards.clear();
    const lacks = offers(), f = env.film();
    if (lacks) into.replaceChildren(h('p', 'lib-count', { role: 'status' }, lacks));
    else {
      const grid = h('div', 'lib-grid', { role: 'list', 'data-tall': env.tall() }), full = A.offers[0].where !== 'here';
      grid.append(...A.offers.map((o, i) => {
        const el = h('article', 'lib-card', { role: 'listitem', 'data-offer': o.where, 'data-chosen': i === A.chosen }), b = h('button', 'lib-pick', { type: 'button' }), pic = h('span', 'lib-pic');
        b.append(pic, h('span', 'lib-name', {}, o.name));
        b.addEventListener('click', () => { A.chosen = i; for (const [k, c] of [...grid.children].entries()) c.dataset.chosen = String(k === i); drawDetail(); });
        el.append(b);
        env.cards.add(pic, { give: () => env.give(scenePreview(f.story, o.edits, [o.scene], f.format)), heavy: false, host: el });
        return el;
      }));
      into.replaceChildren(h('p', 'lib-count', { role: 'status' }, full ? 'This scene is full. It fits on these, with everything you have in its place:' : 'Where it goes:'), grid);
    }
    drawDetail();
  }
  function drawDetail() {
    const o = A.offers[A.chosen], f = env.film(), acts = h('div', 'lib-acts'), add = h('button', 'btn btn-primary', { type: 'button', 'data-add': '', disabled: !o || !!f.readOnly, title: f.readOnly ?? '' }, 'Add it');
    add.addEventListener('click', async () => {
      add.disabled = true;
      const name = KINDS.find((k) => k.kind === A.kind).label, to = f.story.scenes.findIndex((s) => s.id === o.scene);
      if (!await env.onUse(o.edits, `${name} added, ${o.name.toLowerCase()}`)) { add.disabled = false; return; }
      Object.assign(A, { text: '', value: '', source: '', sample: false, asset: null, chosen: 0 });
      env.toast(`${name} added. Pick it to choose how it moves.`);
      env.onAdded(to < 0 ? env.index() + 1 : to, o.beat);
    });
    acts.append(add, h('span', 'lib-said', {}, f.readOnly ? 'This film can only be looked at here.' : 'Not saved yet'));
    env.detail.replaceChildren(acts);
    env.detail.hidden = false;
  }
  function draw() {
    const kinds = h('div', 'seg', { role: 'group', 'aria-label': 'What to add' }), form = h('div', 'lib-form'), places = h('div', 'lib-places');
    const later = () => { clearTimeout(timer); timer = setTimeout(() => drawOffers(places), 260); };
    for (const { kind, label } of KINDS) {
      const b = h('button', 'seg-btn', { type: 'button', 'aria-pressed': String(kind === A.kind), 'data-kind': kind }, label);
      b.addEventListener('click', () => { A.kind = kind; A.chosen = 0; draw(); env.list.querySelector(`[data-kind="${kind}"]`)?.focus({ preventScroll: true }); });
      kinds.append(b);
    }
    const typed = (key, label, more = {}, hint) => { const i = h('input', 'input', { type: 'text', 'data-field': key, maxlength: 300, ...more }); i.value = A[key]; i.addEventListener('input', () => { A[key] = i.value; later(); }); return field(label, i, hint); };
    if (A.kind === 'number') form.append(typed('value', 'The number', { inputmode: 'decimal' }));
    if (WORDS[A.kind]) form.append(typed('text', WORDS[A.kind], {}, A.kind === 'number' ? 'For example "42 %". Empty: the number alone.' : undefined));
    if (A.kind === 'picture') form.append(pictureField('The picture', { none: 'Choose…', value: A.asset, onPick: (p) => { A.asset = p; later(); } }));
    if (A.kind === 'number' || A.kind === 'chart') {
      const source = typed('source', 'Where the number is from', { disabled: A.sample }), l = h('label', 'lib-tick'), c = h('input', 'check', { type: 'checkbox', 'data-field': 'sample' });
      c.checked = A.sample;
      c.addEventListener('change', () => { A.sample = c.checked; source.querySelector('input').disabled = c.checked; later(); });
      l.append(c, 'It is only a sample (the film then says "Illustrative")');
      form.append(source, l);
    }
    if (['icon', 'interface', 'chart'].includes(A.kind)) form.append(h('p', 'field-hint', {}, 'It starts with one to change: once added, pick it and choose another in Animations or in the side panel.'));
    env.list.replaceChildren(kinds, form, places);
    drawOffers(places);
  }
  return { draw, state: () => ({ kind: A.kind, offers: A.offers.map((o) => o.where), chosen: A.chosen }) };
}
