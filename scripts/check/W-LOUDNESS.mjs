// W-LOUDNESS (SPEC §7): when audio exists, integrated loudness within ±1 LU of the style's target
// (default -14 LUFS; provisional, platform norms). A warning: platforms normalise overall loudness and a
// quiet or loud mix is a choice (a film of cues alone may sit lower, where `mm sound` left it: `loudness.aim`); clipping is G-PEAK's. Measured with ffmpeg ebur128 on the story's muxed
// MP4s in out/, else out/mix.wav; no audio, no verdict (SKIP).
import { rule } from '../lib/report.mjs';
import { bandText, loudEnough, shippedLoudness } from './_loudness.mjs';

export default async function (ctx) {
  const m = await shippedLoudness(ctx);
  if (m.skip) return rule('W-LOUDNESS', 'SKIP', { reason: m.skip });
  const bad = m.rows.filter((r) => !loudEnough(r.lufs, m.target, m.floor));
  const worst = bad[0] ?? m.rows[0];
  return rule('W-LOUDNESS', bad.length ? 'WARN' : 'PASS', {
    file: worst.file, measured: Math.round(worst.lufs * 10) / 10, threshold: bandText(m.target, m.floor),
    ...(bad.length ? { reason: bad.map((r) => `${r.file}: ${r.lufs.toFixed(1)} LUFS`).join('; ') } : {}),
    files: m.rows,
  });
}
