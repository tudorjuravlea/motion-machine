// A brand folder as one file, and back (SPEC §8):
//   mm brand export <folder> [--out <file>.zip] [--motion <name|path>] [--with-notes]
//   mm brand import <file|folder> <new-folder> [--slides <file|folder>]
// The zip holds the brand's own files at their usual paths, the exchange files other apps read (brand-exchange.mjs)
// and manifest.json, the list of everything in it. A zip is taken as made by a stranger: it is checked in memory, laid
// out beside the target, checked again as a brand and only then given its name, so a refusal leaves nothing.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { resolveHalf } from './compose.mjs';
import { brandPlaces } from './brand-init.mjs';
import { onboardBrand } from './brand-onboard.mjs';
import { BEFORE, jsonText } from './lib/brand-files.mjs';
import { exchangeFiles, exchangeProblems, folderFiles, LOCK_FILE, openExchange, readExchange } from './lib/brand-exchange.mjs';
import { adoptedState, brandFolder, checked, licenceOf, readJson } from './lib/brand-onboard.mjs';
import { engineVersion, logoOf, ownStyle, readSounds, readStyle, sha256, styleFiles } from './lib/brand-sound.mjs';
import { GROUP_USAGE, UsageError, runMain, slug, usageText } from './lib/cli.mjs';
import { insideDir, listInside, readInside, writeInside } from './lib/path-safe.mjs';
import { isStyleName, loadProfile } from './lib/sound-profile.mjs';
import { unsafeStyleValues } from './lib/style-values.mjs';
import { sanitiseSvg } from './lib/svg-logo.mjs';
import { validators } from './lib/validate.mjs';
import { LIMITS, readZip, writeZip } from './lib/zip.mjs';

const FORMAT = 'motion-machine-brand', VERSION = 1, MANIFEST = 'manifest.json';
const MOTION_STYLE = 'sounds/motion-style.json';
/** What of a brand folder goes into a zip; the notes, the facts and the sources only when asked for. Anything else stays and is named. */
const OWN = /^(brand\.json|motion\.json|(fonts|ground|logo|sounds|imagery)\/.+)$/, NOTES = /^(notes\.md|facts\.md|sources\/.+)$/;
const isSvg = (path) => /\.svg$/i.test(path);
const hidden = (path) => path.split('/').some((p) => p.startsWith('.'));

// ---------------------------------------------------------------- what a brand folder must be

/** Every file a half names, as [what it is, path as written]. */
const namedFiles = (brand) => [
  ...Object.values(brand.type).flatMap((f) => f.files.map((x) => ['font file', x.src])),
  ...(brand.ground?.mark?.src ? [['ground mark', brand.ground.mark.src]] : []),
  ...(brand.sound?.profile && !isStyleName(brand.sound.profile) ? [['sound style', brand.sound.profile]] : []),
  ...(brand.imagery?.references ?? []).map((r) => ['reference picture', r]),
];

