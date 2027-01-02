import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { bindableOf, everyIdOf, rowsOf, UNNAMED, type SectionData } from './catalog.ts';
import { describe, fullName, namesOf, NO_NAMES, shortText } from './describe.ts';
import { assign, EMPTY_LAYOUT, type Bindable } from './layout.ts';
import { decodeLink, encodeLink } from './link.ts';

const files = Object.values(
  import.meta.glob<SectionData>(['../data/*.json', '!../data/menu.json'], {
    import: 'default',
    eager: true,
  }),
);
const names = namesOf(files);
const entries = files.flatMap(({ groups }) => groups.flatMap((group) => group.entries));

it('finds every id of the data, whatever the class of its entry', () => {
  expect(files).toHaveLength(16);
  expect(entries.some((entry) => entry.class !== undefined)).toBe(true);
  for (const entry of entries) {
    const { kind, name, short } = entry;
    for (const id of everyIdOf(entry)) {
      expect(names.get(`${kind}:${id.id}`)).toEqual({ ...id, name, short });
    }
  }
});

const UNKNOWN = { name: 'unknown assignment', short: '?' };
const NOT_LOADED = { name: 'name not loaded', short: '…' };
const ACTION_BUTTON = { name: 'Action Button 1', short: 'AB1' };
const PING_ATTACK = { name: 'Ping: Attack', short: 'PAt' };
const PING_ON_MY_WAY = { name: 'Ping: On My Way', short: 'OMW' };
const PING_ASSIST = { name: 'Ping: Assist', short: 'PAs' };
const FIREBALL = { name: 'Fireball (Rank 4)', short: 'Fir', rank: 4 };
// Some items have the same number as a spell.
const itemIds = entries.flatMap(({ kind, ids }) =>
  kind === 'item' ? ids.map(({ id }) => id) : [],
);
const itemId = itemIds.find((id) => !names.has(`spell:${id}`)) ?? expect.fail('no such item');

it.each<[string, Bindable, object, object, object]>([
  // what, assignment, loaded, not loaded, another game
  ['an id', { kind: 'function', id: 32 }, ACTION_BUTTON, NOT_LOADED, UNKNOWN],
  ['an id with a short text', { kind: 'function', id: 268 }, PING_ATTACK, NOT_LOADED, UNKNOWN],
  ['a second one with it', { kind: 'function', id: 270 }, PING_ON_MY_WAY, NOT_LOADED, UNKNOWN],
  ['a third one with it', { kind: 'function', id: 271 }, PING_ASSIST, NOT_LOADED, UNKNOWN],
  ['an id with a rank', { kind: 'spell', id: 3140 }, FIREBALL, NOT_LOADED, UNKNOWN],
  ['an id that is missing', { kind: 'spell', id: 0 }, UNKNOWN, NOT_LOADED, UNKNOWN],
  ["an item's id as a spell", { kind: 'spell', id: itemId }, UNKNOWN, NOT_LOADED, UNKNOWN],
  ['an unknown kind', { kind: 'unknown', kindNumber: 5, bytes: [] }, UNKNOWN, UNKNOWN, UNKNOWN],
])('describes %s', (_, bindable, loaded, notLoaded, otherGame) => {
  expect(describe(bindable, names)).toEqual(loaded);
  expect(describe(bindable, undefined)).toEqual(notLoaded);
  expect(describe(bindable, NO_NAMES)).toEqual(otherGame);
});

it.each([
  ['Burst', 'macro Burst', 'Burs'],
  ['Arena 2026', 'macro Arena 2026', 'Aren'],
  ['My Burst', 'macro My Burst', 'My B'],
  ['abc def', 'macro abc def', 'abc'],
  ['⚔\ufe0f Charge', 'macro ⚔\ufe0f Charge', '⚔ Ch'],
  ['abce\u0301', 'macro abce\u0301', 'abc\u00e9'],
  ['\u2800Burst', 'macro \u2800Burst', 'Burs'],
  [' Burst', 'macro  Burst', 'Burs'],
  ['\u0007Burst', 'macro \u0007Burst', 'Burs'],
  ['', 'macro without a name', 'macr'],
  [' \u00a0\u200b\u0007', 'macro without a name', 'macr'],
  ['\u3164\u034f\ufe0f\u2800', 'macro without a name', 'macr'],
])('describes the macro %j, whatever is loaded', (macro, name, short) => {
  for (const known of [names, undefined, NO_NAMES]) {
    expect(describe({ kind: 'macro', name: macro }, known)).toEqual({ name, short });
  }
});

