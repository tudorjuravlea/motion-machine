// Versions: a panel under the Versions button, and the compare view it opens.
// The panel says what is not saved yet, saves the piece as its next version (a title, and the
// request that made it, word for word: both are required), and lists the versions newest first,
// each with its requests and what changed. A version that kept a film plays it in place, as it was;
// Restore brings a version back as a new version, after asking once, and is refused while the piece
// has unsaved changes (the panel says which). Tick two versions and Compare opens both films side
// by side on one playhead, over the requests and the files that lie between them.
// Everything comes from GET /api/versions and its siblings (scripts/studio/server.mjs).
import { getVersionDiff, getVersions, postRestore, postVersion } from './api.js';
import { h } from './dom.js';
import { clock } from './transport.js';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const count = (c) => c.added.length + c.modified.length + c.removed.length;
const lines = (c) => [...c.added.map((f) => ['A', f]), ...c.modified.map((f) => ['M', f]), ...c.removed.map((f) => ['D', f])];
const WORD = { A: 'added', M: 'changed', D: 'removed' };
const when = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

/** A list of changed files: a letter, the path, and past `max` how many more. */
function changeList(c, max = 8) {
  const all = lines(c), ul = h('ul', 'vs-changes');
  for (const [k, f] of all.slice(0, max)) { const li = h('li', null, { title: `${WORD[k]}: ${f}` }); li.append(h('span', `vs-k vs-k-${k}`, {}, k), h('span', 'vs-f', {}, f)); ul.append(li); }
  if (all.length > max) ul.append(h('li', 'vs-more', {}, `and ${all.length - max} more`));
  return ul;
}

