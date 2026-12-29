// The files a brand names beside its fonts and ground mark: its sound style (a sound profile, SPEC §9), its finished
// sounds, its logo and the pictures it gives generators. A brand holds its own copy of its sound style from the moment it names one, also of a
// style that ships with the engine: sounds/style.json, with sounds/style.source.json saying where it came from. The
// styles there are is always what is in styles/sound/; nothing here knows how many ship or what they are called.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { ROOT } from './browser.mjs';
import { jsonText } from './brand-files.mjs';
import { UsageError } from './cli.mjs';
import { isStyleName, loadProfile, profileFile, soundStyles } from './sound-profile.mjs';

export const STYLE_FILE = 'sounds/style.json';
export const SOURCE_FILE = 'sounds/style.source.json';
/** The list of a brand's finished sounds (a jingle, a hold loop), kept beside the files: { sounds: [{ file, title, use, licence }] }. */
export const SOUNDS_FILE = 'sounds/sounds.json';
export const SOUND_USES = ['opening', 'waiting', 'closing', 'other'];
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const engineVersion = () => JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;

/** The record beside a style file, when there is a usable one: { style, from, engine, sha256 }. */
function recordBeside(file) {
  let r;
  try { r = JSON.parse(readFileSync(join(dirname(file), `${basename(file, '.json')}.source.json`), 'utf8')); } catch { return null; }
  if (!isStyleName(r?.style) || !['engine', 'file'].includes(r.from) || !/^[0-9a-f]{64}$/.test(r.sha256)) return null;
  return { style: r.style, from: r.from, engine: typeof r.engine === 'string' ? r.engine.slice(0, 40) : null, sha256: r.sha256 };
}

/** The style a reference names (a shipped name, or a path from `base`), read and validated: { bytes, source }. Throws naming the styles there are. */
export function readStyle(ref, base) {
  const { name } = loadProfile(ref, base);
  const file = profileFile(ref, base), bytes = readFileSync(file);
  if (isStyleName(ref)) return { bytes, source: { style: ref, from: 'engine', engine: engineVersion(), sha256: sha256(bytes) } };
  return { bytes, source: recordBeside(file) ?? { style: name, from: 'file', engine: null, sha256: sha256(bytes) } };
}

/** The two files a style becomes in a brand folder or a skill: [[path, bytes], [path, record]]. */
export const styleFiles = ({ bytes, source }, file = STYLE_FILE) => [[file, bytes], [file.replace(/\.json$/, '.source.json'), jsonText(source)]];

const outside = (dir, ref) => { const r = relative(resolve(dir), resolve(dir, ref)); return r.startsWith('..') || isAbsolute(r); };

/** Gives a brand folder its own copy of the style it names, when it only names one: adds the files to `files`, points `brand` at the copy and returns the line for the notes. */
export function ownStyle(dir, brand, files) {
  const ref = brand.sound?.profile;
  if (!ref || !(isStyleName(ref) || outside(dir, ref))) return [];
  let style;
  try { style = readStyle(ref, dir); } catch (e) { throw new UsageError(`${e.message}. Give the brand another one first: mm brand sound-style "${dir}" <name|file>`); }
  for (const [rel, data] of styleFiles(style)) files.set(rel, data);
  brand.sound = { ...brand.sound, profile: STYLE_FILE };
  return ['', `The brand named the sound style ${style.source.style}; it now has its own copy, ${STYLE_FILE}.`];
}

/** What the review says about a brand's sound style: { style, from, engine, own, newer, gone }, or null when it names none. */
export function styleStatus(dir, brand) {
  const ref = brand.sound?.profile;
  if (!ref) return null;
  const own = !isStyleName(ref), file = profileFile(ref, dir);
  if (!existsSync(file)) return { style: ref, from: own ? 'file' : 'engine', engine: null, own, newer: false, gone: true };
  const source = own ? readStyle(ref, dir).source : { style: ref, from: 'engine', engine: engineVersion() };
  const theirs = source.from === 'engine' && soundStyles().includes(source.style) ? sha256(readFileSync(profileFile(source.style))) : null;
  return { style: source.style, from: source.from, engine: source.engine, own, newer: own && theirs !== null && theirs !== source.sha256, gone: false };
}

/** Finds the pictures a half gives generators (`imagery.references`): [[path under `folder`, absolute source]] in order; throws on a missing one. */
export function pictureFiles(references, base, folder = 'imagery') {
  const used = new Set();
  return (references ?? []).map((src) => {
    const abs = resolve(base, src);
    if (!existsSync(abs) || !statSync(abs).isFile()) throw new UsageError(`the reference picture is missing: ${src} (imagery.references, looked for ${abs})`);
    const ext = extname(abs), stem = basename(abs, ext);
    let name = `${stem}${ext}`;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${stem}-${n}${ext}`;
    used.add(name.toLowerCase());
    return [`${folder}/${name}`, abs];
  });
}

/** The finished sounds of a brand folder, as sounds/sounds.json lists them; an entry that is not one, or whose file is gone, is an error. */
export function readSounds(dir) {
  const file = join(dir, SOUNDS_FILE);
  if (!existsSync(file)) return [];
  let list;
  try { list = JSON.parse(readFileSync(file, 'utf8')).sounds; } catch (e) { throw new UsageError(`${SOUNDS_FILE}: ${e.message}`); }
  if (!Array.isArray(list)) throw new UsageError(`${SOUNDS_FILE} lists no sounds`);
  return list.map((s) => {
    if (!/^sounds\/[a-z0-9-]+\.(wav|mp3|m4a|flac|ogg)$/.test(s?.file) || typeof s.title !== 'string' || !SOUND_USES.includes(s.use) || typeof s.licence !== 'string') throw new UsageError(`${SOUNDS_FILE} has an entry that is not a sound: ${JSON.stringify(s).slice(0, 120)}`);
    if (!existsSync(join(dir, s.file))) throw new UsageError(`${SOUNDS_FILE} names ${s.file}, which is not there`);
    return { file: s.file, title: s.title, use: s.use, licence: s.licence };
  });
}

/** Where `mm brand logo` keeps a logo, as paths in the brand folder: a cleaned SVG with its one-colour copy, or a picture. */
export const LOGO_FILES = ['logo/logo.svg', 'logo/logo-mono.svg', 'logo/logo.png', 'logo/logo.jpg', 'logo/logo.webp'];
/** The logo of a brand folder, { file, mono } with null for what it has not. */
export function logoOf(dir) {
  const has = LOGO_FILES.filter((f) => existsSync(join(dir, f)));
  return { file: has.find((f) => f !== 'logo/logo-mono.svg') ?? null, mono: has.includes('logo/logo.svg') && has.includes('logo/logo-mono.svg') ? 'logo/logo-mono.svg' : null };
}
