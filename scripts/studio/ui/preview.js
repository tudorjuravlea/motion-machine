// One small film played from memory: the editor puts `give` on this page's <iframe> ({ story, style, base,
// patternsBase }) and is told through `up(mm)` or `down(reason)`. Nothing here reads or writes the piece's story.
import { mount } from '../../../runtime/kit/kit.js';

const frame = window.frameElement, { story, style, base, patternsBase } = frame.give;
// the piece's own pictures, fonts and page styles resolve as they do on its page
document.head.append(Object.assign(document.createElement('base'), { href: new URL(base, location.origin).href }));
const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'piece.css' });
await new Promise((ok) => { css.onload = css.onerror = ok; document.head.append(css); });
try {
  await mount({ story, style, patternsBase: new URL(patternsBase, location.origin) });
  frame.up?.(window.mm);
} catch (e) { frame.down?.(String(e?.message ?? e).split('\n')[0]); }
