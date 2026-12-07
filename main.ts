// Harbor Lights Derby — the hand-in program (Node 22, standard library only).
//
// It hands the game in: it copies this repository's game/ and screenshots/
// into the output directory and writes output/dossier.json, the summary the
// judge reads, using the vendored make.fun dossier library. The grader runs
// it with /output as the target; anywhere else, MAKEFUN_OUTPUT_DIR stands in
// for /output, so a local run looks like:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself is plain static files (game/index.html plus its ES modules,
// no build step, no library, no network request), and the screenshots are
// real renders of that game taken in a desktop browser.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

fs.mkdirSync(outputDir, { recursive: true });
fs.cpSync(path.join(repoRoot, 'game'), path.join(outputDir, 'game'), { recursive: true });
fs.mkdirSync(path.join(outputDir, 'screenshots'), { recursive: true });
if (fs.existsSync(path.join(repoRoot, 'screenshots'))) {
  fs.cpSync(path.join(repoRoot, 'screenshots'), path.join(outputDir, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces on this competition: the dossier text is
// capped at 160 KiB, at most four screenshots of 256 KiB each, and game/
// holds at most 993 entries totalling 48 MiB, with no path over 1,000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: DOSSIER_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

try {
  fs.writeFileSync(path.join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (error) {
  if (error instanceof DossierError) {
    console.error('main.ts: no dossier.json written — the entry breaks a dossier cap:');
    for (const line of findDossierProblems(outputDir)) console.error(`  ${line}`);
    console.error(`(buildDossier stopped at: ${error.message})`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}

// Every problem buildDossier would refuse, one line each, so a local run
// shows all of them at once instead of only the first. It reads directory
// listings and each screenshot's first bytes, nothing else.
function findDossierProblems(dir) {
  const problems = [];
  const fmt = (n) => n.toLocaleString('en-US');

  const gameDir = path.join(dir, 'game');
  const countEntries = (root) => {
    let entries = 0;
    let bytes = 0;
    const stack = [''];
    const index = { found: false, size: 0 };
    while (stack.length) {
      const rel = stack.pop();
      let listing;
      try {
        listing = fs.readdirSync(rel === '' ? root : path.join(root, rel), { withFileTypes: true });
      } catch {
        problems.push(`dossier: game/${rel === '' ? '' : rel + '/'} cannot be read`);
        continue;
      }
      for (const entry of listing) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(relPath) > GAME_PATH_MAX_BYTES) {
          problems.push(`dossier cap: game/${relPath} is a path of ${fmt(Buffer.byteLength(relPath))} bytes (max ${fmt(GAME_PATH_MAX_BYTES)})`);
        }
        entries++;
        const full = path.join(root, relPath);
        const stat = fs.lstatSync(full);
        if (stat.isDirectory()) stack.push(relPath);
        else if (stat.isFile()) {
          bytes += stat.size;
          if (relPath === 'index.html') {
            index.found = true;
            index.size = stat.size;
          }
        } else {
          problems.push(`dossier: game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    if (entries > caps.game_max_files) {
      problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files)})`);
    }
    if (bytes > caps.game_max_bytes) {
      problems.push(`dossier cap: game/'s files come to ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    }
    if (!index.found) problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.size > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${fmt(index.size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  };
  if (!fs.existsSync(gameDir)) problems.push('dossier: game/ is missing or not a directory');
  else countEntries(gameDir);

  const shotsDir = path.join(dir, 'screenshots');
  if (!fs.existsSync(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = fs.readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > DOSSIER_MAX_IMAGES) {
      problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(DOSSIER_MAX_IMAGES)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const file = path.join(shotsDir, name);
      const size = fs.lstatSync(file).size;
      if (size > DOSSIER_MAX_BYTES) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(DOSSIER_MAX_BYTES)})`);
      }
      const head = Buffer.alloc(8);
      const fd = fs.openSync(file, 'r');
      try {
        fs.readSync(fd, head, 0, 8, 0);
      } finally {
        fs.closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}
