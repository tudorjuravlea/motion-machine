// W-ARC (SPEC §3b, §7; provisional): a film whose scenes name their story beat (`beat`: hook, stake, turn, proof, payoff, action) is read against
// the story map for its length (scripts/lib/story-map.mjs, `mm story map`). A working model, not measured data, so it only warns. One finding per kind:
//   order    a beat comes after a later one (a repeated beat, or a missing one in the middle, is fine);
//   hook     some scene is the hook and the first scene is not;
//   payoff   the payoff starts after 85 % of the film;
//   late     the hook runs on: it ends later than the map's hook window by more than half that window;
//   action   the call to action is on screen (a scene's text carries `cta.text` or `cta.url`), and the last scene is not the action.
// A piece whose scenes name no beat, a deck and a loop are SKIP. Evidence: `reason` (the first, with a count of the rest), `all` (each with `kind`,
// `scene`, `instant`, `selector`, and `map`: what the map suggests).
import { rule } from '../lib/rule.mjs';
import { BEATS, storyMap } from '../lib/story-map.mjs';

export const scope = 'piece';
/** The payoff may start no later than this share of the film. */
export const PAYOFF_LATEST = 0.85;
/** The hook may run past its window by this share of the window. */
export const HOOK_OVER = 0.5;

const r3 = (x) => Math.round(x * 1000) / 1000;
const sec = (x) => `${r3(x)} s`;

export default async function (ctx) {
  const { story, schedule } = ctx;
  if (schedule.kind === 'deck') return rule('W-ARC', 'SKIP', { reason: 'a deck has presses, not seconds: the story map is for a film' });
  if (story.kind === 'loop') return rule('W-ARC', 'SKIP', { reason: 'a loop has no beginning and end for the story map to read' });
  const scenes = story.scenes, sched = schedule.scenes;
  if (!scenes.some((s) => s.beat)) return rule('W-ARC', 'SKIP', { reason: 'no scene names its story beat (`beat`: hook, stake, turn, proof, payoff, action); mm story map prints where each usually sits' });

  const total = schedule.duration, map = storyMap(total);
  const win = (b) => map.beats.find((w) => w.beat === b);
  const suggest = (b) => { const w = win(b); return w ? `the map for ${sec(total)} puts the ${b} at ${w.from} to ${w.to} s` : `the map for ${sec(total)} has no ${b} window`; };
  const found = [];
  const add = (kind, i, instant, reason, map_) => found.push({ kind, scene: scenes[i].id, instant: r3(instant), selector: `[data-scene="${scenes[i].id}"]`, reason, map: map_ });
  const at = (i) => `scene ${scenes[i].id} (${scenes[i].beat})`;

  let top = -1, topScene = -1;
  scenes.forEach((s, i) => {
    if (!s.beat) return;
    const k = BEATS.indexOf(s.beat);
    if (k < top && !found.some((f) => f.kind === 'order')) add('order', i, sched[i].start, `${at(i)} comes after ${scenes[topScene].beat} (scene ${scenes[topScene].id}); the beats go ${BEATS.join(', ')}`, BEATS.join(', '));
    if (k > top) { top = k; topScene = i; }
  });

  const hooks = scenes.map((s, i) => (s.beat === 'hook' ? i : -1)).filter((i) => i >= 0);
  if (hooks.length && scenes[0].beat !== 'hook') add('hook', 0, 0, `the first scene (${scenes[0].id}) is not the hook; scene ${scenes[hooks[0]].id} is, at ${sec(sched[hooks[0]].start)}; ${suggest('hook')}`, suggest('hook'));

  const pay = scenes.findIndex((s) => s.beat === 'payoff');
  if (pay >= 0 && sched[pay].start > PAYOFF_LATEST * total + 1e-9) add('payoff', pay, sched[pay].start, `${at(pay)} starts at ${sec(sched[pay].start)}, after ${PAYOFF_LATEST * 100} % of the film (${sec(PAYOFF_LATEST * total)}); ${suggest('payoff')}`, suggest('payoff'));

  const hw = win('hook');
  if (hooks.length && hw) {
    const last = hooks.at(-1), end = sched[last].end, limit = hw.to + HOOK_OVER * (hw.to - hw.from);
    if (end > limit + 1e-9) add('late', last, end, `the hook runs to ${sec(end)} (${at(last)}), more than ${HOOK_OVER * 100} % past its window; ${suggest('hook')}`, suggest('hook'));
  }

  const cta = story.cta, shown = [cta?.text, cta?.url].filter(Boolean).map((t) => t.trim());
  const last = scenes.length - 1;
  if (shown.length && scenes.some((s) => s.beats.some((b) => b.text && shown.some((t) => b.text.includes(t)))) && scenes[last].beat !== 'action') {
    add('action', last, sched[last].start, `the call to action is on screen, and the last scene (${scenes[last].id}) is ${scenes[last].beat ? `the ${scenes[last].beat}` : 'not the action'}; ${suggest('action')}`, suggest('action'));
  }

  if (!found.length) return rule('W-ARC', 'PASS', { length: total, named: scenes.filter((s) => s.beat).length });
  const head = found[0];
  return rule('W-ARC', 'WARN', { reason: found.length > 1 ? `${head.reason} (+${found.length - 1} more)` : head.reason, selector: head.selector, instant: head.instant, all: found });
}
