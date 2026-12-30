// text/work-out: a sum done in front of the viewer. Each step stands with an empty box where its answer will be; the answer
// lands in the box, then flies down to its place in the next step, so nobody has to ask where a figure came from.
import { clamp01, clock, inOut, list, out3, sounds } from '../../../runtime/kit/figure.js';

const OPS = /^[×x*+\-−–÷/=≈<>→]$/;
/** The steps written `24 clients × 3 hours = 72 hours | 72 hours × 40 € = 2 880 €`: each a row of terms and signs. */
export const stepsOf = (text) => list(text).slice(0, 5).map((r) => { const out = []; for (const w of r.split(/\s+/)) { if (OPS.test(w)) out.push({ op: true, text: w === 'x' || w === '*' ? '×' : w === '-' ? '−' : w }); else if (out.length && !out.at(-1).op) out.at(-1).text += ` ${w}`; else out.push({ op: false, text: w }); } const e = out.findLastIndex((t) => t.op && /[=≈]/.test(t.text)); return out.map((t, i) => ({ ...t, answer: e >= 0 && i === e + 1 })); });
/** Which term of step i is the answer of the step before; -1 when none is. */
export const carriedIn = (steps, i) => { const a = i > 0 ? steps[i - 1].find((t) => t.answer)?.text : null; return a ? steps[i].findIndex((t) => !t.op && !t.answer && t.text === a) : -1; };

export default {
  name: 'work-out',
  group: 'text',
  // heard: each term as it lands, the answer as a low thump
  contactsOf: (prm, { d }) => { const s = stepsOf(prm?.steps), n = s.length; return n ? sounds(d, s.flatMap((r, i) => { const m = r.filter((t) => !t.op && !t.answer).length; return [...Array.from({ length: m }, (_, k) => [(i + 0.04 + (0.34 * (k + 1)) / m) / n, 'tick', -4]), ...(r.some((t) => t.answer) ? [[(i + 0.68) / n, 'pop']] : [])]; })) : []; },
  dur: 5,
  params: { steps: { type: 'string', default: '', meaning: 'the sum, step by step: `24 clients × 3 hours = 72 hours | 72 hours × 40 € = 2 880 €`; a space on both sides of every sign, up to five steps' } },
  at(el, p, ctx) {
    const steps = stepsOf(ctx.params?.steps), doc = el.ownerDocument, W = el.clientWidth, H = el.clientHeight; if (!W || !steps.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), n = steps.length, root = doc.createElement('div'); root.className = 'mm-workout'; el.replaceChildren(root);
    const rows = steps.map((s) => { const r = doc.createElement('div'); r.className = 'mm-workout__row'; let tail = null; const cells = s.map((t, j) => { const c = doc.createElement('span'), v = doc.createElement('span'); c.className = `mm-workout__${t.op ? 'op' : t.answer ? 'answer' : 'term'}`; v.className = 'mm-workout__v'; v.textContent = t.text; c.append(v);
      // the sign and its answer never part when the row breaks
      if (s[j + 1]?.answer) { tail = doc.createElement('span'); tail.className = 'mm-workout__tail'; r.append(tail); }
      (tail ?? r).append(c); return c; }); root.append(r); return { r, cells }; });
    // as large as the slot allows, up to a headline's size
    const em = parseFloat(doc.defaultView.getComputedStyle(root).fontSize) || 40; let k = 1; for (; k > 0.45 && (root.scrollHeight > H + 1 || (k > 0.62 && rows.some(({ r }) => [...r.children].some((c) => !c.classList.contains('mm-workout__tail') && Math.abs(c.offsetTop - r.firstChild.offsetTop) > 2))) || rows.some(({ cells }) => cells.some((c) => c.offsetWidth > W))); k -= 0.05) root.style.fontSize = `${(em * (k - 0.05)).toFixed(2)}px`;
    if (q >= 1) return;
    const spot = (c) => { let x = 0, y = 0; for (let e = c; e && e !== root; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x + c.offsetWidth / 2, y + c.offsetHeight / 2]; };
    steps.forEach((s, i) => {
      const t = q * n - i, { r, cells } = rows[i]; if (t <= 0) { r.style.visibility = 'hidden'; return; }
      const from = carriedIn(steps, i), order = s.map((x, j) => j).filter((j) => !s[j].answer), prev = i > 0 ? rows[i - 1].cells[steps[i - 1].findIndex((x) => x.answer)] : null;
      order.forEach((j, o) => {
        const c = cells[j], a = clamp01((t - 0.04 - (0.3 * (j === from ? 0 : o)) / order.length) / (j === from ? 0.3 : 0.12)); if (a >= 1) return;
        if (j === from && prev) { const e = inOut(a), [x0, y0] = spot(prev), [x1, y1] = spot(c), arc = Math.sin(Math.PI * e) * Math.min(W * 0.12, Math.abs(y1 - y0) * 0.6); c.style.transform = `translate(${((x0 - x1) * (1 - e) + arc).toFixed(2)}px, ${((y0 - y1) * (1 - e)).toFixed(2)}px)`; c.style.zIndex = '2'; } else { c.style.opacity = out3(a).toFixed(3); c.style.transform = `translateY(${((1 - out3(a)) * 0.3).toFixed(3)}em)`; }
      });
      const at = s.findIndex((x) => x.answer); if (at < 0) return;
      const c = cells[at], seen = clamp01((t - 0.3) / 0.1), land = clamp01((t - 0.62) / 0.12); if (land >= 1) return;
      c.classList.add('is-open'); c.style.opacity = seen.toFixed(3); c.dataset.ask = land > 0 ? '' : '?';
      const v = c.firstChild; if (land <= 0) v.style.visibility = 'hidden'; else { const z = land < 0.6 ? 0.8 + 0.3 * out3(land / 0.6) : 1.1 - 0.1 * out3((land - 0.6) / 0.4); v.style.transform = `scale(${z.toFixed(4)})`; }
    });
  },
};
