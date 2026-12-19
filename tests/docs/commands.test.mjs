// The prose documents tell a reader which commands to type. cli-spec.test.mjs keeps SPEC §8 and USAGE
// table in step; this test reads every document's code spans and code blocks and checks that each
// `mm <verb>` is a real verb and each `--flag` after it is one that verb's usage line lists, so a
// renamed verb or a dropped flag cannot stay in the documents unnoticed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GROUP_USAGE, USAGE } from '../../scripts/lib/cli.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---- what a verb is ----
const BEATS_SUBS = new Set(['fit']);   // `mm beats <sub>`; the first word of plain `mm beats` is a track
const SOUND_SUBS = new Set(['mine', 'clone', 'find', 'fetch', 'suggest']);   // `mm sound <sub>`; the first word of plain `mm sound` is a piece
const usageFlags = (key) => new Set(USAGE[key][0].match(/--[a-z][a-z0-9-]*/g) ?? []);

/** The command key a verb word and its next word name, or an error: `['pattern','stills']` → `pattern stills`. */
function resolveKey(words) {
  const [v, s] = words;
  if (!v || !/^[a-z][a-z0-9-]*$/.test(v)) return { skip: true };           // `<verb>`, `…`, `--help`, `--version`: a placeholder, not a mention
  if (GROUP_USAGE[v]) {
    if (!s || !/^[a-z][a-z0-9-]*$/.test(s)) return { key: v };             // the group alone, or a placeholder where the subcommand goes
    return GROUP_USAGE[v].includes(s) ? { key: `${v} ${s}` } : { bad: `${v} ${s}` };
  }
  if (v === 'sound' && SOUND_SUBS.has(s)) return { key: `sound ${s}` };
  if (v === 'beats' && BEATS_SUBS.has(s)) return { key: `beats ${s}` };
  if (v === 'help') return { key: v };
  return USAGE[v] ? { key: v } : { bad: v };
}

// ---- what a command mention is ----
/** The words of one command mention after `mm`, or null when the text does not start with one. */
function afterMm(text) {
  const words = text.trim().replace(/^[$>]\s+/, '').split(/\s+/);
  while (/^[A-Z_]+=/.test(words[0] ?? '')) words.shift();               // `FOO=1 mm …`
  if (words[0] === 'mm') return words.slice(1);
  if (words[0] === 'node' && words[1] === 'scripts/mm.mjs') return words.slice(2);
  if (words[0] === 'npm' && words[1] === 'run' && words[2] === 'mm') return words.slice(words[3] === '--' ? 4 : 3);
  return null;
}

/** A code span or line as command segments: a comment is cut off, a pipe, `&&`, `||` or `;` starts the next one. */
const segments = (text) => text.replace(/\\\|/g, '|').replace(/\s#(?:\s.*)?$/, '').split(/\s\|\|?\s|&&|\|\||;/);

/** Every mention in a Markdown text: { line, text, key | bad, flags }. Prose outside code is ignored. */
export function mentions(markdown) {
  const out = [];
  const lines = markdown.split('\n');
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const f = /^\s*(```|~~~)/.exec(line);
    if (f) { fence = fence === null ? f[1] : fence === f[1] ? null : fence; continue; }
    const regions = [];
    if (fence) {
      const at = i;
      while (/\\\s*$/.test(line) && i + 1 < lines.length) line = line.replace(/\\\s*$/, ' ') + lines[++i].trim();   // a continued command is one command
      regions.push({ line: at + 1, text: line });
    } else {
      for (const m of line.matchAll(/(?<!`)`([^`\n]+)`(?!`)/g)) regions.push({ line: i + 1, text: m[1] });
    }
    for (const r of regions) {
      for (const seg of segments(r.text)) {
        const words = afterMm(seg);
        if (!words) continue;
        const k = resolveKey(words);
        if (k.skip) continue;
        const verbWords = k.key ? k.key.split(' ').length : k.bad.split(' ').length;
        const flags = [];
        for (const w of words.slice(verbWords)) {
          if (w === '--') break;                                         // everything after a bare `--` is the verb's own argument
          const m = /^\[?(--[a-z][a-z0-9-]*)/.exec(w);
          if (m) flags.push(m[1]);
        }
        out.push({ line: r.line, text: seg.trim(), ...k, flags });
      }
    }
  }
  return out;
}

