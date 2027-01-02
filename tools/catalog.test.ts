import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { SectionData } from '../src/core/catalog.ts';
import { CLASS_IDS, MAX_ID } from '../src/core/link-numbers.ts';
import {
  buildCatalog,
  tablesOf,
  type Block,
  type CuratedEntry,
  type Curation,
  type MenuSection,
} from './catalog.ts';
import { readTables, type Row, type Tables } from './tables.ts';

const BUILD = '1.2.3.4';

// Made up, never copied from an export.
const TABLES: Tables = {
  spell: new Map<number, Row>([
    [13, { name: 'Test Bolt', icon: 501, rank: 3 }],
    [11, { name: 'Test Bolt', icon: 501, rank: 1 }],
    [12, { name: 'Test Bolt', icon: 502, rank: 2 }],
    [14, { name: 'Test Roar', icon: 503 }],
    [15, { name: 'Test Trade', icon: 504 }],
    [16, { name: 'Test Trade', icon: 504, rank: 2 }],
    [17, { name: 'Test Trade', icon: 504 }],
    [18, { name: 'Test Blank', icon: 0 }],
    [19, { name: 'Test Roar', icon: 505 }],
    [20, { name: 'Test Blank', icon: 0 }],
    [31, { name: 'Test Bite', icon: 506, rank: 1 }],
    [32, { name: 'Test Bite', icon: 506, rank: 2 }],
    [33, { name: 'Test Bite', icon: 506, rank: 3 }],
    [34, { name: 'Test Bite', icon: 506, rank: 1 }],
    [41, { name: 'Test Gift', icon: 507 }],
    [42, { name: 'Test Gift', icon: 508 }],
  ]),
  item: new Map<number, Row>([
    [21, { name: 'Test Potion', icon: 601 }],
    [22, { name: 'Test Potion', icon: 601 }],
    [23, { name: 'Test Boots', icon: 0 }],
    [14, { name: 'Test Drum', icon: 602 }],
    [24, { name: 'Test Scroll', icon: 603 }],
    [25, { name: 'Test Scroll', icon: 603 }],
    [26, { name: 'Test Scroll', icon: 604 }],
  ]),
};

const bolt: CuratedEntry = { kind: 'spell', name: 'Test Bolt', ids: [11, 12, 13] };
const roar: CuratedEntry = { kind: 'spell', name: 'Test Roar', ids: [14] };
const trade: CuratedEntry = { kind: 'spell', name: 'Test Trade', ids: [15, 16, 17] };
const bite: CuratedEntry = { kind: 'spell', name: 'Test Bite', ids: [31, 32, 33] };
const potion: CuratedEntry = { kind: 'item', name: 'Test Potion', ids: [21], tags: ['red', 'hp'] };
const drum: CuratedEntry = { kind: 'item', name: 'Test Drum', ids: [14] };
const scrolls: CuratedEntry = { kind: 'item', name: 'Test Scroll', ids: [24], alsoIds: [25] };
const jump: CuratedEntry = { kind: 'function', name: 'Test Jump', ids: [1], icon: 701 };
const star: CuratedEntry = { kind: 'marker', name: 'Test Star', ids: [1], icon: 702 };

const MENU: readonly MenuSection[] = [
  { id: 'warrior', name: 'Warrior', class: 1, icon: 801, groups: [{ id: 'arms', name: 'Arms' }] },
  {
    id: 'mage',
    name: 'Mage',
    class: 8,
    groups: [
      { id: 'frost', name: 'Frost' },
      { id: 'fire', name: 'Fire' },
    ],
  },
  { id: 'other', name: 'Other', groups: [{ id: 'all', name: 'All' }] },
];
const BLOCKS: readonly Block[] = [
  { group: 'other/all', entries: [potion] },
  { group: 'mage/fire', entries: [roar] },
  { group: 'mage/frost', entries: [bolt] },
  { group: 'warrior/arms', entries: [bolt] },
  { group: 'other/all', entries: [jump, star, drum] },
];
const VALID: Curation = { menu: MENU, blocks: BLOCKS };

const add = (group: string, ...entries: CuratedEntry[]): Curation => ({
  menu: MENU,
  blocks: [...BLOCKS, { group, entries }],
});
const problemsOf = (curation: Curation, build = BUILD) => {
  const { files, problems } = buildCatalog(curation, TABLES, build);
  expect(files.size > 0).toBe(problems.length === 0);
  return problems;
};

