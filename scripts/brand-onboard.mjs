// Bringing a brand into its folder (SPEC §8):
//   mm brand onboard <folder> --from <source>… [--slides <file|folder>] [--color role=#hex]…   merge captures by trust, run the role rules
//   mm brand set <folder> [dark.]<role>=#hex…                          retype roles, light or dark, and run the rules again
//   mm brand font <folder> <file> --family <name> --role display|text|mono|both [--weight N] [--license <file>]
//   mm brand logo <folder> <file>                                      keep a logo: a cleaned SVG and its one-colour variant, or a picture as it is
//   mm brand sound <folder> <file> --title <t> --use <use> [--license <file>]   keep a finished sound
//   mm brand sound-style <folder> [<name|file>]                        set its sound style, or take the engine's newer version of it
//   mm brand undo <folder>                                             put the version before the last change back
// One script; the subcommand is its first argument. Every command works out everything first and writes only
// when nothing is wrong, so a refusal leaves the folder as it was. The result of the rules lives in
// sources/onboard.json (the review sheet reads it), brand.json (the engine reads it) and notes.md (people read it).
import { existsSync, openSync, readFileSync, readSync, closeSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { bundledFamilies, mapFaces, mapSource, parseHex } from './capture-brand.mjs';
import { GROUP_USAGE, UsageError, runMain, slug, usageText } from './lib/cli.mjs';
import { deltaE } from './lib/brand-roles.mjs';
import {
  FACE_ROLES, TRUST, baselineState, byGround, darkInput, wholeDark, brandFolder, brandWith, bundledLicence, checked, colourMap, licenceOf, mergeFaces, mergeRoles,
  parseRoleValue, placeBundledFace, readJson, readState, reviewLines, reviewState, rolesInput, withMeasured,
} from './lib/brand-onboard.mjs';
import { commitBrand, jsonText, undoBrand } from './lib/brand-files.mjs';
import { LOGO_FILES, SOUNDS_FILE, SOUND_USES, ownStyle, readSounds, readStyle, styleFiles, styleStatus, STYLE_FILE } from './lib/brand-sound.mjs';
import { sniff } from './lib/openverse.mjs';
import { isStyleName, soundStyles } from './lib/sound-profile.mjs';
import { exchangeSlides, radiusOf } from './lib/brand-exchange.mjs';
import { measureSlides, slidePages } from './lib/brand-slides.mjs';
import { monoSvg, sanitiseSvg } from './lib/svg-logo.mjs';
import { validators } from './lib/validate.mjs';
import { nearestPaint } from './lib/mascot-map.mjs';
import { isSafeFamily } from './lib/style-values.mjs';
import { fenceLine } from './lib/fence.mjs';
import { initBrand, brandSource } from './brand-init.mjs';

const ONBOARD = 'sources/onboard.json';
const isEmptyOrNew = (dir) => !existsSync(dir) || (statSync(dir).isDirectory() && readdirSync(dir).length === 0);
const changeLines = (changes) => changes.map(([role, from, to]) => `- ${role}: ${from ?? 'unset'} → ${to} (typed by hand)`);
const sameHex = (a, b) => String(a).toUpperCase() === String(b).toUpperCase();

/** The font entry of onboard.json for a face already in brand.json. */
function fontEntry(dir, role, face) {
  const files = face.files.map((f) => f.src);
  const licenceFile = files[0] && join(dir, files[0], '..', 'LICENSE.txt');
  return {
    role, family: face.family, source: bundledFamilies().has(face.family) ? 'stand-in' : 'brand',
    licence: licenceFile && existsSync(licenceFile) ? licenceOf(readFileSync(licenceFile, 'utf8')) : 'unknown', files,
  };
}

// ---------------------------------------------------------------- onboard

/** The dark set after what was typed: laid over the one the brand has, or a new one completed from what was given; null when there is neither. */
function mergeDark(had, typed, lightAccent, evidence) {
  if (!Object.keys(typed).length) return had;
  const given = Object.fromEntries(Object.entries(typed).map(([role, hex]) => [role, { hex, confidence: 'set', source: 'hand', evidence }]));
  return had ? { ...had, ...given } : wholeDark(given, lightAccent);
}

/** The faces an exchange form brings files for: { type, entries, lines }, the files planned into `files`; a family without a usable file is left to the stand-ins. */
function ownFaces(given, tracking, files) {
  const type = {}, entries = {}, lines = [];
  const bundled = new Map([...bundledFamilies().values()].flatMap((f) => (f.files ?? []).map((x) => [`${f.family}|${basename(x.src)}`, x.unicodeRange])));
  for (const [role, face] of Object.entries(given.faces)) {
    const usable = (given.fonts.get(face.family) ?? []).filter((f) => {
      const good = MAGIC[extname(f.path).toLowerCase()]?.some((m) => f.bytes.subarray(0, 4).equals(m));
      if (!good && !lines.some((l) => l.includes(basename(f.path)))) lines.push(`${basename(f.path)} is not the font file its name says, so it was left out`);
      return good;
    });
    if (!usable.length) continue;
    const rel = `fonts/${slug(face.family)}`, licence = usable.find((f) => f.licence)?.licence;
    type[role] = { family: face.family, weight: face.weight, tracking: tracking?.[role] ?? 0, files: usable.flatMap((f) => {
      const src = `${rel}/${plainName(basename(f.path))}`;
      files.set(src, f.bytes);
      return f.weights.map((weight) => ({ src, weight, unicodeRange: bundled.get(`${face.family}|${basename(f.path)}`) ?? 'U+0000-FFFF' }));
    }) };
    if (licence) files.set(`${rel}/LICENSE.txt`, licence);
    entries[role] = { role, family: face.family, source: 'brand', licence: licence ? licenceOf(licence.toString('utf8')) : 'private-use', files: type[role].files.map((f) => f.src) };
  }
  return { type, entries, lines };
}

/** The motion half that came with a brand, planned into the folder, or the reason it is not taken. */
function takeMotion(bytes, files) {
  let half;
  try { half = JSON.parse(bytes.toString('utf8')); } catch { return 'motion.json cannot be read, so it was left out'; }
  if (!validators().motion(half)) return 'motion.json is not a motion half, so it was left out';
  if (half.sound?.profile && !isStyleName(half.sound.profile)) return `motion.json names a sound style that did not come with it (${half.sound.profile}), so it was left out`;
  files.set('motion.json', bytes);
  return 'motion.json: the motion that came with the brand (mm project new … --motion <this folder>/motion.json)';
}

/**
 * Merges the sources, applies the role rules and writes the folder. `home` is the folder's name to be, when it is made
 * under another; `name` the brand's name, else the folder's. Returns { dir, state, said }.
 */
export async function onboardBrand({ folder, from = [], color = [], slides, home, name, cwd = process.cwd() }) {
  if (!from.length) throw new UsageError('name at least one source with --from');
  const typed = color.map(parseRoleValue);
  const { light: hand, dark: handDark } = byGround(typed);
  const dir = resolve(cwd, folder);
  const fresh = isEmptyOrNew(dir);
  if (!fresh && !existsSync(join(dir, 'brand.json'))) throw new UsageError(`${dir} is not empty and holds no brand.json; name a new folder, an empty one, or a brand folder`);

  const sources = [];
  for (const f of from) {
    const m = await mapSource(f);
    const kind = m.kind === 'figma' ? 'tokens' : m.kind;
    const token = kind === 'lock' ? 'tokens' : kind;
    sources.push({ kind: token, from: f, trust: TRUST[token], mapped: m.mapped, tokens: m.tokens, given: m.given, exchange: m.given && { files: m.files, dir: m.dir } });
  }
  const source = sources.find((s) => s.given), given = source?.given;
  const measured = slides ? await measureSlides(slidePages(resolve(cwd, slides))) : source ? await exchangeSlides(source.exchange) : null;
  const base = readJson(fresh ? brandSource('paper') : join(dir, 'brand.json'), 'brand.json');
  const prev = fresh ? null : readState(dir);

  const { input, candidates } = mergeRoles(sources, hand);
  for (const role of ['surfaceInk', 'alert']) if (hand[role]) input[role] = { hex: hand[role], confidence: 'set', source: 'hand', evidence: 'typed with --color' };
  const asked = (roles) => Object.fromEntries(Object.entries(roles).map(([role, hex]) => [role, { hex, confidence: 'exact', source: 'tokens', evidence: 'named in design-lock.json' }]));
  for (const role of ['surfaceInk', 'alert']) if (!hand[role] && given?.light[role]) input[role] = asked(given.light)[role];
  const extra = [...(given?.notes ?? [])];
  let had = fresh ? null : darkInput(prev, base);
  if (given && Object.keys(given.dark).length) {
    if (given.dark.canvas && given.dark.ink) had = wholeDark(asked(given.dark), input.accent.hex);
    else extra.push('the dark colours have no background and ink to start from, so they were left out');
  }
  const dark = mergeDark(had, handDark, input.accent.hex, 'typed with --color');
  const kept = Object.fromEntries((prev?.fonts ?? []).filter((f) => f.source === 'brand').map((f) => [f.role, f]));
  const files = new Map();
  const own = given ? ownFaces(given, measured?.tracking, files) : { type: {}, entries: {}, lines: [] };
  Object.assign(kept, own.entries);
  extra.push(...own.lines);
  const merged = mergeFaces(sources);
  if (measured?.mono) merged.faces.mono = { family: measured.mono.family, generic: 'monospace', weight: 400, track: 0, evidence: 'measured on the slides' };
  const { type: standIn, typeLines } = mapFaces({ ...merged, roles: {} });
  for (const role of Object.keys(kept)) delete standIn[role];
  if (given && !fresh && !merged.faces.mono) delete standIn.mono;   // nothing named one: the brand's own stays
  const typeNotes = typeLines.filter((l) => !Object.keys(kept).some((role) => l.startsWith(`- **type.${role}**`)));

  const entries = (placed = {}) => FACE_ROLES.map((role) => kept[role] ?? (!standIn[role] ? fontEntry(dir, role, base.type[role]) : {
    role, family: standIn[role].family, source: 'stand-in', licence: bundledLicence(standIn[role]), files: (placed[role] ?? standIn[role]).files.map((f) => f.src),
  }));
  const make = (brand, placed) => {
    const { state } = reviewState({
      dir: home ?? dir, brandName: brand.name, input, candidates, fonts: entries(placed), logo: prev?.logo ?? null, dark,
      sources: sources.map(({ kind, from: f, trust }) => ({ kind, from: f, trust })),
    });
    if (given && logo) state.logo = logo;
    const half = brandWith(brand, state, { ...(placed ?? standIn), ...own.type });
    if (given?.sheet !== null && given) half.radius = radiusOf(given.sheet, half.radius);
    if (measured?.radius) half.radius = measured.radius;
    const sized = given || measured ? withMeasured(half, measured, fresh) : { brand: half, lines: [] };
    return { state, brand: checked(sized.brand), sizes: sized.lines };
  };
  const reviewed = () => reviewState({ dir, brandName: base.name, sources: [], input, candidates: {}, fonts: [], logo: null }).state.roles;
  let logo = null;
  if (given?.logo) {
    try { const l = logoFiles(given.logo.path, given.logo.bytes, reviewed()); for (const [rel, data] of l.files) if (data !== null || !fresh) files.set(rel, data); logo = l.logo; extra.push(`logo: ${given.logo.path}`); } catch (e) { if (!(e instanceof UsageError)) throw e; extra.push(`${given.logo.path} was left out: ${e.message}`); }
  }
  for (const [rel, bytes] of given?.grounds ?? []) {
    try { files.set(plainPath(rel), /\.svg$/i.test(rel) ? sanitiseSvg(bytes.toString('utf8')).svg : bytes); extra.push(`${plainPath(rel)}: a picture for the ground; it is kept, and shows once brand.json names it under ground.mark`); } catch (e) { extra.push(`${rel} was left out: ${e.message}`); }
  }
  if (given?.motion) extra.push(takeMotion(given.motion, files));
  make(base);   // the whole result is checked before anything is written

  let brand = base;
  if (fresh) ({ brand } = initBrand({ folder: dir, from: 'paper', ...(name ? { name } : {}) }));
  const placed = Object.fromEntries(Object.entries(standIn).map(([role, face]) => [role, placeBundledFace(dir, face, files)]));
  const result = make(brand, placed);
  const styled = ownStyle(dir, result.brand, files);
  files.set('brand.json', jsonText(result.brand)).set(ONBOARD, jsonText(result.state));
  commitBrand(dir, 'brand onboard', files, { title: 'Onboarded', lines: [
    'Sources:', ...result.state.sources.map((s) => `- ${s.kind} (trust ${s.trust}): ${s.from}`), '',
    ...(typed.length ? [`Typed with --color: ${typed.map(([r, h]) => `${r}=${h}`).join(', ')}`, ''] : []),
    ...reviewLines(result.state), '',
    'Type (a bundled family stands in until a brand font is added with `mm brand font`):', ...typeNotes,
    ...Object.values(own.entries).map((e) => `- **type.${e.role}** ${e.family}, from the brand's own files (licence: ${e.licence})`),
    ...(result.sizes.length ? ['', ...result.sizes] : []), ...(extra.length ? ['', 'Also:', ...extra.map((l) => `- ${l}`)] : []), ...styled,
  ] });
  const n = measured?.slides, said = !given && !slides ? [] : [measured
    ? `sizes, spacing and layout: ${measured.stated ? 'read from' : 'measured on'} ${n} slide${n === 1 ? '' : 's'}${result.brand.ask ? `; guesses to confirm: ${result.brand.ask.join(', ')}` : ''}`
    : `sizes, spacing, layout and mono font: nothing to measure them on, so ${fresh ? 'they are the shipped paper brand\'s, marked as guesses' : 'the brand keeps its own'}; --slides <file|folder> measures them on its slides`];
  return { dir, state: result.state, brand: result.brand, said };
}

function summary(dir, state, verb) {
  const said = (roles) => Object.entries(roles).map(([r, x]) => `${r} ${x.hex} (${x.confidence})`).join(', ');
  const ask = [...state.ask, ...(state.dark?.ask ?? [])];
  const fixes = Object.entries(state.roles).filter(([, x]) => x.fixed).map(([r, x]) => `${r} ${x.fixed.from} → ${x.fixed.to}`);
  return [
    `${verb} ${dir}`, `  roles: ${said(state.roles)}`, ...(state.dark ? [`  dark: ${said(state.dark.roles)}`] : []), `  fixes: ${fixes.join('; ') || 'none'}`,
    `  warnings: ${state.warnings.map((w) => w.id).join(', ') || 'none'}`,
    `  questions: ${ask.length ? `${ask.length} (${ask.map((a) => a.id).join(', ')}); the commands are in notes.md and onboard.json` : 'none'}`,
  ];
}

// ---------------------------------------------------------------- set

/** Sets roles by hand, runs the rules again over every role and rewrites brand.json, onboard.json and notes.md. */
export function setRoles({ folder, values, cwd = process.cwd() }) {
  if (!values.length) throw new UsageError('name at least one role=#hex');
  const dir = brandFolder(folder, cwd);
  const changes = values.map(parseRoleValue);
  const prev = readState(dir) ?? baselineState(dir);
  const input = rolesInput(prev);
  const old = readJson(join(dir, 'brand.json'), 'brand.json');
  const { light, dark: typedDark } = byGround(changes);
  const before = Object.fromEntries(changes.map(([role]) => [role, role.startsWith('dark.') ? prev.dark?.roles[role.slice(5)]?.hex : prev.roles[role]?.hex]));
  for (const [role, hex] of Object.entries(light)) input[role] = { hex, confidence: 'set', source: 'hand', evidence: 'typed with mm brand set' };
  const dark = mergeDark(darkInput(prev, old), typedDark, input.accent.hex, 'typed with mm brand set');
  const kept = {};
  for (const a of prev.ask) kept[a.role] = [...(kept[a.role] ?? []), ...a.options.filter((o) => o.label !== 'keep it').map((o) => ({ hex: o.value, source: 'earlier', note: o.label.replace(/^#\w+ \(|\)$/g, '') }))];
  const { state } = reviewState({ dir, brandName: prev.brand, sources: prev.sources, input, candidates: kept, fonts: prev.fonts, logo: prev.logo, dark });
  const brand = brandWith(old, state);
  const files = new Map();
  const styled = ownStyle(dir, brand, files);
  commitBrand(dir, 'brand set', files.set('brand.json', jsonText(brand)).set(ONBOARD, jsonText(state)),
    { title: 'Changed', lines: [...changeLines(changes.map(([role, hex]) => [role, before[role], hex])), '', ...reviewLines(state), ...styled] });
  return { dir, state, changes };
}

// ---------------------------------------------------------------- font

const MAGIC = {
  '.woff2': [Buffer.from('wOF2')], '.woff': [Buffer.from('wOFF')],
  '.ttf': [Buffer.from([0, 1, 0, 0]), Buffer.from('true'), Buffer.from('OTTO')], '.otf': [Buffer.from('OTTO'), Buffer.from([0, 1, 0, 0]), Buffer.from('true')],
};

function head(file, n) {
  const fd = openSync(file, 'r');
  try { const buf = Buffer.alloc(n); const read = readSync(fd, buf, 0, n, 0); return buf.subarray(0, read); } finally { closeSync(fd); }
}

/** A file's name in plain letters, digits, dots, hyphens and underscores, which every app that reads a brand takes. */
const plainName = (name) => name.normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[-.]+/, '') || 'file';
const plainPath = (rel) => rel.split('/').map(plainName).join('/');

/** Takes a font file into fonts/<family>/ with its licence and makes it the face of a role (or of display and text). */
export function addFont({ folder, file, family, role, weight = 400, license, cwd = process.cwd() }) {
  const dir = brandFolder(folder, cwd);
  if (!family) throw new UsageError('--family "<Name>" is required');
  if (!isSafeFamily(family) || !slug(family)) throw new UsageError(`--family ${JSON.stringify(family)} is not allowed: a font family is 1 to 64 letters, digits, spaces, dots, apostrophes, underscores or hyphens`);
  const roles = role === 'both' ? ['display', 'text'] : FACE_ROLES.includes(role) ? [role] : null;
  if (!roles) throw new UsageError('--role must be display, text, mono or both');
  const w = /^\d{3}$/.test(String(weight)) ? Number(weight) : NaN;
  if (!(w >= 100 && w <= 900)) throw new UsageError(`--weight must be a number from 100 to 900, not "${weight}"`);
  const src = resolve(cwd, file);
  if (!existsSync(src) || !statSync(src).isFile()) throw new UsageError(`font file not found: ${file}`);
  const ext = extname(src).toLowerCase();
  if (!MAGIC[ext]) throw new UsageError(`${basename(src)}: a font file is .woff2, .woff, .ttf or .otf`);
  const first = head(src, 4);
  if (!MAGIC[ext].some((m) => first.equals(m))) throw new UsageError(`${basename(src)} is not a ${ext.slice(1)} font file: its first bytes are wrong`);
  const licenceSrc = license ? resolve(cwd, license) : null;
  if (licenceSrc && (!existsSync(licenceSrc) || !statSync(licenceSrc).isFile())) throw new UsageError(`licence file not found: ${license}`);

  const rel = `fonts/${slug(family)}`;
  const licenceTarget = join(dir, rel, 'LICENSE.txt');
  const licenceText = licenceSrc ? readFileSync(licenceSrc, 'utf8') : existsSync(licenceTarget) ? readFileSync(licenceTarget, 'utf8') : null;
  const licence = licenceText === null ? 'private-use' : licenceOf(licenceText);
  const fileRel = `${rel}/${plainName(basename(src))}`;

  const brand = readJson(join(dir, 'brand.json'), 'brand.json');
  for (const r of roles) {
    const old = brand.type[r];
    const entry = { src: fileRel, weight: w, unicodeRange: 'U+0000-FFFF' };
    const files = old?.family === family ? [...old.files.filter((f) => f.src !== fileRel), entry] : [entry];
    brand.type[r] = { ...old, family, weight: old?.family === family ? old.weight : w, files };
  }
  checked(brand);
  const state = readState(dir) ?? baselineState(dir);
  const fonts = FACE_ROLES.map((r) => state.fonts.find((f) => f.role === r) ?? fontEntry(dir, r, readJson(join(dir, 'brand.json')).type[r]));
  for (const r of roles) fonts[FACE_ROLES.indexOf(r)] = { role: r, family, source: 'brand', licence, files: brand.type[r].files.map((f) => f.src) };

  const files = new Map([[fileRel, readFileSync(src)], [ONBOARD, jsonText({ ...state, fonts })]]);
  const styled = ownStyle(dir, brand, files);
  files.set('brand.json', jsonText(brand));
  if (licenceSrc) files.set(`${rel}/LICENSE.txt`, readFileSync(licenceSrc));
  commitBrand(dir, 'brand font', files, { title: 'Font added', lines: [
    `- ${roles.join(' and ')}: ${family}, weight ${w}, ${fileRel}`, `- licence: ${licence}${licence === 'private-use' ? ' (no licence granting more was found: use it for this brand only, and do not pass the file on)' : ''}`, ...styled,
  ] });
  return { dir, licence, roles };
}

// ---------------------------------------------------------------- logo

const PICTURES = { '.png': 'png', '.jpg': 'jpg', '.jpeg': 'jpg', '.webp': 'webp' };
const pictureKind = (b) => (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'png' : b.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')) ? 'jpg'
  : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null);

/** The files a logo becomes: { files, fills, lines }. An SVG is cleaned, gets a one-colour copy and a role for each colour; a picture is kept as it is. The logo it replaces goes. */
export function logoFiles(src, bytes, roles) {
  const ext = extname(src).toLowerCase(), files = new Map(LOGO_FILES.map((f) => [f, null]));
  if (PICTURES[ext]) {
    if (pictureKind(bytes) !== PICTURES[ext]) throw new UsageError(`${basename(src)} is not a ${ext.slice(1)} picture: its first bytes are wrong`);
    const file = `logo/logo.${PICTURES[ext]}`;
    files.set(file, bytes);
    return { files, logo: { file, mono: null, fills: {} }, lines: ['- a picture, kept as it is; it has no one-colour copy, and its colours follow no role (an SVG gives both)'] };
  }
  if (ext !== '.svg') throw new UsageError(`${basename(src)}: a logo is an SVG, PNG, JPG or WebP file`);
  const { svg, colors } = sanitiseSvg(bytes.toString('utf8'));
  const palette = colourMap(roles);
  const fills = {}; const far = [];
  for (const hex of colors) {
    const near = nearestPaint(parseHex(hex), palette);
    const nearest = Object.keys(palette).filter((r) => r !== 'surfaceInk' && r !== 'alert').map((r) => [r, deltaE(hex, palette[r])]).sort((a, b) => a[1] - b[1])[0];
    fills[hex] = typeof near.part === 'string' ? near.part : nearest[0];
    if (nearest[1] > 12) far.push(`- ${hex} is ΔE ${nearest[1].toFixed(1)} from the nearest role (${nearest[0]}); it is kept as drawn in logo.svg and has no role to follow in a re-coloured brand`);
  }
  files.set('logo/logo.svg', svg).set('logo/logo-mono.svg', monoSvg(svg));
  return { files, logo: { file: 'logo/logo.svg', mono: 'logo/logo-mono.svg', fills }, lines: [
    '- cleaned: no script, no foreign content, no handlers, nothing that reaches outside the file; a viewBox in place of a fixed size',
    `- colours to roles: ${Object.entries(fills).map(([h, r]) => `${h} → ${r}`).join(', ') || 'none (the logo paints with the page colour)'}`, ...far,
  ] };
}

/** Takes a logo into logo/ and records it in onboard.json. */
export function addLogo({ folder, file, cwd = process.cwd() }) {
  const dir = brandFolder(folder, cwd);
  const src = resolve(cwd, file);
  if (!existsSync(src) || !statSync(src).isFile()) throw new UsageError(`logo file not found: ${file}`);
  const state = readState(dir) ?? baselineState(dir);
  const { files, logo, lines } = logoFiles(src, readFileSync(src), state.roles);
  files.set(ONBOARD, jsonText({ ...state, logo }));
  const brand = readJson(join(dir, 'brand.json'), 'brand.json');
  const styled = ownStyle(dir, brand, files);
  if (styled.length) files.set('brand.json', jsonText(brand));
  commitBrand(dir, 'brand logo', files, { title: 'Logo added', lines: [...lines, ...styled] });
  return { dir, ...logo };
}

// ---------------------------------------------------------------- finished sounds

const SOUND_EXT = ['wav', 'mp3', 'm4a', 'flac', 'ogg'];
/** The licence a text beside a sound states: CC0 or CC BY as a sound record writes them, else what a font's would. */
const soundLicence = (text) => (/CC0|Creative Commons Zero/i.test(text) ? 'CC0-1.0' : /(?:CC[ -]BY|Creative Commons Attribution)[ -](?:International )?([234]\.\d)/i.exec(text)?.[1].replace(/^/, 'CC-BY-') ?? licenceOf(text));

/** Takes a finished sound into sounds/ with its licence and lists it with its title and use; the same title again replaces it. */
export function addSound({ folder, file, title, use, license, cwd = process.cwd() }) {
  const dir = brandFolder(folder, cwd);
  if (!title || !slug(title) || title.length > 80) throw new UsageError('--title "<name>" is required: 1 to 80 characters with a letter or a digit');
  if (!SOUND_USES.includes(use)) throw new UsageError('--use must be opening, waiting, closing or other');
  const src = resolve(cwd, file);
  if (!existsSync(src) || !statSync(src).isFile()) throw new UsageError(`sound file not found: ${file}`);
  const ext = extname(src).toLowerCase().slice(1);
  if (!SOUND_EXT.includes(ext)) throw new UsageError(`${basename(src)}: a sound is a .${SOUND_EXT.join(', .')} file`);
  if (sniff(head(src, 12)) !== ext) throw new UsageError(`${basename(src)} is not a ${ext} sound: its first bytes are wrong`);
  const licenceSrc = license ? resolve(cwd, license) : null;
  if (licenceSrc && (!existsSync(licenceSrc) || !statSync(licenceSrc).isFile())) throw new UsageError(`licence file not found: ${license}`);

  const stem = `sounds/${slug(title)}`, licenceRel = `${stem}.LICENSE.txt`;
  const licence = licenceSrc ? soundLicence(readFileSync(licenceSrc, 'utf8')) : 'private-use';
  const before = readSounds(dir), mine = (s) => s.file.replace(/\.\w+$/, '') === stem;
  const files = new Map(before.filter(mine).map((s) => [s.file, null]));
  if (licenceSrc || existsSync(join(dir, licenceRel))) files.set(licenceRel, licenceSrc ? readFileSync(licenceSrc) : null);
  files.set(`${stem}.${ext}`, readFileSync(src));
  files.set(SOUNDS_FILE, jsonText({ sounds: [...before.filter((s) => !mine(s)), { file: `${stem}.${ext}`, title, use, licence }] }));
  const brand = readJson(join(dir, 'brand.json'), 'brand.json');
  const styled = ownStyle(dir, brand, files);
  if (styled.length) files.set('brand.json', jsonText(brand));
  commitBrand(dir, 'brand sound', files, { title: 'Sound added', lines: [`- ${fenceLine(title, 'title')} (${use}), ${stem}.${ext}, licence: ${licence}${licence === 'private-use' ? ' (use it for this brand only, and do not pass the file on)' : ''}`, ...styled] });
  return { dir, licence };
}

// ---------------------------------------------------------------- sound style

/** Gives the brand its own copy of a sound style (a name in styles/sound/, or a file); with no `ref`, the engine's present version of the one it has. */
export function setSoundStyle({ folder, ref, cwd = process.cwd() }) {
  const dir = brandFolder(folder, cwd);
  const brand = readJson(join(dir, 'brand.json'), 'brand.json');
  const there = `the styles in styles/sound/ are: ${soundStyles().join(', ') || 'none'}`;
  if (!ref) {
    const now = styleStatus(dir, brand);
    if (!now) throw new UsageError(`${dir} has no sound style yet; name one. ${there}`);
    if (now.from === 'file') throw new UsageError(`the sound style ${now.style} came from a file, so the engine has no newer one; name a style or a file. ${there}`);
    if (!soundStyles().includes(now.style)) throw new UsageError(`the engine no longer has the sound style ${now.style}; ${now.own ? 'the brand keeps its own copy. To change it, name' : 'name'} another. ${there}`);
    if (now.own && !now.newer) return { dir, style: now.style, changed: false };
    ref = now.style;
  }
  const style = readStyle(ref, isStyleName(ref) ? dir : cwd);
  brand.sound = { ...brand.sound, profile: STYLE_FILE };
  const files = new Map([...styleFiles(style), ['brand.json', jsonText(checked(brand))]]);
  commitBrand(dir, 'brand sound-style', files, { title: 'Sound style set', lines: [`- ${style.source.style}, ${style.source.from === 'engine' ? `as Motion Machine ${style.source.engine} has it` : 'from a file'}; the brand's own copy is ${STYLE_FILE}`] });
  return { dir, style: style.source.style, changed: true };
}

// ---------------------------------------------------------------- command line

const OPTIONS = {
  onboard: { from: { type: 'string', multiple: true }, slides: { type: 'string' }, color: { type: 'string', multiple: true } },
  set: {},
  font: { family: { type: 'string' }, role: { type: 'string' }, weight: { type: 'string' }, license: { type: 'string' } },
  logo: {},
  sound: { title: { type: 'string' }, use: { type: 'string' }, license: { type: 'string' } },
  'sound-style': {},
  undo: {},
};

export async function main(argv) {
  const [sub, ...rest] = argv;
  if (!OPTIONS[sub]) throw new UsageError(`expected ${GROUP_USAGE.brand.filter((s) => OPTIONS[s]).join(' | ')}\n${usageText('brand')}`);
  let parsed;
  try { parsed = parseArgs({ args: rest, options: OPTIONS[sub], allowPositionals: true }); } catch (e) { throw new UsageError(`${e.message}\n${usageText(`brand ${sub}`)}`); }
  const { values, positionals } = parsed;
  const need = { onboard: 1, set: 2, font: 2, logo: 2, sound: 2, undo: 1 }[sub];
  if (sub === 'set' ? positionals.length < 2 : sub === 'sound-style' ? positionals.length < 1 || positionals.length > 2 : positionals.length !== need) throw new UsageError(`${{ onboard: 'name the brand folder', set: 'name the brand folder and at least one role=#hex', font: 'name the brand folder and the font file', logo: 'name the brand folder and the SVG file', sound: 'name the brand folder and the sound file', 'sound-style': 'name the brand folder and, to set one, a sound style or its file', undo: 'name the brand folder' }[sub]}\n${usageText(`brand ${sub}`)}`);

  if (sub === 'onboard') {
    const { dir, state, said } = await onboardBrand({ folder: positionals[0], ...values });
    console.log([...summary(dir, state, 'onboarded'), ...said.map((l) => `  ${l}`), `  next: mm brand sheet "${dir}"`].join('\n'));
  } else if (sub === 'set') {
    const { dir, state, changes } = setRoles({ folder: positionals[0], values: positionals.slice(1) });
    console.log([...summary(dir, state, `set ${changes.map(([r, h]) => `${r}=${h}`).join(' ')} in`),
      ...(existsSync(join(dir, 'sheets', 'review.html')) && GROUP_USAGE.brand.includes('sheet') ? [`  the review sheet is out of date: run \`mm brand sheet "${dir}"\` to refresh it`] : [])].join('\n'));
  } else if (sub === 'font') {
    const { dir, licence, roles } = addFont({ folder: positionals[0], file: positionals[1], ...values });
    console.log(`added ${values.family} as the ${roles.join(' and ')} face of ${dir} (licence: ${licence})`);
  } else if (sub === 'sound') {
    const { dir, licence } = addSound({ folder: positionals[0], file: positionals[1], ...values });
    console.log(`added the sound ${values.title} (${values.use}) to ${dir} (licence: ${licence})`);
  } else if (sub === 'sound-style') {
    const { dir, style, changed } = setSoundStyle({ folder: positionals[0], ref: positionals[1] });
    console.log(changed ? `the sound style of ${dir} is ${style}; its own copy is ${STYLE_FILE}` : `the sound style of ${dir} is already the engine's present ${style}; nothing changed`);
  } else if (sub === 'undo') {
    const dir = brandFolder(positionals[0]);
    console.log(`put ${dir} back to what it was before ${undoBrand(dir)}\n  run it again to bring the change back`);
  } else {
    const { dir, fills, mono } = addLogo({ folder: positionals[0], file: positionals[1] });
    console.log(`added the logo to ${dir}: ${!mono ? 'a picture, kept as it is, without a one-colour copy' : Object.entries(fills).map(([h, r]) => `${h} → ${r}`).join(', ') || 'no fixed colours'}`);
  }
  return 0;
}

runMain(import.meta, () => main(process.argv.slice(2)));
