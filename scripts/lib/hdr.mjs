// An HDR recording made SDR. A phone records its screen in 10-bit PQ (SMPTE ST 2084) BT.2020, and
// PQ code values read as SDR ones give a washed-out, low-contrast screen. `mm media prep` converts such a
// source to BT.709 SDR in the pass that decodes it: a per-channel PQ EOTF, a linear-light BT.2020 to BT.709
// matrix and an sRGB OETF, with PQ reference white at SDR white and a hard clip above it (a UI recording is
// SDR content in an HDR container, so no highlight roll-off that would grey the whole UI down).
// A phone's camera films in HLG (ARIB STD-B67) BT.2020 instead. That is a scene with real highlights, so it gets
// the HLG curve, the system gamma of a 1000 nit display, its reference white (75 % signal, 203 nits) just under SDR white and a
// soft shoulder above 80 % of it, so a window or a lamp keeps its shape in place of clipping.
// The PQ chain is ported from showcase (MIT, same author; see NOTICE): its HDR to SDR filter.
const PQ_M1_INV = 16384 / 2610;
const PQ_M2_INV = 4096 / (2523 * 128);
const PQ_C1 = 3424 / 4096;
const PQ_C2 = (2413 / 4096) * 32;
const PQ_C3 = (2392 / 4096) * 32;
/** The nits PQ white maps onto: the SDR reference white, where a phone composes its SDR interface. */
export const HDR_REFERENCE_NITS = 100;

/** The HDR transfers that must be converted, by ffprobe's `color_transfer` name, and the name media.json gives each. */
const KINDS = { smpte2084: 'pq', 'arib-std-b67': 'hlg' };
/** 'pq', 'hlg' or null (SDR) for an ffprobe `color_transfer`. */
export const hdrKind = (colorTransfer) => KINDS[colorTransfer] ?? null;
/** True for an ffprobe `color_transfer` that is HDR and must be converted. */
export const isHdr = (colorTransfer) => hdrKind(colorTransfer) != null;

const HLG_A = 0.17883277, HLG_B = 1 - 4 * HLG_A, HLG_C = 0.5 - HLG_A * Math.log(4 * HLG_A);
const HLG_GAMMA = 1.2;                       // the system gamma of a 1000 nit display, taken per channel
const HLG_WHITE = 0.203;                     // reference white, 203 of those 1000 nits
const KNEE = 0.8;                            // the shoulder starts at this share of reference white
/** The ffmpeg -vf chain from HDR / BT.2020 (`kind` pq or hlg) to BT.709 SDR, ending in plain BT.709 frames with no HDR side data. */
export function hdrToSdrFilter(kind = 'pq', referenceNits = HDR_REFERENCE_NITS) {
  const n = 'clip(val/maxval,0,1)';
  const e = `pow(${n},${PQ_M2_INV})`;
  const linear = `pow(max(${e}-${PQ_C1},0)/(${PQ_C2}-${PQ_C3}*${e}),${PQ_M1_INV})`;
  const eotf = `maxval*min((${linear})*${10000 / referenceNits},1)`;   // PQ to nits to SDR-white-relative, clipped at 1
  const scene = `if(lte(${n},0.5),${n}*${n}/3,(exp((${n}-${HLG_C})/${HLG_A})+${HLG_B})/12)`;
  const hlg = `maxval*pow(${scene},${HLG_GAMMA})`;                     // display light, 1 = the 1000 nit peak: nothing clips before the matrix
  const x = `(${n}/${HLG_WHITE})`;
  const shoulder = `if(lte(${x},${KNEE}),${x},${KNEE}+${1 - KNEE}*(1-exp((${KNEE}-${x})/${1 - KNEE})))`;
  const srgb = (v) => `maxval*clip(if(lte(${v},0.0031308),12.92*(${v}),1.055*pow(${v},${1 / 2.4})-0.055),0,1)`;
  const oetf = `maxval*if(lte(${n},0.0031308),12.92*(${n}),1.055*pow(${n},${1 / 2.4})-0.055)`;
  // BT.2020 to BT.709 in linear light; colours outside 709 clip
  const primaries = 'colorchannelmixer=rr=1.6605:rg=-0.5876:rb=-0.0728:gr=-0.1246:gg=1.1329:gb=-0.0083:br=-0.0182:bg=-0.1006:bb=1.1187';
  const [to, from] = kind === 'hlg' ? [hlg, srgb(shoulder)] : [eotf, oetf];
  return [
    'format=gbrp16le',   // 16-bit planar RGB: headroom for the linear-light step
    `lutrgb=r='${to}':g='${to}':b='${to}'`,
    primaries,
    `lutrgb=r='${from}':g='${from}':b='${from}'`,
    'scale=out_color_matrix=bt709:out_range=tv',
    'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv',   // say what the frames now are
    'sidedata=delete:type=MASTERING_DISPLAY_METADATA',   // and drop the HDR metadata, or a player tone-maps them again
    'sidedata=delete:type=CONTENT_LIGHT_LEVEL',
  ].join(',');
}
