import { expect, it } from 'vitest';
import { rowsFor, sectionsFor } from '../core/catalog.ts';
import { CLASS_IDS } from '../core/link-numbers.ts';
import menu from '../data/menu.json';
import { loadData } from './load-data.ts';

const { names, sections } = await loadData();

it('has the data of every section of the menu, by its id', () => {
  expect([...sections.keys()].sort()).toEqual(menu.sections.map(({ id }) => id).sort());
  expect(sections.get('mage')?.groups[0]?.name).toBe('Arcane');
});

it('gives every class rows with a name and a number of their own in each group', () => {
  for (const classId of [...Object.values(CLASS_IDS), 63])
    for (const { id } of sectionsFor(menu, classId))
      for (const group of sections.get(id)!.groups) {
        const rows = rowsFor(group, classId, true).map((row) => `${row.kind}:${row.id}`);
        expect(rows.length, `${classId} ${id}/${group.id}`).toBeGreaterThan(0);
        expect(new Set(rows).size).toBe(rows.length);
        expect(rows.every((row) => names.has(row))).toBe(true);
      }
});
