import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { readTables } from './tables.ts';

// Made up, never copied from an export. Cells that need quotes are written with them.
const TABLES = {
  SpellName: `
ID;Name_lang
12;Test Bolt
11;Test Bolt
13; Test Roar
14;Test Bite
15;Test Trade
16;Test Trigger
17;Test Leftover`,
  Spell: `
ID;NameSubtext_lang;Description_lang
11;Rank 1;"Hits; ""hard"""
12;Rank 12 ;
13;Racial;
14;Test Pet - Rank 3;
15;Rank 1.5;
16;Rank 0;
17;;`,
  SpellMisc: `
ID;DifficultyID;SpellIconFileDataID;SpellID
1;2;903;11
2;0;501;11
3;1;902;11
4;0;501;12
5;0;502;13
6;0;503;14
7;0;504;15
8;0;136235;16`,
  ItemSparse: `
ID;Description_lang;Display_lang
23;;Test Boots
21;;Test Potion
22;;Test Sword 
24;;Test Token
25;;Test Ghost
26;;Test Shell`,
  Item: `
ID;ClassID;IconFileDataID
21;0;601
22;2;602
23;4;0
24;4;0
25;4;0
26;4;0
27;4;603`,
  ItemModifiedAppearance: `
ID;ItemID;ItemAppearanceModifierID;ItemAppearanceID
1;23;1;72
2;23;0;71
3;22;0;72
4;25;0;79
5;26;0;73
6;99;0;71`,
  ItemAppearance: `
ID;DefaultIconFileDataID
72;702
71;701
73;0`,
};
type Table = keyof typeof TABLES;
const names = Object.keys(TABLES) as Table[];

const textOf = (table: Table) => `${TABLES[table].trimStart()}\n`;

/** Reads the tables above, with one of them changed. */
function readWith(table: Table, change: (text: string) => string) {
  const changed = change(textOf(table));
  expect(changed).not.toBe(textOf(table));
  return readTables((name) => (name === table ? changed : textOf(name as Table)));
}

const EXPECTED = {
  spell: new Map([
    [11, { name: 'Test Bolt', icon: 501, rank: 1 }],
    [12, { name: 'Test Bolt', icon: 501, rank: 12 }],
    [13, { name: 'Test Roar', icon: 502 }],
    [14, { name: 'Test Bite', icon: 503, rank: 3 }],
    [15, { name: 'Test Trade', icon: 504 }],
    [16, { name: 'Test Trigger', icon: 0 }], // the "no icon" picture
    [17, { name: 'Test Leftover', icon: 0 }], // no row in SpellMisc
  ]),
  item: new Map([
    [21, { name: 'Test Potion', icon: 601 }],
    [22, { name: 'Test Sword', icon: 602 }], // its own icon, not its appearance's
    [23, { name: 'Test Boots', icon: 701 }], // through its appearance
    [24, { name: 'Test Token', icon: 0 }], // no appearance
    [25, { name: 'Test Ghost', icon: 0 }], // an appearance that doesn't exist
    [26, { name: 'Test Shell', icon: 0 }], // an appearance without an icon
  ]),
};

describe('readTables', () => {
  it('gives the name, rank and icon of every spell and item', () => {
    expect(readTables((table) => textOf(table as Table))).toStrictEqual(EXPECTED);
  });

  it('gives the same for any order of rows and columns', async () => {
    const shuffled = <T>(list: readonly T[]) =>
      fc.shuffledSubarray([...list], { minLength: list.length });
    const shuffledTable = (table: Table) => {
      const [header = [], ...rows] = textOf(table)
        .trimEnd()
        .split('\n')
        .map((line) => line.match(/"(?:[^"]|"")*"|[^;]+|(?<=;|^)(?=;|$)/g) ?? []);
      return fc
        .tuple(shuffled(rows), shuffled([...header.keys()]))
        .map(([body, order]) =>
          [header, ...body].map((row) => `${order.map((i) => row[i]).join(';')}\n`).join(''),
        );
    };
    const tables = fc.tuple(...names.map(shuffledTable));
    await fc.assert(
      fc.property(tables, (texts) => {
        const read = (table: string) => texts[names.indexOf(table as Table)]!;
        expect(readTables(read)).toStrictEqual(EXPECTED);
      }),
    );
  });
});

describe('readTables refuses', () => {
  it.each(names)('%s separated by commas', (table) => {
    expect(() => readWith(table, (text) => text.replaceAll(';', ','))).toThrow(table);
  });

  it.each(names)('%s without a column', (table) => {
    const column = /\w+$/.exec(textOf(table).split('\n')[0]!)![0];
    const needed = table === 'Spell' ? 'NameSubtext_lang' : column;
    expect(() => readWith(table, (text) => text.replace(needed, 'Other'))).toThrow(
      `${table} has no column ${needed}`,
    );
  });

  it.each(names)('%s cut off within a row', (table) => {
    for (let cut = 1; cut < textOf(table).length; cut++) {
      if (textOf(table)[cut - 1] === '\n') continue;
      expect(() => readWith(table, (text) => text.slice(0, cut))).toThrow(table);
    }
  });

  it.each(names)('%s when it is empty', (table) => {
    expect(() => readWith(table, () => '')).toThrow(table);
  });

  it('SpellName or Spell without its last row', () => {
    const cut = (text: string) => text.replace(/.*\n$/, '');
    expect(() => readWith('SpellName', cut)).toThrow('SpellName and Spell');
    expect(() => readWith('Spell', cut)).toThrow('SpellName and Spell');
  });

  it('SpellName and Spell with as many, but different spells', () => {
    expect(() => readWith('Spell', (text) => text.replace('\n17;', '\n18;'))).toThrow(
      'SpellName and Spell',
    );
  });

  it('an item of ItemSparse that Item lacks', () => {
    expect(() => readWith('Item', (text) => text.replace('21;0;601\n', ''))).toThrow(
      'ItemSparse has items that Item lacks',
    );
  });

  it.each<[Table, string, string]>([
    ['SpellName', '12;Again', 'ID 12'],
    ['Spell', '12;;', 'ID 12'],
    ['SpellMisc', '9;0;501;12', 'SpellID 12'],
    ['ItemSparse', '21;;Again', 'ID 21'],
    ['Item', '21;0;601', 'ID 21'],
    ['ItemModifiedAppearance', '7;22;0;72', 'ItemID 22'],
    ['ItemAppearance', '71;701', 'ID 71'],
  ])('%s with a second row for one id', (table, row, key) => {
    expect(() => readWith(table, (text) => `${text}${row}\n`)).toThrow(
      `${table} has two rows for ${key}`,
    );
  });

  it.each<[Table, string]>([
    ['SpellName', 'x1;Test'],
    ['Spell', '-1;;'],
    ['SpellMisc', '9;0;;18'],
    ['SpellMisc', '9;x;501;18'],
    ['ItemSparse', '1.5;;Test'],
    ['Item', '28;0;6e2'],
    ['ItemModifiedAppearance', '7;28;0;x'],
    ['ItemAppearance', '74;none'],
  ])('%s with a cell that is not a whole number: %s', (table, row) => {
    expect(() => readWith(table, (text) => `${text}${row}\n`)).toThrow(
      new RegExp(`^${table} has '.*' instead of a whole number$`),
    );
  });
});
