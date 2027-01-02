// The library's Scenes view: save scenes of this film to use in another, put saved ones and the examples in, and add,
// copy or remove a scene. What a saved scene holds is decided in scripts/lib/library-saved.mjs, its edits in ../library-pick.js.
import { emptyScene } from '../compose.js';
import { copyScene, scenePreview, sequenceEdits } from '../library-pick.js';
import { importSaved, postSaved, removeSaved } from './api.js';
import { h } from './dom.js';
import { field, pictureField } from './library-form.js';

const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** `env` as in library-add.js, and { saved(), reload() }. */
export function createScenes(env) {
  const C = { chosen: null, pictures: {}, ticked: new Set(), own: false, name: '' };
  const story = () => env.film().story, here = () => story().scenes[env.index()];
  const find = () => [...env.saved().entries, ...env.saved().examples].find((e) => e.id === C.chosen) ?? null;
  const edits = (e, pictures) => sequenceEdits(e, { story: story(), index: env.index() + 1, pictures });
  const button = (text, data, fn, more = {}) => { const b = h('button', 'btn btn-small', { type: 'button', [`data-${data}`]: '', ...more }, text); b.addEventListener('click', async () => { b.disabled = true; try { await fn(); } catch (e) { env.toast(e.reason ?? e.message, 'error'); } b.disabled = more.disabled ?? false; }); return b; };
  const shut = () => !!env.film().readOnly;

  function card(e) {
    const el = h('article', 'lib-card', { role: 'listitem', 'data-saved': e.id, 'data-chosen': C.chosen === e.id }), b = h('button', 'lib-pick', { type: 'button' }), pic = h('span', 'lib-pic'), f = env.film();
    b.append(pic, h('span', 'lib-name', {}, e.name), h('span', 'lib-tags', {}, [many(e.scenes.length, 'scene'), e.places.length && many(e.places.length, 'picture')].filter(Boolean).join(' · ')));
    if (e.missing.length) pic.append(h('span', 'lib-needs', {}, `Needs ${e.missing.join(', ')}, which this version lacks`));
    else env.cards.add(pic, { give: () => { const all = edits(e, {}); return env.give(scenePreview(f.story, all, all.filter((x) => x.op === 'scene.add').map((x) => x.value.id), f.format)); }, heavy: false, host: el });
    b.addEventListener('click', () => { C.chosen = e.id; C.pictures = {}; for (const c of env.list.querySelectorAll('.lib-card')) c.dataset.chosen = String(c.dataset.saved === e.id); drawDetail(); });
    el.append(b);
    return el;
  }
  function drawDetail() {
    const e = find();
    env.detail.hidden = !e;
    if (!e) return;
    const f = env.film(), title = h('div', 'lib-dhead'), body = h('div', 'lib-dbody'), acts = h('div', 'lib-acts');
    title.append(h('h3', null, {}, e.name), h('p', null, {}, `${many(e.scenes.length, 'scene')}, in your brand. ${e.scenes.length > 1 ? 'They go' : 'It goes'} in after scene ${here().id}.`));
    for (const [i, p] of e.places.entries()) body.append(p.includes('saved-picture') ? pictureField(e.places.length > 1 ? `Picture ${i + 1}` : 'The picture', { none: 'Leave it out', value: C.pictures[p], onPick: (v) => { if (v) C.pictures[p] = v; else delete C.pictures[p]; } }) : h('p', 'lib-note', {}, 'It had a recording or a file of its own: that element is left out.'));
    const put = h('button', 'btn btn-primary', { type: 'button', 'data-insert': '', disabled: e.missing.length > 0 || shut(), title: f.readOnly ?? '' }, 'Put it in the film');
    put.addEventListener('click', async () => {
      put.disabled = true;
      const to = env.index() + 1;
      try { if (await env.onUse(edits(e, C.pictures), `${e.name} added`)) { env.toast(`${e.name} is in the film. One undo takes it out.`); env.onAdded(to); return; } } catch (x) { env.toast(x.reason ?? x.message, 'error'); }
      put.disabled = false;
    });
    acts.append(put);
    if (env.saved().entries.includes(e)) acts.append(button('Remove', 'forget', async () => { await removeSaved(e.id); C.chosen = null; env.toast(`${e.name} is in your library's trash folder.`); await env.reload(); }));
    env.detail.replaceChildren(title, body, acts);
  }
  const section = (name, items, none) => { const s = h('section', 'lib-section', { 'aria-label': name }), g = h('div', 'lib-grid', { role: 'list', 'data-tall': env.tall() }); g.append(...items.map(card)); s.append(h('h3', null, {}, name), items.length ? g : h('p', 'lib-count', {}, none)); return s; };

  function draw() {
    env.cards.clear();
    const { entries, unusable, examples } = env.saved(), mine = entries.filter((e) => e.kind === 'sequence'), s = here(), i = env.index(), film = h('section', 'lib-section', { 'aria-label': 'This film' }), row = h('div', 'lib-row'), which = h('div', 'lib-who', { role: 'group', 'aria-label': 'Scenes to save' });
    C.ticked = C.own ? new Set([...C.ticked].filter((id) => story().scenes.some((x) => x.id === id))) : new Set([s.id]);   // the scene at hand, until the person ticks
    row.append(
      button('New scene after it', 'new', async () => { const l = env.lib().layouts, v = emptyScene(story(), 'layouts/statement', l['layouts/statement']); if (await env.onUse([{ op: 'scene.add', index: i + 1, value: v }], 'New scene')) env.onSelect(`/scenes/${i + 1}`); }, { disabled: shut() }),
      button('Copy it', 'copy', async () => { if (await env.onUse([copyScene(story(), s.id)], `Scene ${s.id} copied`)) env.onSelect(`/scenes/${i + 1}`); }, { disabled: shut() }),
      button('Remove it', 'remove', async () => { if (await env.onUse([{ op: 'scene.remove', scene: s.id }], `Scene ${s.id} removed`)) { env.toast(`Scene ${s.id} is out of the film. Undo brings it back.`); env.onSelect(`/scenes/${Math.max(0, i - 1)}`); } }, { disabled: shut() || story().scenes.length < 2 }));
    film.append(h('h3', null, {}, `Scene ${s.id}`), row);
    if (story().kind !== 'deck') {
      const name = h('input', 'input', { type: 'text', maxlength: 80, 'data-field': 'name', placeholder: 'For example: Opening with a number' }), save = button('Save for other films', 'save', async () => {
        const e = await postSaved({ kind: 'sequence', name: C.name.trim(), scenes: story().scenes.map((x) => x.id).filter((id) => C.ticked.has(id)) });
        C.name = ''; C.own = false; C.chosen = e.id; env.toast(`${e.name} is saved. Every film you open here can use it.`); await env.reload();
      });
      const ready = () => { save.disabled = !C.name.trim() || !C.ticked.size; };
      name.value = C.name;
      name.addEventListener('input', () => { C.name = name.value; ready(); });
      for (const x of story().scenes) {
        const l = h('label', 'lib-el'), c = h('input', 'check', { type: 'checkbox', 'data-scene-tick': x.id });
        c.checked = C.ticked.has(x.id);
        c.addEventListener('change', () => { C.own = true; if (c.checked) C.ticked.add(x.id); else C.ticked.delete(x.id); ready(); });
        l.append(c, x.id); which.append(l);
      }
      ready();
      const d = h('details', 'lib-wish', { open: C.own });
      d.append(h('summary', null, {}, 'Save scenes for other films'), which, field('Name', name, 'Saved with their words and timing. Colours and fonts come from each film\'s own brand, and pictures are asked for again.'), save);
      film.append(d);
    }
    const file = h('input', null, { type: 'file', accept: '.json,application/json', hidden: true }), move = h('div', 'lib-row');
    file.addEventListener('change', async () => { try { const { entries: got } = await importSaved(await file.files[0].text()); env.toast(`${many(got.length, 'saved one')} brought in.`); await env.reload(); } catch (e) { env.toast(`Nothing was brought in: ${e.message}`, 'error'); } file.value = ''; });
    move.append(button('Bring in a file', 'import', () => file.click()), ...(entries.length ? [h('a', 'btn btn-small', { href: '/api/saved/export', download: 'motion-library.json', 'data-export': '' }, 'Take everything you saved')] : []), file);
    env.list.replaceChildren(film, section('Saved by you', mine, 'Nothing yet.'), section('Examples', examples, 'None in this version.'), move, ...unusable.map((u) => h('p', 'lib-hidden', {}, `${u.file} cannot be used: ${u.reason}.`)));
    drawDetail();
  }
  return { draw, state: () => ({ chosen: C.chosen }) };
}