it('keeps the macros of the menu in a link', () => {
  const rows = entries.filter(({ kind }) => kind === 'macro').flatMap(rowsOf);
  const macros = rows.filter((row) => bindableOf(row) !== UNNAMED); // the page asks for its name
  expect(macros.map(({ name }) => name)).toEqual(['Food', 'Water']);
  for (const row of macros) {
    const layout = assign(EMPTY_LAYOUT, '0:KeyQ', bindableOf(row));
    expect(layout.bindings.get('0:KeyQ')).toEqual({ kind: 'macro', name: row.name });
    expect(decodeLink(encodeLink(layout))).toEqual({ ok: true, layout });
  }
});

// Leftovers of other versions of the game, and six spells that can't be learned: "T-06e1" and
// "T-06e4" in docs/plans/owner-decisions.md.
const REMOVED: Bindable[] = [
  ...[469145, 415423, 409580, 407632, 66843, 66842, 66844, 36936, 437009].map(
    (id) => ({ kind: 'spell', id }) as const,
  ),
  ...[217347, 217346, 217345, 226374, 234444, 210708, 10719].map(
    (id) => ({ kind: 'item', id }) as const,
  ),
];

it.each(REMOVED)('keeps $kind $id in a link, though it left the menu', (bindable) => {
  expect(describe(bindable, names)).toEqual(UNKNOWN);
  const layout = assign(EMPTY_LAYOUT, '0:KeyQ', bindable);
  expect(decodeLink(encodeLink(layout))).toEqual({ ok: true, layout });
});

it.each([
  ['item', 'Atiesh, Greatstaff of the Guardian', 'AotG', [22589, 22630, 22631, 22632]],
  ['item', 'Talisman of Arathor', 'ToA', [20071, 21117, 21118, 21119]],
  ['item', "Defiler's Talisman", 'DT', [20072, 21115, 21116, 21120]],
  ['item', 'Faction Banner', 'FB', [279972, 279973]],
  ['spell', 'Summon Warhorse', 'SW', [13819, 1279399]],
  ['spell', 'Find Herbs', 'FH', [2383, 8387]],
] as const)(
  'knows every id of the %s %s, puts the first in the menu, and keeps each in a link',
  (kind, name, short, ids) => {
    const rows = entries.filter((entry) => entry.name === name).flatMap(rowsOf);
    expect(rows.map(bindableOf)).toEqual([{ kind, id: ids[0] }]);
    for (const id of ids) {
      const layout = assign(EMPTY_LAYOUT, '0:KeyQ', { kind, id });
      expect(describe({ kind, id }, names)).toEqual({ name, short });
      expect(names.get(`${kind}:${id}`)?.icon).toBe(rows[0]?.icon);
      expect(decodeLink(encodeLink(layout))).toEqual({ ok: true, layout });
    }
  },
);

it('keeps the Atiesh of the quest in a link, though it is not in the menu', () => {
  const bindable = { kind: 'item', id: 22737 } as const;
  expect(describe(bindable, names)).toEqual(UNKNOWN);
  const layout = assign(EMPTY_LAYOUT, '0:KeyQ', bindable);
  expect(decodeLink(encodeLink(layout))).toEqual({ ok: true, layout });
});

it('puts the assignment after the key', () => {
  expect(fullName('Q', undefined, names)).toBe('Q');
  expect(fullName('Q', { kind: 'spell', id: 3140 }, names)).toBe('Q, Fireball (Rank 4)');
});

