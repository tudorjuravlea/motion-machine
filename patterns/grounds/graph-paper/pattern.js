// grounds/graph-paper: the drifting drafting grid (runtime/kit/ground.js), offered to one scene.
import { roomFor } from '../../../runtime/kit/atmosphere.js';
import { drawGround } from '../../../runtime/kit/ground.js';

const GROUND = {
  name: 'graph-paper',
  group: 'grounds',
  params: {
    role: { type: 'string', default: 'line', meaning: 'the palette role it is drawn in' },
    spacing: { type: 'number', default: 0.02, meaning: 'between two fine lines, share of the frame width (0.005 to 0.1)' },
    strength: { type: 'number', default: 0.8, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    drift: { type: 'number', default: 0.012, meaning: 'how far it wanders, share of the frame width (0 to 0.1)' },
    cycle: { type: 'number', default: 8, meaning: 'seconds out and back (1 to 60)' },
    scan: { type: 'boolean', default: false, meaning: 'a soft band sweeps down it once a cycle' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    drawGround(el, { kind: 'graph-paper', grid: { role: v('role'), spacing: v('spacing'), strength: v('strength') * roomFor(el, v('role')), drift: v('drift'), cycle: v('cycle'), ...(v('scan') ? { scan: {} } : {}) } }, ctx);
  },
};
export default GROUND;
