// Gobble Dash — make.fun entry for turkey-run-game-01 (Node 22, standard
// library only). The game is plain static files under game/ (index.html plus
// its ES modules, no library, no network request at all), and this program
// hands it in: it copies game/ and screenshots/ from beside this file into
// the output directory and writes /output/dossier.json with the vendored
// make.fun library, so the judge can read the game, its screenshots and its
// source. Run it with MAKEFUN_OUTPUT_DIR set outside the grader:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Run twice and the two outputs are byte-identical: the copy is a plain
// file copy and buildDossier reads the files in a fixed order.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

// The scorer's caps for this competition: an entry hands in at most 4
// screenshots of at most 256 KiB each, at most 993 files in game/ totalling
// at most 48 MiB, and no path under game/ longer than 1000 bytes. The
// dossier's text budget is 160 KiB. Anything over a cap fails the build
// here, before the judge ever sees it, instead of failing in the grader.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countFiles(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      const inner = countFiles(path);
      files += inner.files;
      bytes += inner.bytes;
    } else {
      files += 1;
      bytes += stats.size;
    }
  }
  return { files, bytes };
}

mkdirSync(out, { recursive: true });

// Start from a clean slate, so a stale file from an earlier build can never
// ride along into the hand-in.
for (const name of ['game', 'screenshots']) {
  const path = join(out, name);
  if (existsSync(path)) rmSync(path, { recursive: true, force: true });
}
cpSync(gameDir, join(out, 'game'), { recursive: true });
if (!existsSync(shotsDir)) throw new Error('main.ts: no screenshots/ directory beside this file');
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, CAPS);
writeFileSync(join(out, 'dossier.json'), dossier);

const game = countFiles(join(out, 'game'));
const shots = readdirSync(join(out, 'screenshots')).filter((name) => statSync(join(out, 'screenshots', name)).isFile());
console.log(
  `gobble-dash: game/${game.files} files (${game.bytes} bytes), screenshots/${shots.length} files, dossier.json ${dossier.length} bytes -> ${out}`,
);
