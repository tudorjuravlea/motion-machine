// Review: a panel under the Review button, the scored review of the piece for the current format.
// Top to bottom: the score as a large number beside the verdict; the six areas, each with a thin bar, its
// points and its worst line (an area nothing was scored in is muted: "not checked"); "Fix first", a numbered
// list of buttons, each of which closes the panel and seeks the film to its instant as a gate row does;
// "Already good"; "Not checked" with why and how. "Run the gate" runs the full gate for this format and reads
// the score again; "Refresh" reads it again. The score is read from GET /api/score (scripts/lib/score.mjs) each
// time the panel opens and when the format changes: out/check.json and out/export-qa.json as they are then.
import { getScore } from './api.js';
import { h } from './dom.js';
import { clock } from './transport.js';

const VERDICT = { ready: 'Ready to post', 'fix-first': 'Post after the fixes below', 'not-ready': 'Not ready', 'not-checked': 'Not checked yet' };
const level = (p) => (p == null ? 'none' : p >= 90 ? 'pass' : p >= 70 ? 'warn' : 'fail');

export function createReview({ panel, button, onGo, getFormat, runGate = async () => {}, onOpen = () => {} }) {
  let data = null, seq = 0, running = false;

  const head = h('div', 'ex-head');
  const closeBtn = h('button', 'icon-btn', { type: 'button', 'aria-label': 'Close (Esc)', title: 'Close (Esc)' }, '×');
  head.append(h('h2', 'ex-title', { id: 'review-h' }, 'Review'), closeBtn);
  const body = h('div', 'ex-body');
  const gateBtn = h('button', 'btn', { type: 'button', 'data-review-gate': true, title: 'Run the full gate (mm check) for this format, then read the score again' }, 'Run the gate');
  const refreshBtn = h('button', 'btn', { type: 'button', 'data-review-refresh': true, title: 'Read the score again from the reports on disk' }, 'Refresh');
  const actions = h('div', 'ex-actions');
  actions.append(gateBtn, refreshBtn);
  panel.replaceChildren(head, body, actions);

  async function refresh() {
    const mine = ++seq, format = getFormat();
    let r;
    try { r = await getScore(format); } catch { r = null; }
    if (mine !== seq) return;   // a newer read (another format, or Refresh) is the one that counts
    if (r?.status === 200) data = r.body;
    else if (!data) { body.replaceChildren(h('p', 'muted', { role: 'status' }, 'The score could not be read: the studio server is not answering.')); return; }
    render();
  }

  function area(a) {
    const scored = a.of > 0, lv = level(a.percent), li = h('li', `rv-area${scored ? '' : ' is-muted'}`, { 'data-area': a.id });
    const bar = h('span', `rv-bar rv-${lv}`, { role: 'img', 'aria-label': scored ? `${a.title}: ${a.got} of ${a.of} points` : `${a.title}: not checked` });
    bar.append(h('span', 'rv-fill', { style: `width: ${scored ? a.percent : 0}%` }));
    li.append(h('span', 'rv-title', {}, a.title), bar, h('span', 'rv-pts', {}, scored ? `${a.got} of ${a.of}` : 'not checked'), h('span', 'rv-line', {}, scored ? a.line : ''));
    return li;
  }

  function fix(f, i) {
    const b = h('button', 'rv-fix', { type: 'button', 'data-rule': f.id });
    b.append(h('span', 'rv-n', { 'aria-hidden': 'true' }, `${i + 1}.`), h('span', `dot ${f.status.toLowerCase()}`, { 'aria-hidden': 'true' }), h('span', 'rv-at', {}, f.at != null ? clock(f.at) : ''));
    const text = h('span', 'rv-what');
    text.append(h('span', 'rv-why', {}, f.what));
    if (f.fix) text.append(h('span', 'rv-how', {}, f.fix));
    if (f.effort === 'command') text.append(h('span', 'rv-tag', {}, 'one command'));
    b.append(text);
    b.addEventListener('click', () => { close(); onGo({ instant: f.at, selector: f.selector ?? null, id: f.id }); });
    const li = h('li', 'rv-fix-item');
    li.append(b);
    return li;
  }

  function render() {
    const d = data, nodes = [];
    const sum = h('div', 'rv-summary');
    const verdict = h('div', 'rv-verdict-box');
    verdict.append(h('p', `rv-verdict rv-${d.verdict}`, {}, VERDICT[d.verdict]), h('p', 'rv-detail', {}, d.of ? `${d.got} of ${d.of} points, ${d.of / 2} checks, ${d.format}${d.stops.length ? `. Stops: ${d.stops.join(', ')}` : ''}` : `Nothing was scored for ${d.format}`));
    sum.append(h('div', `rv-score rv-${level(d.percent)}`, { 'aria-label': d.percent == null ? 'No score yet' : `Score ${d.percent} of 100` }, d.percent == null ? '-' : `${d.percent}%`), verdict);
    const areas = h('ul', 'rv-areas');
    areas.append(...d.areas.map(area));
    nodes.push(sum, areas);
    nodes.push(h('h3', 'rv-h', {}, 'Fix first'));
    if (d.fixes.length) { const ol = h('ol', 'rv-fixes'); ol.append(...d.fixes.map(fix)); nodes.push(ol); } else nodes.push(h('p', 'muted', {}, d.of ? 'Nothing to fix.' : 'Nothing to fix yet.'));
    if (d.good.length) { const ul = h('ul', 'rv-list'); ul.append(...d.good.map((g) => h('li', null, {}, g))); nodes.push(h('h3', 'rv-h', {}, 'Already good'), ul); }
    const item = (n) => { const li = h('li'); li.append(h('strong', 'rv-id', {}, n.id), ` ${n.why}${n.how ? `: ${n.how}` : ''}`); return li; };
    const open = d.notChecked.filter((n) => n.how), rest = d.notChecked.filter((n) => !n.how);   // the ones a person can act on; the rest did not apply to this piece
    const nc = h('ul', 'rv-list');
    nc.append(...open.map(item));
    nodes.push(h('h3', 'rv-h', {}, 'Not checked'), nc);
    if (rest.length) {
      const more = h('details', 'rv-more'), ul = h('ul', 'rv-list');
      ul.append(...rest.map(item));
      more.append(h('summary', null, {}, `${rest.length} other check${rest.length > 1 ? 's' : ''} did not run on this piece`), ul);
      nodes.push(more);
    }
    body.replaceChildren(...nodes);
  }

  async function gate() {
    if (running) return;
    running = true;
    gateBtn.disabled = true;
    gateBtn.textContent = 'Running the gate…';
    try { await runGate(); await refresh(); } finally { running = false; gateBtn.disabled = false; gateBtn.textContent = 'Run the gate'; }
  }

  function open() {
    onOpen();
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    if (!data) body.replaceChildren(h('p', 'muted', { role: 'status' }, 'Reading the score…'));
    refresh();
    closeBtn.focus({ preventScroll: true });
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }
  const closeToButton = () => { close(); button.focus({ preventScroll: true }); };

  button.addEventListener('click', () => { if (panel.hidden) open(); else closeToButton(); });
  closeBtn.addEventListener('click', closeToButton);
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeToButton(); } });
  refreshBtn.addEventListener('click', refresh);
  gateBtn.addEventListener('click', gate);

  return {
    open, close, refresh,
    /** The format changed: an open panel shows the new one's score; a closed one forgets the old. */
    onFormat: () => { data = null; if (!panel.hidden) { body.replaceChildren(h('p', 'muted', { role: 'status' }, 'Reading the score…')); refresh(); } },
    get isOpen() { return !panel.hidden; },
  };
}