describe('buildCatalog', () => {
  it('writes a line for each section, group and entry, in the order of the curation', () => {
    const { files, problems } = buildCatalog(VALID, TABLES, BUILD);
    expect(problems).toEqual([]);
    const boltLine =
      '{"kind":"spell","name":"Test Bolt","ids":[{"id":11,"icon":501,"rank":1},{"id":12,"icon":502,"rank":2},{"id":13,"icon":501,"rank":3}]}';
    expect(Object.fromEntries(files)).toEqual({
      'menu.json': `{"game":1,"build":"1.2.3.4","sections":[
{"id":"warrior","name":"Warrior","class":1,"icon":801},
{"id":"mage","name":"Mage","class":8},
{"id":"other","name":"Other"}
]}
`,
      'warrior.json': `{"game":1,"build":"1.2.3.4","groups":[
{"id":"arms","name":"Arms","entries":[
${boltLine}
]}
]}
`,
      'mage.json': `{"game":1,"build":"1.2.3.4","groups":[
{"id":"frost","name":"Frost","entries":[
${boltLine}
]},
{"id":"fire","name":"Fire","entries":[
{"kind":"spell","name":"Test Roar","ids":[{"id":14,"icon":503}]}
]}
]}
`,
      'other.json': `{"game":1,"build":"1.2.3.4","groups":[
{"id":"all","name":"All","entries":[
{"kind":"item","name":"Test Potion","tags":["red","hp"],"ids":[{"id":21,"icon":601}]},
{"kind":"function","name":"Test Jump","ids":[{"id":1,"icon":701}]},
{"kind":"marker","name":"Test Star","ids":[{"id":1,"icon":702}]},
{"kind":"item","name":"Test Drum","ids":[{"id":14,"icon":602}]}
]}
]}
`,
    });
    for (const text of files.values()) expect(() => JSON.parse(text)).not.toThrow();
  });

  it('writes a short text for the key', () => {
    const { files } = buildCatalog(
      add('other/all', { ...jump, name: 'Test Sit', ids: [2], short: 'TSit' }),
      TABLES,
      BUILD,
    );
    expect(files.get('other.json')).toContain(
      '{"kind":"function","name":"Test Sit","short":"TSit",',
    );
  });

  it('writes the other ids of an item after its own', () => {
    const { files } = buildCatalog(add('other/all', scrolls), TABLES, BUILD);
    expect(files.get('other.json')).toContain(
      '{"kind":"item","name":"Test Scroll","ids":[{"id":24,"icon":603}],"alsoIds":[25]}',
    );
  });

  it('writes the other ids of a spell without ranks in the same way', () => {
    const { files } = buildCatalog(
      add('other/all', { ...trade, ids: [15], alsoIds: [16, 17] }),
      TABLES,
      BUILD,
    );
    expect(files.get('other.json')).toContain(
      '{"kind":"spell","name":"Test Trade","ids":[{"id":15,"icon":504}],"alsoIds":[16,17]}',
    );
  });

  it('lets `alsoIds` hold an id with another icon if the entry has its own', () => {
    const gift: CuratedEntry = { kind: 'spell', name: 'Test Gift', ids: [41], alsoIds: [42] };
    expect(problemsOf(add('other/all', gift))).toEqual([
      "other/all, Test Gift: its icon differs from the first id's (spell 42)",
    ]);
    const { files } = buildCatalog(add('other/all', { ...gift, icon: 507 }), TABLES, BUILD);
    expect(files.get('other.json')).toContain(
      '{"kind":"spell","name":"Test Gift","ids":[{"id":41,"icon":507}],"alsoIds":[42]}',
    );
  });

  it.each<[string, Curation]>([
    ['a spell in the sections of two classes', add('warrior/arms', roar)],
    ['spells with one name in two groups', add('mage/frost', { ...roar, ids: [19] })],
    ['ranks that the game gives in part', add('other/all', { ...trade, countRanks: true })],
    [
      'its own icon for a spell without one',
      add('other/all', { kind: 'spell', name: 'Test Blank', ids: [18], icon: 703 }),
    ],
    ['the marker that clears', add('other/all', { ...star, name: 'Test Clear', ids: [0] })],
    ['the largest id', add('other/all', { ...jump, name: 'Test Sit', ids: [MAX_ID] })],
  ])('accepts %s', (_, curation) => {
    expect(problemsOf(curation)).toEqual([]);
  });

  it('counts ranks by place if told to', () => {
    const { files } = buildCatalog(add('other/all', { ...trade, countRanks: true }), TABLES, BUILD);
    expect(files.get('other.json')).toContain(
      '"ids":[{"id":15,"icon":504,"rank":1},{"id":16,"icon":504,"rank":2},{"id":17,"icon":504,"rank":3}]',
    );
  });

  it('gives an id in `rankByPlace` the rank of its place', () => {
    const bites = { ...bite, ids: [31, 34, 33], rankByPlace: [34] };
    const { files } = buildCatalog(add('other/all', bites), TABLES, BUILD);
    expect(files.get('other.json')).toContain(
      '"ids":[{"id":31,"icon":506,"rank":1},{"id":34,"icon":506,"rank":2},{"id":33,"icon":506,"rank":3}]',
    );
  });
});

