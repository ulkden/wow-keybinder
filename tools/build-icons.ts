// Writes src/icons/ from the game's exported icons, or says which to export (docs/data-sources.md).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { chromium } from '@playwright/test';
import {
  drawSheet,
  filterFor,
  isUsable,
  missingIcons,
  replaceFolder,
  wantedIcons,
} from './icons.ts';

const ROOT = join(import.meta.dirname, '..');
const DATA = join(ROOT, 'src', 'data');
const ICONS = join(ROOT, 'src', 'icons');
const RAW = join(ROOT, 'tools', 'raw');
const FILTER = join(RAW, 'icons-filter.txt');

function fail(...lines: readonly string[]): never {
  for (const line of lines) console.error(line);
  console.error('src/icons/ is unchanged');
  process.exit(1);
}

/** The wanted pictures anywhere in the folder, by file id. Of two with one id, a usable one. */
function readPictures(folder: string, wanted: ReadonlySet<number>): Map<number, Buffer> {
  const pictures = new Map<number, Buffer>();
  if (!existsSync(folder)) return pictures;
  for (const file of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    const id = Number(/^(\d+)\.png$/.exec(file.name)?.[1]);
    if (!file.isFile() || !wanted.has(id)) continue;
    const png = readFileSync(join(file.parentPath, file.name));
    if (!pictures.has(id) || isUsable(png)) pictures.set(id, png);
  }
  return pictures;
}

async function drawSheets(pictures: ReadonlyMap<number, Buffer>): Promise<Map<string, Buffer>> {
  const drawn = new Map<string, Buffer>();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const [name, ids] of Object.entries(sheets)) {
      drawn.set(name, await drawSheet(page, new Map(ids.map((id) => [id, pictures.get(id)!]))));
    }
  } finally {
    await browser.close();
  }
  return drawn;
}

const folder = process.argv[2] ?? join(RAW, 'icons');
const files = readdirSync(DATA).sort();
const sheets = wantedIcons(new Map(files.map((f) => [f, readFileSync(join(DATA, f), 'utf8')])));
const wanted = new Set(Object.values(sheets).flat());
const pictures = readPictures(folder, wanted);

const missing = missingIcons(wanted, pictures);
if (missing.length > 0) {
  mkdirSync(RAW, { recursive: true });
  writeFileSync(FILTER, filterFor(missing));
  fail(
    `${missing.length} of ${wanted.size} icons are missing in ${folder}, or aren't square PNGs`,
    `The filter that finds them in wow.export is in ${relative(process.cwd(), FILTER)}`,
  );
}

const drawn = await drawSheets(pictures).catch((error: Error) => fail(error.message));

const contents = new Map<string, string | Buffer>([['sheets.json', `${JSON.stringify(sheets)}\n`]]);
for (const [name, webp] of drawn) contents.set(`${name}.webp`, webp);
try {
  replaceFolder(ICONS, contents);
} catch (error) {
  fail((error as Error).message);
}

const kb = (bytes: number) => `${(bytes / 1000).toFixed(0)} KB`;
let total = 0;
for (const [name, webp] of drawn) {
  total += webp.length;
  console.log(`${name}: icons ${sheets[name]!.length}, ${kb(webp.length)}`);
}
console.log(`total: icons ${wanted.size}, ${kb(total)}`);
