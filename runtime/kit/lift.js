// Letters lifted off a plain line for a pattern to move: each grapheme (or word) is measured where the browser
// set it and drawn again as an absolutely placed copy over the untouched, now unpainted text, so kerning,
// wrapping and accents are the line's own and a copy at rest sits exactly on it. The kit's next seek restores all.
import { graphemesOf } from './split.js';

/** { items, em, k, box }: items are { text, x, y, w, h, line, word, node } in the element's own px, in reading order. */
export function lift(el, unit = 'char') {
  const doc = el.ownerDocument, css = (n) => doc.defaultView.getComputedStyle(n);
  const box = el.getBoundingClientRect(), k = box.width / (el.offsetWidth || 1) || 1;
  const walk = doc.createTreeWalker(el, 4), range = doc.createRange(), items = [], owners = new Set([el]);
  let word = -1, line = 0, open = false, last = null;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const cs = css(n.parentElement), look = { color: cs.color, shadow: cs.textShadow, parent: n.parentElement };
    let at = 0;
    for (const g of graphemesOf(n.data)) {
      const end = at + g.length;
      if (/^\s+$/.test(g)) open = false;
      else {
        range.setStart(n, at); range.setEnd(n, end);
        const r = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
        if (r) {
          const it = { text: g, x: (r.left - box.left) / k - el.clientLeft, y: (r.top - box.top) / k - el.clientTop, w: r.width / k, h: r.height / k, ...look };
          if (last && it.y - last.y > it.h * 0.5) { line++; open = false; }
          if (!open) word++;
          it.line = line; it.word = word; open = true; owners.add(look.parent);
          if (unit === 'word' && last && last.word === word) { last.text += g; last.w = it.x + it.w - last.x; }
          else { items.push(it); last = it; }
        }
      }
      at = end;
    }
  }
  const em = parseFloat(css(el).fontSize) || 40;
  if (css(el).position === 'static') el.style.position = 'relative';
  for (const o of owners) { o.style.color = 'transparent'; o.style.textShadow = 'none'; }
  for (const it of items) {
    const s = doc.createElement('span');
    s.textContent = it.text; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `position:absolute;display:block;margin:0;padding:0;white-space:pre;text-align:left;text-indent:0;pointer-events:none;left:${it.x}px;top:${it.y}px;height:${it.h}px;line-height:${it.h}px`;
    s.style.color = it.color; s.style.textShadow = it.shadow;
    el.append(s); it.node = s;
  }
  return { items, em, k, box };
}

/** Each item's inked top and bottom (`top`, `bottom`, the element's px) from the face's own metrics. */
export function inked(el, items) {
  const cs = el.ownerDocument.defaultView.getComputedStyle(el), g = el.ownerDocument.createElement('canvas').getContext('2d');
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  for (const it of items) {
    const m = g.measureText(cs.textTransform === 'uppercase' ? it.text.toUpperCase() : it.text);
    it.base = it.y + (it.h - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    it.top = it.base - m.actualBoundingBoxAscent; it.bottom = it.base + m.actualBoundingBoxDescent;
  }
  return g;
}

/** The linear time of an exit, which the kit gives only eased: the exit ease turned back by bisection. */
export function linearOf(ctx, p) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (!ctx.ease) return p;
  let a = 0, b = 1;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (ctx.ease('exit', m) < p) a = m; else b = m; }
  return (a + b) / 2;
}
