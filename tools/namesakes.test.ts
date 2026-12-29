import { expect, it } from 'vitest';
import type { CuratedEntry } from './catalog.ts';
import { checkNamesakes } from './namesakes.ts';
import type { Tables } from './tables.ts';

// Made up, never copied from an export.
const TABLES: Tables = {
  spell: new Map([[25, { name: 'Test Scroll', icon: 501 }]]),
  item: new Map(
    [14, 24, 23, 22, 21].map((id) => [
      id,
      { name: id === 14 ? 'Test Drum' : 'Test Scroll', icon: 601 },
    ]),
  ),
};
const MISSING =
  'other/all, Test Scroll: the game has other items of this name, so put each in `alsoIds` or `leftOut`';
const NEEDLESS = "other/all, Test Scroll: its `leftOut` isn't needed";

const scroll = (more: Partial<CuratedEntry>): CuratedEntry => ({
  kind: 'item',
  name: 'Test Scroll',
  ids: [21],
  ...more,
});

it.each<[string, CuratedEntry, string[]]>([
  ['a name of one item', { kind: 'item', name: 'Test Drum', ids: [14] }, []],
  ['a decision about each', scroll({ alsoIds: [23], leftOut: [24, 22] }), []],
  ['a spell', { kind: 'spell', name: 'Test Scroll', ids: [25] }, []],
  ['no decision', scroll({}), [`${MISSING} (item 22, 23, 24)`]],
  ['a decision about some', scroll({ alsoIds: [23], leftOut: [22] }), [`${MISSING} (item 24)`]],
  [
    'needless ids in `leftOut`',
    scroll({ alsoIds: [22, 23, 24], leftOut: [21, 22, 14, 99] }),
    [`${NEEDLESS} (item 21, 22, 14, 99)`],
  ],
])('%s', (_, entry, problems) => {
  const curation = { menu: [], blocks: [{ group: 'other/all', entries: [entry] }] };
  expect(checkNamesakes(curation, TABLES)).toEqual(problems);
});