describe('entries for one class, and spells in two groups', () => {
  const groups = [
    { id: 'elf', name: 'Elf' },
    { id: 'orc', name: 'Orc' },
  ];
  const races = (...blocks: Block[]): Curation => ({
    menu: [...MENU, { id: 'races', name: 'Races', groups }],
    blocks: [
      ...BLOCKS,
      { group: 'races/elf', entries: [bite] },
      { group: 'races/orc', entries: [{ ...trade, countRanks: true }] },
      ...blocks,
    ],
  });
  const elf = (...entries: CuratedEntry[]): Block => ({ group: 'races/elf', entries });
  const orc = (...entries: CuratedEntry[]): Block => ({ group: 'races/orc', entries });
  const both = (...entries: CuratedEntry[]): Block => ({ ...elf(...entries), alsoIn: 'races/orc' });
  const gift: CuratedEntry = { kind: 'spell', name: 'Test Gift', ids: [41] };
  const gift2: CuratedEntry = { ...gift, ids: [42] };
  const forWarrior: CuratedEntry = { ...gift, class: 1 };
  const forMage: CuratedEntry = { ...gift2, class: 8 };

  it('writes the class after the name, and the entry in both groups', () => {
    const { menu } = races();
    const blocks = [...BLOCKS, elf({ ...forWarrior, tags: ['luck'] }, forMage), both(bite)];
    const biteLine =
      '{"kind":"spell","name":"Test Bite","ids":[{"id":31,"icon":506,"rank":1},{"id":32,"icon":506,"rank":2},{"id":33,"icon":506,"rank":3}]}';
    const { files, problems } = buildCatalog({ menu, blocks }, TABLES, BUILD);
    expect(problems).toEqual([]);
    expect(files.get('races.json')).toBe(`{"game":1,"build":"1.2.3.4","groups":[
{"id":"elf","name":"Elf","entries":[
{"kind":"spell","name":"Test Gift","class":1,"tags":["luck"],"ids":[{"id":41,"icon":507}]},
{"kind":"spell","name":"Test Gift","class":8,"ids":[{"id":42,"icon":508}]},
${biteLine}
]},
{"id":"orc","name":"Orc","entries":[
${biteLine}
]}
]}
`);
  });

  it.each<[string, Block[]]>([
    ['one name for two classes', [elf(forWarrior, forMage)]],
    ['one id for two classes', [elf(forWarrior, { ...gift, class: 8 })]],
    ["an id of another class's section", [elf({ ...roar, class: 1 })]],
    ['a spell in two groups', [both(gift)]],
    [
      'a spell in two groups of a class',
      [{ group: 'mage/frost', alsoIn: 'mage/fire', entries: [gift] }],
    ],
    ['a function with the name of an item', [elf({ ...jump, name: potion.name, ids: [2] })]],
  ])('accepts %s', (_, blocks) => {
    expect(problemsOf(races(...blocks))).toEqual([]);
  });

  // Each problem is about the last entry.
  const sameName = 'another spell in races/orc has this name';
  const already = "already in races/elf as 'Test Gift' (spell 41)";
  const things = [
    { kind: 'item', name: 'Test Scroll', ids: [24], icon: 703 },
    { ...jump, name: 'Test Sit', ids: [2] },
    { ...star, name: 'Test Moon', ids: [2] },
  ] as const;
  it.each<[string, Block[], string]>([
    ['one name twice for a class', [orc(forWarrior, { ...gift2, class: 1 })], sameName],
    ['one name for a class and then for all', [orc(forWarrior, gift2)], sameName],
    ['one name for all and then for a class', [orc(gift, forMage)], sameName],
    ['a name of the second class', [orc(forWarrior, forMage, { ...gift, class: 8 })], sameName],
    ['an id twice for a class', [elf(forWarrior), orc(forWarrior)], already],
    ['a spell in two groups by accident', [elf(gift), orc(gift)], already],
    ['a third group', [both(gift), { group: 'other/all', entries: [gift] }], already],
    ['the first group again', [both(gift), elf(gift)], already],
    ['the second group again', [both(gift), orc(gift)], already],
    ['another id in the second group', [both(gift), orc(gift2)], sameName],
    ['another id in the second group, listed first', [orc(gift2), both(gift)], sameName],
    [
      "an id of its class's section",
      [elf({ ...roar, class: 8 })],
      "already in mage/fire as 'Test Roar' (spell 14)",
    ],
    [
      "a class in a class's section",
      [{ group: 'mage/fire', entries: [forMage] }],
      'its section is for one class, so it has no `class` of its own',
    ],
    ...things.flatMap((thing): [string, Block[], string][] => {
      const { kind, name, ids } = thing;
      const first = elf({ ...thing, class: 1 });
      const again = `already in races/elf as '${name}' (${kind} ${ids[0]})`;
      const other = orc({ ...thing, ids: [ids[0] + 1], class: 8 });
      return [
        [`one ${kind} for two classes`, [first, orc({ ...thing, class: 8 })], again],
        [`two of kind ${kind}`, [first, other], `another ${kind} in races/elf has this name`],
        [`${kind} in two groups`, [both(thing)], 'only a spell can be in two groups'],
      ];
    }),
  ])('reports %s', (_, blocks, problem) => {
    const { group, entries } = blocks.at(-1)!;
    const expected = [`${group}, ${entries.at(-1)!.name}: ${problem}`];
    expect(problemsOf(races(...blocks))).toEqual(expected);
  });

  const misplaced = 'races/elf: its `alsoIn` must be another group of the same section';
  it.each([
    ['races/elf', 'races/elf', misplaced],
    ['races/elf', 'other/all', misplaced],
    ['races/elf', 'races/cat', 'races/cat: the menu has no such group'],
    ['races/cat', 'races/elf', 'races/cat: the menu has no such group'],
  ])('reports a block in %s and %s', (group, alsoIn, problem) => {
    expect(problemsOf(races({ group, alsoIn, entries: [gift] }))).toEqual([problem]);
  });

  it('reports exactly what a class would see twice', async () => {
    const classOf = { one: 1, two: 2, all: undefined } as const;
    const listing = fc
      .record({
        section: fc.constantFrom('one' as const, 'two' as const, 'all' as const),
        groups: fc.constantFrom(['a'], ['b'], ['a', 'b'], ['b', 'a']),
        id: fc.constantFrom(1, 2, 3, 4),
        own: fc.constantFrom(undefined, 1 as const, 2 as const),
      })
      .map(({ own, ...rest }) => ({ ...rest, own: rest.section === 'all' ? own : undefined }));
    const nameOf = (id: number) => (id < 3 ? 'Test Hop' : 'Test Skip');
    const spell = new Map([1, 2, 3, 4].map((id) => [id, { name: nameOf(id), icon: 501 }]));

    await fc.assert(
      fc.property(fc.array(listing, { maxLength: 5 }), (listings) => {
        const blocks = listings.map(({ section, groups: [first, second], id, own }): Block => {
          const entry = { kind: 'spell' as const, name: nameOf(id), ids: [id] };
          return {
            group: `${section}/${first}`,
            ...(second && { alsoIn: `${section}/${second}` }),
            entries: [{ ...entry, ...(own && { class: own }) }],
          };
        });
        const menu = (['one', 'two', 'all'] as const).flatMap((id): MenuSection[] => {
          const used = listings.filter(({ section }) => section === id).flatMap((l) => l.groups);
          const groups = [...new Set(used)].map((group) => ({ id: group, name: group }));
          const classId = classOf[id];
          return used.length > 0
            ? [{ id, name: id, ...(classId && { class: classId }), groups }]
            : [];
        });

        const isTwice = [1, 2].some((player) => {
          const seen = listings.filter(({ section, own }) =>
            [classOf[section], own].every((only) => only === undefined || only === player),
          );
          const ids = seen.map(({ id }) => id);
          const names = seen.flatMap(({ section, groups, id }) =>
            groups.map((group) => `${section}/${group}/${nameOf(id)}`),
          );
          return [ids, names].some((list) => new Set<unknown>(list).size < list.length);
        });
        const { problems } = buildCatalog({ menu, blocks }, { spell, item: new Map() }, BUILD);
        expect(problems.length > 0).toBe(isTwice);
      }),
    );
  });
});

