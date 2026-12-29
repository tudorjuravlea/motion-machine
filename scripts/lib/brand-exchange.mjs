// The exchange form of a brand: a design-lock.json with the colours, the type and the font files at the top of a
// folder or a zip, the logos under assets/logo/, the ground mark under assets/ground/ and the motion half as
// motion.json. It is one more thing the engine writes (`mm brand export`) and reads (`mm brand import`,
// `mm brand onboard --from`); nothing in the engine needs it. The form is described in SPEC §8.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { jsonText } from './brand-files.mjs';
import { UsageError } from './cli.mjs';
import { heldPages, isSlides, measureSlides, slidePages } from './brand-slides.mjs';
import { insideDir, listInside, readInside } from './path-safe.mjs';
import { isSafeFamily } from './style-values.mjs';
import { LIMITS, readZip } from './zip.mjs';

/** Our colour role -> the exchange form's name for it. */
export const LOCK_NAMES = { canvas: 'background', surface: 'surface', ink: 'ink', muted: 'mute', line: 'line', accent: 'accent', accentInk: 'accent-ink', surfaceInk: 'surface-ink', alert: 'warning' };
export const LOCK_FILE = 'design-lock.json';
/** Which step of a brand's radius list is the exchange form's one radius, a sheet's. */
const SHEET = 2;
const PICTURE = /\.(svg|png|jpe?g|webp)$/i, FONT = /\.(woff2|otf|ttf)$/i;
// what another app that reads this form is known to take: more than this, or another name, and it refuses the file
const TAKES = { files: 400, file: 10e6, total: 25e6, name: /^[A-Za-z0-9 ._/-]+$/ };

const lockColours = (c) => Object.fromEntries(Object.entries(LOCK_NAMES).filter(([role]) => c?.[role]).map(([role, name]) => [name, c[role]]));

/** The design-lock.json of a brand half whose files sit beside it. */
export function lockOf(brand) {
  const families = new Map();   // family -> path -> [weights]
  for (const face of Object.values(brand.type)) {
    for (const f of face.files.filter((x) => FONT.test(x.src))) {
      if (!families.has(face.family)) families.set(face.family, new Map());
      const files = families.get(face.family), key = `${f.src}|${f.style ?? 'normal'}`;
      files.set(key, [...(files.get(key) ?? []), f.weight]);
    }
  }
  const face = (f) => ({ family: f.family, weight: f.weight });
  return {
    meta: { name: brand.name },
    tokens: {
      colors: { light: lockColours(brand.color), dark: lockColours(brand.colorDark) },
      typography: { display: face(brand.type.display), body: face(brand.type.text) },
      radii: { sheet: brand.radius[SHEET] },
    },
    fonts: [...families].map(([family, files]) => ({ family, files: [...files].map(([key, weights]) => {
      const [path, style] = key.split('|'), lo = Math.min(...weights), hi = Math.max(...weights);
      return { path, weight: lo === hi ? String(lo) : `${lo} ${hi}`, style };
    }) })),
  };
}

