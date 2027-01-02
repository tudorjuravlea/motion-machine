// What the library's two forms share: a labelled field, and choosing a picture of the film or one from the computer.
import { getPictures, postPicture } from './api.js';
import { h } from './dom.js';

let n = 0;
/** A label over its control. */
export function field(label, control, hint) {
  const box = h('div', 'lib-field');
  control.id ||= `lib-f-${++n}`;
  box.append(h('label', 'field-label', { for: control.id }, label), control);
  if (hint) box.append(h('p', 'field-hint', {}, hint));
  return box;
}

const FROM = [['own', 'Mine: I made it or I own it'], ['CC0', 'Free for any use (CC0)'], ['CC-BY-4.0', 'Free if its author is named (CC BY)'], ['third-party, ask', 'Someone else\'s: I still have to ask']];
/** Choose a picture of the film, or bring one in and say where it is from; `onPick(path | null)`. `none`: what choosing nothing means. */
export function pictureField(label, { none, value = null, onPick }) {
  const box = h('div', 'lib-picture'), pick = h('select', 'input', { 'data-picture': '' }), file = h('input', 'input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml', 'aria-label': 'A picture from this computer' }), ask = h('div', 'lib-licence', { hidden: true });
  const fill = async (chosen) => {
    const all = await getPictures().catch(() => []);
    pick.replaceChildren(h('option', null, { value: '' }, none), ...all.map((p) => h('option', null, { value: p }, p.replace('assets/', ''))), h('option', null, { value: '+' }, 'From this computer…'));
    pick.value = chosen ?? '';
  };
  const from = h('select', 'input', { 'data-licence': '' }), who = h('input', 'input', { type: 'text', 'data-author': '', maxlength: 120 }), where = h('input', 'input', { type: 'text', 'data-source': '', maxlength: 300 }), add = h('button', 'btn btn-small', { type: 'button', 'data-bring': '', disabled: true }, 'Bring it in'), said = h('p', 'lib-note', { role: 'alert', hidden: true });
  from.append(h('option', null, { value: '' }, 'Choose…'), ...FROM.map(([v, t]) => h('option', null, { value: v }, t)));
  const ready = () => { add.disabled = !file.files.length || !from.value || (from.value === 'CC-BY-4.0' && !who.value.trim()); };
  for (const el of [file, from, who]) el.addEventListener('input', ready);
  add.addEventListener('click', async () => {
    add.disabled = true; said.hidden = true;
    try { const path = await postPicture(file.files[0], { licence: from.value, author: who.value.trim(), source: where.value.trim() }); ask.hidden = true; await fill(path); onPick(path); } catch (e) { said.textContent = e.message; said.hidden = false; ready(); }
  });
  ask.append(field('The picture', file), field('Whose it is', from), field('Its author', who), field('Where it is from', where, 'A page or a name, kept beside the picture.'), add, said);
  pick.addEventListener('change', () => { ask.hidden = pick.value !== '+'; onPick(pick.value && pick.value !== '+' ? pick.value : null); });
  fill(value);
  box.append(field(label, pick), ask);
  return box;
}
