import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import type { Menu, SectionData } from '../src/core/catalog.ts';
import { filterFor, isUsable, missingIcons, wantedIcons } from './icons.ts';

const DATA = join(import.meta.dirname, '..', 'src', 'data');

it('every icon in src/data/ is in the sheet of its file, once, in ascending order', () => {
  const files = new Map(
    readdirSync(DATA).map((file) => [file, readFileSync(join(DATA, file), 'utf8')]),
  );
  const expected = [...files].map(([file, text]) => {
    const data = JSON.parse(text) as Partial<Menu & SectionData>;
    const ids = data.groups?.flatMap(({ entries }) => entries.flatMap((entry) => entry.ids));
    const icons = (ids ?? data.sections!).flatMap(({ icon }) => icon ?? []);
    expect(icons, file).not.toEqual([]);
    return [file.replace('.json', ''), [...new Set(icons)].sort((a, b) => a - b)];
  });
  expect(wantedIcons(files)).toEqual(Object.fromEntries(expected));
});

const listed = (id: number | string) => `interface/icons/a.blp [${id}]`;

it('the filter finds the wanted ids and no id that only begins or ends the same', () => {
  const filter = new RegExp(filterFor([132089, 136235]));
  expect([132089, 136235].map((id) => filter.test(listed(id)))).toEqual([true, true]);
  const others = [13208, 1320890, 32089, 1132089, '132089|136235'];
  expect(others.filter((id) => filter.test(listed(id)))).toEqual([]);
  expect(filter.test('interface/icons/a[132089].blp [7]')).toBe(false);
});

it('the filter finds exactly the wanted ids, whatever they are', () => {
  // Small numbers, so that many begin or end like another.
  const ids = fc.uniqueArray(fc.integer({ min: 1, max: 2000 }), { minLength: 1 });
  fc.assert(
    fc.property(ids, ids, (wanted, others) => {
      const filter = new RegExp(filterFor(wanted));
      for (const id of [...wanted, ...others]) {
        expect(filter.test(listed(id)), `${id}`).toBe(wanted.includes(id));
      }
    }),
  );
});

/** The start of a PNG, up to its size, and its end. */
function png(width: number, height: number): Buffer {
  const start = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000', 'hex');
  start.writeUInt32BE(width, 16);
  start.writeUInt32BE(height, 20);
  return Buffer.concat([start, Buffer.from('0000000049454e44ae426082', 'hex')]);
}

it('only a square PNG is usable', () => {
  expect([png(64, 64), png(256, 256)].map(isUsable)).toEqual([true, true]);
  const bad = {
    'not square': png(64, 32),
    'no size': png(0, 0),
    'cut off in its header': png(64, 64).subarray(0, 23),
    'cut off after its header': png(64, 64).subarray(0, 24),
    'cut off in its end': png(64, 64).subarray(0, -1),
    empty: Buffer.alloc(0),
    'not a PNG': Buffer.from('BLP2'.padEnd(64, '\0')),
    'another signature': Buffer.from(png(64, 64)).fill('G', 0, 1),
  };
  for (const [what, bytes] of Object.entries(bad)) expect(isUsable(bytes), what).toBe(false);
});

it('the filter has only the icons that are absent, not a PNG or not square', () => {
  const [good, large, absent, noPng, notSquare] = [132089, 132090, 132091, 132092, 132093];
  const pictures = new Map([
    [good, png(64, 64)],
    [large, png(128, 128)],
    [noPng, Buffer.from('BLP2'.padEnd(64, '\0'))],
    [notSquare, png(64, 32)],
  ]);
  const wanted = new Set([notSquare, good, noPng, large, absent]);
  const filter = new RegExp(filterFor(missingIcons(wanted, pictures)));
  expect([...wanted].filter((id) => filter.test(listed(id)))).toEqual([notSquare, noPng, absent]);
});
