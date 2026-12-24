// A brand's interface colours: the hues its product screens and components use beyond the seven roles.
// The schemas accept them, compose carries them into the style, and G-BRAND counts them as the brand's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, validators } from '../../scripts/lib/validate.mjs';
import { compose } from '../../scripts/compose.mjs';
import { palette } from '../../scripts/check/_lib.mjs';
import { paletteDistance } from '../../scripts/check/_pixels.mjs';

const v = validators();
const paper = JSON.parse(readFileSync(join(ROOT, 'styles/brands/paper.json'), 'utf8'));
const uiColors = { action: '#0a7ea4', 'info-soft': '#e2f4fc' };

test('a brand may name its interface colours; a bad name or a colour that is not a hex is refused', () => {
  assert.ok(v.brand({ ...paper, uiColors }), JSON.stringify(v.brand.errors));
  assert.equal(v.brand({ ...paper, uiColors: { Action: '#0a7ea4' } }), false);
  assert.equal(v.brand({ ...paper, uiColors: { action: 'blue' } }), false);
});

test('compose carries the interface colours into the style', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mm-ui-colors-'));
  try {
    const file = join(dir, 'ui.json');
    writeFileSync(file, JSON.stringify({ ...paper, name: 'ui', uiColors }));
    const style = compose({ brand: file, motion: 'calm', from: { brand: 'ui.json', motion: 'styles/motion/calm.json' } });
    assert.deepEqual(style.uiColors, uiColors);
    assert.ok(v.style(style), JSON.stringify(v.style.errors));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the palette counts the interface colours, named ui-<name>, and a role keeps its own name', () => {
  const p = palette({ color: paper.color, uiColors: { ...uiColors, same: paper.color.ink } });
  assert.equal(p.get('10,126,164'), 'ui-action');
  assert.equal(p.get('226,244,252'), 'ui-info-soft');
  assert.ok(![...p.values()].includes('ui-same'));
});

test('an interface colour passes alone and blended with one role; a blend of three with it is off the palette', () => {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const roles = Object.values(paper.color).map(rgb), blue = rgb(uiColors.action), pink = rgb('#e2558d');
  const dist = paletteDistance([...roles, blue, pink], { blendOf: roles, trianglesOf: roles });
  const mix = (...cs) => cs[0].map((_, k) => Math.round(cs.reduce((n, c) => n + c[k], 0) / cs.length));
  assert.ok(dist(...blue) < 0.5);
  assert.ok(dist(...mix(blue, rgb(paper.color.canvas))) < 2);
  assert.ok(dist(...mix(blue, pink, rgb(paper.color.canvas))) > 2);
});
