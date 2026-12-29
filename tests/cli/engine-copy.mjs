// A temporary copy of the engine, for tests that change what ships (a sound style renamed, a cue added): the tracked
// files a brand, a piece and its sound need, as they are now in the working tree, with node_modules linked in.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, symlinkSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { ROOT } from './cli-helpers.mjs';

export function engineCopy(dir) {
  const list = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', 'contracts', 'patterns', 'runtime', 'scripts', 'skill', 'styles', 'package.json', 'SPEC.md'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 << 20 });
  for (const f of list.split('\0').filter((x) => x && existsSync(join(ROOT, x)))) { mkdirSync(dirname(join(dir, f)), { recursive: true }); copyFileSync(join(ROOT, f), join(dir, f)); }
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
  return {
    dir,
    mm(args, { cwd, timeout = 170_000 } = {}) {
      const r = spawnSync(process.execPath, [join(dir, 'scripts', 'mm.mjs'), ...args], { encoding: 'utf8', cwd, timeout, maxBuffer: 32 << 20 });
      return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
    },
  };
}

/** The sound styles that ship, by name: read from the folder, never listed in a test. */
export const shippedStyles = (root = ROOT) => readdirSync(join(root, 'styles', 'sound')).filter((f) => f.endsWith('.json')).map((f) => basename(f, '.json')).sort();
