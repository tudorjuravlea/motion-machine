// Clay, made from the brand's own colours: an SVG filter that gives a flat shape rounded edges, a soft light from the
// upper left and the dents of fingers. The colour is the shape's; only its light changes. Pure: text in, text out.
// Each `seed` is another handling of the same lump, so a caller that changes it a few times a second gets the
// restless surface of a figure moved by hand.
const num = (v) => String(Math.round(v * 1000) / 1000);

/**
 * The filter as markup. `unit` is the size of one step of relief in px (a fortieth of the thing's height reads as
 * clay), `dents` 0 (smooth) to 2 (pinched), `seed` which handling of it,
 * `region` [x, y, width, height] the room it works in, in the caller's own units (a thin line has no box of its own).
 * `lift` (a CSS colour) lights the shape by mixing that colour in where the light falls and never darkens it, so
 * words keep to the brand's colours and their blends.
 */
export function clayFilter(id, { unit = 12, dents = 1, seed = 0, region = null, lift = null } = {}) {
  const u = Math.max(0.5, unit), k = Math.min(2, Math.max(0, dents));
  return `<filter id="${id}" ${region ? `filterUnits="userSpaceOnUse" x="${num(region[0])}" y="${num(region[1])}" width="${num(region[2])}" height="${num(region[3])}"` : 'x="-12%" y="-12%" width="124%" height="124%"'} color-interpolation-filters="sRGB">`
    + `<feTurbulence type="fractalNoise" baseFrequency="${num(0.16 / u)}" numOctaves="2" seed="${Math.floor(seed)}" result="noise"/>`
    + `<feDisplacementMap in="SourceGraphic" in2="noise" scale="${num(u * 0.7 * k)}" xChannelSelector="R" yChannelSelector="G" result="lump"/>`
    + `<feGaussianBlur in="lump" stdDeviation="${num(u * 0.75)}" result="soft"/>`
    // height: the soft edge of the lump, less the dents
    + `<feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 ${num(0.55 * k)} 0 ${num(1 - 0.28 * k)}" result="dent"/>`
    + '<feComposite in="soft" in2="dent" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="height"/>'
    + `<feDiffuseLighting in="height" surfaceScale="${num(u * 0.75)}" diffuseConstant="1.18" result="light"><feDistantLight azimuth="235" elevation="54"/></feDiffuseLighting>`
    + (lift
      ? `<feColorMatrix in="light" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  5 0 0 0 -4.6" result="glow"/><feFlood style="flood-color:${lift}" result="tint"/><feComposite in="tint" in2="glow" operator="in" result="shine"/><feMerge result="lit"><feMergeNode in="lump"/><feMergeNode in="shine"/></feMerge>`
      : '<feComposite in="lump" in2="light" operator="arithmetic" k1="1.02" k2="0.04" k3="0" k4="0" result="lit"/>')
    + '<feComposite in="lit" in2="lump" operator="in"/></filter>';
}
