#!/usr/bin/env node
/**
 * ゲームの TypeScript のモジュールを Node で読み、値を JSON で書き出す（開発用。ツールからデータを使うため）。
 *
 * 使い方:
 *   node tools/dev/tsrun.mjs src/data/species.ts SPECIES_LIST [OUT.json]
 *   -> そのモジュールの export の値（関数は除く）を JSON にする。OUT を省略すると標準出力
 */
import { rolldown } from 'rolldown';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [entry, name, out] = process.argv.slice(2);
if (!entry || !name) {
  console.error('使い方: node tools/dev/tsrun.mjs ENTRY.ts EXPORT_NAME [OUT.json]');
  process.exit(1);
}
const bundle = await rolldown({ input: path.resolve(entry), logLevel: 'silent', platform: 'node' });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tsrun-'));
const { output } = await bundle.write({ dir, format: 'esm', entryFileNames: 'm.mjs' });
await bundle.close();
const mod = await import(pathToFileURL(path.join(dir, output[0].fileName)).href);
if (!(name in mod)) {
  console.error(`${entry} に export ${name} がありません。あるもの: ${Object.keys(mod).join(', ')}`);
  process.exit(1);
}
const json = JSON.stringify(mod[name], null, 1);
if (out) fs.writeFileSync(out, json);
else process.stdout.write(json + '\n');
fs.rmSync(dir, { recursive: true, force: true });
