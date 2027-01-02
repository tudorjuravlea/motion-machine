// The film the examples of examples/library/ are put into by their tests.
import { join } from 'node:path';
import { ROOT } from '../../../scripts/lib/browser.mjs';
import { EXAMPLES, listSaved } from '../../../scripts/lib/library-saved.mjs';
import { storyErrors } from '../../../scripts/lib/story-edit.mjs';
import { layoutSlotsOf } from '../../../scripts/lib/library.mjs';

const base = join(ROOT, 'patterns');
export const { entries, unusable } = listSaved({ base, dir: EXAMPLES });
const FORMATS = ['9x16', '1x1', '4x5', '16x9'];
export const film = () => JSON.stringify({ id: 'examples', kind: 'film', formats: FORMATS, title: 'Examples', language: 'en', facts: [], audio: { track: null, bpm: null, beats: null },
  scenes: [{ id: 'cta', layout: 'layouts/endcard', duration: 4, position: 'outro', move: null, beats: [{ at: 0, slot: 'headline', fx: 'style:headline', text: 'The end' }], say: 'The end.' }], cta: { text: 'The end', url: 'example.com' } }, null, 2);
export const ctx = { validate: storyErrors, layoutSlots: layoutSlotsOf(base) };
export const picturesOf = (e) => Object.fromEntries(e.places.map((p) => [p, 'assets/mark.svg']));
