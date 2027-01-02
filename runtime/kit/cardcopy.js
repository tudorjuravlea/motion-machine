// A stand-in of a whole element for a piece that takes it apart or away: its box is measured (the words' own box plus a
// margin when it has no surface of its own), copies are drawn on a plate where it had none, and the element itself is
// left unpainted. The kit's next seek restores it.

const LAY = ['display', 'flexDirection', 'alignItems', 'justifyContent', 'gap', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'textAlign'];
const LOOK = ['backgroundColor', 'backgroundImage', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderRadius', 'boxShadow'];
const f2 = (x) => x.toFixed(2);

/**
 * { box: {x, y, w, h}, copy(plateOpacity, ink), em }. `pad` is the plate's margin round bare words, [across, down] in em;
 * `plate` the caller's CSS class for that plate; `ink` (0 to 1) fades the copy's words.
 */
export function takeCard(el, { pad: [across, down], plate }) {
  const doc = el.ownerDocument, cs = doc.defaultView.getComputedStyle(el), em = parseFloat(cs.fontSize) || 40;
  const own = !/^rgba\(0, 0, 0, 0\)$|^transparent$/.test(cs.backgroundColor) || cs.backgroundImage !== 'none' || !!el.querySelector('img, canvas, video, svg');
  let box = { x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight };
  if (!own) {
    const r = doc.createRange(); r.selectNodeContents(el);
    const a = el.getBoundingClientRect(), k = a.width / (el.offsetWidth || 1) || 1, rects = [...r.getClientRects()].filter((b) => b.width > 0);
    if (rects.length) {
      const x0 = Math.min(...rects.map((b) => b.left)), x1 = Math.max(...rects.map((b) => b.right));
      const y0 = Math.min(...rects.map((b) => b.top)), y1 = Math.max(...rects.map((b) => b.bottom));
      const mx = em * across, my = em * down;
      box = { x: (x0 - a.left) / k - mx, y: (y0 - a.top) / k - my, w: (x1 - x0) / k + mx * 2, h: (y1 - y0) / k + my * 2 };
    }
  }
  const html = el.innerHTML, look = LOOK.map((k) => [k, cs[k]]), lay = LAY.map((k) => [k, cs[k]]), color = cs.color;
  // a hair wider than the element, whose own width is a whole number of pixels: a copy must never wrap where the line did not
  const W = parseFloat(cs.width) && cs.boxSizing === 'border-box' ? parseFloat(cs.width) + 0.6 : el.offsetWidth + 0.6, H = el.offsetHeight;
  if (cs.position === 'static') el.style.position = 'relative';
  Object.assign(el.style, { background: 'none', boxShadow: 'none', borderColor: 'transparent', color: 'transparent', textShadow: 'none', overflow: 'visible' });
  for (const child of el.children) child.style.visibility = 'hidden';
  const copy = (opacity = 1, ink = 1) => {
    const c = doc.createElement('div');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;box-sizing:border-box;margin:0;color:${color};pointer-events:none;isolation:isolate`;
    for (const [k, v] of lay) c.style[k] = v;
    if (own) for (const [k, v] of look) c.style[k] = v;
    else {
      const back = doc.createElement('div');
      back.className = plate;
      back.style.cssText = `left:${f2(box.x)}px;top:${f2(box.y)}px;width:${f2(box.w)}px;height:${f2(box.h)}px;opacity:${opacity.toFixed(3)}`;
      c.append(back);
    }
    const body = doc.createElement('div');
    body.innerHTML = html;
    body.style.cssText = `display:contents${ink < 1 ? `;color:color-mix(in srgb, ${color} ${Math.round(ink * 100)}%, transparent)` : ''}`;
    c.append(body);
    return c;
  };
  return { box, copy, em };
}
