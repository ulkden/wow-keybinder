import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import type { Menu, SectionData } from '../src/core/catalog.ts';
import { buildCatalog, tablesOf } from './catalog.ts';
import { CURATION } from './curation/index.ts';

// CI doesn't have the game's tables, so this takes names, ranks and icons from the files
// themselves. Only `npm run data` can tell whether those are the game's.

const DATA = join(import.meta.dirname, '..', 'src', 'data');
const HINT = 'src/data/ is not what the curation gives: use npm run data (docs/data-sources.md)';

const committed = new Map(
  readdirSync(DATA)
    .sort()
    .map((file) => [file, readFileSync(join(DATA, file), 'utf8')]),
);
const { build } = JSON.parse(committed.get('menu.json') ?? '{}') as Menu;
const tables = tablesOf(
  [...committed]
    .filter(([file]) => file !== 'menu.json')
    .map(([, text]) => JSON.parse(text) as SectionData),
);

it('src/data/ is exactly what the curation gives', () => {
  const { files, problems } = buildCatalog(CURATION, tables, build);
  expect(problems, HINT).toEqual([]);
  expect(Object.fromEntries(committed), HINT).toEqual(Object.fromEntries(files));
});

it('src/data/ holds spells and items', () => {
  expect(tables.spell.size).toBeGreaterThan(0);
  expect(tables.item.size).toBeGreaterThan(0);
});

it('an id listed twice in the committed data is reported', () => {
  const { menu, blocks } = CURATION;
  const { group, entries } = blocks[0]!;
  const again = { group, entries: entries.slice(0, 1) };
  const { problems } = buildCatalog({ menu, blocks: [...blocks, again] }, tables, build);
  expect(problems).toEqual([expect.stringContaining(`already in ${group}`)]);
});
