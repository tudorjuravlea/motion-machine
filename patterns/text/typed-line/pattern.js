// text/typed-line: a line typed by a person at a keyboard, in a block cursor's company. The pace is uneven and seeded by the
// line itself: most keys quick, a gap after a word, now and then a hesitation, and the first keys down from the first frame. The whole
// typing takes the beat's duration, so the film says how long it lasts and the seed only decides where the time goes. The
// block cursor stands at the typing position; once the line is done it waits there (blinking) until the next line of the
// layout arrives, and on the last line it stays, solid. A pure function of the film's clock: any seek order draws the same frame.
import { graphemesOf } from '../../../runtime/kit/split.js';
import { randomAt } from '../../../runtime/kit/maths.js';
import { heard, keysOn } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

const params = {
  cursor: { type: 'enum(block|none)', default: 'block', meaning: 'block: a block cursor at the typing position, waiting there after the line is typed; none: no cursor' },
  pace: { type: 'enum(even|human)', default: 'human', meaning: 'human: uneven, seeded by the line (a gap after a word, a hesitation now and then); even: every key the same' },
  end: { type: 'enum(solid|blink)', default: 'solid', meaning: 'the cursor on the last line of the layout once it is typed: solid, or blinking until the scene ends' },
  kind: { type: 'enum(command|output|ok|error)', default: 'command', meaning: 'command: typed key by key over dur; output, ok, error: the answer, shown whole' },
  blink: { type: 'number', default: 1, meaning: 'seconds a waiting cursor takes for one on-off, 0.6 to 2; 0 keeps it solid' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/**
 * What typing each key costs, in relative time: [the first key's wait before it, ...]. Seeded by the line and the key's place, so the
 * same line is typed the same way every time. `even` costs every key the same.
 */
export function costs(chars, pace = 'human', seed = chars.join('')) {
  return chars.map((c, i) => {
    if (pace === 'even') return 1;
    const r = randomAt(seed, i);
    let cost = 0.55 + 0.95 * r * r;
    if (i > 0 && /\s/.test(chars[i - 1])) cost += 0.9;       // a gap after a word
    if (i > 0 && /[-/._=:]/.test(chars[i - 1])) cost += 0.35;  // a pause at a mark
    if (randomAt(`${seed}:slip`, i) > 0.94) cost += 2.2;     // a hesitation
    return cost;
  });
}

/** How many keys have been typed at q (0 to 1) of the way through the typing: each key lands when its cost has been paid. */
export function typedAt(cost, q) {
  const total = cost.reduce((a, b) => a + b, 0);
  let paid = 0, n = 0;
  for (const c of cost) {
    paid += c;
    if (paid <= q * total + 1e-9) n++; else break;
  }
  return n;
}

/** The time of the next arrival in the layout after this slot, in seconds from the scene's start; null when there is none. */
function nextAt(el) {
  for (let n = el.nextElementSibling; n; n = n.nextElementSibling) {
    if (n.dataset?.at != null && n.dataset.at !== '' && !n.hasAttribute('data-empty')) return Number(n.dataset.at);
  }
  return null;
}

/** Whether the cursor is drawn: always while typing; after, only while it waits for the next line (on for the first half of each blink), solid on the last line. */
export function cursorOn(el, prm, ctx, lin) {
  if (prm.cursor === 'none' || prm.kind !== 'command') return false;   // an answer has no cursor
  if (lin < 1) return true;
  if (!ctx.span || ctx.t == null) return false;
  const next = nextAt(el);
  if (next == null && !(prm.end === 'blink' && Number(prm.blink) > 0)) return true;
  if (next == null && ctx.t >= ctx.span[1] - 1e-6) return true;
  if (next != null && ctx.t - ctx.span[0] >= next - 1e-6) return false;
  const blink = Number(prm.blink);
  if (!(blink > 0)) return true;
  return Math.floor((ctx.u - ctx.d) / (Math.min(2, Math.max(0.6, blink)) / 2) + 1e-9) % 2 === 0;
}

export default {
  name: 'typed-line',
  group: 'text',
  dur: 'hold',
  params,
  // with a key cue a command is heard key by key, each where the line shows it; any other cue sounds once
  contactsOf(prm, { text = '', d = 0, cue } = {}) {
    const chars = graphemesOf(String(text ?? '').replace(/\s+/g, ' ').trim()), cost = costs(chars, prm.pace ?? DEFAULTS.pace, chars.join('')), total = cost.reduce((a, b) => a + b, 0);
    let paid = 0;
    return (prm.kind ?? DEFAULTS.kind) !== 'command' || !(d > 0) || !/^key/.test(cue ?? '') ? [] : heard(keysOn(cost.map((c, i) => ({ t: ((paid += c) / total) * d, ...(chars[i] === ' ' ? { variant: 'space' } : {}) })), cue));
  },
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const chars = graphemesOf(text);
    const lin = prm.kind !== 'command' ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const shown = lin >= 1 ? chars.length : Math.max(typedAt(costs(chars, prm.pace, text), lin), Math.min(2, chars.length));   // the first keys are down from the first frame
    const doc = el.ownerDocument;
    const typed = doc.createElement('span');
    typed.className = 'mm-typed__t';
    typed.textContent = chars.slice(0, shown).join('');
    const rest = doc.createElement('span');
    rest.className = 'mm-typed__rest';
    rest.textContent = chars.slice(shown).join('');
    const mark = el.querySelector?.('.mm-mark');   // the tick or cross the layout drew at the end of an answer stays
    el.textContent = '';
    el.append(typed);
    // the cursor: at the typing position while typing; after, waiting until the next line arrives (blinking), or solid on the last line
    if (cursorOn(el, prm, ctx, lin)) {
      const cur = doc.createElement('span');
      cur.className = 'mm-typed__cursor';
      el.append(cur);
    }
    el.append(rest);
    if (mark) el.append(mark);
  },
};