/** The exchange files of a brand (`own`: its own files, path -> bytes; `motion`: the motion half's text): path -> bytes. */
export function exchangeFiles(brand, own, motion) {
  const out = new Map([[LOCK_FILE, Buffer.from(jsonText(lockOf(brand)))], ['motion.json', Buffer.from(motion)]]);
  for (const [path, bytes] of own) if (/^(logo|ground)\//.test(path) && PICTURE.test(path)) out.set(`assets/${path}`, bytes);
  return out;
}

/** What another app that reads this form would refuse in the files, in words; empty when nothing. */
export function exchangeProblems(files, brand) {
  const out = [];
  const sizes = [...files.values()].map((b) => b.length), total = sizes.reduce((a, b) => a + b, 0);
  if (files.size > TAKES.files) out.push(`${files.size} files (it takes ${TAKES.files})`);
  for (const [path, b] of files) if (b.length > TAKES.file) out.push(`${path} is over 10 MB`);
  if (total > TAKES.total) out.push('the files are over 25 MB together');
  for (const path of files.keys()) if (!TAKES.name.test(path)) out.push(`${path} has a name with something other than plain letters, digits, spaces, dots, hyphens and underscores`);
  for (const src of new Set(Object.values(brand.type).flatMap((f) => f.files.map((x) => x.src)))) if (!FONT.test(src)) out.push(`${basename(src)} is a ${extname(src)} font, which is left out of ${LOCK_FILE}`);
  return out;
}

// ---------------------------------------------------------------- reading

const MARK = /^[a-z0-9-]+-brand\.json$/;   // <app>-brand.json: may lie beside the token file: the brand's name, and which logo goes on which ground
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const hexed = (v) => (typeof v === 'string' && HEX.test(v.trim()) ? (v.trim().length === 4 ? v.trim().replace(/[0-9a-f]/gi, '$&$&') : v.trim()).toUpperCase() : null);
const isLock = (json) => !!json && typeof json === 'object' && !Array.isArray(json) && !!json.tokens?.colors?.light && typeof json.tokens.colors.light === 'object';
const parsed = (bytes, name) => { try { return JSON.parse(Buffer.from(bytes).toString('utf8')); } catch (e) { throw new UsageError(`${name} cannot be read: ${e.message}`); } };
/** What is read of a folder that has a token file; everything else in it is left alone. */
const TAKEN = /^(design-lock\.json|motion\.json|DESIGN\.md|[a-z0-9-]+-brand\.json|assets\/(logo|ground)\/.+|fonts\/.+)$/;

/** The files of a folder that `take` accepts, path -> bytes, under the limits a zip has. Links are not followed. */
export function folderFiles(dir, take) {
  const files = new Map(), list = listInside(dir, { skip: (rel) => rel.split('/').some((p) => p.startsWith('.') || p === 'node_modules') }).files.filter(take);
  if (list.length > LIMITS.files) throw new UsageError(`${dir} holds ${list.length} files; at most ${LIMITS.files} are taken`);
  let total = 0;
  for (const rel of list) {
    const { size } = statSync(join(dir, rel));
    if (size > LIMITS.file || (total += size) > LIMITS.total) throw new UsageError(`${rel} is too large, or the files are together`);
    files.set(rel, readInside(dir, rel));
  }
  return files;
}

/**
 * The exchange form at `from`: a token file (told by what is in it, not by its name), or a folder or a zip with a
 * design-lock.json at its top. Returns { files, dir }, the token file as `design-lock.json` and `dir` the folder when it
 * is one; null when `from` is something else. A zip without one is an error: a zip is nothing else.
 */
export function openExchange(from) {
  if (!existsSync(from)) return null;
  if (statSync(from).isDirectory()) return existsSync(join(from, LOCK_FILE)) ? { files: folderFiles(from, (f) => TAKEN.test(f)), dir: from } : null;
  if (/\.zip$/i.test(from)) {
    if (statSync(from).size > LIMITS.total) throw new UsageError(`${basename(from)} is larger than anything a brand needs`);
    const files = readZip(readFileSync(from));
    if (!files.has(LOCK_FILE)) throw new UsageError(`${basename(from)} has no ${LOCK_FILE} at its top`);
    return { files, dir: null };
  }
  if (!/\.json$/i.test(from)) return null;
  let json;
  try { json = JSON.parse(readFileSync(from, 'utf8')); } catch { return null; }
  if (!isLock(json)) return null;
  const dir = dirname(from), files = new Map([[LOCK_FILE, readFileSync(from)]]);
  for (const f of (Array.isArray(json.fonts) ? json.fonts : []).flatMap((x) => x?.files ?? [])) {
    for (const path of typeof f?.path === 'string' ? [f.path, ...LICENCES.map((l) => `${dirname(f.path)}/${l}`)] : []) {
      try { if (existsSync(insideDir(dir, path))) files.set(path, readInside(dir, path)); } catch { /* outside the folder: named in the notes as missing */ }
    }
  }
  for (const d of ['logo', 'ground']) if (existsSync(join(dir, 'assets', d))) for (const [rel, b] of folderFiles(join(dir, 'assets', d), (f) => PICTURE.test(f))) files.set(`assets/${d}/${rel}`, b);
  if (existsSync(join(dir, 'motion.json'))) files.set('motion.json', readInside(dir, 'motion.json'));
  return { files, dir: null };
}

const LICENCES = ['LICENSE.txt', 'OFL.txt', 'LICENSE', 'LICENCE.txt'];

/**
 * What an exchange form says, checked: { name, light, dark, faces, fonts, sheet, logo, grounds, motion, notes }. Colours are by
 * our role names; `fonts` is family -> [{ path, bytes, weights, licence }]; `logo` is { path, bytes }; `notes` are lines
 * on what was not taken. Values are the owner's own and are trusted as any token file's; a value that is none is left out.
 */
export function readExchange({ files }) {
  const lock = parsed(files.get(LOCK_FILE), LOCK_FILE), notes = [];
  if (!isLock(lock)) throw new UsageError(`${LOCK_FILE} has no tokens.colors.light`);
  const word = (v) => JSON.stringify(String(v)).slice(0, 80);
  const colours = (set, which) => {
    const out = {};
    for (const [role, name] of Object.entries(LOCK_NAMES)) {
      if (set?.[name] === undefined) continue;
      const hex = hexed(set[name]);
      if (hex) out[role] = hex; else notes.push(`${which} ${name}: ${word(set[name])} is not a hex colour, so it was left out`);
    }
    return out;
  };
  const light = colours(lock.tokens.colors.light, 'colour'), dark = colours(lock.tokens.colors.dark, 'dark colour');
  let mark = {};
  const markFile = [...files.keys()].filter((f) => MARK.test(f)).sort()[0];
  if (markFile) { try { mark = JSON.parse(files.get(markFile).toString('utf8')) ?? {}; } catch { notes.push(`${markFile} cannot be read, so it was left out`); } }
  if (!light.canvas && hexed(mark.ground?.hex)) light.canvas = hexed(mark.ground.hex);
  if (!Object.keys(light).length) throw new UsageError(`${LOCK_FILE} gives no colour that can be read`);

  const faces = {};
  for (const [role, name] of [['display', 'display'], ['text', 'body']]) {
    const f = lock.tokens.typography?.[name];
    if (!f) continue;
    if (!isSafeFamily(f.family)) { notes.push(`${name}: ${word(f.family)} cannot be a font's name, so it was left out`); continue; }
    const w = Math.round(Number(f.weight) / 100) * 100;
    faces[role] = { family: f.family, weight: w >= 100 && w <= 900 ? w : role === 'display' ? 700 : 400 };
  }
  const fonts = new Map();
  for (const f of Array.isArray(lock.fonts) ? lock.fonts : []) {
    for (const x of Array.isArray(f?.files) ? f.files : []) {
      const path = String(x?.path ?? ''), bytes = files.get(path), range = String(x?.weight ?? 400).match(/\d{3}/g)?.map(Number) ?? [400];
      if (!Object.values(faces).some((face) => face.family === f.family)) { notes.push(`${word(path)}: no text of the brand uses ${word(f.family)}, so it was left out`); continue; }
      if (!bytes) { notes.push(`${word(path)}: the font file is not there`); continue; }
      if (x.style && x.style !== 'normal') { notes.push(`${word(path)}: an italic, which a brand here has no place for`); continue; }
      const lo = Math.max(100, Math.min(...range)), hi = Math.min(900, Math.max(...range)), weights = [];
      for (let w = Math.ceil(lo / 100) * 100; w <= hi; w += 100) weights.push(w);
      const licence = LICENCES.map((l) => files.get(`${dirname(path)}/${l}`)).find(Boolean) ?? null;
      fonts.set(f.family, [...(fonts.get(f.family) ?? []), { path, bytes, weights: weights.length ? weights : [400], licence }]);
    }
  }

  const pictures = (d) => [...files.keys()].filter((p) => p.startsWith(`assets/${d}/`) && PICTURE.test(p)).sort();
  const rank = (p) => (/mono/i.test(basename(p)) ? 10 : 0) + ['.svg', '.png', '.webp', '.jpg', '.jpeg'].indexOf(extname(p).toLowerCase());
  const logos = pictures('logo').sort((a, b) => rank(a) - rank(b)), ground = isDark(light.canvas) ? 'dark' : 'light';
  const named = (Array.isArray(mark.logos) ? mark.logos : []).filter((l) => files.has(l?.path) && PICTURE.test(l.path));
  const chosen = (named.find((l) => l.ground === ground) ?? named.find((l) => l.ground === 'any'))?.path ?? logos[0];
  const drawn = (p) => p.replace(/-mono(?=\.svg$)/, '');   // a one-colour copy is made again from the logo
  for (const p of logos) if (chosen && p !== chosen && drawn(p) !== chosen) notes.push(`${p}: a brand here has one logo, and ${chosen} is it`);
  return {
    name: typeof mark.name === 'string' && mark.name.trim() ? mark.name : typeof lock.meta?.name === 'string' ? lock.meta.name : null,
    light, dark, faces, fonts, sheet: Number(lock.tokens.radii?.sheet) >= 0 ? Number(lock.tokens.radii.sheet) : null,
    logo: chosen ? { path: chosen, bytes: files.get(chosen) } : null, grounds: pictures('ground').map((p) => [`ground/${basename(p)}`, files.get(p)]),
    motion: files.get('motion.json') ?? null, notes,
  };
}

const isDark = (hex) => { if (!hex) return false; const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b < 128; };
/** The radius list whose sheet step is `sheet`, the other steps in the proportions of `like`. */
export const radiusOf = (sheet, like) => (like[SHEET] === sheet ? like : like.map((v, i) => (i === SHEET ? sheet : v >= 999 ? v : Math.round((v * sheet) / (like[SHEET] || 1)))));

/** What the slides that lie with an exchange form give, measured; null when there are none or they give nothing. */
export async function exchangeSlides({ files, dir }) {
  const own = dir ? listInside(dir, { skip: (rel) => rel.split('/').some((p) => p.startsWith('.') || p === 'node_modules') || /^effects$/i.test(rel) }).files.some(isSlides) : false;
  const pages = own ? slidePages(dir) : heldPages(files);
  return pages.length ? measureSlides(pages) : null;
}
