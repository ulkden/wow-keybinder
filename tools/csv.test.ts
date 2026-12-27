import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseCsv } from './csv.ts';

const quote = (cell: string) => `"${cell.replaceAll('"', '""')}"`;

describe('parseCsv', () => {
  it('splits rows at line breaks and cells at semicolons, not commas', () => {
    expect(parseCsv('ID;Values\n1;2,3\n4;\n')).toEqual([
      ['ID', 'Values'],
      ['1', '2,3'],
      ['4', ''],
    ]);
  });

  it('reads quoted cells', () => {
    expect(parseCsv('"a;b";"two\r\nlines"\n"say ""hi""";""\n')).toEqual([
      ['a;b', 'two\r\nlines'],
      ['say "hi"', ''],
    ]);
  });

  it('keeps a quote inside a cell that has none around it', () => {
    expect(parseCsv('6" nail;1\n')).toEqual([['6" nail', '1']]);
  });

  it('gives back any cells that were written as CSV', async () => {
    const special = fc.constantFrom(';', '"', '\r\n', '\n', '\r', ' ', ',', 'a');
    const cell = fc.oneof(fc.string({ unit: special }), fc.string({ unit: 'binary' }));
    const table = fc
      .integer({ min: 1, max: 5 })
      .chain((width) => fc.array(fc.array(cell, { minLength: width, maxLength: width })));
    await fc.assert(
      fc.property(table, fc.boolean(), fc.constantFrom('\n', '\r\n'), (rows, quoteAll, end) => {
        const write = (text: string) => (quoteAll || /[;"\r\n]/.test(text) ? quote(text) : text);
        const text = rows.map((row) => row.map(write).join(';') + end).join('');
        expect(parseCsv(text)).toEqual(rows);
      }),
    );
  });

  it.each([
    ['a quote that is never closed', 'a;b\n1;"2\n3;4\n', 'row 2'],
    ['text after a closing quote', 'a;b\n1;"2"3\n', 'row 2'],
    ['too few cells', 'a;b\n1;2\n3\n', 'row 3 has 1 cells instead of 2'],
    ['too many cells', 'a;b\n1;2;3\n', 'row 2 has 3 cells instead of 2'],
    ['an end in the middle of the last cell', 'a;b\n1;23', 'row 2'],
    ['an end behind a semicolon', 'a;b\n1;', 'row 2 is cut off'],
  ])('refuses %s', (_, text, message) => {
    expect(() => parseCsv(text)).toThrow(message);
  });
});
