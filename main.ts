// Pasar Malam Cup — the entrypoint make.fun runs in its grader sandbox.
// It copies game/ and screenshots/ from this repository into the output
// directory and writes the dossier buildDossier derives from them.
// Node 22, standard library only, no network, no writes outside the output dir.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT: string = dirname(fileURLToPath(import.meta.url));

function outputDir(): string {
  const envDir: string | undefined = process.env.MAKEFUN_OUTPUT_DIR;
  if (envDir && envDir.length > 0) return envDir;
  return '/output';
}

function copyTree(src: string, dest: string): void {
  if (!existsSync(src)) throw new Error('missing required directory: ' + src);
  cpSync(src, dest, { recursive: true, dereference: true });
}

function main(): void {
  const out: string = outputDir();
  mkdirSync(out, { recursive: true });

  const gameSrc: string = join(REPO_ROOT, 'game');
  const shotsSrc: string = join(REPO_ROOT, 'screenshots');
  copyTree(gameSrc, join(out, 'game'));
  copyTree(shotsSrc, join(out, 'screenshots'));

  const dossier: Uint8Array = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
}

main();
