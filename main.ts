// STARFALL SURVEY — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output
// directory and writes output/dossier.json with the kit's make.fun
// library, so the judge can read the game. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(checkOutput(out));
  process.exitCode = 1;
}

// A short pre-flight report: counts the files and screenshots the scorer
// would count, so a local run shows the problem before the grader does.
function checkOutput(dir) {
  const lines = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      entries += 1;
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) bytes += lstatSync(p).size;
      else lines.push(`dossier: game/${p} is not a plain file`);
    }
  };
  try { walk(gameDir); } catch { lines.push('dossier: game/ is missing'); }
  lines.push(`game/: ${entries} entries, ${bytes} bytes (max 993 entries, 50331648 bytes)`);
  try {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    lines.push(`screenshots/: ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      const head = readFileSync(join(shotsDir, name)).subarray(0, 3);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8;
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      lines.push(`  ${name}: ${size} bytes${size > 262144 ? ' (OVER 256 KiB)' : ''}${!isJpeg && !isPng ? ' (NOT PNG/JPEG)' : ''}`);
    }
  } catch { lines.push('dossier: screenshots/ is missing'); }
  return lines.join('\n');
}
