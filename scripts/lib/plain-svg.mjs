// Whether an SVG is only a drawing: every element, attribute and address in it is one this list knows, so nothing in it
// runs or fetches. What it does not know is refused; the person exports a plainer SVG or a PNG.
const ELEMENTS = new Set(`svg g defs symbol use title desc metadata path rect circle ellipse line polyline polygon text tspan textPath image
  style linearGradient radialGradient stop pattern clipPath mask marker switch filter feBlend feColorMatrix feComponentTransfer
  feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG
  feFuncR feGaussianBlur feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile
  feTurbulence`.split(/\s+/));
const SVG = 'http://www.w3.org/2000/svg';
// what drawing programs add for themselves: a browser draws and runs nothing of these
const NOTES = new Set(['http://www.w3.org/1999/xlink', 'http://www.inkscape.org/namespaces/inkscape', 'http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd',
  'http://www.w3.org/1999/02/22-rdf-syntax-ns#', 'http://purl.org/dc/elements/1.1/', 'http://creativecommons.org/ns#', 'http://web.resource.org/cc/', 'http://www.serif.com/', 'http://www.bohemiancoding.com/sketch/ns', SVG]);
const TAG = /^<(\/?)((?:[A-Za-z]+:)?[A-Za-z][\w-]*)((?:\s+[A-Za-z_][\w:.-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/;
const named = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
/** The text an attribute or a style means, or null when it is written in a way that could hide something. */
const meant = (s) => (/&(?!(lt|gt|amp|quot|apos);)/.test(s) ? null : s.replace(/&(\w+);/g, (_, n) => named[n]));
const addressOk = (s) => /^\s*(#|data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s]*$)/.test(s);
const styleOk = (s) => s !== null && !/[\\@]|\/\*|(image|image-set|src|element|expression|cross-fade)\s*\(|javascript:/i.test(s) && !/url\((?!\s*["']?#)/i.test(s);

function attributesOk(text) {
  for (const [, name, a, b] of text.matchAll(/([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const value = meant(a ?? b);
    if (value === null || /^on/i.test(name)) return false;
    if (name === 'xmlns') { if (value !== SVG) return false; continue; }
    if (name.startsWith('xmlns:')) { if (!NOTES.has(value) || (value === SVG && name !== 'xmlns:svg')) return false; continue; }
    if (/(^|:)(href|src)$/i.test(name)) { if (!addressOk(value)) return false; continue; }
    if (!styleOk(value)) return false;
  }
  return true;
}

export function plainDrawing(svg) {
  let s = svg.replace(/^\uFEFF/, '').replace(/^\s*<\?xml\s[^?>]*\?>/, ''), inStyle = false;
  while (s) {
    const text = /^[^<]+/.exec(s)?.[0], comment = /^<!--[\s\S]*?-->/.exec(s)?.[0], cdata = /^<!\[CDATA\[([\s\S]*?)\]\]>/.exec(s);
    if (text) { if (inStyle && !styleOk(meant(text))) return false; s = s.slice(text.length); continue; }
    if (comment) { s = s.slice(comment.length); continue; }
    if (cdata) { if (!inStyle || !styleOk(cdata[1])) return false; s = s.slice(cdata[0].length); continue; }
    const m = TAG.exec(s);
    if (!m || !(ELEMENTS.has(m[2].replace(/^svg:/, '')) || (m[2].includes(':') && !m[2].startsWith('svg:'))) || !attributesOk(m[3])) return false;
    inStyle = /^(svg:)?style$/.test(m[2]) && !m[1] && !m[4];
    s = s.slice(m[0].length);
  }
  return true;
}
