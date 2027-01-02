// grounds/dots: the dot grid (runtime/kit/ground.js), offered to one scene.
import { roomFor } from '../../../runtime/kit/atmosphere.js';
import { drawGround } from '../../../runtime/kit/ground.js';

const GROUND = {
  name: 'dots',
  group: 'grounds',
  params: {
    role: { type: 'string', default: 'line', meaning: 'the palette role it is drawn in' },
    spacing: { type: 'number', default: 0.025, meaning: 'between two dots, share of the frame width (0.005 to 0.1)' },
    size: { type: 'number', default: 0.12, meaning: 'a dot\'s width, share of the spacing (0.02 to 0.5)' },
    strength: { type: 'number', default: 0.8, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    drawGround(el, { kind: 'dots', dots: { role: v('role'), spacing: v('spacing'), size: v('size'), strength: v('strength') * roomFor(el, v('role')) } }, ctx);
  },
};
export default GROUND;
