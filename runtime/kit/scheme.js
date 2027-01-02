// A scene's colour scheme: which way round the brand's palette the scene is drawn. `base` is the palette as it
// stands; `inverse` swaps canvas and ink (and surface and muted, the line taking the muted colour), the swap
// transitions/re-ink prints with, so a cut that re-inks and a scene that is inverse agree; `light` and `dark` are
// whichever of the two has the lighter or the darker canvas. An inverse scene wears the swap as custom properties on
// its own element, so every pattern in it reads the new roles with no change of its own, and a cut between two
// schemes shows each scene in its own. Only palette roles are used, so the brand stays the only look (AXIOM 2).
//
//   SCHEMES                     the four names a scene may carry
//   SWAP                        role -> the role whose colour it takes in an inverse scene (the others keep their own)
//   luminance(hex)              relative luminance of a #rrggbb colour (WCAG)
//   resolveScheme(name, color)  'base' | 'inverse' for a scheme name and the style's colour roles
//   overGround(ink, muted)     the small text's colour over a scene's own background: muted, half way to ink
//   schemeProps(read)           the custom properties an inverse scene sets, from a reader of the page's current ones

export const SCHEMES = ['base', 'inverse', 'light', 'dark'];
export const SWAP = { canvas: 'ink', ink: 'canvas', muted: 'surface', surface: 'muted', line: 'muted' };
const ROLES = ['canvas', 'ink', 'muted', 'surface', 'line', 'accent', 'accentInk'];
// What the kit derives from roles at the root (kit.js setVariables): re-declared on the scene so it follows the swap.
const DERIVED = ['--mm-color-surfaceInk', '--mm-accent-text', '--mm-surface-muted'];

const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminance(hex) {
  const n = parseInt(String(hex).slice(1, 7), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

export function resolveScheme(name, color) {
  const scheme = name ?? 'base';
  if (!SCHEMES.includes(scheme)) throw new RangeError(`scheme "${scheme}" is not one of ${SCHEMES.join(', ')}`);
  if (scheme === 'base' || scheme === 'inverse') return scheme;
  const baseLighter = luminance(color.canvas) >= luminance(color.ink);
  return (scheme === 'light') === baseLighter ? 'base' : 'inverse';
}

export function overGround(ink, muted) {
  const at = (hex, i) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(at(ink, i) * 0.55 + at(muted, i) * 0.45).toString(16).padStart(2, '0')).join('')}`;
}

export function schemeProps(read) {
  const base = Object.fromEntries(ROLES.map((r) => [r, String(read(`--mm-color-${r}`) ?? '').trim()]));
  const out = {};
  for (const r of ROLES) if (base[SWAP[r] ?? r]) out[`--mm-color-${r}`] = base[SWAP[r] ?? r];
  for (const k of DERIVED) {
    const v = String(read(k) ?? '').trim();
    const role = v && ROLES.find((r) => base[r] === v);
    if (role && base[SWAP[role] ?? role]) out[k] = base[SWAP[role] ?? role];
  }
  return out;
}
