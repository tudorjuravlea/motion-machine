// grounds/bloom: the light that rises from the bottom edge (runtime/kit/ground.js), offered to one scene.
import { roomFor } from '../../../runtime/kit/atmosphere.js';
import { drawGround } from '../../../runtime/kit/ground.js';

const GROUND = {
  name: 'bloom',
  group: 'grounds',
  params: {
    role: { type: 'string', default: 'accent', meaning: 'the palette role it is drawn in' },
    width: { type: 'number', default: 1.2, meaning: 'how wide the light is, share of the frame width (0.2 to 3)' },
    height: { type: 'number', default: 0.75, meaning: 'how high it reaches, share of the frame height (0.1 to 3)' },
    strength: { type: 'number', default: 0.8, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    dots: { type: 'boolean', default: false, meaning: 'a faint dot grid over it' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    drawGround(el, { kind: 'bloom', bloom: { role: v('role'), width: v('width'), height: v('height'), strength: v('strength') * roomFor(el, v('role')) }, ...(v('dots') ? { dots: {} } : {}) }, ctx);
  },
};
export default GROUND;