export function createVersions({ panel, button, overlay, toast, getComments = () => [], afterSaves = (fn) => fn(), onRestored = () => {} }) {
  let data = null;            // { versions, unsaved } as the server last gave them
  let watching = null;        // the version whose film plays in the list
  let confirming = null;      // the version Restore asked about
  const picked = [];          // up to two versions ticked for Compare, oldest tick first
  let busy = false, soon = 0;
  const closing = new Set();  // the open comments ticked as answered by the version being saved

  const head = h('div', 'ex-head');
  const closeBtn = h('button', 'icon-btn', { type: 'button', 'aria-label': 'Close (Esc)', title: 'Close (Esc)' }, '×');
  head.append(h('h2', 'ex-title', { id: 'versions-h' }, 'Versions'), closeBtn);
  const status = h('p', 'vs-status', { role: 'status' });
  const title = h('input', 'vs-input', { type: 'text', id: 'vs-title', maxlength: 120, placeholder: 'Shorter intro, louder logo', autocomplete: 'off' });
  const note = h('textarea', 'vs-input', { id: 'vs-note', rows: 3, placeholder: 'Paste or type the request exactly as it was made' });
  const saveBtn = h('button', 'btn btn-primary', { type: 'button', 'data-version-save': true }, 'Save version');
  const answers = h('fieldset', 'vs-answers', { hidden: true });
  const form = h('div', 'vs-form');
  form.append(
    h('label', 'ex-label', { for: 'vs-title' }, 'What this version is'), title,
    h('label', 'ex-label', { for: 'vs-note' }, 'What was asked for, word for word'), note,
    answers,
    (() => { const a = h('div', 'ex-actions'); a.append(saveBtn); return a; })(),
  );
  const compareBar = h('div', 'vs-compare-bar');
  const list = h('ol', 'vs-list');
  const body = h('div', 'ex-body');
  body.append(status, form, compareBar, list);
  panel.replaceChildren(head, body);

  const ready = () => Boolean(title.value.trim() && note.value.trim());
  const syncSave = () => { saveBtn.disabled = busy || !ready(); };
  title.addEventListener('input', syncSave);
  note.addEventListener('input', syncSave);

  async function refresh() {
    let r;
    try { r = await getVersions(); } catch { return; }
    if (r.status !== 200) return;
    data = r.body;
    for (let i = picked.length - 1; i >= 0; i--) if (!data.versions.some((v) => v.version === picked[i])) picked.splice(i, 1);
    render();
  }

  function render() {
    if (!data) { status.textContent = 'Reading the versions…'; form.hidden = true; return; }
    const { versions, unsaved } = data, n = count(unsaved), latest = versions[0]?.version;
    status.replaceChildren();
    if (!versions.length) status.append('No versions yet. Save the first one: it keeps every file of the piece and the films in out/.');
    else if (!n) status.append(`Everything is saved as v${latest}.`);
    else status.append(h('strong', null, {}, `${plural(n, 'change')} not saved yet`), changeList(unsaved, 5));
    form.hidden = versions.length > 0 && !n;
    syncSave();

    const open = getComments();
    for (const id of closing) if (!open.some((c) => c.id === id)) closing.delete(id);
    answers.hidden = !open.length;
    answers.replaceChildren(h('legend', 'ex-label', {}, 'Comments this version answers'));
    for (const c of open) {
      const lab = h('label', 'vs-answer');
      const box = h('input', null, { type: 'checkbox', checked: closing.has(c.id) });
      box.addEventListener('change', () => { if (box.checked) closing.add(c.id); else closing.delete(c.id); });
      lab.append(box, h('span', 'vs-when', {}, clock(c.t)), h('span', null, {}, c.text));
      answers.append(lab);
    }

    compareBar.replaceChildren();
    if (picked.length) {
      const [a, b] = [...picked].sort((x, y) => x - y);
      const go = h('button', 'btn btn-small', { type: 'button', 'data-compare-open': true, disabled: picked.length < 2 }, picked.length < 2 ? `v${a} ticked: tick one more to compare` : `Compare v${a} with v${b}`);
      go.addEventListener('click', () => openCompare(a, b));
      compareBar.append(go);
    }

    list.replaceChildren(...versions.map(row));
  }

  function row(v) {
    const li = h('li', 'vs-row', { 'data-version': v.version });
    const top = h('div', 'vs-top');
    const tick = h('input', null, { type: 'checkbox', 'aria-label': `Compare v${v.version}`, title: 'Tick two versions to compare them', checked: picked.includes(v.version) });
    tick.addEventListener('change', () => {
      if (tick.checked) { picked.push(v.version); if (picked.length > 2) picked.shift(); } else picked.splice(picked.indexOf(v.version), 1);
      render();
    });
    const name = h('div', 'vs-name');
    name.append(h('span', 'vs-num', {}, `v${v.version}`), h('span', 'vs-title', {}, v.title), h('span', 'vs-when', {}, when(v.saved_at)));
    top.append(tick, name);
    li.append(top);
    for (const n of v.notes) li.append(h('blockquote', 'vs-note', {}, n));
    if (v.restored !== undefined) li.append(h('p', 'vs-meta', {}, `The piece as it was in v${v.restored}.`));
    const isFirst = v.version === data.versions[data.versions.length - 1].version;
    if (isFirst && !v.changes.modified.length && !v.changes.removed.length) li.append(h('p', 'vs-meta', {}, `The first version: ${plural(v.changes.added.length, 'file')}.`));
    else if (count(v.changes)) li.append(changeList(v.changes, 4));

    const actions = h('div', 'vs-actions');
    if (v.films.length) {
      const w = h('button', 'btn btn-small', { type: 'button', 'aria-pressed': String(watching === v.version) }, watching === v.version ? 'Hide the film' : 'Watch');
      w.addEventListener('click', () => { watching = watching === v.version ? null : v.version; render(); });
      actions.append(w);
    } else actions.append(h('span', 'vs-meta', {}, 'No film kept: it was saved before an export.'));
    const isLatest = v.version === data.versions[0].version;
    if (!(isLatest && !count(data.unsaved))) {
      const r = h('button', 'btn btn-small', { type: 'button', 'data-version-restore': v.version, disabled: busy }, 'Restore');
      r.addEventListener('click', () => { confirming = v.version; render(); });
      actions.append(r);
    }
    li.append(actions);

    if (confirming === v.version) {
      const box = h('div', 'vs-confirm', { role: 'alertdialog', 'aria-label': `Restore v${v.version}` });
      const yes = h('button', 'btn btn-small btn-primary', { type: 'button', 'data-version-confirm': v.version }, `Restore v${v.version}`);
      const no = h('button', 'btn btn-small', { type: 'button' }, 'Cancel');
      yes.addEventListener('click', () => restore(v.version));
      no.addEventListener('click', () => { confirming = null; render(); });
      const acts = h('div', 'vs-actions'); acts.append(no, yes);
      box.append(h('p', null, {}, `The piece goes back to v${v.version}, film included. That is saved as v${data.versions[0].version + 1}, so every version stays.`), acts);
      li.append(box);
      queueMicrotask(() => yes.focus({ preventScroll: true }));
    }
    if (watching === v.version) {
      for (const f of v.films) {
        const fig = h('figure', 'ex-file');
        fig.append(h('video', null, { src: f.url, controls: true, playsinline: true, preload: 'metadata' }), h('figcaption', 'ex-meta', {}, `${f.format ?? f.file} · v${v.version}`));
        li.append(fig);
      }
    }
    return li;
  }

  async function save() {
    if (busy || !ready()) return;
    busy = true; syncSave();
    try {
      const r = await new Promise((ok, fail) => afterSaves(() => postVersion({ title: title.value, notes: [note.value], closes: [...closing] }).then(ok, fail)));
      if (r.status === 200 && r.body.saved) { toast(`Saved v${r.body.version}${r.body.closed.length ? `, which closes ${plural(r.body.closed.length, 'comment')}` : ''}.`); title.value = ''; note.value = ''; closing.clear(); }
      else if (r.status === 200) toast(`Nothing saved: nothing changed since v${r.body.latest}.`);
      else toast(`Not saved: ${r.body?.reason ?? `status ${r.status}`}`, 'error');
    } catch { toast('Not saved: the studio server is not answering.', 'error'); }
    busy = false;
    await refresh();
  }
  saveBtn.addEventListener('click', save);

  async function restore(version) {
    if (busy) return;
    busy = true; confirming = null; render();
    try {
      const r = await new Promise((ok, fail) => afterSaves(() => postRestore(version).then(ok, fail)));
      if (r.status === 200 && r.body.restored) { toast(`Restored v${version} as v${r.body.version}.`); onRestored(r.body); }
      else if (r.status === 200) toast(`The piece already is v${version}.`);
      else if (r.body?.error === 'unsaved') { toast(`Not restored: ${r.body.reason}.`, 'error'); queueMicrotask(() => title.focus({ preventScroll: true })); }
      else toast(`Not restored: ${r.body?.reason ?? `status ${r.status}`}`, 'error');
    } catch { toast('Not restored: the studio server is not answering.', 'error'); }
    busy = false;
    await refresh();
  }

  // ---- compare ---------------------------------------------------------------------------------
  let cmp = null;   // { a, b, format, videos, raf, returnTo }
  const filmOf = (v, format) => v.films.find((f) => f.format === format) ?? null;

  async function openCompare(a, b) {
    const va = data.versions.find((v) => v.version === a), vb = data.versions.find((v) => v.version === b);
    if (!va || !vb) return;
    let diff = null;
    try { const r = await getVersionDiff(a, b); if (r.status === 200) diff = r.body; } catch { /* the films still compare */ }
    const formats = [...new Set([...va.films, ...vb.films].map((f) => f.format).filter(Boolean))];
    cmp = { va, vb, diff, formats, format: formats.find((f) => filmOf(va, f) && filmOf(vb, f)) ?? formats[0] ?? null, returnTo: document.activeElement };
    close();
    overlay.hidden = false;
    drawCompare();
  }

  function closeCompare() {
    if (!cmp) return;
    for (const v of overlay.querySelectorAll('video')) v.pause();
    cancelAnimationFrame(cmp.raf);
    overlay.hidden = true;
    overlay.replaceChildren();
    const back = cmp.returnTo; cmp = null;
    (back?.isConnected ? back : button).focus({ preventScroll: true });
  }

  function drawCompare() {
    const { va, vb, diff, formats } = cmp;
    cancelAnimationFrame(cmp.raf);
    const dialog = h('div', 'cmp-dialog', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cmp-h' });
    const headEl = h('div', 'cmp-head');
    const seg = h('div', 'seg', { role: 'group', 'aria-label': 'Format' });
    for (const f of formats) {
      const bt = h('button', 'seg-btn', { type: 'button', 'aria-pressed': String(f === cmp.format) }, f);
      bt.addEventListener('click', () => { cmp.format = f; drawCompare(); });
      seg.append(bt);
    }
    const x = h('button', 'icon-btn', { type: 'button', 'aria-label': 'Close (Esc)', title: 'Close (Esc)' }, '×');
    x.addEventListener('click', closeCompare);
    headEl.append(h('h2', 'ex-title', { id: 'cmp-h' }, `v${va.version} and v${vb.version}`), seg, x);

    const stageEl = h('div', 'cmp-stage');
    const videos = [];
    for (const v of [va, vb]) {
      const col = h('figure', 'cmp-col');
      const film = cmp.format ? filmOf(v, cmp.format) : null;
      const cap = h('figcaption', 'cmp-cap');
      cap.append(h('span', 'vs-num', {}, `v${v.version}`), h('span', 'vs-title', {}, v.title), h('span', 'vs-when', {}, when(v.saved_at)));
      if (film) {
        // the sound is the newer film's: two mixes at once are noise
        const vid = h('video', null, { src: film.url, playsinline: true, preload: 'auto', muted: v === va, 'data-compare-video': v.version });
        vid.muted = v === va;
        videos.push(vid);
        col.append(vid);
      } else col.append(h('p', 'cmp-none', {}, v.films.length ? `v${v.version} kept no ${cmp.format} film.` : `v${v.version} kept no film: it was saved before an export.`));
      col.append(cap);
      stageEl.append(col);
    }
    cmp.videos = videos;

    const bar = h('div', 'cmp-bar');
    const play = h('button', 'btn', { type: 'button', 'data-compare-play': true, 'aria-pressed': 'false', disabled: !videos.length }, 'Play');
    const scrub = h('input', 'cmp-scrub', { type: 'range', min: 0, max: 1, step: 'any', value: 0, 'aria-label': 'Time, both films', disabled: !videos.length });
    const time = h('span', 'time', {}, '00:00.00');
    bar.append(play, scrub, time);

    const total = () => Math.max(0.001, ...videos.map((v) => (Number.isFinite(v.duration) ? v.duration : 0)));
    const lead = () => videos.reduce((m, v) => ((Number.isFinite(v.duration) ? v.duration : 0) > (Number.isFinite(m.duration) ? m.duration : 0) ? v : m), videos[0]);
    const playing = () => videos.some((v) => !v.paused && !v.ended);
    const show = (t) => { scrub.max = String(total()); scrub.value = String(t); time.textContent = `${clock(t)} / ${clock(total())}`; };
    const seek = (t) => { for (const v of videos) v.currentTime = Math.min(t, Number.isFinite(v.duration) ? v.duration : t); show(t); };
    const setPlaying = (on) => { play.setAttribute('aria-pressed', String(on)); play.textContent = on ? 'Pause' : 'Play'; };
    function tick() {
      if (!cmp || cmp.videos !== videos) return;
      const m = lead();
      // one playhead: the longer film leads, the other is pulled back when it drifts past two frames
      for (const v of videos) if (v !== m && !v.ended && Math.abs(v.currentTime - m.currentTime) > 0.07 && m.currentTime <= v.duration) v.currentTime = m.currentTime;
      show(m.currentTime);
      if (playing()) cmp.raf = requestAnimationFrame(tick); else setPlaying(false);
    }
    function toggle() {
      if (!videos.length) return;
      if (playing()) { for (const v of videos) v.pause(); setPlaying(false); return; }
      if (lead().currentTime >= total() - 0.02) seek(0);
      const t = lead().currentTime;
      for (const v of videos) { if (t < v.duration) v.play().catch(() => {}); }
      setPlaying(true);
      cmp.raf = requestAnimationFrame(tick);
    }
    const step = (d) => { for (const v of videos) v.pause(); setPlaying(false); seek(Math.max(0, Math.min(total(), lead().currentTime + d))); };
    play.addEventListener('click', toggle);
    scrub.addEventListener('input', () => { for (const v of videos) v.pause(); setPlaying(false); seek(Number(scrub.value)); });
    for (const v of videos) v.addEventListener('loadedmetadata', () => show(lead().currentTime));
    cmp.toggle = toggle; cmp.step = step;

    const notes = h('div', 'cmp-notes');
    if (diff) {
      const older = diff.from < diff.to;
      notes.append(h('h3', 'side-h', {}, older ? `What was asked between v${diff.from} and v${diff.to}` : 'What changed'));
      for (const v of diff.between) {
        const p = h('div', 'cmp-req');
        p.append(h('span', 'vs-num', {}, `v${v.version}`), h('span', 'vs-title', {}, v.title));
        for (const n of v.notes) p.append(h('blockquote', 'vs-note', {}, n));
        notes.append(p);
      }
      notes.append(h('h3', 'side-h', {}, count(diff.changes) ? `${plural(count(diff.changes), 'file')} differ` : 'The files are the same'));
      if (count(diff.changes)) notes.append(changeList(diff.changes, 40));
    }
    dialog.append(headEl, stageEl, bar, notes);
    overlay.replaceChildren(dialog);
    (videos.length ? play : x).focus({ preventScroll: true });
  }

  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeCompare(); });
  /** Keys while the compare view is open: true when the key was its own. */
  function compareKey(e) {
    if (!cmp) return false;
    if (e.key === 'Escape') { e.preventDefault(); closeCompare(); return true; }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return true;
    if (e.key === ' ' || e.key === 'k' || e.key === 'K') { if (e.target.tagName === 'BUTTON' && e.key === ' ') return true; e.preventDefault(); cmp.toggle?.(); return true; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ',' || e.key === '.') { e.preventDefault(); cmp.step?.((e.key === 'ArrowRight' || e.key === '.' ? 1 : -1) * (e.shiftKey ? 1 : 1 / 30)); return true; }
    return true;   // the studio's own keys wait while the compare view is open
  }

  // ---- the panel -------------------------------------------------------------------------------
  function open() {
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    render();
    refresh();
    closeBtn.focus({ preventScroll: true });
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    watching = null; confirming = null;
    button.setAttribute('aria-expanded', 'false');
    for (const v of panel.querySelectorAll('video')) v.pause();
  }
  const toggle = () => { if (panel.hidden) open(); else { close(); button.focus({ preventScroll: true }); } };

  button.addEventListener('click', toggle);
  closeBtn.addEventListener('click', () => { close(); button.focus({ preventScroll: true }); });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); button.focus({ preventScroll: true }); } });

  return {
    open, close, toggle, refresh, compareKey, openCompare,
    /** The server saved or restored a version (here or elsewhere), or a file changed: the open panel follows. */
    onEvent: () => { if (panel.hidden) return; clearTimeout(soon); soon = setTimeout(refresh, 250); },   // one read for a burst of file events: the server hashes the piece to answer
    /** The open comments changed: the save form's list follows. */
    onComments: () => { if (!panel.hidden && data) render(); },
    get isOpen() { return !panel.hidden; },
    get comparing() { return Boolean(cmp); },
  };
}
