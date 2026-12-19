// The chain that cleans a spoken recording (`mm footage clean`, scripts/footage-clean.mjs), and the warm-cast reading. Library only; Node; no I/O.
//
//   cleanChain({ preset, denoise, targetLufs, gainDb, ceilingDb })   the steps in order: [{ what, filter }]; the last two (the static gain and the limiter)
//                                                                    are the ones after the loudness is measured: `gainDb` null leaves the gain to be set
//   castOf(frames)                                                   { red, blue, diff, level } from the mean [r, g, b] (0 to 255) of some frames
export const PRESETS = ['voice', 'far'];
export const DENOISE_MAX_DB = 18;
export const CAST_MILD = 20, CAST_STRONG = 35;

/** The denoise in dB a run uses (0 for none), or an Error that says why not: `far` defaults to 12, `voice` to none. */
export function denoiseOf(preset, given) {
  if (given == null) return preset === 'far' ? 12 : 0;
  if (!Number.isFinite(given) || given < 0) throw new Error('--denoise takes a number of dB, 0 or more (6 to 12 is the useful range)');
  if (given > DENOISE_MAX_DB) throw new Error(`--denoise ${given} is over ${DENOISE_MAX_DB} dB: that much noise taken out turns the voice watery. Use 6 to 12`);
  return given;
}

const round = (v) => Math.round(v * 100) / 100;
const dbText = (v) => `${v >= 0 ? '+' : ''}${round(v)}`;
const eq = (hz, db) => `equalizer=f=${hz}:t=q:w=1:g=${db}`;

/** The ordered steps. Everything before the gain is the same whatever the loudness; the gain is one fixed number, never a moving one. */
export function cleanChain({ preset = 'voice', denoise = 0, targetLufs, gainDb = null, ceilingDb }) {
  const far = preset === 'far';
  const [cutHz, cutDb, liftHz, liftDb] = far ? [320, -3, 2600, 4] : [300, -2, 2500, 2.5];
  return [
    { what: 'cut the rumble under 80 Hz', filter: 'highpass=f=80' },
    ...(denoise > 0 ? [{ what: `take out steady noise (${denoise} dB)`, filter: `afftdn=nr=${denoise}:nf=-40:tn=1` }] : []),
    { what: `${-cutDb} dB out at ${cutHz} Hz (less boxy)`, filter: eq(cutHz, cutDb) },
    { what: `${liftDb} dB in near ${liftHz / 1000} kHz (clearer words)`, filter: eq(liftHz, liftDb) },
    ...(far ? [{ what: 'lift everything from 6 kHz by 4 dB (air a far microphone loses)', filter: 'highshelf=f=6000:g=4' }] : []),
    { what: 'a soft de-esser (tames hissy s sounds)', filter: 'deesser=i=0.3:m=0.5:f=0.5' },
    { what: 'a gentle compressor (2.5 to 1, 10 ms attack, 150 ms release)', filter: 'acompressor=threshold=-22dB:ratio=2.5:attack=10:release=150' },
    { what: gainDb == null ? `one fixed gain, set from the loudness measured after the steps above, to reach ${targetLufs} LUFS` : `one fixed gain of ${dbText(gainDb)} dB to reach ${targetLufs} LUFS`, filter: `volume=${gainDb == null ? '<gain>' : round(gainDb)}dB` },
    { what: `a limiter holding peaks under ${ceilingDb} dBTP (4 times oversampled, 48 kHz out)`, filter: `aresample=192000,alimiter=limit=${(10 ** (ceilingDb / 20)).toFixed(5)}:attack=5:release=80:level=false:latency=1,aresample=48000` },
  ];
}

/** The warm cast of a clip from the mean [r, g, b] of some frames (0 to 255): red less blue, over 35 strong, 20 to 35 mild, under 20 none. */
export function castOf(frames) {
  const mean = (i) => frames.reduce((s, f) => s + f[i], 0) / frames.length;
  const red = mean(0), blue = mean(2), diff = red - blue;
  return { red: round(red), blue: round(blue), diff: round(diff), level: diff > CAST_STRONG ? 'strong' : diff >= CAST_MILD ? 'mild' : 'none' };
}