/** Checks that `dir` is a whole brand: its half valid and safe, every file it names inside the folder and there, its sounds and motion usable. */
function checkWhole(dir) {
  const brand = checked(readJson(join(dir, 'brand.json'), 'brand.json'));
  const unsafe = unsafeStyleValues(brand);
  if (unsafe.length) throw new UsageError(`brand.json has values that cannot go into a style: ${unsafe.join('; ')}`);
  for (const [what, path] of namedFiles(brand)) {
    if (!existsSync(insideDir(dir, path))) throw new UsageError(`the ${what} named by brand.json is not in the folder: ${path}`);
    readInside(dir, path);   // a link is not followed
  }
  if (brand.sound?.profile) loadProfile(brand.sound.profile, dir);
  readSounds(dir);
  const v = validators();
  if (existsSync(join(dir, 'motion.json'))) {
    const motion = readJson(join(dir, 'motion.json'), 'motion.json');
    if (!v.motion(motion)) throw new UsageError(`motion.json is not a motion half: ${(v.motion.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message}`).join('; ')}`);
    if (motion.sound?.profile && !isStyleName(motion.sound.profile)) { insideDir(dir, motion.sound.profile); loadProfile(motion.sound.profile, dir); }
  }
  return brand;
}

// ---------------------------------------------------------------- export

/** The motion half that travels as motion.json, its text as written; a sound style it names goes with it. */
function motionText(dir, motion, files) {
  const file = motion ? resolveHalf('motion', motion) : existsSync(join(dir, 'motion.json')) ? join(dir, 'motion.json') : resolveHalf('motion', 'calm');
  const text = readFileSync(file, 'utf8'), half = JSON.parse(text);
  const v = validators();
  if (!v.motion(half)) throw new UsageError(`${file} is not a motion half`);
  const profile = half.sound?.profile;
  if (!profile || (file === join(dir, 'motion.json') && !isStyleName(profile))) return text;
  for (const [rel, data] of styleFiles(readStyle(profile, dirname(file)), MOTION_STYLE)) files.set(rel, Buffer.from(data));
  half.sound.profile = MOTION_STYLE;
  return jsonText(half);
}

/** Writes the brand folder as one zip; returns { out, left, unlicensed, problems, cleaned, count, size }. */
export function exportBrand({ folder, out, motion, withNotes = false, cwd = process.cwd() }) {
  const dir = brandFolder(folder, cwd);
  checkWhole(dir);
  const brand = readJson(join(dir, 'brand.json'), 'brand.json');
  const target = resolve(cwd, out ?? `${brand.name}-brand.zip`);
  if (!/\.zip$/i.test(target)) throw new UsageError(`--out names a .zip file, not ${basename(target)}`);
  if (existsSync(target)) throw new UsageError(`${target} is there already; name another file with --out, or move it away`);

  const { files: all, links } = listInside(dir, { skip: (rel) => rel === BEFORE || /^(projects|sheets)$/.test(rel) });
  const takes = (rel) => !hidden(rel) && rel !== 'logo/README.md' && (OWN.test(rel) || (withNotes && NOTES.test(rel)));
  const files = new Map(), cleaned = [];
  for (const rel of all.filter(takes)) {
    const bytes = readInside(dir, rel);
    if (!isSvg(rel)) { files.set(rel, bytes); continue; }
    const svg = Buffer.from(sanitiseSvg(bytes.toString('utf8')).svg);
    if (!svg.equals(bytes)) cleaned.push(rel);
    files.set(rel, svg);
  }
  const style = new Map();
  if (ownStyle(dir, brand, style).length) { for (const [rel, data] of style) files.set(rel, Buffer.from(data)); files.set('brand.json', Buffer.from(jsonText(brand))); }
  for (const [what, path] of namedFiles(brand)) if (![...files.keys()].includes(path.replace(/^\.\//, ''))) throw new UsageError(`the ${what} ${path} does not lie where a brand folder keeps it (fonts/, ground/, sounds/, imagery/); make a folder from this half with: mm brand init <folder> --from "${join(dir, 'brand.json')}"`);
  const own = new Map(files);
  for (const [rel, data] of exchangeFiles(brand, own, motionText(dir, motion, files))) files.set(rel, data);

  const list = [...files].map(([path, b]) => ({ path, size: b.length, sha256: sha256(b) })).sort((a, b) => (a.path < b.path ? -1 : 1));
  files.set(MANIFEST, Buffer.from(jsonText({ format: FORMAT, version: VERSION, engine: engineVersion(), files: list })));
  const bytes = writeZip(files);
  readZip(bytes);   // what goes out must be something import takes: the names and the limits, checked the same way
  const licence = (rel) => { const f = join(dir, dirname(rel), 'LICENSE.txt'); return existsSync(f) ? licenceOf(readFileSync(f, 'utf8')) : 'private-use'; };
  const unlicensed = [
    ...new Set(Object.values(brand.type).filter((f) => f.files.some((x) => licence(x.src) === 'private-use')).map((f) => `the font ${f.family}`)),
    ...readSounds(dir).filter((s) => s.licence === 'private-use').map((s) => `the sound ${s.title}`),
  ];
  const top = (rel) => (rel.includes('/') && !OWN.test(rel) ? `${rel.split('/')[0]}/` : rel);
  const left = [...new Set([...['projects', 'sheets'].filter((d) => existsSync(join(dir, d))).map((d) => `${d}/`), ...all.filter((r) => !takes(r) && !hidden(r) && r !== 'logo/README.md').map(top), ...links.map((l) => `${l} (a link)`)])];
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes, { flag: 'wx' });
  return { out: target, left, unlicensed, cleaned, problems: exchangeProblems(files, brand), count: files.size, size: bytes.length };
}

// ---------------------------------------------------------------- import

/** Checks the files of a zip against its manifest: the same files, each of the size and SHA-256 it says. */
function checkManifest(files) {
  let m;
  try { m = JSON.parse(files.get(MANIFEST).toString('utf8')); } catch (e) { throw new UsageError(`${MANIFEST} cannot be read: ${e.message}`); }
  if (m?.format !== FORMAT || !Number.isInteger(m.version) || !Array.isArray(m.files)) throw new UsageError(`${MANIFEST} is not the list of a brand made by mm brand export`);
  if (m.version > VERSION) throw new UsageError(`the zip was made by a newer Motion Machine (${String(m.engine).slice(0, 40)}); update this one to read it`);
  const listed = new Map(m.files.map((f) => [f?.path, f]));
  for (const [path, f] of listed) {
    const b = files.get(path);
    if (!b) throw new UsageError(`${String(path).slice(0, 120)} is in ${MANIFEST} but missing from the zip`);
    if (b.length !== f.size) throw new UsageError(`${path} is not the size ${MANIFEST} says; the file was changed or damaged`);
    if (sha256(b) !== f.sha256) throw new UsageError(`${path} does not match its SHA-256 in ${MANIFEST}; the file was changed or damaged`);
  }
  for (const path of files.keys()) if (path !== MANIFEST && !listed.has(path)) throw new UsageError(`${path} is in the zip but not in ${MANIFEST}`);
}

/** Runs `fill(stage)` on a new folder beside `target` and gives it the target's name when it succeeds; on any error nothing is left. */
async function allOrNothing(target, fill) {
  if (existsSync(target) && (!statSync(target).isDirectory() || readdirSync(target).length)) throw new UsageError(`${target} is not empty; name a new folder, or an empty one`);
  const made = mkdirSync(dirname(target), { recursive: true });
  let stage = null;
  try {
    stage = mkdtempSync(`${target}.part-`);
    const result = await fill(stage);
    if (existsSync(target)) rmdirSync(target);
    renameSync(stage, target);
    return result;
  } catch (e) {
    if (stage) rmSync(stage, { recursive: true, force: true });
    if (made) rmSync(made, { recursive: true, force: true });
    throw e;
  }
}

/** Lays out the files of our own zip in `stage`, the folder that will be `home`, and checks them as a brand. */
function layOut(files, stage, home) {
  checkManifest(files);
  if (!files.has('brand.json')) throw new UsageError('the zip has no brand.json');
  const ignored = [];
  for (const [path, bytes] of files) {
    if (hidden(path) || !(OWN.test(path) || NOTES.test(path))) { if (path !== MANIFEST && path !== LOCK_FILE && !path.startsWith('assets/')) ignored.push(path); continue; }
    writeInside(stage, path, isSvg(path) ? sanitiseSvg(bytes.toString('utf8')).svg : bytes);
  }
  const brand = checkWhole(stage);
  const state = join(stage, 'sources', 'onboard.json');
  if (existsSync(state)) writeFileSync(state, jsonText(adoptedState(home, brand, readJson(state, 'sources/onboard.json'), logoOf(stage))));
  brandPlaces(stage, brand.name);
  return { name: brand.name, ignored };
}

/** The files of a brand made by brand export, from its zip or from the folder it was unpacked into; null when `src` is not one. */
function wholeBrand(src) {
  if (statSync(src).isDirectory()) return existsSync(join(src, MANIFEST)) && existsSync(join(src, 'brand.json')) ? folderFiles(src, () => true) : null;
  if (!/\.zip$/i.test(src)) return null;
  if (statSync(src).size > LIMITS.total) throw new UsageError(`${basename(src)} is larger than anything a brand needs`);
  const files = readZip(readFileSync(src));
  if (!files.has(MANIFEST) && !files.has(LOCK_FILE)) throw new UsageError(`${basename(src)} is not a brand: it has neither ${MANIFEST} (a brand made by mm brand export) nor ${LOCK_FILE} at its top`);
  return files.has(MANIFEST) ? files : null;
}

/** Makes a brand folder from a brand's zip, or from an exchange form (a zip, a folder or a token file); returns { dir, name, ignored, said }. */
export async function importBrand({ file, folder, slides, cwd = process.cwd() }) {
  const src = resolve(cwd, file), dir = resolve(cwd, folder);
  if (!existsSync(src)) throw new UsageError(`not found: ${file}`);
  const files = wholeBrand(src);
  if (files) {
    if (slides) throw new UsageError('a brand made by mm brand export has its own sizes, so --slides has nothing to measure; to measure them again: mm brand onboard <folder> --from <file> --slides <slides>');
    return { dir, said: [], ...await allOrNothing(dir, (stage) => layOut(files, stage, dir)) };
  }
  const exchange = openExchange(src);
  if (!exchange) throw new UsageError(`${file} is not a brand: name a zip made by mm brand export, or a ${LOCK_FILE}, or a folder or a zip with one at its top`);
  const name = slug(readExchange(exchange).name ?? '');
  const result = await allOrNothing(dir, async (stage) => {
    const { brand, said } = await onboardBrand({ folder: stage, home: dir, from: [src], slides, name: /[a-z].*[a-z]/.test(name) ? name : slug(basename(dir)), cwd });
    rmSync(join(stage, BEFORE), { recursive: true, force: true });   // the version before is the empty start, nothing to go back to
    return { name: brand.name, said, ignored: [] };
  });
  return { dir, ...result };
}

// ---------------------------------------------------------------- command line

const OPTIONS = {
  export: { out: { type: 'string' }, motion: { type: 'string' }, 'with-notes': { type: 'boolean' } },
  import: { slides: { type: 'string' } },
};

export async function main(argv) {
  const [sub, ...rest] = argv;
  if (!OPTIONS[sub]) throw new UsageError(`expected ${GROUP_USAGE.brand.filter((s) => OPTIONS[s]).join(' | ')}\n${usageText('brand')}`);
  let parsed;
  try { parsed = parseArgs({ args: rest, options: OPTIONS[sub], allowPositionals: true }); } catch (e) { throw new UsageError(`${e.message}\n${usageText(`brand ${sub}`)}`); }
  const { values, positionals } = parsed;
  if (sub === 'export') {
    if (positionals.length !== 1) throw new UsageError(`name the brand folder\n${usageText('brand export')}`);
    const r = exportBrand({ folder: positionals[0], out: values.out, motion: values.motion, withNotes: values['with-notes'] });
    console.log([`wrote ${r.out} (${r.count} files, ${(r.size / 1e6).toFixed(1)} MB)`,
      `  left out: ${r.left.join(', ') || 'nothing'}${values['with-notes'] ? '' : ' (--with-notes puts notes.md, facts.md and sources/ in)'}`,
      ...(r.cleaned.length ? [`  cleaned as a logo is (no script, nothing from outside the file): ${r.cleaned.join(', ')}`] : []),
      ...(r.unlicensed.length ? [`  no licence that lets others use it was found (private-use): ${r.unlicensed.join(', ')}; send the file only to people who may use them`] : []),
      ...(r.problems.length ? [`  an app that reads ${LOCK_FILE} may refuse this file: ${r.problems.join('; ')}`] : []),
    ].join('\n'));
  } else {
    if (positionals.length !== 2) throw new UsageError(`name the zip, folder or token file, and the new folder\n${usageText('brand import')}`);
    const r = await importBrand({ file: positionals[0], folder: positionals[1], ...values });
    console.log([`made ${r.dir} (brand ${r.name})`, ...r.said.map((l) => `  ${l}`), ...(r.ignored.length ? [`  not taken: ${r.ignored.join(', ')}`] : []), `  next: mm brand sheet "${r.dir}"`].join('\n'));
  }
  return 0;
}

runMain(import.meta, () => main(process.argv.slice(2)));