/** Problems in one document: an unknown verb, or a flag its verb's usage line does not list. */
export function problems(file, markdown) {
  const found = [];
  for (const m of mentions(markdown)) {
    if (m.bad) {
      const near = [...Object.keys(USAGE), ...Object.keys(GROUP_USAGE)].map((k) => [k, distance(k, m.bad)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([k]) => k);
      found.push(`${file}:${m.line}: "${m.text}" names no verb "${m.bad}"; nearest: ${near.join(', ')}`);
      continue;
    }
    if (!USAGE[m.key]) continue;                                         // a group alone has no flags of its own
    const known = usageFlags(m.key);
    for (const f of m.flags) {
      if (f === '--help' || known.has(f)) continue;
      found.push(`${file}:${m.line}: "${m.text}" uses ${f}, which \`mm ${m.key}\` does not take; its flags: ${[...known].join(' ') || '(none)'}`);
    }
  }
  return found;
}

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// ---- the documents that tell a reader what to type ----
function walk(dir, keep, out = []) {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (rel === 'docs/private' || name === 'node_modules' || name.startsWith('.git')) continue;
    if (statSync(join(ROOT, rel)).isDirectory()) walk(rel, keep, out);
    else if (keep(name)) out.push(rel);
  }
  return out;
}
const md = (n) => n.endsWith('.md');
const docs = [...new Set([...readdirSync(ROOT).filter(md), ...walk('docs', md), ...walk('evals', md), ...walk('skill', md), ...walk('references', md),
  'runtime/kit/README.md', 'scripts/studio/README.md', 'pieces/README.md', 'contracts/pattern-card.md', ...walk('patterns', (n) => n === 'PATTERN.md')])].filter((f) => existsSync(join(ROOT, f)));
const count = (re) => docs.filter((f) => re.test(f)).flatMap((f) => mentions(readFileSync(join(ROOT, f), 'utf8'))).length;

test('each family of documents is read: none of them drops out of the scan unnoticed', () => {
  for (const [re, least] of [[/^README\.md$/, 20], [/^SPEC\.md$/, 80], [/^GUIDE\.md$/, 20], [/^skill\/motion-machine\/SKILL\.md$/, 15], [/^skill\/motion-machine\/references\//, 40],
    [/^skill\/showcase\//, 1], [/^references\//, 5], [/^patterns\/.*PATTERN\.md$/, 40], [/^(runtime|scripts)\/.*README\.md$/, 10]]) {
    assert.ok(count(re) >= least, `${re}: ${count(re)} mentions, at least ${least} expected`);
  }
});

test('every `mm <verb>` the documents show is a verb, and every flag after it is one that verb takes', () => {
  assert.deepEqual(docs.flatMap((f) => problems(f, readFileSync(join(ROOT, f), 'utf8'))), []);
});

// ---- the checker can fail ----
test('a two-word verb is resolved before its first word', () => {
  assert.deepEqual(mentions('Run `mm pattern stills motion/rise --format 9x16` now.').map((m) => [m.key, m.flags]), [['pattern stills', ['--format']]]);
  assert.deepEqual(mentions('`node scripts/mm.mjs sound find rain --license cc0`').map((m) => [m.key, m.flags]), [['sound find', ['--license']]]);
  assert.equal(mentions('`npm run mm -- brand capture --from x`')[0].key, 'brand capture');
});

test('a flag after a pipe, an && or a comment belongs to the next command, not the verb', () => {
  const [m] = mentions('```\nmm check pieces/a --json | jq --raw-output .ok && ls --all # --nonsense\n```');
  assert.deepEqual(m.flags, ['--json']);
});

test('placeholders and prose are not mentions', () => {
  assert.deepEqual(mentions('mm check is the gate. `mm <verb> --help`, `mm …`, `mm --version`, `[--format F]`').length, 0);
  assert.deepEqual(mentions('`mm check <piece> [--format F] [--sub N]`')[0].flags, ['--format', '--sub']);
});

test('an unknown verb is caught, with the nearest real ones', () => {
  const [p] = problems('X.md', 'Try `mm chek pieces/a`.');
  assert.match(p, /^X\.md:1: .*"chek".*check/);
  assert.match(problems('X.md', '`mm pattern stills2 a`')[0], /pattern stills2/);
});

test('an unknown flag is caught, and --help is always allowed', () => {
  assert.match(problems('X.md', '```\nmm check pieces/a --no-such-flag\n```')[0], /^X\.md:2: .*--no-such-flag/);
  assert.deepEqual(problems('X.md', '`mm check --help` and `mm export pieces/a --force`'), []);
});

test('a table cell\'s escaped pipe, a prompt, a continued line and a sound subcommand are read as typed', () => {
  assert.deepEqual(mentions('| `mm check a --json \\| jq --x` |')[0].flags, ['--json']);
  assert.deepEqual(mentions('```\n$ mm export a \\\n  --force\n```')[0].flags, ['--force']);
  assert.equal(mentions('`mm sound pieces/a --trace`')[0].key, 'sound');
});
