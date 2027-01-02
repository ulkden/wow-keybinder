import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CLASS_IDS } from '../src/core/link-numbers.ts';
import type { Block, CuratedEntry, Curation } from './catalog.ts';
import { checkLearned, readLearned } from './learned.ts';
import type { Tables } from './tables.ts';

// Made up, never copied from an export. In ClassMask, 1 is the warrior and 128 the mage. The skill
// lines are the mage's (61), the warrior's (62), a pet's (63), one for all (64), one of two classes
// (65), a race's (66), and one with a spell for each of three classes (67).
const HEADER = 'ID;SkillLine;Spell;ClassMask;AcquireMethod';
const ROWS = [
  '1;61;13;128;2',
  '2;61;11;128;0',
  '3;61;12;0;0', // no class of its own, like a talent
  '4;61;14;128;3', // nobody learns it
  '5;62;15;1;0', // another class's
  '6;61;21;128;0',
  '7;61;23;0;0',
  '8;61;22;128;0',
  '9;61;22;128;1', // a second row
  '10;62;31;1;0',
  '11;63;32;0;0',
  '12;63;33;0;0',
  '13;64;41;-1;0',
  '14;64;42;0;0', // its line is for all, so it is nobody's own
  '15;65;43;129;0', // two classes
  '16;66;51;0;0',
  '17;61;99;128;0', // SpellName lacks it
  '18;61;53;128;3',
  '19;67;71;1;0',
  '20;67;72;16;0',
  '21;67;73;128;0',
];
const NAMES: Record<string, readonly number[]> = {
  'Test Bolt': [11, 12, 13, 14, 15],
  'Test Shape': [21, 22, 23],
  'Test Bite': [31, 32, 33],
  'Test Shot': [41],
  'Test Wand': [42],
  'Test Shout': [43],
  'Test Stomp': [51],
  'Test Aura': [52], // no row
  'Test Charge': [53], // nobody learns it
  'Test Gift': [71, 72, 73], // the warrior's, the priest's and the mage's
};
const TABLES: Tables = {
  spell: new Map(
    Object.entries(NAMES).flatMap(([name, ids]) =>
      ids.map((id) => [id, { name, icon: 501, ...(id === 12 && { rank: 2 }) }]),
    ),
  ),
  item: new Map(),
};

const textOf = (rows: readonly string[]) => rows.map((row) => `${row}\n`).join('');
const TEXT = textOf([HEADER, ...ROWS]);

const NOT_LEARNED =
  'nobody who sees this entry learns it, so use another id, or set `lines` for the ability of a ' +
  'pet, or `talentOnly` for a talent';
const MISSING =
  'the game also teaches this name, so add the id as a rank, or put it in `alsoIds` or `leftOut`';
const LEFT_OUT = "its `leftOut` isn't needed";
const RANK_BY_PLACE = "its `rankByPlace` isn't needed";
const TALENT_ONLY = "its `talentOnly` isn't needed, because SkillLineAbility has it";

type Home = 'mage' | 'warrior' | 'racials';
const MENU: Curation['menu'] = [
  { id: 'mage', name: 'Mage', class: CLASS_IDS.mage, groups: [{ id: 'all', name: 'All' }] },
  {
    id: 'warrior',
    name: 'Warrior',
    class: CLASS_IDS.warrior,
    groups: [{ id: 'all', name: 'All' }],
  },
  { id: 'racials', name: 'Racials', groups: [{ id: 'all', name: 'All' }] },
];
const inSection = (home: Home, block: Omit<Block, 'group'>): Block => ({
  group: `${home}/all`,
  ...block,
});
const spell = (name: string, ids: number[], more?: Partial<CuratedEntry>): CuratedEntry => ({
  kind: 'spell',
  name,
  ids,
  ...more,
});
const check = (blocks: readonly Block[], text = TEXT) =>
  checkLearned(
    { menu: MENU, blocks },
    TABLES,
    readLearned((table) => (table === 'SkillLineAbility' ? text : '')),
  );

