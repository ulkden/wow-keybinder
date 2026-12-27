/**
 * One cell and what ends it. The last row needs its line break too: wow.export always writes it, so
 * without it the file was cut off.
 */
const CELL = /(?:"([^"]*(?:""[^"]*)*)"|(?!")([^;\r\n]*))(;|\r?\n)/y;

/** Reads a table as wow.export writes it, header first: semicolons between cells, quotes if needed. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let at = 0;
  while (at < text.length) {
    CELL.lastIndex = at;
    const match = CELL.exec(text);
    if (!match) {
      throw new Error(`row ${rows.length + 1} is cut off, or has a stray quote or line break`);
    }
    const [all, quoted, plain = '', end] = match;
    row.push(quoted?.replaceAll('""', '"') ?? plain);
    at += all.length;
    if (end === ';') continue;

    const width = rows[0]?.length ?? row.length;
    if (row.length !== width) {
      throw new Error(`row ${rows.length + 1} has ${row.length} cells instead of ${width}`);
    }
    rows.push(row);
    row = [];
  }
  if (row.length > 0) throw new Error(`row ${rows.length + 1} is cut off`);
  return rows;
}
