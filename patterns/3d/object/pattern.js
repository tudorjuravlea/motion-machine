// 3d/object: a thing of your own in real 3D: a .glb file, as a picture-to-3D tool or a modelling program
// gives it, read by runtime/kit/glb.js, stood on the floor of the stage the 3D devices share (its studio
// light, its one soft shadow) and turned. The object is scaled so that its height, or its width as it turns,
// fills the slot. The pose is a pure function of p and u; the file is read once per slot, before the
// frame is drawn. A deck rest faces the viewer.
import { THREE, clamp01, smoothstep01, stage, lightAll, reflect, turn, fitCanvas, mark, draw, LOOK_PARAMS, lookOf } from '../../../runtime/kit/device3d.js';
import { buildGlb, decodePictures, parseGlb, triangles } from '../../../runtime/kit/glb.js';

const cache = new WeakMap(), files = new Map();
const MANY = 400000;   // triangles: above this a frame takes seconds
const DEG = Math.PI / 180;

const read = (url) => {
  if (!files.has(url)) files.set(url, fetch(url).then(async (r) => { if (!r.ok) throw new Error(`there is no such file (${r.status})`); return parseGlb(await r.arrayBuffer()); }));
  return files.get(url);
};

function say(el, words) {
  const scene = el.closest('[data-scene]')?.getAttribute('data-scene'), slot = el.getAttribute('data-slot'), line = `3d/object: [data-scene="${scene}"] [data-slot="${slot}"]: ${words}`;
  const list = el.ownerDocument.defaultView?.mm?.warnings;
  if (list && !list.includes(line)) list.push(line);
}

// the file's object in a frame of its own: its foot on y = 0, its middle on the axis it turns about, one unit high or wide
function stand(c, glb, pictures) {
  const inner = buildGlb(THREE, glb, pictures);
  const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const across = Math.hypot(size.x, size.z) || 1, k = 1 / Math.max(size.y, across, 1e-6);
  inner.position.sub(new THREE.Vector3(mid.x, box.min.y, mid.z));
  const body = new THREE.Group();
  body.scale.setScalar(k); body.add(inner);
  c.body = new THREE.Group(); c.body.add(body);
  c.H = size.y * k; c.W = across * k;
  c.scene.add(c.body);
  lightAll(c, { body: c.body, focus: new THREE.Vector3(0, 0, 0), reach: 1.4, height: c.H + 0.3 });
  c.floor.position.y = -c.H / 2;
  c.floor.userData.cast = 0.22;
  c.glow.position.set(0, 0, -1.6); c.glow.scale.set(c.W + 1.3, c.H + 1.2, 1);
}

export default {
  name: 'object',
  group: '3d',
  dur: 'slow',
  fragment: true,
  ambient: true,
  params: {
    model: { type: 'string', default: '', meaning: 'the object: a .glb file under assets/' },
    move: { type: 'enum(hero|turntable|still|showcase)', default: 'hero', meaning: 'hero turns in to face the viewer and sways; turntable turns slowly the whole time; still holds a slight angle; showcase starts with the back to the viewer and turns to face it, then holds' },
    face: { type: 'number', default: 0, meaning: 'degrees to turn the object in its file so that its front is the front, -180 to 180' },
    tip: { type: 'number', default: 8, meaning: 'how far the camera looks down on it, in degrees, 0 to 40' },
    size: { type: 'number', default: 0.82, meaning: 'how much of the slot it fills, 0.3 to 1' },
    ...LOOK_PARAMS,
    glow: { ...LOOK_PARAMS.glow, default: 0 },
  },
  at(el, p, ctx) {
    const holder = el.querySelector(':scope > .object3d');
    if (!holder) return;
    const src = String(ctx.params?.model ?? '').trim();
    if (!src) { say(el, 'no model: name a .glb file under assets/ in `model`'); return; }
    const url = new URL(src, el.ownerDocument.baseURI).href, look = lookOf({ glow: 0, ...ctx.params });
    let c = cache.get(el);
    if (!c || c.url !== url || c.studio !== look.studio) {
      c = ctx.seeded(() => stage(el, look));
      c.url = url; c.canvas.className = 'object3d__canvas';
      cache.set(el, c);
    }
    if (c.canvas.parentElement !== holder) holder.prepend(c.canvas);
    const q = clamp01(p), u = Math.max(0, Number(ctx.u) || 0);
    holder.style.opacity = String(Math.round(clamp01(q / 0.4) * 1000) / 1000);
    ctx.afterSettle(async () => {
      if (c.refused) return;
      if (!c.body) {
        try {
          const glb = await read(url), n = triangles(glb);
          if (n > MANY) say(el, `${src} has ${n} triangles; above ${MANY} every frame takes seconds: ask for a lighter model`);
          const pictures = await decodePictures(glb, el.ownerDocument);
          ctx.seeded(() => stand(c, glb, pictures));   // Three.js names objects with Math.random: seeded here
        } catch (e) { c.refused = true; c.canvas.remove(); say(el, `${src}: ${e.message}`); return; }
      }
      fitCanvas(c, holder, { glow: 0, ...ctx.params });
      reflect(c, look.sweep * (1 - smoothstep01(q)));
      const ry = turn(ctx.params?.move ?? 'hero', q, u, ctx), tip = Math.min(40, Math.max(0, Number(ctx.params?.tip ?? 8))) * DEG;
      c.body.rotation.set(0, ry + Number(ctx.params?.face ?? 0) * DEG, 0);
      c.body.position.set(0, -c.H / 2, 0);
      // far enough for its height and for its widest turn, at the share of the slot that was asked for
      const tan = Math.tan((c.camera.fov * Math.PI) / 360), fill = Math.min(1, Math.max(0.3, Number(ctx.params?.size ?? 0.82)));
      const dist = Math.max((c.H * Math.cos(tip) + c.W * Math.sin(tip)) / 2 / tan, c.W / 2 / (tan * c.camera.aspect)) / fill + c.W / 2;
      c.camera.position.set(0, Math.sin(tip) * dist, Math.cos(tip) * dist);
      c.camera.lookAt(0, 0, 0);
      mark(c, ry, { model: src });
      draw(c, holder, ctx);   // queued behind this one, so the model is there
    });
  },
};
