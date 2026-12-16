// FIELDNOTES hands itself in through this program.
// The grader runs `node main.ts` with the repository read-only and
// /output writable; locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It copies game/ and screenshots/ across, then asks the vendored
// make.fun library for the dossier the judge reads. The atlas itself is
// static files under game/ — eight SVG expedition plates, seventy-two
// fair differences, no network request anywhere.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a refusal here matches a refusal there.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface TreeStats { entries: number; bytes: number; longestPath: number }

function measureTree(dir: string, prefix = ''): TreeStats {
  const stats: TreeStats = { entries: 0, bytes: 0, longestPath: 0 };
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    stats.entries += 1;
    stats.longestPath = Math.max(stats.longestPath, Buffer.byteLength(rel));
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = measureTree(full, rel);
      stats.entries += sub.entries;
      stats.bytes += sub.bytes;
      stats.longestPath = Math.max(stats.longestPath, sub.longestPath);
    } else if (entry.isFile()) {
      stats.bytes += statSync(full).size;
    }
  }
  return stats;
}

function handIn(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('game/index.html is missing');
  }
  const game = measureTree(gameDir);
  if (game.entries > CAPS.game_max_files) throw new Error(`game/ holds ${game.entries} entries`);
  if (game.bytes > CAPS.game_max_bytes) throw new Error(`game/ weighs ${game.bytes} bytes`);
  if (game.longestPath > CAPS.game_path_max_bytes) throw new Error('a game/ path is too long');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > CAPS.screenshots.max) {
    throw new Error(`screenshots/ holds ${shots.length} images, want 3 or 4`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > CAPS.screenshots.max_bytes) throw new Error(`${name} is ${bytes} bytes`);
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
  console.log(`FIELDNOTES handed in: ${game.entries} game entries, ${shots.length} screenshots, dossier written.`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) console.error(`dossier refused: ${err.message}`);
  else console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