// What only `checkLearned` uses must not reach the page.
it('buildCatalog writes the same files with `lines`, `leftOut` and `talentOnly`', () => {
  const blocks = BLOCKS.map(({ group, entries }): Block => {
    const more = entries.map((entry) => ({ ...entry, leftOut: [19], talentOnly: true }));
    return { group, lines: [61], entries: more };
  });
  expect(buildCatalog({ menu: MENU, blocks }, TABLES, BUILD)).toEqual(
    buildCatalog(VALID, TABLES, BUILD),
  );
});

describe('buildCatalog reports', () => {
  const inMenu = (section: MenuSection, ...entries: CuratedEntry[]): Curation => ({
    menu: [...MENU, section],
    blocks: [...BLOCKS, { group: `${section.id}/${section.groups[0]!.id}`, entries }],
  });
  const pets = [{ id: 'pets', name: 'Pets' }];
  const hint =
    ". Check the ids first. Only if the game doesn't number this spell's ranks, set `countRanks`";
  const ranksAre = (ranks: string) => `its ranks are ${ranks}, but must count up from 1`;
  const noAlsoIds = 'only an item, or a spell without ranks, can have `alsoIds`';
  const noRankByPlace = 'only an id in the `ids` of a spell can be in `rankByPlace`';

  it.each<[string, Curation, string]>([
    [
      'an empty group',
      { menu: [...MENU, { id: 'pet', name: 'Pet', groups: pets }], blocks: BLOCKS },
      'pet/pets: the group has no entry',
    ],
    [
      'a section id used twice',
      inMenu({ id: 'mage', name: 'Mage', class: 8, groups: pets }, bite),
      'mage: this section id is taken',
    ],
    [
      'a section called menu',
      inMenu({ id: 'menu', name: 'Menu', groups: pets }, bite),
      'menu: this section id is taken',
    ],
    [
      'a group id used twice in a section',
      inMenu({ id: 'pet', name: 'Pet', groups: [...pets, ...pets] }, bite),
      'pet/pets: this group id is taken',
    ],
    ...['Menu', '../x', 'a/b', '1st', 'x\n', ''].flatMap((id): [string, Curation, string][] => {
      const problem = "an id has only a-z, 0-9 and '-', and starts with a letter";
      const group = { id, name: 'Pets' };
      return [
        [
          `the section id ${JSON.stringify(id)}`,
          inMenu({ id, name: 'Pet', groups: pets }, bite),
          `${id}: ${problem}`,
        ],
        [
          `the group id ${JSON.stringify(id)}`,
          inMenu({ id: 'pet', name: 'Pet', groups: [group] }, bite),
          `pet/${id}: ${problem}`,
        ],
      ];
    }),
    ...[0, -1, 1.5].map((icon): [string, Curation, string] => [
      `the section icon ${icon}`,
      inMenu({ id: 'pet', name: 'Pet', icon, groups: pets }, bite),
      `pet: its \`icon\` ${icon} can't be a file id`,
    ]),
    [
      'a section without a group',
      { menu: [...MENU, { id: 'pet', name: 'Pet', groups: [] }], blocks: BLOCKS },
      'pet: the section has no group',
    ],
    [
      'an unknown category once for all of its blocks',
      {
        menu: MENU,
        blocks: [
          ...BLOCKS,
          { group: 'mage/arcane', entries: [bite] },
          { group: 'mage/arcane', entries: [{ ...trade, countRanks: true }] },
        ],
      },
      'mage/arcane: the menu has no such group',
    ],
    [
      'an icon in one of three classes',
      {
        menu: [...MENU, { id: 'priest', name: 'Priest', class: 5, groups: pets }],
        blocks: [
          ...BLOCKS,
          { group: 'warrior/arms', entries: [{ ...roar, icon: 703 }] },
          { group: 'priest/pets', entries: [roar] },
        ],
      },
      'warrior/arms, Test Roar: its icon or rank differs from mage/fire (spell 14)',
    ],
    ['an unknown category', add('mage/arcane', bite), 'mage/arcane: the menu has no such group'],
    [
      'a spell in two sections of one class',
      inMenu({ id: 'pet', name: 'Pet', class: 8, groups: pets }, roar),
      "pet/pets, Test Roar: already in mage/fire as 'Test Roar' (spell 14)",
    ],
    [
      'a spell in a class and then in a section without one',
      add('other/all', roar),
      "other/all, Test Roar: already in mage/fire as 'Test Roar' (spell 14)",
    ],
    [
      'a spell in a section without a class and then in a class',
      { menu: MENU, blocks: [{ group: 'other/all', entries: [roar] }, ...BLOCKS] },
      "mage/fire, Test Roar: already in other/all as 'Test Roar' (spell 14)",
    ],
    [
      'another icon in another class',
      add('warrior/arms', { ...roar, icon: 703 }),
      'warrior/arms, Test Roar: its icon or rank differs from mage/fire (spell 14)',
    ],
    [
      'another rank in another class',
      add('warrior/arms', { ...roar, countRanks: true }),
      'warrior/arms, Test Roar: its icon or rank differs from mage/fire (spell 14)',
    ],
  ])('%s', (_, curation, problem) => {
    expect(problemsOf(curation)).toEqual([problem]);
  });

  // Each is added to the mage's fire group.
  it.each<[string, CuratedEntry, string]>([
    [
      'a spell twice in one class',
      { ...bolt, ids: [11] },
      "already in mage/frost as 'Test Bolt' (spell 11)",
    ],
    [
      'a spell twice in one entry',
      { ...trade, ids: [15, 16, 15], countRanks: true },
      'it lists an id twice (spell 15)',
    ],
    [
      'a function used twice',
      { ...jump, name: 'Sit' },
      "already in other/all as 'Test Jump' (function 1)",
    ],
    [
      'a marker used twice',
      { ...star, name: 'Moon' },
      "already in other/all as 'Test Star' (marker 1)",
    ],

    ['a spell with `alsoIds`', { ...bite, ids: [31, 32], alsoIds: [33] }, noAlsoIds],
    ['a single rank with `alsoIds`', { ...bite, ids: [31], alsoIds: [34] }, noAlsoIds],
    ['a function with `alsoIds`', { ...jump, name: 'Sit', ids: [2], alsoIds: [3] }, noAlsoIds],
    [
      '`rankByPlace` with an id outside `ids`',
      { ...bite, rankByPlace: [34] },
      `${noRankByPlace} (spell 34)`,
    ],
    ['`rankByPlace` on an item', { ...scrolls, rankByPlace: [24] }, `${noRankByPlace} (item 24)`],
    [
      'wrong ranks beside one in `rankByPlace`',
      { ...bite, ids: [31, 34, 32], rankByPlace: [34] },
      ranksAre('1, 2, 2'),
    ],
    [
      'an item twice in one entry',
      { ...scrolls, alsoIds: [25, 24] },
      'it lists an id twice (item 24)',
    ],
    [
      'another icon',
      { ...scrolls, alsoIds: [25, 26] },
      "its icon differs from the first id's (item 26)",
    ],
    [
      'another name among the other items',
      { ...scrolls, alsoIds: [25, 22] },
      "the game's name is 'Test Potion' (item 22)",
    ],
    ['an unknown other item', { ...scrolls, alsoIds: [27] }, 'the game has no such id (item 27)'],
    [
      'an unknown first item',
      { ...scrolls, ids: [27], alsoIds: [24, 25] },
      'the game has no such id (item 27)',
    ],

    ['an unknown spell', { ...bite, ids: [21] }, 'the game has no such id (spell 21)'],
    ['an unknown item', { ...drum, name: 'Horn', ids: [31] }, 'the game has no such id (item 31)'],
    [
      'a wrong name',
      { ...bite, name: 'Bit', ids: [31] },
      "the game's name is 'Test Bite' (spell 31)",
    ],

    ['a gap in the ranks', { ...bite, ids: [31, 33] }, ranksAre('1, 3')],
    ['ranks in another order', { ...bite, ids: [32, 31] }, ranksAre('2, 1')],
    ['ranks without the first', { ...bite, ids: [32, 33] }, ranksAre('2, 3')],
    ['one id with a higher rank', { ...bite, ids: [32] }, ranksAre('2')],
    ['ranks that the game gives in part', trade, `${ranksAre('none, 2, none')}${hint}`],
    [
      'a counted rank that the game gives another number',
      { ...trade, ids: [16, 15], countRanks: true },
      ranksAre('2, 2'),
    ],

    [
      'an item with several ids',
      { kind: 'item', name: 'Test Scroll', ids: [24, 25] },
      'only a spell can have several ids',
    ],

    // One line for one mistake, whatever the number of ranks.
    [
      'a wrong name for each rank',
      { ...bite, name: 'Bit' },
      "the game's name is 'Test Bite' (spell 31, 32, 33)",
    ],
    ['an entry listed twice', bolt, "already in mage/frost as 'Test Bolt' (spell 11, 12, 13)"],
    [
      'the id of another spell',
      { ...bite, ids: [31, 18, 33] },
      "the game's name is 'Test Blank' (spell 18)",
    ],
    [
      'an unknown id among ranks',
      { ...bite, ids: [31, 32, 99] },
      'the game has no such id (spell 99)',
    ],
    ['a rank listed twice', { ...bite, ids: [31, 31, 32, 33] }, 'it lists an id twice (spell 31)'],
    ['an item listed twice', potion, "already in other/all as 'Test Potion' (item 21)"],
    [
      'no icon for each rank',
      { ...bite, name: 'Test Blank', ids: [18, 20], countRanks: true },
      'there is no valid icon, so set `icon` (spell 18, 20)',
    ],

    ['an entry without an id', { ...bite, ids: [] }, 'it has no id'],
    ['an entry without an id but with a name in use', { ...roar, ids: [] }, 'it has no id'],

    [
      'no icon for a spell',
      { ...bite, name: 'Test Blank', ids: [18] },
      'there is no valid icon, so set `icon` (spell 18)',
    ],
    [
      'no icon for an item',
      { ...drum, name: 'Test Boots', ids: [23] },
      'there is no valid icon, so set `icon` (item 23)',
    ],
    [
      'no icon for a function',
      { kind: 'function', name: 'Sit', ids: [2] },
      'there is no valid icon, so set `icon` (function 2)',
    ],
    ...[0, -1, 1.5].map((icon): [string, CuratedEntry, string] => [
      `the icon ${icon}`,
      { ...star, name: 'Moon', ids: [2], icon },
      `its \`icon\` ${icon} can't be a file id`,
    ]),

    ...['TJump', 'T J', ''].map((short): [string, CuratedEntry, string] => [
      `the short text ${JSON.stringify(short)}`,
      { ...jump, name: 'Test Sit', ids: [2], short },
      `its \`short\` '${short}' isn't 1 to 4 characters without spaces`,
    ]),

    ...[-1, 1.5, NaN, MAX_ID + 1].map((id): [string, CuratedEntry, string] => [
      `the id ${id}`,
      { ...bite, ids: [id] },
      `this id is impossible (spell ${id})`,
    ]),
    [
      'a function above MAX_ID',
      { ...jump, name: 'Sit', ids: [2 ** 31] },
      'this id is impossible (function 2147483648)',
    ],
    ['a marker above 8', { ...star, name: 'Moon', ids: [9] }, 'this id is impossible (marker 9)'],

    [
      'two items with one name',
      { ...potion, ids: [22] },
      'another item in other/all has this name',
    ],
    [
      'two functions with one name',
      { ...jump, ids: [2] },
      'another function in other/all has this name',
    ],
    [
      'two markers with one name',
      { ...star, ids: [2] },
      'another marker in other/all has this name',
    ],
    [
      'two spells with one name in one group',
      { ...roar, ids: [19] },
      'another spell in mage/fire has this name',
    ],
  ])('%s', (_, entry, problem) => {
    const expected = [`mage/fire, ${entry.name}: ${problem}`];
    expect(problemsOf(add('mage/fire', entry))).toEqual(expected);
  });

  it('an item in the sections of two classes', () => {
    const boots: CuratedEntry = { ...drum, name: 'Test Boots', ids: [23], icon: 703 };
    const { menu, blocks } = add('warrior/arms', boots);
    const twice = { menu, blocks: [...blocks, { group: 'mage/fire', entries: [boots] }] };
    expect(problemsOf(twice)).toEqual([
      "mage/fire, Test Boots: already in warrior/arms as 'Test Boots' (item 23)",
    ]);
  });

  it('an item that another entry stands for, in either order', () => {
    const again = { ...scrolls, ids: [25], alsoIds: [] };
    const taken = "mage/fire, Test Scroll: already in mage/fire as 'Test Scroll' (item 25)";
    expect(problemsOf(add('mage/fire', scrolls, again))).toEqual([taken]);
    expect(problemsOf(add('mage/fire', again, scrolls))).toContain(taken);
  });

  it('different mistakes in one entry, each on its own line', () => {
    const bites = { ...bite, name: 'Test Bit', ids: [33, 31, 18, 99, 98] };
    const again = { ...roar, ids: [14, 19] };
    expect(problemsOf(add('mage/fire', bites, again))).toEqual([
      "mage/fire, Test Bit: the game's name is 'Test Bite' (spell 33, 31)",
      "mage/fire, Test Bit: the game's name is 'Test Blank' (spell 18)",
      'mage/fire, Test Bit: there is no valid icon, so set `icon` (spell 18)',
      'mage/fire, Test Bit: the game has no such id (spell 99, 98)',
      `mage/fire, Test Bit: ${ranksAre('3, 1, none, ?, ?')}${hint}`,
      `mage/fire, Test Roar: ${ranksAre('none, none')}${hint}`,
      "mage/fire, Test Roar: already in mage/fire as 'Test Roar' (spell 14)",
      'mage/fire, Test Roar: another spell in mage/fire has this name',
    ]);
  });

  it.each(['1.2.3', '1.2.3.4.5', 'v1.2.3.4', '1.2.3.4\n', ''])('the build %j', (build) => {
    expect(problemsOf(VALID, build)).toEqual([`the build '${build}' isn't four numbers with dots`]);
  });

  // In CI the tables are what src/data/ holds, so someone may have changed them by hand.
  it.each([-1, 1.5, '503'])('the icon %j in the tables', (icon) => {
    const spell = new Map(TABLES.spell).set(14, { name: 'Test Roar', icon: icon as number });
    expect(buildCatalog(VALID, { ...TABLES, spell }, BUILD).problems).toEqual([
      'mage/fire, Test Roar: there is no valid icon, so set `icon` (spell 14)',
    ]);
  });

  it('several mistakes at once', () => {
    const curation = {
      menu: [...MENU, { id: 'menu', name: 'Menu', groups: pets }],
      blocks: [
        ...BLOCKS,
        { group: 'mage/arcane', entries: [{ ...bite, name: 'Test Bit', ids: [31, 33, 99] }] },
        { group: 'mage/fire', entries: [bolt] },
      ],
    };
    expect(problemsOf(curation, 'live')).toEqual([
      "the build 'live' isn't four numbers with dots",
      'menu: this section id is taken',
      'mage/arcane: the menu has no such group',
      "mage/arcane, Test Bit: the game's name is 'Test Bite' (spell 31, 33)",
      'mage/arcane, Test Bit: the game has no such id (spell 99)',
      'mage/arcane, Test Bit: its ranks are 1, 3, ?, but must count up from 1',
      "mage/fire, Test Bolt: already in mage/frost as 'Test Bolt' (spell 11, 12, 13)",
      'menu/pets: the group has no entry',
    ]);
  });
});

