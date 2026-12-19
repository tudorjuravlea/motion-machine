// A scene's colour scheme (runtime/kit/scheme.js): which of a brand's two ways round a scene is drawn (base, or
// canvas and ink swapped) and the custom properties the swap sets on the scene's own element. The swap is the one
// transitions/re-ink prints with, so a cut that re-inks and a scene that is inverse agree. The page is
// tests/kit/scheme.browser.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { SCHEMES, SWAP, resolveScheme, schemeProps } from '../../runtime/kit/scheme.js';
import { ROLE_SETS } from '../../patterns/transitions/re-ink/pattern.js';

const preset = (n) => JSON.parse(readFileSync(join(ROOT, 'styles/presets', `${n}.json`), 'utf8')).color;

test('the swap is the one transitions/re-ink prints with', () => {
  assert.deepEqual(SWAP, ROLE_SETS.invert);
});

test('base and inverse stay as they are; light and dark pick whichever way round has the lighter or the darker canvas', () => {
  const light = preset('editorial'), dark = preset('nocturne-kinetic');
  for (const c of [light, dark]) { assert.equal(resolveScheme('base', c), 'base'); assert.equal(resolveScheme('inverse', c), 'inverse'); assert.equal(resolveScheme(undefined, c), 'base'); }
  assert.equal(resolveScheme('light', light), 'base');
  assert.equal(resolveScheme('dark', light), 'inverse');
  assert.equal(resolveScheme('light', dark), 'inverse');
  assert.equal(resolveScheme('dark', dark), 'base');
  assert.deepEqual(SCHEMES, ['base', 'inverse', 'light', 'dark']);
});

test('an unknown scheme is refused in plain words', () => {
  assert.throws(() => resolveScheme('sepia', preset('editorial')), /scheme "sepia" is not one of base, inverse, light, dark/);
});

test('schemeProps: canvas and ink trade places, muted and surface trade places, the line takes the muted colour, the accent stays', () => {
  const c = preset('editorial');
  const read = (k) => ({ ...Object.fromEntries(Object.entries(c).map(([r, v]) => [`--mm-color-${r}`, v])), '--mm-color-surfaceInk': c.ink, '--mm-accent-text': c.accent, '--mm-surface-muted': c.muted })[k] ?? '';
  const p = schemeProps(read);
  assert.equal(p['--mm-color-canvas'], c.ink);
  assert.equal(p['--mm-color-ink'], c.canvas);
  assert.equal(p['--mm-color-muted'], c.surface);
  assert.equal(p['--mm-color-surface'], c.muted);
  assert.equal(p['--mm-color-line'], c.muted);
  assert.equal(p['--mm-color-accent'], c.accent);
  assert.equal(p['--mm-color-accentInk'], c.accentInk);
  assert.equal(p['--mm-color-surfaceInk'], c.canvas, 'what was written in ink on a surface is written in the new ink');
  assert.equal(p['--mm-accent-text'], c.accent);
  assert.equal(p['--mm-surface-muted'], c.surface, 'muted text on a surface follows the muted swap');
});
