// Writes src/data/ from the game's exported tables and the curation (docs/data-sources.md).
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import type { SectionData } from '../src/core/catalog.ts';
import { buildCatalog } from './catalog.ts';
import { CURATION } from './curation/index.ts';
import { readTables, type Tables } from './tables.ts';

const DATA = join(import.meta.dirname, '..', 'src', 'data');

function fail(...problems: readonly string[]): never {
  for (const problem of problems) console.error(problem);
  console.error('src/data/ is unchanged');
  process.exit(1);
}

function readExports(folder: string): Tables {
  try {
    return readTables((table) => readFileSync(join(folder, `${table}.csv`), 'utf8'));
  } catch (error) {
    return fail((error as Error).message);
  }
}

const folder = process.argv[2];
if (folder === undefined) fail('usage: npm run data -- tools/raw/client/<build>');

// The exports don't say which build they come from, so their folder does.
const build = basename(resolve(folder));
const { files, problems } = buildCatalog(CURATION, readExports(folder), build);
if (problems.length > 0) fail(...problems);

mkdirSync(DATA, { recursive: true });
for (const file of readdirSync(DATA)) {
  if (file.endsWith('.json') && !files.has(file)) rmSync(join(DATA, file));
}
for (const [file, text] of files) writeFileSync(join(DATA, file), text);

for (const { id, name } of CURATION.menu) {
  const { groups } = JSON.parse(files.get(`${id}.json`)!) as SectionData;
  const entries = groups.flatMap((group) => group.entries);
  const ids = entries.flatMap((entry) => entry.ids);
  console.log(`${name}: entries ${entries.length}, ids ${ids.length}`);
}
