// The interface a platform draws over a vertical film, as bands in pixels on a 1080 by 1920 frame; `column`
// is a box on the right edge, `w` wide, from y = `fromY` down. Published platform guidance, provisional: the
// guides disagree and change with app releases. One table for the check that measures words against the
// bands (W-ZONE) and for the layouts that keep a caption clear of them.
const STRICT = { top: 288, bottom: 672, left: 120, right: 192 };
export const BANDS = {
  reels: { top: 269, bottom: 672, left: 65, right: 65 },
  tiktok: { top: 240, bottom: 660, left: 120, right: 120, column: { w: 300, fromY: 840 } },
  shorts: { top: 288, bottom: 672, left: 48, right: 192 },
  stories: { top: 269, bottom: 384, left: 65, right: 65 },
  linkedin: { ...STRICT },   // no published map: the strictest of the others
  all: { ...STRICT, column: { w: 300, fromY: 840 } },
};

/** What a caption near the bottom of a `frame` ({ w, h }) must clear on `platform`: { bottom, side } in frame pixels, or null for a platform with no bands. `side` is the widest of the left band, the right band and the button column, kept on both sides so the caption stays centred. */
export function captionClear(platform, frame) {
  const b = BANDS[platform];
  if (!b) return null;
  return { bottom: b.bottom * frame.h / 1920, side: Math.max(b.left, b.right, b.column?.w ?? 0) * frame.w / 1080 };
}