describe('with exported tables', () => {
  const TEXTS: Record<string, string> = {
    SpellName: 'ID;Name_lang\n42;Test Growl\n41;Test Growl\n',
    Spell: 'ID;NameSubtext_lang\n41;Any Pet - Rank 1\n42;Any Pet - Rank 2\n',
    SpellMisc: 'SpellID;DifficultyID;SpellIconFileDataID\n41;0;501\n42;0;502\n',
    ItemSparse: 'ID;Display_lang\n51;Test Helm\n52;Test Shield\n',
    Item: 'ID;IconFileDataID\n51;601\n52;0\n',
    ItemModifiedAppearance: 'ItemID;ItemAppearanceModifierID;ItemAppearanceID\n51;0;71\n52;0;72\n',
    ItemAppearance: 'ID;DefaultIconFileDataID\n71;701\n72;702\n',
  };
  const curation: Curation = {
    menu: [{ id: 'other', name: 'Other', groups: [{ id: 'all', name: 'All' }] }],
    blocks: [
      {
        group: 'other/all',
        entries: [
          { kind: 'spell', name: 'Test Growl', ids: [41, 42] },
          { kind: 'item', name: 'Test Helm', ids: [51] },
          { kind: 'item', name: 'Test Shield', ids: [52] },
        ],
      },
    ],
  };

  it('accepts the ranks of pets', () => {
    const tables = readTables((table) => TEXTS[table]!);
    expect(buildCatalog(curation, tables, BUILD).problems).toEqual([]);
  });

  // readTables can't notice a cut between two rows of these.
  it.each([
    ['SpellMisc', 'Test Growl: there is no valid icon, so set `icon` (spell 42)'],
    ['ItemSparse', 'Test Shield: the game has no such id (item 52)'],
    ['ItemModifiedAppearance', 'Test Shield: there is no valid icon, so set `icon` (item 52)'],
    ['ItemAppearance', 'Test Shield: there is no valid icon, so set `icon` (item 52)'],
  ])('reports what is lost when %s lacks its last row', (cut, problem) => {
    const tables = readTables((table) =>
      table === cut ? TEXTS[table]!.replace(/.*\n$/, '') : TEXTS[table]!,
    );
    expect(buildCatalog(curation, tables, BUILD).problems).toEqual([`other/all, ${problem}`]);
  });
});

