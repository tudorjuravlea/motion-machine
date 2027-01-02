// The library panel: pick an element, see what could move it on your own words and brand, try it in the
// film, adjust it, use it. Trying never writes; "Use this" is one set of edits, so one undo.
// What suits an element is decided in ../fit.js, what a pick writes in ../library-pick.js.
import { forFormat } from '../../../runtime/kit/schedule.js';
import { kindOf, search } from '../fit.js';
import { ownOf, previewStory, savedEntry, useEdits } from '../library-pick.js';
import { getSaved, postComment, postSaved, removeSaved } from './api.js';
import { h, num } from './dom.js';
import { createCards, mountPreview, SIZES } from './library-card.js';
import { createAdd } from './library-add.js';
import { createScenes } from './library-scenes.js';
import { settingsOf } from './library-settings.js';

const TABS = [['entry', 'Entry', 'How it arrives'], ['main', 'Main', 'What it does while it stays'], ['exit', 'Exit', 'How it leaves'], ['background', 'Background', 'What stands behind the scene'], ['camera', 'Camera', 'How the whole scene moves'], ['cut', 'To next', 'How this scene gives way to the next one']];
const VIEWS = [['move', 'Animations', 'How things move'], ['add', 'Add', 'Put a new element in this scene'], ['scenes', 'Scenes', 'Add, copy and remove scenes; save them for other films; examples']];
const OF_SCENE = new Set(['background', 'camera', 'cut']);
const FILTERS = [['style', 'Style', 'styles'], ['behaviour', 'Does', 'behaviours'], ['purpose', 'For', 'purposes']];
const ORDERS = [['keep', 'Keep their times'], ['forward', 'One after another'], ['reverse', 'Last one first'], ['together', 'All at once']];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const nameOf = (b) => (b.text ? `${String(b.text).replace(/\s+/g, ' ').slice(0, 26)}${String(b.text).length > 26 ? '…' : ''}` : b.slot);

/**
 * `ctx()` → { story, format, style, path, t, model, readOnly, piece, patternsBase, key, playing }; `onTry(edits, { scene, beat, part, name })`
 * plays edits in the film without saving, `onStop()` puts the film back, `onUse(edits, label)` saves (resolves true when written),
 * `onAdded(scene, beat)` selects a new element and shows it.
 */
