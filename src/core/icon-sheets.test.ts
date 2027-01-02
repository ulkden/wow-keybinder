import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { cellOf, ICON_EDGE, ICON_SIZE } from './icon-sheets.ts';

it('no two cells overlap, and all lie inside the sheet', () => {
  const lists = fc.uniqueArray(fc.nat(), { minLength: 1, maxLength: 400, size: 'max' });
  fc.assert(
    fc.property(lists, (icons) => {
      const taken = new Set<string>();
      for (const icon of icons) {
        const { x, y, sheetWidth, sheetHeight } = cellOf(icons, icon)!;
        const [left, top] = [x - ICON_EDGE, y - ICON_EDGE];
        const size = ICON_SIZE + 2 * ICON_EDGE;
        expect(Math.min(left, top)).toBeGreaterThanOrEqual(0);
        expect(left + size).toBeLessThanOrEqual(sheetWidth);
        expect(top + size).toBeLessThanOrEqual(sheetHeight);
        // Cells on one grid overlap only if they are the same.
        expect([left % size, top % size]).toEqual([0, 0]);
        taken.add(`${left} ${top}`);
      }
      expect(taken.size).toBe(icons.length);
    }),
  );
});

it('a row has at most 16 cells', () => {
  const icons = Array.from({ length: 17 }, (_, index) => index + 100);
  expect(cellOf(icons, 115)).toEqual({ x: 1022, y: 2, sheetWidth: 1088, sheetHeight: 136 });
  expect(cellOf(icons, 116)).toEqual({ x: 2, y: 70, sheetWidth: 1088, sheetHeight: 136 });
});

it('an icon that the sheet lacks has no cell', () => {
  expect(cellOf([132089, 132090], 132091)).toBeUndefined();
  expect(cellOf([], 0)).toBeUndefined();
});