describe('any valid curation', () => {
  const SECTIONS = [
    { id: 'one', class: 1 },
    { id: 'two', class: 2 },
    { id: 'pets', class: 2 },
    { id: 'all' },
  ] as const;
  const groupIds = ['a', 'b'];
  const text = fc.string({ unit: 'binary', maxLength: 6 });
  const icon = fc.integer({ min: 1, max: 999 });
  const option = <T>(value: fc.Arbitrary<T>) => fc.option(value, { nil: undefined });
  /** A spell can be in one section of each class, everything else is in one place. */
  const spellHomes = fc.constantFrom(['all'], ['one'], ['two'], ['one', 'two'], ['pets', 'one']);
  const homes = fc.constantFrom(['all'], ['one'], ['two'], ['pets']);
  const about = {
    group: fc.constantFrom(...groupIds),
    tags: option(fc.array(text)),
    /** Used in the section without a class. */
    class: option(fc.constantFrom(...Object.values(CLASS_IDS))),
  };
  const things = fc.uniqueArray(
    fc.oneof(
      fc.record({
        ...about,
        kind: fc.constant('spell' as const),
        name: text,
        homes: spellHomes,
        icon: option(icon),
        // For each rank, its icon and whether the game numbers it.
        ranks: fc.array(fc.tuple(icon, fc.boolean()), { minLength: 1, maxLength: 4 }),
        hasAlsoIds: fc.constant(false),
        countRanks: fc.boolean(),
        isInBoth: fc.boolean(),
      }),
      fc.record({
        ...about,
        kind: fc.constant('spell' as const),
        name: text,
        homes: spellHomes,
        icon: option(icon),
        // The first is in `ids`, the others are in `alsoIds`, where the game may number them.
        ranks: icon.chain((own) =>
          fc.array(fc.tuple(fc.constant(own), fc.boolean()), { minLength: 1, maxLength: 4 }),
        ),
        hasAlsoIds: fc.constant(true),
        countRanks: fc.constant(false),
        isInBoth: fc.boolean(),
      }),
      fc.record({
        ...about,
        kind: fc.constantFrom('function' as const, 'marker' as const),
        name: text,
        homes,
        icon,
        ranks: fc.constant([[0, false] as [number, boolean]]),
        hasAlsoIds: fc.constant(false),
        countRanks: fc.boolean(),
        isInBoth: fc.constant(false),
      }),
      fc.record({
        ...about,
        kind: fc.constant('item' as const),
        name: text,
        homes,
        icon: option(icon),
        // The first is in `ids`, the others are in `alsoIds`.
        ranks: icon.chain((own) =>
          fc.array(fc.constant([own, false] as [number, boolean]), { minLength: 1, maxLength: 4 }),
        ),
        hasAlsoIds: fc.constant(true),
        countRanks: fc.boolean(),
        isInBoth: fc.constant(false),
      }),
    ),
    { selector: ({ name }) => name, maxLength: 8 },
  );
  const shuffled = <T>(list: readonly T[]) =>
    fc.shuffledSubarray([...list], { minLength: list.length });

  const valid = things.chain((list) => {
    const spell = new Map<number, Row>([[999, { name: 'Test Leftover', icon: 0 }]]);
    const item = new Map<number, Row>([[999, { name: 'Test Leftover', icon: 0 }]]);
    const blocks = list.flatMap((thing, i): Block[] => {
      const { kind, name, ranks, hasAlsoIds, countRanks, tags } = thing;
      const ids = ranks.map((_, rank) => i + 1 + rank * 10);
      ranks.forEach(([own, isNumbered], rank) => {
        const numbered = hasAlsoIds
          ? isNumbered && rank > 0
          : isNumbered || (ranks.length > 1 && !countRanks);
        const row = { name, icon: own, ...(numbered && { rank: rank + 1 }) };
        if (kind === 'spell') spell.set(ids[rank]!, row);
        if (kind === 'item') item.set(ids[rank]!, { name, icon: own });
      });
      const entry: CuratedEntry = {
        kind,
        name,
        ...(hasAlsoIds ? { ids: ids.slice(0, 1), alsoIds: ids.slice(1) } : { ids }),
        countRanks,
        ...(tags && { tags }),
        ...(thing.icon !== undefined && { icon: thing.icon }),
      };
      const other = thing.group === 'a' ? 'b' : 'a';
      return thing.homes.map((home) => ({
        group: `${home}/${thing.group}`,
        ...(thing.isInBoth && { alsoIn: `${home}/${other}` }),
        entries: [{ ...entry, ...(home === 'all' && thing.class && { class: thing.class }) }],
      }));
    });
    const used = new Set(blocks.flatMap(({ group, alsoIn }) => [group, alsoIn]));
    const menu = SECTIONS.map((section): MenuSection => {
      const groups = groupIds.filter((id) => used.has(`${section.id}/${id}`));
      return { ...section, name: section.id, groups: groups.map((id) => ({ id, name: id })) };
    }).filter(({ groups }) => groups.length > 0);
    return fc.record({
      curation: shuffled(blocks).map((blocks): Curation => ({ menu, blocks })),
      tables: fc.constant<Tables>({ spell, item }),
      reordered: fc
        .tuple(shuffled([...spell]), shuffled([...item]))
        .map(([spells, items]): Tables => ({ spell: new Map(spells), item: new Map(items) })),
    });
  });

  it('gives the same files for the tables in any order', async () => {
    await fc.assert(
      fc.property(valid, ({ curation, tables, reordered }) => {
        const { files, problems } = buildCatalog(curation, tables, BUILD);
        expect(problems).toEqual([]);
        expect([...buildCatalog(curation, reordered, BUILD).files]).toEqual([...files]);
      }),
    );
  });

  it('gives the same files again from what the files hold', async () => {
    await fc.assert(
      fc.property(valid, ({ curation, tables }) => {
        const { files } = buildCatalog(curation, tables, BUILD);
        const sections = curation.menu.map(
          ({ id }) => JSON.parse(files.get(`${id}.json`)!) as SectionData,
        );
        const again = buildCatalog(curation, tablesOf(sections), BUILD);
        expect(again.problems).toEqual([]);
        expect([...again.files]).toEqual([...files]);
      }),
    );
  });
});