describe('checkLearned', () => {
  it.each<[string, Home, CuratedEntry, number[]?]>([
    ['all ranks', 'mage', spell('Test Bolt', [11, 12, 13])],
    ['the same name in another class', 'warrior', spell('Test Bolt', [15])],
    ['a spell for all classes', 'mage', spell('Test Shot', [41])],
    ['a spell for two classes', 'warrior', spell('Test Shout', [43])],
    ["a pet's ability with its line", 'mage', spell('Test Bite', [32, 33]), [63]],
    ['namesakes in `leftOut`', 'mage', spell('Test Shape', [21], { leftOut: [23, 22] })],
    ['namesakes in `alsoIds`', 'mage', spell('Test Shape', [21], { alsoIds: [23, 22] })],
    [
      'a rank that the table gives another number',
      'mage',
      spell('Test Bolt', [12, 11, 13], { rankByPlace: [12] }),
    ],
    ['a talent without a row', 'mage', spell('Test Aura', [52], { talentOnly: true })],
    ['a talent whose row nobody learns', 'mage', spell('Test Charge', [53], { talentOnly: true })],
    ['a section without a class', 'racials', spell('Test Stomp', [51])],
    ['an item with the id of a spell', 'mage', { kind: 'item', name: 'Test Drum', ids: [14] }],
  ])('accepts %s', (_, home, entry, lines) => {
    expect(check([inSection(home, { entries: [entry], ...(lines && { lines }) })])).toEqual([]);
  });

  it.each<[string, Home, CuratedEntry, string[], number[]?]>([
    ['a missing rank', 'mage', spell('Test Bolt', [11, 12]), [`${MISSING} (spell 13)`]],
    ['missing namesakes once', 'mage', spell('Test Shape', [21]), [`${MISSING} (spell 22, 23)`]],
    [
      'a missing rank in a section without a class',
      'racials',
      spell('Test Bolt', [11, 12]),
      [`${MISSING} (spell 13)`],
    ],
    [
      'the wrong id, and the right one',
      'mage',
      spell('Test Bolt', [11, 12, 14]),
      [`${NOT_LEARNED} (spell 14)`, `${MISSING} (spell 13)`],
    ],
    [
      'the ids of another class',
      'warrior',
      spell('Test Bolt', [11, 12, 13]),
      [`${NOT_LEARNED} (spell 11, 12, 13)`],
    ],
    [
      'a row without a class in a line for all',
      'mage',
      spell('Test Wand', [42]),
      [`${NOT_LEARNED} (spell 42)`],
    ],
    [
      "a pet's ability without its line",
      'mage',
      spell('Test Bite', [32, 33]),
      [`${NOT_LEARNED} (spell 32, 33)`],
    ],
    [
      "a missing rank in a pet's line",
      'mage',
      spell('Test Bite', [32]),
      [`${MISSING} (spell 33)`],
      [63],
    ],
    ['a spell without a row', 'mage', spell('Test Aura', [52]), [`${NOT_LEARNED} (spell 52)`]],
    [
      'a needless `leftOut`',
      'mage',
      spell('Test Bolt', [11, 12, 13], { leftOut: [13, 14, 21] }),
      [`${LEFT_OUT} (spell 13, 14, 21)`],
    ],
    [
      'an id in `alsoIds` that nobody learns',
      'mage',
      spell('Test Bolt', [11], { alsoIds: [12, 13, 14] }),
      [`${NOT_LEARNED} (spell 14)`],
    ],
    [
      'an id in `alsoIds` and in `leftOut`',
      'mage',
      spell('Test Shape', [21], { alsoIds: [22, 23], leftOut: [23] }),
      [`${LEFT_OUT} (spell 23)`],
    ],
    [
      'a missing id in a skill line that only `alsoIds` leads to',
      'warrior',
      spell('Test Bite', [31], { alsoIds: [32] }),
      [`${MISSING} (spell 33)`],
      [63],
    ],
    [
      'a needless `rankByPlace`',
      'mage',
      spell('Test Bolt', [11, 12, 13], { rankByPlace: [12] }),
      [`${RANK_BY_PLACE} (spell 12)`],
    ],
    [
      'the learned ids of a wrong one with `talentOnly`',
      'mage',
      spell('Test Bolt', [14], { talentOnly: true }),
      [`${MISSING} (spell 11, 12, 13)`],
    ],
    [
      'a needless `talentOnly`',
      'mage',
      spell('Test Bolt', [13, 12, 11], { talentOnly: true }),
      [`${TALENT_ONLY} (spell 13, 12, 11)`],
    ],
  ])('reports %s', (_, home, entry, problems, lines) => {
    expect(check([inSection(home, { entries: [entry], ...(lines && { lines }) })])).toEqual(
      problems.map((problem) => `${home}/all, ${entry.name}: ${problem}`),
    );
  });

  it('reports a missing rank beside an item with its number', () => {
    const drum: CuratedEntry = { kind: 'item', name: 'Test Drum', ids: [13] };
    expect(check([inSection('mage', { entries: [drum, spell('Test Bolt', [11, 12])] })])).toEqual([
      `mage/all, Test Bolt: ${MISSING} (spell 13)`,
    ]);
  });

  describe('entries for one class', () => {
    const { warrior, priest, mage, druid } = CLASS_IDS;
    const gift = (id: number, classId: NonNullable<CuratedEntry['class']>) =>
      spell('Test Gift', [id], { class: classId });
    const missing = MISSING.replace('as a rank', 'with its `class`');

    it.each<[string, CuratedEntry[], string[]]>([
      ['nothing with all classes', [gift(71, warrior), gift(72, priest), gift(73, mage)], []],
      ['a forgotten class once', [gift(71, warrior), gift(73, mage)], [`${missing} (spell 72)`]],
      [
        'two swapped classes',
        [gift(71, warrior), gift(73, priest), gift(72, mage)],
        [`${NOT_LEARNED} (spell 73)`, `${NOT_LEARNED} (spell 72)`],
      ],
      [
        "a class that doesn't learn it",
        [gift(71, warrior), gift(72, priest), gift(73, druid)],
        [`${NOT_LEARNED} (spell 73)`],
      ],
    ])('reports %s', (_, entries, problems) => {
      const expected = problems.map((problem) => `racials/all, Test Gift: ${problem}`);
      expect(check([inSection('racials', { entries })])).toEqual(expected);
      // In blocks of their own, they still are in one group.
      const blocks = entries.map((entry) => inSection('racials', { entries: [entry] }));
      expect(check(blocks)).toEqual(expected);
    });

    it('accepts a spell that another class learns too', () => {
      const entries = [spell('Test Shout', [43], { class: mage })];
      expect(check([inSection('racials', { entries })])).toEqual([]);
    });
  });

  it('leaves an unknown group to buildCatalog', () => {
    expect(check([{ group: 'mage/arcane', entries: [spell('Test Aura', [52])] }])).toEqual([]);
  });

  it('reports the same for any order of rows and columns', async () => {
    const blocks = [
      inSection('mage', {
        lines: [63],
        entries: [
          spell('Test Bolt', [14, 11], { leftOut: [21] }),
          spell('Test Shape', [21]),
          spell('Test Bite', [32, 31]),
          spell('Test Wand', [42]),
          spell('Test Shot', [41], { talentOnly: true }),
        ],
      }),
      inSection('racials', { entries: [spell('Test Shape', [23, 22], { talentOnly: true })] }),
    ];
    const expected = check(blocks);
    expect(expected).toHaveLength(10);

    const shuffled = <T>(list: readonly T[]) =>
      fc.shuffledSubarray([...list], { minLength: list.length });
    const columns = [...HEADER.split(';').keys()];
    await fc.assert(
      fc.property(shuffled(ROWS), shuffled(columns), (rows, order) => {
        const lines = [HEADER, ...rows].map((row) => row.split(';'));
        const text = textOf(lines.map((cells) => order.map((i) => cells[i]).join(';')));
        expect(check(blocks, text)).toEqual(expected);
      }),
    );
  });
});

