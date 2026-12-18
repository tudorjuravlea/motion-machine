// Comments on the film at an instant. The Comment button (C) pauses the piece and opens a composer
// over the stage: type the comment, and draw on the frame to point at something. A comment keeps the
// instant, the format, the words and the strokes, as fractions of the frame (POST /api/comments), so
// `mm version comments --frames` can hand an agent the frame with the drawing on it. The side panel
// lists the open comments; a row goes to its instant and shows its drawing there. A comment is closed
// by the version that answers it (ticked in the Versions panel's save form) or by hand (Done).
import { closeComment, getComments, postComment } from './api.js';
import { h } from './dom.js';
import { clock } from './transport.js';

const NS = 'http://www.w3.org/2000/svg';
const MIN_STEP = 0.003;   // of the frame: a pointer move shorter than this adds no point

export function createComments({ stageRoot, section, button, getRect, getTime, getFormat, pause, onGo, toast, onChange = () => {} }) {
  let comments = [];
  let composing = null;     // { t, format, strokes } while the composer is open
  let shown = null;         // the comment whose drawing is on the stage
  let drawing = null;       // the stroke under the pointer

  const layer = h('div', 'cm-layer', { hidden: true });
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1 1');
  svg.setAttribute('preserveAspectRatio', 'none');
  layer.append(svg);
  const box = h('form', 'cm-box', { hidden: true, 'aria-label': 'New comment' });
  const label = h('label', 'ex-label', { for: 'cm-text' });
  const text = h('textarea', 'vs-input', { id: 'cm-text', rows: 2, maxlength: 2000, placeholder: 'What should change here? Draw on the frame to point at it.' });
  const clear = h('button', 'btn btn-small', { type: 'button' }, 'Clear drawing');
  const cancelBtn = h('button', 'btn btn-small', { type: 'button' }, 'Cancel');
  const saveBtn = h('button', 'btn btn-small btn-primary', { type: 'submit', 'data-comment-save': true }, 'Save comment');
  const acts = h('div', 'cm-actions'); acts.append(clear, cancelBtn, saveBtn);
  box.append(label, text, acts);
  const listWrap = h('div', 'cm-wrap');
  const head = h('h2', 'side-h', { id: 'comments-h' }, 'Comments ');
  const headNote = h('span', 'side-h-note');
  head.append(headNote);
  stageRoot.append(layer);
  section.append(head, box, listWrap);   // the composer sits beside the stage, so the whole frame stays free to draw on

  function place() {
    const r = getRect();
    Object.assign(layer.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  }
  new ResizeObserver(place).observe(stageRoot);

  function paint(strokes) {
    svg.replaceChildren();
    for (const s of strokes) {
      // a white edge under the mark, so it reads on any picture
      for (const cls of ['cm-edge', 'cm-mark']) {
        const el = document.createElementNS(NS, s.length === 1 ? 'line' : 'polyline');
        if (s.length === 1) { for (const [k, v] of [['x1', s[0][0]], ['y1', s[0][1]], ['x2', s[0][0]], ['y2', s[0][1]]]) el.setAttribute(k, v); }
        else el.setAttribute('points', s.map(([x, y]) => `${x},${y}`).join(' '));
        el.setAttribute('class', cls);
        el.setAttribute('vector-effect', 'non-scaling-stroke');
        svg.append(el);
      }
    }
  }

  const sync = () => {
    if (!composing) return;
    label.textContent = `Comment at ${clock(composing.t)} · ${composing.format}`;
    clear.disabled = !composing.strokes.length;
    saveBtn.disabled = !text.value.trim();
  };

  function start() {
    if (composing) { text.focus({ preventScroll: true }); return; }
    pause();
    hide();
    composing = { t: getTime(), format: getFormat(), strokes: [] };
    place();
    paint([]);
    layer.hidden = false; layer.dataset.mode = 'draw';
    box.hidden = false;
    text.value = '';
    sync();
    text.focus({ preventScroll: true });
    button.setAttribute('aria-pressed', 'true');
  }
  function cancel() {
    if (!composing) return;
    composing = null; drawing = null;
    layer.hidden = true; box.hidden = true;
    button.setAttribute('aria-pressed', 'false');
    button.focus({ preventScroll: true });
  }

  const unit = (n) => Math.round(Math.min(1, Math.max(0, n)) * 1e4) / 1e4;
  const pointOf = (e) => { const r = layer.getBoundingClientRect(); return [unit((e.clientX - r.left) / r.width), unit((e.clientY - r.top) / r.height)]; };
  layer.addEventListener('pointerdown', (e) => {
    if (!composing || e.button !== 0) return;
    e.preventDefault();
    if (composing.strokes.length >= 60) { toast('A drawing is at most 60 strokes: clear it to start over.'); return; }
    layer.setPointerCapture(e.pointerId);
    drawing = [pointOf(e)];
    composing.strokes.push(drawing);
    paint(composing.strokes); sync();
  });
  layer.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pointOf(e), q = drawing[drawing.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < MIN_STEP || drawing.length >= 2000) return;
    drawing.push(p);
    paint(composing.strokes);
  });
  const lift = () => { drawing = null; };
  layer.addEventListener('pointerup', lift);
  layer.addEventListener('pointercancel', lift);

  text.addEventListener('input', sync);
  clear.addEventListener('click', () => { composing.strokes = []; paint([]); sync(); text.focus({ preventScroll: true }); });
  cancelBtn.addEventListener('click', cancel);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); box.requestSubmit(); }
  });
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!composing || !text.value.trim()) return;
    saveBtn.disabled = true;
    let r;
    try { r = await postComment({ t: composing.t, format: composing.format, text: text.value, strokes: composing.strokes }); } catch { toast('Not saved: the studio server is not answering.', 'error'); sync(); return; }
    if (r.status !== 200) { toast(`Not saved: ${r.body?.reason ?? `status ${r.status}`}`, 'error'); sync(); return; }
    toast(`Comment ${r.body.id} saved at ${clock(r.body.t)}.`);
    cancel();
    await refresh();
  });

  /** A drawing belongs to the frame it was made on: when the frame changes under it, it is cleared, and said. */
  function dropDrawing(why) {
    if (!composing.strokes.length) return;
    composing.strokes = []; drawing = null;
    paint([]);
    toast(`The drawing was cleared: ${why}. Draw again on this frame.`);
  }

  /** Shows a comment's drawing on the stage, at its instant. */
  function show(c) {
    if (composing) return;
    shown = c;
    place();
    paint(c.strokes);
    layer.hidden = !c.strokes.length; layer.dataset.mode = 'view';
    render();
  }
  function hide() {
    if (!shown) return;
    shown = null;
    if (!composing) layer.hidden = true;
    render();
  }

  async function refresh() {
    let r;
    try { r = await getComments(); } catch { return; }
    if (r.status !== 200) return;
    comments = r.body.comments;
    if (shown && !comments.some((c) => c.id === shown.id && !c.closed_at)) hide();
    render();
    onChange(comments);
  }

  function row(c) {
    const li = h('li', 'cm-row', { 'data-comment': c.id, 'aria-current': shown?.id === c.id ? 'true' : null });
    const at = h('button', 'cm-at', { type: 'button', title: 'Go to this instant and show the drawing' }, `${clock(c.t)}${c.format ? ` · ${c.format}` : ''}`);
    at.addEventListener('click', async () => { await onGo(c); show(c); });
    const top = h('div', 'cm-top');
    top.append(h('span', 'vs-num', {}, c.id), at);
    li.append(top, h('p', 'cm-text', {}, c.text));
    if (c.closed_at) li.append(h('p', 'vs-meta', {}, c.closed_by ? `Answered by v${c.closed_by}.` : 'Closed by hand.'));
    else {
      const done = h('button', 'btn btn-small', { type: 'button', title: 'Close this comment by hand. To close it with the version that answers it, tick it when you save a version.' }, 'Done');
      done.addEventListener('click', async () => {
        try { const r = await closeComment(c.id); if (r.status !== 200) toast(`Not closed: ${r.body?.reason ?? `status ${r.status}`}`, 'error'); } catch { toast('Not closed: the studio server is not answering.', 'error'); }
        await refresh();
      });
      li.append(done);
    }
    return li;
  }

  function render() {
    const open = comments.filter((c) => !c.closed_at), closed = comments.filter((c) => c.closed_at);
    headNote.textContent = open.length ? `${open.length} open` : 'on the film, at an instant';
    const parts = [];
    if (!comments.length) parts.push(h('p', 'empty', {}, 'Pause where something should change and press Comment (C). You can draw on the frame.'));
    if (open.length) { const ol = h('ol', 'cm-list'); ol.append(...open.map(row)); parts.push(ol); }
    if (closed.length) {
      const d = h('details', 'cm-closed');
      const ol = h('ol', 'cm-list'); ol.append(...closed.slice().reverse().map(row));
      d.append(h('summary', null, {}, `${closed.length} closed`), ol);
      parts.push(d);
    }
    listWrap.replaceChildren(...parts);
  }

  button.addEventListener('click', () => (composing ? cancel() : start()));
  render();

  return {
    start, cancel, refresh, show, hide,
    /** The playhead moved: a shown drawing belongs to its instant only; a comment being written follows the playhead, and loses a drawing made on another frame. */
    onTime(t) {
      if (shown && Math.abs(t - shown.t) > 0.02) hide();
      if (composing && Math.abs(t - composing.t) > 1e-6) { dropDrawing('the playhead moved'); composing.t = t; sync(); }
    },
    onFormat() { if (composing) { dropDrawing('the format changed'); composing.format = getFormat(); sync(); } place(); },
    get composing() { return Boolean(composing); },
    get open() { return comments.filter((c) => !c.closed_at); },
  };
}