export function createLibrary({ root, button, overlay, ctx, getLibrary, onTry, onStop, onUse, onSelect, onAdded, onOpen, toast }) {
  const L = { open: false, lib: null, saved: { entries: [], unusable: [], examples: [] }, view: 'move', tab: 'entry', kind: null, query: { style: [], behaviour: [], purpose: [], text: '' }, beats: [], scene: 0, key: null, chosen: null, settings: new Map(), sound: true, onlyThis: false, order: 'keep', gap: 0.15, compare: new Set(), trying: false, used: null };
  const head = h('div', 'lib-head'), list = h('div', 'lib-list', { tabindex: '-1' }), detail = h('section', 'lib-detail', { 'aria-label': 'The chosen animation', hidden: true }), cmpBar = h('div', 'lib-cmpbar', { hidden: true });
  root.append(head, list, cmpBar, detail);
  const cards = createCards(list, { paused: () => ctx().playing || !overlay.hidden });
  let film = null, stopCompare = null, retry = 0;

  const scene = () => forFormat(film.story, film.format).scenes[L.scene];
  const after = () => forFormat(film.story, film.format).scenes[L.scene + 1];   // a cut is written on the scene that arrives
  const on = (e) => (e.part === 'cut' ? after() : scene());
  const beat = () => scene()?.beats[L.beats[0]] ?? { slot: '', fx: '' };
  const find = (id) => L.lib?.entries.find((e) => e.id === id) ?? null;
  const valuesOf = (e) => { if (!L.settings.has(e.id)) L.settings.set(e.id, inUse(e) ? { ...current(e) } : { ...e.preset }); return L.settings.get(e.id); };

  /** Whether the element wears `e` now, and with which settings. */
  function inUse(e) {
    const s = scene(), b = beat();
    if (!s || e.saved) return false;
    if (e.part === 'camera') return s.move === e.ref;
    if (e.part === 'cut') return after()?.cut === e.ref;
    if (e.part === 'background') return (s.ground ?? null) === e.ref;
    if (e.part === 'main') return b.emphasis === e.ref;
    if (e.part === 'exit') return b.exit === e.ref;
    const fx = b.fx?.startsWith('style:') ? film.style?.entrances?.[b.fx.slice(6)] : b.fx;
    return fx === e.ref && Object.entries(e.params ?? {}).every(([k, v]) => b.params?.[k] === v);
  }
  function current(e) {
    const s = scene(), b = beat(), bag = { background: s.groundParams, camera: s.moveParams, cut: after()?.cutParams, main: b.params?.emphasis, exit: b.params?.exit }[e.part] ?? (e.part === 'entry' ? b.params : null) ?? {};
    return { ...Object.fromEntries(Object.entries(bag).filter(([k]) => e.settings.some((x) => x.key === k))), ...(OF_SCENE.has(e.part) ? {} : ownOf(e, b)) };
  }

  /** Reads what is selected: an element opens on its kind, a scene on its camera and cut; nothing selected takes the first element at the playhead. */
  function follow() {
    film = ctx();
    const key = `${film.key}|${film.path}|${film.format}`, locked = Boolean(film.readOnly);
    if (key === L.key && locked === L.locked) return false;
    if (key !== L.key) L.settings.clear();
    L.locked = locked;
    const was = L.at, m = /^\/scenes\/(\d+)(?:\/.*?(\d+))?$/.exec(film.path ?? '');
    L.key = key;
    L.scene = m ? Number(m[1]) : Math.max(0, film.model.scenes.findLastIndex((s) => s.start <= film.t + 1e-6));
    const n = scene()?.beats.length ?? 0;
    L.at = `${film.path}|${film.format}|${L.scene}`;
    if (was !== L.at) {
      L.kind = null; L.chosen = null; L.compare.clear();
      L.beats = m?.[2] != null ? [Number(m[2])] : n ? [0] : [];
      if (m && m[2] == null) { if (!OF_SCENE.has(L.tab)) L.tab = 'camera'; } else if (m && OF_SCENE.has(L.tab)) L.tab = 'entry';
      if (!n || (L.tab === 'cut' && !after())) L.tab = 'camera';
    }
    L.beats = L.beats.filter((i) => i < n);
    return true;
  }

  const query = () => ({ part: L.tab, ...(OF_SCENE.has(L.tab) ? {} : { kind: L.kind ?? kindOf(beat()) }), ...L.query });
  const args = (e) => ({ story: film.story, scene: on(e).id, beats: L.beats, format: film.format, onlyThis: L.onlyThis, order: L.order, gap: L.gap, sound: L.sound, entries: L.lib.entries, style: film.style });
  const give = (e, settings) => { const p = previewStory(e, { story: film.story, scene: on(e).id, beat: e.part === 'cut' ? 0 : L.beats[0] ?? 0, format: film.format, settings, entries: L.lib.entries, style: film.style }); return { story: p.story, of: p.window.of, style: film.style, base: `/${film.piece}/`, patternsBase: `/${film.patternsBase}/`, format: film.format }; };

  // ---- the head: element, kind, parts, filters --------------------------------------------------
  function drawHead() {
    const s = scene(), focus = root.contains(document.activeElement) ? document.activeElement.dataset.keep : null, onScene = OF_SCENE.has(L.tab);
    const title = h('div', 'lib-title'), close = h('button', 'icon-btn', { type: 'button', 'aria-label': 'Close the library (B)', title: 'Close (B)' }, '×');
    close.addEventListener('click', () => api.close());
    const views = h('div', 'seg', { role: 'group', 'aria-label': 'What the library shows' });
    for (const [id, label, tip] of VIEWS) {
      const b = h('button', 'seg-btn', { type: 'button', 'aria-pressed': String(L.view === id), 'data-view': id, 'data-keep': `view-${id}`, title: tip }, label);
      b.addEventListener('click', () => { stop(); L.view = id; L.chosen = null; L.compare.clear(); draw(); });
      views.append(b);
    }
    title.append(h('h2', null, {}, 'Library'), views, h('span', 'lib-where', {}, `Scene ${s?.id ?? ''}${L.tab === 'cut' && after() ? ` to ${after().id}` : ''}`), close);
    if (L.view !== 'move') { head.replaceChildren(title); if (focus) head.querySelector(`[data-keep="${focus}"]`)?.focus({ preventScroll: true }); return; }
    const who = h('div', 'lib-who', { role: 'group', 'aria-label': 'Elements of this scene' });
    for (const [i, b] of (s?.beats ?? []).entries()) {
      const c = h('input', 'check', { type: 'checkbox', id: `lib-el-${i}`, 'data-keep': `el-${i}`, disabled: onScene });
      c.checked = !onScene && L.beats.includes(i);
      c.addEventListener('change', () => { stop(); L.beats = c.checked ? [...L.beats, i].sort((a, z) => a - z) : L.beats.filter((x) => x !== i); if (!L.beats.length) L.beats = [i]; L.settings.clear(); draw(); });
      const l = h('label', 'lib-el', { for: c.id, title: b.text ?? b.slot });
      l.append(c, h('span', null, {}, nameOf(b)));
      who.append(l);
    }
    const tabs = h('div', 'seg lib-tabs', { role: 'group', 'aria-label': 'Which part of the movement' });
    for (const [id, label, tip] of TABS) {
      const b = h('button', 'seg-btn', { type: 'button', 'aria-pressed': String(L.tab === id), 'data-part': id, 'data-keep': `tab-${id}`, title: tip, disabled: id === 'cut' ? !after() : !OF_SCENE.has(id) && !s?.beats.length }, label);
      b.addEventListener('click', () => { stop(); L.tab = id; L.chosen = null; L.compare.clear(); draw(); });
      tabs.append(b);
    }
    const find_ = h('input', 'input lib-search', { type: 'search', placeholder: 'Search', 'aria-label': 'Search the library', 'data-keep': 'search', autocomplete: 'off' });
    find_.value = L.query.text;
    find_.addEventListener('input', () => { L.query.text = find_.value; drawList(); });
    const row = h('div', 'lib-row');
    row.append(tabs, find_);
    const filters = h('div', 'lib-filters');
    if (!onScene) {
      const k = h('select', 'input', { 'aria-label': 'Kind of element', 'data-keep': 'kind' }), guess = kindOf(beat());
      for (const e of L.lib.labels.elements) k.append(h('option', null, { value: e }, e === guess ? `${cap(e)} (this element)` : cap(e)));
      k.value = L.kind ?? guess;
      k.addEventListener('change', () => { L.kind = k.value === guess ? null : k.value; drawList(); });
      filters.append(k);
    }
    for (const [key, label, from] of FILTERS) {
      const d = h('details', 'lib-filter', { name: 'lib-filter' }), sum = h('summary', null, { 'data-keep': `f-${key}` }), box = h('div', 'lib-chips');
      const said = () => { sum.textContent = L.query[key].length ? `${label}: ${L.query[key].join(', ')}` : label; d.classList.toggle('is-on', L.query[key].length > 0); };
      for (const w of L.lib.labels[from]) {
        const b = h('button', 'lib-chip', { type: 'button', 'aria-pressed': String(L.query[key].includes(w)), 'data-word': w }, w);
        b.addEventListener('click', () => { const on = !L.query[key].includes(w); L.query[key] = on ? [...L.query[key], w] : L.query[key].filter((x) => x !== w); b.setAttribute('aria-pressed', String(on)); said(); drawList(); });
        box.append(b);
      }
      said();
      d.append(sum, box);
      filters.append(d);
    }
    head.replaceChildren(title, who, row, filters);
    if (focus) head.querySelector(`[data-keep="${focus}"]`)?.focus({ preventScroll: true });
  }

  // ---- the cards --------------------------------------------------------------------------------
  function drawList() {
    cards.clear();
    const { shown, hidden } = search(L.lib.entries, { query: query(), beat: beat(), style: film.style ?? {} });
    const n = h('p', 'lib-count', { role: 'status' }, shown.length ? `${shown.length} that suit${shown.length === 1 ? 's' : ''} it` : 'Nothing here answers that. Remove a filter, or choose another kind of element.');
    const grid = h('div', 'lib-grid', { role: 'list', 'data-tall': SIZES[film.format]?.[1] > SIZES[film.format]?.[0] });
    grid.append(...shown.map(card));
    list.replaceChildren(n, ...(shown.length ? [] : elsewhere()), grid);
    for (const x of hidden) list.append(h('p', 'lib-hidden', {}, `${x.count} hidden: ${x.reason}.`));
    if (!film.readOnly) list.append(wish());
    list.scrollTop = 0;
    drawCompareBar();
  }
  /** What the words of the search find under another part or for another kind of element, each a way there. */
  function elsewhere() {
    const found = L.query.text.trim() ? search(L.lib.entries, { query: { text: L.query.text }, beat: beat(), style: film.style ?? {} }).shown.filter(({ entry: e }) => (e.part === 'cut' ? after() : OF_SCENE.has(e.part) || scene()?.beats.length)).slice(0, 5) : [];
    if (!found.length) return [];
    const row = h('div', 'lib-elsewhere', { role: 'group', 'aria-label': 'Found elsewhere' });
    for (const { entry: e } of found) {
      const b = h('button', 'lib-chip', { type: 'button', 'data-go': e.id }, `${e.name}: ${TABS.find(([id]) => id === e.part)[1]}${OF_SCENE.has(e.part) ? '' : `, for ${/^[aeiou]/.test(e.elements[0]) ? 'an' : 'a'} ${e.elements[0]}`}`);
      b.addEventListener('click', () => { stop(); L.tab = e.part; L.kind = OF_SCENE.has(e.part) || e.elements.includes(kindOf(beat())) ? null : e.elements[0]; for (const [k] of FILTERS) L.query[k] = []; L.chosen = null; draw(); list.querySelector(`.lib-card[data-entry="${e.id}"] .lib-pick`)?.focus(); });
      row.append(b);
    }
    return [row];
  }
  function card({ entry: e, state, reason, note }) {
    const el = h('article', 'lib-card', { role: 'listitem', 'data-entry': e.id, 'data-state': state, 'data-chosen': L.chosen === e.id }), pick = h('button', 'lib-pick', { type: 'button', 'aria-label': `Try ${e.name}. ${e.line}${reason ? ` It ${reason}.` : ''}` }), pic = h('span', 'lib-pic');
    const used = inUse(e);
    pick.append(pic, h('span', 'lib-name', {}, e.name), h('span', 'lib-tags', {}, [...e.behaviour.slice(0, 2), e.style[0]].join(' · ')));
    if (used || e.saved) pick.append(h('span', 'lib-badge', {}, used ? 'In use' : 'Saved'));
    if (state === 'needs') pic.append(h('span', 'lib-needs', {}, cap(reason)));
    else cards.add(pic, { give: () => give(e, valuesOf(e)), heavy: e.ref?.startsWith('3d/') || /\/$/.test(beat().asset ?? ''), host: el });
    pick.title = note ? `${e.line} It ${note}.` : e.line;
    pick.addEventListener('click', () => choose(e, { state, reason, note }));
    el.append(pick);
    if (state === 'ok') {
      const c = h('input', 'check lib-cmp', { type: 'checkbox', 'aria-label': `Compare ${e.name}`, title: 'Compare' });
      c.checked = L.compare.has(e.id);
      c.addEventListener('change', () => { if (c.checked && L.compare.size >= 4) { c.checked = false; toast('Four at a time: take one out first.'); return; } if (c.checked) L.compare.add(e.id); else L.compare.delete(e.id); drawCompareBar(); });
      el.append(c);
    }
    return el;
  }
  list.addEventListener('keydown', (ev) => {
    const all = [...list.querySelectorAll('.lib-pick')], i = all.indexOf(document.activeElement);
    if (i < 0 || !/^Arrow/.test(ev.key) || ev.altKey || ev.metaKey) return;
    const cols = getComputedStyle(list.querySelector('.lib-grid')).gridTemplateColumns.split(' ').length, to = i + { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[ev.key];
    ev.preventDefault(); ev.stopPropagation();
    all[to]?.focus();
  });

  // ---- the chosen one: try, settings, use -------------------------------------------------------
  function choose(e, fits) {
    L.chosen = e.id;
    for (const c of list.querySelectorAll('.lib-card')) c.dataset.chosen = String(c.dataset.entry === e.id);
    drawDetail(e, fits);
    list.querySelector('.lib-card[data-chosen="true"]')?.scrollIntoView({ block: 'nearest' });
    if (fits.state === 'ok') tryNow(e);
  }
  function tryNow(e) {
    let r;
    try { r = useEdits(e, { ...args(e), settings: valuesOf(e) }); } catch (x) { toast(`Cannot try ${e.name}: ${x.reason ?? x.message}`, 'error'); return; }
    L.trying = true; L.used = null;
    if (!film.readOnly) detail.querySelector('.lib-said').textContent = 'Not saved yet';
    onTry(r.edits, { scene: L.scene + (e.part === 'cut' ? 1 : 0), beat: L.beats[0], part: e.part, name: e.name });
  }
  function stop() { clearTimeout(retry); if (!L.trying) return false; L.trying = false; onStop(); return true; }

  function drawDetail(e, { state, reason, note } = { state: 'ok' }) {
    const values = valuesOf(e), b = beat(), title = h('div', 'lib-dhead'), acts = h('div', 'lib-acts'), from = h('p', 'lib-origin');
    title.append(h('h3', null, {}, e.name), h('p', null, {}, e.line));
    from.append(`Idea from: ${e.origin.text}`);
    if (e.origin.url) from.append(' ', h('a', null, { href: e.origin.url, target: '_blank', rel: 'noreferrer' }, 'See the original'));
    const body = h('div', 'lib-dbody');
    if (state === 'needs') body.append(h('p', 'lib-note', {}, `This one ${reason}. Choose an element that has it.`));
    if (note) body.append(h('p', 'lib-note', {}, `It ${note}.`));
    if (state === 'ok') {
      body.append(settingsOf(e, values, (k, v) => { if (v === null) delete values[k]; else values[k] = v; clearTimeout(retry); retry = setTimeout(() => tryNow(e), 220); }));
      if (L.beats.length > 1 && e.part === 'entry') {
        const line = h('div', 'lib-set lib-order'), o = h('select', 'input', { id: 'lib-order' }), g = h('input', 'input num', { type: 'text', inputmode: 'decimal', 'aria-label': 'Seconds between them', disabled: L.order === 'keep' || L.order === 'together' });
        o.append(...ORDERS.map(([v, t]) => h('option', null, { value: v }, t)));
        o.value = L.order; g.value = num(L.gap);
        o.addEventListener('change', () => { L.order = o.value; g.disabled = L.order === 'keep' || L.order === 'together'; tryNow(e); });
        g.addEventListener('change', () => { const v = Number(g.value.replace(',', '.')); if (v >= 0 && v <= 5) L.gap = v; g.value = num(L.gap); tryNow(e); });
        const w = h('div', 'lib-control'); w.append(o, g, h('span', 'field-hint', {}, 's apart'));
        line.append(h('label', 'field-label', { for: 'lib-order' }, `${L.beats.length} elements`), w);
        body.append(line);
      }
      const cue = e.sound.find((x) => x !== 'none');
      if (e.part === 'entry' && cue && L.beats.some((i) => !scene().beats[i].cue)) body.append(tick('lib-sound', `Add its sound (${cue})`, L.sound, (v) => { L.sound = v; }));
      if (film.story.formats.length > 1 && e.part !== 'cut' && e.part !== 'background') body.append(tick('lib-only', `Only in ${film.format.replace('x', ':')}`, L.onlyThis, (v) => { L.onlyThis = v; }));
    }
    if (state === 'ok') body.append(keep(e, values));
    body.append(from);
    const use = h('button', 'btn btn-primary', { type: 'button', 'data-use': '', disabled: state !== 'ok' || !!film.readOnly, title: film.readOnly ?? '' }, L.beats.length > 1 && !OF_SCENE.has(e.part) ? `Use on ${L.beats.length} elements` : 'Use this');
    const again = h('button', 'btn', { type: 'button', 'data-again': '', disabled: state !== 'ok' }, 'Play again'), back = h('button', 'btn', { type: 'button', 'data-back': '' }, 'Put back');
    use.addEventListener('click', () => useIt(e));
    again.addEventListener('click', () => tryNow(e));
    back.addEventListener('click', () => api.escape());
    acts.append(use, again, back, h('span', 'lib-said', {}, film.readOnly ? 'This film can only be looked at here.' : !L.trying && (L.used === e.id || inUse(e)) ? 'In the film' : 'Not saved yet'));
    detail.replaceChildren(title, body, acts);
    detail.hidden = false;
  }
  /** Save the animation with its settings under a name; a saved one can be removed. */
  function keep(e, values) {
    const row = h('div', 'lib-control lib-keep'), name = h('input', 'input', { type: 'text', maxlength: 80, 'aria-label': 'A name to save it under', placeholder: 'Save it for other films as…', 'data-save-name': '' }), save = h('button', 'btn btn-small', { type: 'button', 'data-save': '', disabled: true }, 'Save');
    name.addEventListener('input', () => { save.disabled = !name.value.trim(); });
    save.addEventListener('click', async () => {
      save.disabled = true;
      try { const s = await postSaved({ kind: 'animation', name: name.value.trim(), entry: e.saved ? e.from : e.id, settings: values }); toast(`${s.name} is saved. Every film you open here can use it.`); await reload(); } catch (x) { toast(x.message, 'error'); save.disabled = false; }
    });
    row.append(name, save);
    if (e.saved) {
      const out = h('button', 'btn btn-small', { type: 'button', 'data-forget': '' }, 'Remove from saved');
      out.addEventListener('click', async () => { try { await removeSaved(e.id.slice(6)); stop(); L.chosen = null; toast(`${e.name} is in your library's trash folder.`); await reload(); } catch (x) { toast(x.message, 'error'); } });
      row.append(out);
    }
    return row;
  }
  /** Nothing here fits: a comment at this instant tells the agent what to make. */
  function wish() {
    const d = h('details', 'lib-wish'), t = h('textarea', 'input', { rows: 2, maxlength: 600, 'aria-label': 'What it should do', placeholder: 'For example: the number should grow like a balloon, then settle' }), b = h('button', 'btn btn-small', { type: 'button', 'data-wish': '', disabled: true }, 'Leave it as a comment');
    t.addEventListener('input', () => { b.disabled = !t.value.trim(); });
    b.addEventListener('click', async () => {
      const e = TABS.find(([id]) => id === L.tab)[1].toLowerCase(), what = OF_SCENE.has(L.tab) ? `scene ${scene().id}` : `"${nameOf(beat())}" in scene ${scene().id}`;
      b.disabled = true;
      const r = await postComment({ t: film.t, format: film.format, text: `New animation wanted (${e}) for ${what}: ${t.value.trim()}` });
      if (r.status === 200) { t.value = ''; d.open = false; toast('Left as a comment on the film. Your agent reads it with the others.'); } else { toast(r.body?.reason ?? 'The comment was not saved.', 'error'); b.disabled = false; }
    });
    d.append(h('summary', null, {}, 'None of these? Ask for a new one'), t, b);
    return d;
  }
  function tick(id, text, on, set) {
    const l = h('label', 'lib-tick', { for: id }), c = h('input', 'check', { type: 'checkbox', id });
    c.checked = on;
    c.addEventListener('change', () => set(c.checked));
    l.append(c, text);
    return l;
  }
  async function useIt(e) {
    const r = useEdits(e, { ...args(e), settings: valuesOf(e) }), before = L.beats.map((i) => scene().beats[i]?.cue);
    clearTimeout(retry); L.trying = false; L.used = e.id;
    const ok = await onUse(r.edits, `${e.name} on ${OF_SCENE.has(e.part) ? `scene ${on(e).id}` : L.beats.map((i) => nameOf(scene().beats[i])).join(', ')}`);
    if (!ok) { L.used = null; onStop(); return; }   // why is said where the write failed
    if (L.chosen === e.id) detail.querySelector('.lib-said')?.replaceChildren('In the film');
    const cue = r.edits.some((x) => x.key === 'cue') && before.some((c) => !c) ? ` With its sound, ${e.sound[0]}.` : '';
    toast(`${e.name} is in the film.${cue}${r.skipped.length ? ` Not in ${r.skipped.map((x) => x.format).join(', ')}: ${r.skipped[0].reason}.` : ''}`);
  }

  // ---- compare ----------------------------------------------------------------------------------
  function drawCompareBar() {
    cmpBar.hidden = !L.compare.size;
    if (!L.compare.size) return;
    const go = h('button', 'btn btn-small', { type: 'button', 'data-compare': '', disabled: L.compare.size < 2 }, `Compare ${L.compare.size}`), clear = h('button', 'btn btn-small', { type: 'button' }, 'Clear');
    go.addEventListener('click', compare);
    clear.addEventListener('click', () => { L.compare.clear(); drawList(); });
    cmpBar.replaceChildren(h('span', null, {}, L.compare.size < 2 ? 'Tick one more to compare' : [...L.compare].map((id) => find(id)?.name).join(', ')), go, clear);
  }
  function compare() {
    stop();
    const back = document.activeElement, dialog = h('div', 'cmp-dialog lib-compare', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Compare animations' }), stage = h('div', 'lib-cmp-stage', { 'data-n': L.compare.size }), close = h('button', 'icon-btn', { type: 'button', 'aria-label': 'Close (Esc)' }, '×');
    const bar = h('div', 'cmp-head');
    bar.append(h('h2', 'ex-title', {}, 'Compare'), close);
    dialog.append(bar, stage);
    overlay.replaceChildren(dialog);
    overlay.hidden = false;
    const live = [...L.compare].map((id) => {
      const e = find(id), fig = h('figure', 'lib-cmp-col'), pic = h('div', 'lib-pic'), use = h('button', 'btn', { type: 'button', disabled: !!film.readOnly }, 'Choose this'), capt = h('figcaption');
      use.addEventListener('click', () => { stopCompare(); L.chosen = id; choose(e, { state: 'ok' }); detail.querySelector('[data-use]')?.focus(); });
      capt.append(h('strong', null, {}, e.name), use);
      fig.append(pic, capt);
      stage.append(fig);
      const c = mountPreview(pic, give(e, valuesOf(e))), one = { c, win: null };
      c.ready.then((w) => { one.win = w; }, (x) => { pic.textContent = `Cannot play here: ${x.message}`; one.win = false; });
      return one;
    });
    let raf = 0, from = 0;
    const tick_ = (now) => {
      raf = requestAnimationFrame(tick_);
      if (live.some((x) => x.win === null)) return;   // they start together, once all are ready
      from ||= now;
      const ups = live.filter((x) => x.win), len = Math.max(...ups.map((x) => x.win.to - x.win.from)), at = ((now - from) / 1000) % (len + 0.4);   // one much shorter than the longest plays again meanwhile
      stage.dataset.at = at.toFixed(2);
      for (const x of ups) { const own = x.win.to - x.win.from; x.c.seek(Math.min(x.win.to, x.win.from + (own + 0.4 < len / 2 ? at % (own + 0.4) : at))); }
    };
    raf = requestAnimationFrame(tick_);
    stopCompare = () => { cancelAnimationFrame(raf); for (const x of live) x.c.destroy(); overlay.hidden = true; overlay.replaceChildren(); stopCompare = null; back?.focus?.({ preventScroll: true }); };
    close.addEventListener('click', () => stopCompare());
    close.focus();
  }

  // ---- the other views, and what is saved -------------------------------------------------------
  const env = { film: () => film, index: () => L.scene, lib: () => L.lib, saved: () => L.saved, tall: () => SIZES[film.format]?.[1] > SIZES[film.format]?.[0], cards, list, detail, onUse, onSelect, onAdded, toast, reload,
    give: (story) => ({ story, of: 'scene', style: film.style, base: `/${film.piece}/`, patternsBase: `/${film.patternsBase}/`, format: film.format }) };
  const add = createAdd(env), scenes = createScenes(env);
  async function readSaved() {
    L.saved = await getSaved();
    const own = L.lib.entries.filter((e) => !e.saved);
    L.lib.entries = [...L.saved.entries.filter((e) => e.kind === 'animation').map((e) => { const made = savedEntry(e, own); return made && { ...made, from: e.entry }; }).filter(Boolean), ...own];
  }
  async function reload() { await readSaved(); draw(); }

  function draw() {
    if (!L.lib || !film.model) return;
    if (L.view !== 'move') { drawHead(); cmpBar.hidden = true; (L.view === 'add' ? add : scenes).draw(); return; }
    drawHead(); drawList();
    const e = L.chosen && find(L.chosen);
    if (e && e.part === L.tab) drawDetail(e); else detail.hidden = true;
  }

  const api = {
    get isOpen() { return L.open; },
    async open(part) {
      if (part) { L.tab = part; L.at = null; L.view = 'move'; }
      if (!L.open) { L.open = true; root.hidden = false; document.body.classList.add('library-open'); button.setAttribute('aria-expanded', 'true'); onOpen?.(); }
      if (!L.lib) {
        list.replaceChildren(h('p', 'lib-count', { role: 'status' }, 'Reading the library…'));
        try { L.lib = await getLibrary(); await readSaved(); } catch (e) { list.replaceChildren(h('p', 'lib-count', { role: 'alert' }, `The library could not be read: ${e.message}`)); return; }
      }
      L.key = null;
      follow();
      if (part && !OF_SCENE.has(part) && scene()?.beats.length) L.tab = part;
      draw();
      (list.querySelector('.lib-pick') ?? root.querySelector('button'))?.focus({ preventScroll: true });
    },
    close() { if (!L.open) return; stopCompare?.(); stop(); cards.clear(); L.open = false; L.chosen = null; root.hidden = true; document.body.classList.remove('library-open'); button.setAttribute('aria-expanded', 'false'); button.focus({ preventScroll: true }); },
    toggle() { if (L.open) api.close(); else api.open(); },
    /** The comparison is a window over the studio: while it is open the studio's own keys wait. */
    compareKey(e) { if (!stopCompare) return false; if (e.key === 'Escape') { e.preventDefault(); stopCompare(); } return true; },
    /** Escape: close an open filter, else the comparison, else put the film back, else close. */
    escape() {
      const menu = head.querySelector('.lib-filter[open]');
      if (menu) { menu.open = false; menu.querySelector('summary').focus({ preventScroll: true }); return; }
      if (stopCompare) { stopCompare(); return; }
      if (stop()) { L.chosen = null; detail.hidden = true; for (const c of list.querySelectorAll('.lib-card')) c.dataset.chosen = 'false'; return; }
      if (!detail.hidden) { detail.hidden = true; return; }
      api.close();
    },
    /** The film, the selection or the format changed. */
    refresh() { if (!L.open || !L.lib) return; const was = L.at; if (follow() && !(L.view === 'add' && was === L.at && root.contains(document.activeElement) && document.activeElement.matches('input'))) draw(); },
    /** The film on the stage was put back by something else (a save, a change on disk). */
    ended() { L.trying = false; clearTimeout(retry); },
    state: () => ({ open: L.open, view: L.view, adding: add.state(), saved: scenes.state(), tab: L.tab, kind: L.kind ?? (film ? kindOf(beat()) : null), beats: L.beats, scene: L.scene, chosen: L.chosen, trying: L.trying, compare: [...L.compare], frames: root.querySelectorAll('.lib-frame').length, up: root.querySelectorAll('.lib-pic[data-state="up"]').length }),
  };
  document.addEventListener('pointerdown', (e) => { for (const d of head.querySelectorAll('.lib-filter[open]')) if (!d.contains(e.target)) d.open = false; });
  button.addEventListener('click', api.toggle);
  return api;
}
