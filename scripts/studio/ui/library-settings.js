// An animation's settings as controls, grouped as the library labels them: a slider where a number has a
// range, buttons for a short choice. A setting at its default is not written in the film.
import { h, num, parseNum } from './dom.js';

const TITLES = { timing: 'Timing', movement: 'Movement', look: 'Look', physics: 'Physics', content: 'Words' };
const ORDER = ['content', 'timing', 'movement', 'look', 'physics'];
const words = (k) => k.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

const nameOf = (s) => s.label ?? (s.key === 'd' ? 'Distance' : words(s.key));
const SAID = { brand: 'The brand\'s', ease: 'Ease', bounce: 'Bounce', spring: 'Spring' };   // the choices of "Moves like"

/** The groups of `entry` with `values` set; `onChange(key, value|null)`: null is back to the default. */
export function settingsOf(entry, values, onChange) {
  const box = h('div', 'lib-settings');
  for (const group of ORDER) {
    const list = entry.settings.filter((s) => s.group === group && !(s.key in (entry.params ?? {})));
    if (!list.length) continue;
    const set = h('fieldset', 'lib-group', { 'data-group': group });
    set.append(h('legend', null, {}, TITLES[group]), ...list.map((s) => row(s)));
    box.append(set);
  }
  const follow = () => { for (const s of entry.settings) if (s.when) box.querySelector(`[data-setting="${s.key}"]`).hidden = Object.entries(s.when).some(([k, v]) => (values[k] ?? entry.settings.find((x) => x.key === k)?.default) !== v); };
  follow();
  return box;

  function row(s) {
    const id = `lib-set-${s.key}`, el = h('div', 'lib-set', { 'data-setting': s.key, title: s.meaning }), reset = h('button', 'reset', { type: 'button', 'aria-label': s.key === 'own.motion' ? 'Back to the brand\'s motion' : `${nameOf(s)} back to the default`, title: s.key === 'own.motion' ? 'Back to the brand\'s motion' : 'Back to the default' }, '↺');
    const now = () => (Object.hasOwn(values, s.key) ? values[s.key] : s.default);
    const mark = () => { const on = Object.hasOwn(values, s.key) && values[s.key] !== s.default; el.classList.toggle('is-set', on); reset.disabled = !on; };
    const put = (v) => { onChange(s.key, v === s.default ? null : v); mark(); follow(); };
    let show, held;
    const control = h('div', 'lib-control');
    if (s.type === 'boolean') {
      const c = h('input', 'check', { id, type: 'checkbox' });
      c.addEventListener('change', () => put(c.checked));
      show = () => { c.checked = !!now(); };
      control.append(c);
    } else if (s.values && s.values.length <= 4) {
      const seg = h('div', 'seg', { id, role: 'group', 'aria-label': nameOf(s) });
      const give = (v) => (typeof s.default === 'number' ? Number(v) : v);
      for (const v of s.values) { const b = h('button', 'seg-btn', { type: 'button', 'data-value': v }, s.key === 'own.motion' ? SAID[v] : String(v)); b.addEventListener('click', () => { put(give(v)); show(); }); seg.append(b); }
      show = () => { for (const b of seg.children) b.setAttribute('aria-pressed', String(b.dataset.value === String(now()))); };
      control.append(seg);
    } else if (s.values) {
      const c = h('select', 'input', { id });
      c.append(...s.values.map((v) => h('option', null, { value: v }, String(v))));
      c.addEventListener('change', () => put(typeof s.default === 'number' ? Number(c.value) : c.value));
      show = () => { c.value = String(now()); };
      control.append(c);
    } else if (s.type === 'number') {
      held = h('p', 'lib-held', { role: 'status', hidden: true }, `Held to its range, ${num(s.min ?? 0)} to ${num(s.max ?? 0)}.`);
      const n = h('input', 'input num', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off' });
      const ranged = s.min != null && s.max != null, r = ranged && h('input', 'lib-range', { type: 'range', min: s.min, max: s.max, step: stepOf(s), 'aria-label': nameOf(s) });
      n.addEventListener('change', () => { const v = parseNum(n.value); if (v == null) { show(); return; } put(ranged ? Math.min(s.max, Math.max(s.min, v)) : v); show(); held.hidden = !ranged || (v >= s.min && v <= s.max); });
      if (r) { r.addEventListener('input', () => { held.hidden = true; put(Number(r.value)); n.value = num(Number(r.value)); }); control.append(r); }
      show = () => { const v = now(); n.value = v == null ? '' : num(v); if (r) r.value = String(v ?? s.min); };
      control.append(n);
    } else {
      const c = h('input', 'input', { id, type: 'text', autocomplete: 'off' });
      c.addEventListener('change', () => put(c.value));
      show = () => { c.value = now() ?? ''; };
      control.append(c);
    }
    reset.addEventListener('click', () => { onChange(s.key, null); show(); mark(); follow(); if (held) held.hidden = true; });
    el.append(h('label', 'field-label', { for: id }, nameOf(s)), control, reset);
    if (held) el.append(held);
    if (s.key === 'own.motion') el.append(h('p', 'lib-offbrand', {}, 'Not the brand\'s motion'));
    show(); mark();
    return el;
  }
}

/** A step a hand can use: whole numbers where the range and the default are whole and wide, else a hundredth of the range. */
function stepOf({ min, max, default: d }) {
  const span = max - min;
  if (span >= 8 && [min, max, d ?? 0].every(Number.isInteger)) return 1;
  return span > 5 ? 0.1 : span > 0.5 ? 0.01 : 0.001;
}
