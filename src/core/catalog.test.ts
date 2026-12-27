import { expect, it } from 'vitest';
import menu from '../data/menu.json';
import { classesOf, classNameOf } from './catalog.ts';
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