describe('readLearned', () => {
  const read = (text: string) => readLearned(() => text);

  it('gives every row that somebody learns', () => {
    const rows = ['1;61;11;128;0', '2;61;12;0;1', '3;64;41;-1;2', '4;61;14;128;3'];
    expect(read(textOf([HEADER, ...rows]))).toEqual([
      { spell: 11, line: 61, classes: 128 },
      { spell: 12, line: 61, classes: 0 },
      { spell: 41, line: 64, classes: -1 },
    ]);
  });

  it.each(['SkillLine', 'Spell', 'ClassMask', 'AcquireMethod'])('refuses no %s', (column) => {
    expect(() => read(TEXT.replace(column, 'Other'))).toThrow(
      `SkillLineAbility has no column ${column}`,
    );
  });

  it.each([
    '18;x;11;128;0',
    '18;61;-1;128;0',
    '18;61;11;;0',
    '18;61;11;--1;0',
    '18;61;11;1.5;0',
    '18;61;11;128;',
  ])('refuses a cell that is not a whole number: %s', (row) => {
    expect(() => read(`${TEXT}${row}\n`)).toThrow(
      /^SkillLineAbility has '.*' instead of a whole number$/,
    );
  });

  it('names the table when it is cut off', () => {
    expect(() => read(TEXT.slice(0, -1))).toThrow('SkillLineAbility');
  });
});