it('says what the plain key does only if nothing is on the combination', () => {
  const nameOf = (own?: Bindable, note?: string, known = names) =>
    fullName('Shift+Q', own, known, note, { kind: 'spell', id: 3140 });
  const faded = 'Shift+Q, empty, plain key: Fireball (Rank 4)';
  expect(nameOf()).toBe(faded);
  expect(nameOf(undefined, 'macOS: quits')).toBe(`${faded}, macOS: quits`);
  const unknown = 'Shift+Q, empty, plain key: unknown assignment';
  expect(nameOf(undefined, undefined, NO_NAMES)).toBe(unknown);
  expect(nameOf({ kind: 'macro', name: 'Burst' })).toBe('Shift+Q, macro Burst');
});

it.each([
  ['Fireball', 'Fire', 'Fir'],
  ['Mark of the Wild', 'MotW', 'MtW'],
  ["Hunter's Mark", 'HM', 'HM'],
  ['Re-Whisper', 'RW', 'RW'],
  ['Trinket1', 'T1', 'T1'],
  ['Snowmaster 9000', 'S', 'S'],
  ['Special Action Button 10', 'SB10', 'S10'],
  ['Action Bar 2 Button 1', '2B1', '2B1'],
  ['Action Bar 2 Button 12', '2B12', '212'],
  ['Voice Chat: Toggle Mute Self', 'VTMS', 'VMS'],
  ["Rock 'n' Roll", 'RnR', 'RnR'],
  ['\u3164Fire\u3164ball', 'Fire', 'Fir'],
  ['❤\ufe0f', '❤', '❤'],
  ['⚔\ufe0f Charge', 'Char', 'Cha'],
  ['1\ufe0f\u20e3 Burst', '1B', '1B'],
  ['Hunter’s Mark', 'HM', 'HM'],
  ['Re\u0301mi Go', 'RG', 'RG'],
  ['E\u0301clat abce\u0301', '\u00c9a', '\u00c9a'],
  ['abce\u0301', 'abc\u00e9', 'abc'],
  ['𝐁𝐮𝐫𝐬𝐭 𝐍𝐨𝐰 𝐀𝐥𝐥', '𝐁𝐍𝐀', '𝐁𝐍𝐀'],
  ['12345', '1234', '123'],
  ['12345 6', '1234', '123'],
  ['!!!!!', '!!!!', '!!!'],
  ['🔥🔥🔥🔥🔥', '🔥🔥🔥🔥', '🔥🔥🔥'],
])('shortens %s to %s, or to %s', (name, four, three) => {
  expect(shortText(name)).toBe(four);
  expect(shortText(name, 3)).toBe(three);
});

it('gives nearly every function a short text of its own', () => {
  const functions = entries.flatMap(({ kind, ids }) =>
    kind === 'function' ? ids.map(({ id }) => ({ kind, id })) : [],
  );
  const shorts = functions.map((bindable) => describe(bindable, names).short);
  const shared = shorts.filter((short) => shorts.indexOf(short) !== shorts.lastIndexOf(short));
  expect(functions).toHaveLength(272);
  expect(shared.length).toBeLessThanOrEqual(30);
});

// Characters that draw nothing, mixed in: among all others they are too rare.
const character = fc.oneof(
  { weight: 2, arbitrary: fc.string({ unit: 'binary', minLength: 1, maxLength: 1 }) },
  fc.constantFrom('\u3164', '\u034f', '\ufe0f', '\u2800', ' ', 'a', '1'),
);

it('gives any macro one to four characters, and one that is visible', async () => {
  await fc.assert(
    fc.property(fc.string({ unit: character, maxLength: 16 }), (name) => {
      const { short } = describe({ kind: 'macro', name }, undefined);
      expect([...short].length).toBeGreaterThanOrEqual(1);
      expect([...short].length).toBeLessThanOrEqual(4);
      expect(short).toMatch(/[^\p{Z}\p{C}\p{Default_Ignorable_Code_Point}\u2800]/u);
    }),
  );
});