// `npm run check` fails if one of these is no longer a type error.
it('has types that refuse mistakes', () => {
  const entries: CuratedEntry[] = [
    // @ts-expect-error a misspelt field
    { kind: 'spell', name: 'Test Bolt', ids: [11], countRank: true },
    // @ts-expect-error a misspelt field
    { kind: 'spell', name: 'Test Bolt', ids: [11], leftOff: [12] },
    // @ts-expect-error a misspelt field
    { kind: 'spell', name: 'Test Bolt', ids: [11], talentsOnly: true },
    // @ts-expect-error a misspelt field
    { kind: 'item', name: 'Test Scroll', ids: [24], alsoId: [25] },
    // @ts-expect-error an unknown kind
    { kind: 'pet', name: 'Test Bolt', ids: [11] },
    // @ts-expect-error a misspelt field
    { kind: 'spell', name: 'Test Bolt', ids: [11], clas: 8 },
    // @ts-expect-error a class that the game doesn't have
    { kind: 'spell', name: 'Test Bolt', ids: [11], class: 10 },
  ];
  const menu: MenuSection[] = [
    // @ts-expect-error a misspelt field
    { id: 'mage', name: 'Mage', clas: 8, groups: [] },
    // @ts-expect-error a class that the game doesn't have
    { id: 'monk', name: 'Monk', class: 10, groups: [] },
  ];
  const blocks: Block[] = [
    // @ts-expect-error a misspelt field
    { group: 'mage/frost', line: [61], entries: [] },
    // @ts-expect-error a misspelt field
    { group: 'mage/frost', alsoin: 'mage/fire', entries: [] },
  ];
  expect([...entries, ...menu, ...blocks]).toHaveLength(11);
});
