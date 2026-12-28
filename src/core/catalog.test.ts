import { expect, it } from 'vitest';
import consumables from '../data/consumables.json';
import macro from '../data/macro.json';
import menu from '../data/menu.json';
import {
  bindableOf,
  classesOf,
  classNameOf,
  rowsFor,
  sectionsFor,
  UNNAMED,
  type Group,
  type SectionData,
} from './catalog.ts';
import { EMPTY_LAYOUT } from './layout.ts';
import { CLASS_IDS } from './link-numbers.ts';

const CLASS_NUMBERS = Array.from({ length: 64 }, (_, classId) => classId);

const namesIn = (game: number) =>
  CLASS_NUMBERS.flatMap((classId) => {
    const name = classNameOf(menu, { ...EMPTY_LAYOUT, game, classId });
    return name === undefined ? [] : [[name.toLowerCase(), classId]];
  });

it('lists the classes that links have numbers for', () => {
  const classes = classesOf(menu).map((section) => [section.name.toLowerCase(), section.class]);
  expect(Object.fromEntries(classes)).toEqual(CLASS_IDS);
  expect(classes).toHaveLength(9);
});

it('names the nine classes, and no other number', () => {
  expect(namesIn(1)).toEqual(Object.entries(CLASS_IDS));
  expect(classNameOf(menu, { ...EMPTY_LAYOUT, classId: 8 })).toBe('Mage');
});

it('names no class of another game', () => {
  expect(namesIn(2)).toEqual([]);
});

const COMMON = ['racials', 'consumables', 'gear', 'utility', 'functions', 'markers', 'macro'];

it.each([
  [8, ['mage', ...COMMON]],
  [11, ['druid', ...COMMON]],
  [63, COMMON],
])('class %i sees its own section first, and no other class', (classId, ids) => {
  expect(sectionsFor(menu, classId).map(({ id }) => id)).toEqual(ids);
});

const GROUP: Group = {
  id: 'group',
  name: 'Group',
  entries: [
    {
      kind: 'spell',
      name: 'Ranked',
      ids: [1, 2, 3].map((rank) => ({ id: 10 + rank, icon: 1, rank })),
    },
    { kind: 'item', name: 'Plain', ids: [{ id: 11, icon: 2 }] },
    { kind: 'spell', name: 'Both', class: 8, ids: [{ id: 20, icon: 3 }] },
    { kind: 'spell', name: 'Both', class: 11, ids: [{ id: 21, icon: 3 }] },
  ],
};
const shown = (classId: number, lowerRanks: boolean) =>
  rowsFor(GROUP, classId, lowerRanks).map(({ kind, id, name, rank }) => [kind, id, name, rank]);

it('shows the highest rank, or every rank from the highest down', () => {
  const plain = ['item', 11, 'Plain', undefined];
  const mage = ['spell', 20, 'Both', undefined];
  expect(shown(8, false)).toEqual([['spell', 13, 'Ranked', 3], plain, mage]);
  expect(shown(8, true)).toEqual([
    ...[13, 12, 11].map((id) => ['spell', id, 'Ranked', id - 10]),
    plain,
    mage,
  ]);
});

it("shows another class's entry to nobody else, nor to an unknown class", () => {
  const names = (classId: number) =>
    shown(classId, true).flatMap(([, id]) => (id === 20 || id === 21 ? [id] : []));
  expect([8, 11, 1, 63].map(names)).toEqual([[20], [21], [], []]);
});

it.each([
  ['an item', { kind: 'item', name: 'Plain', id: 11, icon: 2 }, { kind: 'item', id: 11 }],
  [
    'a rank',
    { kind: 'spell', name: 'Ranked', id: 12, icon: 1, rank: 2 },
    { kind: 'spell', id: 12 },
  ],
  ['a macro', { kind: 'macro', name: 'Food', id: 1, icon: 4 }, { kind: 'macro', name: 'Food' }],
] as const)('keeps of %s what a link holds', (_, row, bindable) => {
  expect(bindableOf(row)).toEqual(bindable);
});

it('gives the same object for every row of "Macro"', () => {
  const rows = (macro as SectionData).groups.flatMap((group) => rowsFor(group, 63, false));
  expect(rows.map(({ name }) => name)).toEqual(['Macro']);
  expect(bindableOf(rows[0]!)).toBe(UNNAMED);
});

it('has Food and Water first in their groups, also for an unknown class', () => {
  const [health, power] = (consumables as SectionData).groups;
  const first = [health, power].map((group) => group && rowsFor(group, 63, false)[0]?.name);
  expect(first).toEqual(['Food', 'Water']);
});
