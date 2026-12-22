#!/usr/bin/env node
// mm pick (--brand <name|path> | --style <preset|path>) [--out <folder>] [--port N] [--open] [--page]
// The first step of a piece, by looking and not by typing: one page with the styles, effects, word arrivals, cuts, captions, pace,
// sound, shape, length and language as radio buttons, each drawn in the brand's own colours and faces, and the request in plain
// words beside them. It serves the page on 127.0.0.1 and waits; when the person sends it, writes <out>/picks.json and
// <out>/request.txt, prints the request and ends. --page writes <out>/pick.html and ends, for someone on another machine: the page
// works on its own and gives the request to copy.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { UsageError, resolveStyle, runMain, usageText } from './lib/cli.mjs';
import { loadFormat } from './lib/format.mjs';
import { compose, resolveHalf } from './compose.mjs';
import { shipped } from './format.mjs';
import { GROUPS, clashes, requestText } from './pick/choices.mjs';
import { pickerPage } from './pick/page.mjs';
import { openUrl, servePicks } from './pick/serve.mjs';
import { FORMAT_SKETCHES } from './pick/sketches.mjs';

/** The look a page is drawn in: { style, styleFile (what its font paths are read from), name }. */
export function lookOf({ brand, style }) {
  if (!!brand === !!style) throw new UsageError(`pick: give one look, --brand or --style\n${usageText('pick')}`);
  if (brand) { const file = resolveHalf('brand', brand); const s = compose({ brand, motion: 'calm', from: { brand: 'brand', motion: 'calm' }, out: file }); return { style: s, styleFile: file, name: JSON.parse(readFileSync(file, 'utf8')).name }; }
  const file = resolveStyle(style), s = JSON.parse(readFileSync(file, 'utf8'));
  return { style: s, styleFile: file, name: s.name };
}

/** The shipped formats the picker shows: every one that has a sketch. */
export const pickFormats = () => shipped().filter((n) => FORMAT_SKETCHES[n]).map((name) => ({ name, title: FORMAT_SKETCHES[name].title, line: FORMAT_SKETCHES[name].line, fits: loadFormat(name).format.fits }));

/** An answer from the page, checked: only known groups and choices, and two short texts. */
export function readPicks(body, formats) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('not a set of choices');
  const text = (k, max) => { const v = body[k] ?? ''; if (typeof v !== 'string' || v.length > max) throw new Error(`${k} is not a text of up to ${max} characters`); return v.trim(); };
  const picks = { about: text('about', 2000), action: text('action', 500), style: null };
  if (body.style != null) { if (!formats.some((f) => f.name === body.style)) throw new Error('no such style'); picks.style = body.style; }
  for (const g of GROUPS) { const v = body[g.id] ?? g.options[0].id; if (!g.options.some((o) => o.id === v)) throw new Error(`${g.id}: no such choice`); picks[g.id] = v; }
  return picks;
}

/** What is written for the agent: the choices, the patterns each one means, what does not fit, and the request. */
export function picksFile(picks, { brand, formats }) {
  const format = formats.find((f) => f.name === picks.style) ?? null;
  const use = Object.fromEntries(GROUPS.map((g) => [g.id, g.options.find((o) => o.id === picks[g.id])]).filter(([, o]) => o.use).map(([id, o]) => [id, o.use]));
  return { brand, format: format?.name ?? null, ...picks, use, clashes: clashes(format, picks), request: requestText({ brand, formats, groups: GROUPS }, picks) };
}

const portOf = (v) => { const n = v === undefined ? 0 : /^\d{1,5}$/.test(v) ? Number(v) : NaN; if (!(n >= 0 && n <= 65535)) throw new UsageError('--port takes a port number (0 to 65535)'); return n; };

runMain(import.meta, async () => {
  const { values: v } = parseArgs({ options: { brand: { type: 'string' }, style: { type: 'string' }, out: { type: 'string' }, port: { type: 'string' }, open: { type: 'boolean', default: false }, page: { type: 'boolean', default: false } } });
  const port = portOf(v.port), look = lookOf(v), formats = pickFormats();
  const out = resolve(v.out ?? 'out/pick');
  const html = pickerPage({ style: look.style, styleFile: look.styleFile, brand: look.name, formats });
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'pick.html'), html);
  if (v.page) { console.log(`wrote ${join(out, 'pick.html')}`); return 0; }
  const s = await servePicks({ html, port, accept: (b) => readPicks(b, formats) });
  console.log(`pick ${s.url}\n  waiting for the choices; Ctrl-C to stop`);
  if (v.open) openUrl(s.url);
  const file = picksFile(await s.answer, { brand: look.name, formats });
  await s.close();
  writeFileSync(join(out, 'picks.json'), `${JSON.stringify(file, null, 2)}\n`);
  writeFileSync(join(out, 'request.txt'), `${file.request}\n`);
  console.log(`\n${file.request}\n\nwrote ${relative(process.cwd(), join(out, 'picks.json')) || join(out, 'picks.json')}`);
  return 0;
});
