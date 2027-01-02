import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import menu from '../data/menu.json';
import {
  bindableOf,
  entriesFor,
  rowsOf,
  sectionsFor,
  type MenuRow,
  type SectionData,
} from './catalog.ts';
import { CLASS_IDS } from './link-numbers.ts';
import { search, searchables, wordsOf } from './search.ts';

const files = import.meta.glob<SectionData>(['../data/*.json', '!../data/menu.json'], {
  import: 'default',
  eager: true,
});
const data = new Map(
  menu.sections.map(({ id }) => [id, files[`../data/${id}.json`] ?? expect.fail(id)]),
);
const UNKNOWN_CLASS = 63;
const prepared = new Map(
  [...Object.values(CLASS_IDS), UNKNOWN_CLASS].map((id) => [id, searchables(menu, data, id)]),
);
const entriesOf = (classId: number) => prepared.get(classId) ?? expect.fail('no such class');

const label = ({ name, rank }: MenuRow) => (rank === undefined ? name : `${name} ${rank}`);
const find = (classId: number, query: string, lowerRanks = false) =>
  search(entriesOf(classId), query, lowerRanks).map(label);

const { mage, druid, priest, paladin, shaman, rogue } = CLASS_IDS;

it.each<[number, string[], string[]]>([
  [mage, ['fireball', 'FIREBALL', 'firbal', 'fireballl', 'riceball'], ['Fireball 12']],
  [
    mage,
    ['fireball 4', 'fireball r4', 'Fireball (Rank 4)', 'firbal 4', 'fireball rank 4'],
    ['Fireball 4'],
  ],
  [mage, ['frstblt'], ['Frostbolt 11']],
  // Not Frostwolf Insignia Rank 4, which is two letters away
  [mage, ['frostbolt 4', 'frostbolt r4', 'Frostbolt (Rank 4)'], ['Frostbolt 4']],
  [mage, ['socrch'], ['Scorch 7']],
  [mage, ['fnova'], ['Frost Nova 4']],
  [mage, ['iceblock'], ['Ice Block']],
  [mage, ['arcane missles'], ['Arcane Missiles 8']],
  [mage, ['walk on air', 'windshaper walk', 'high order walk'], ['Walk on Air']],
  [mage, ['shield'], ['Mana Shield 6', 'Lesser Stoneshield Potion', 'Greater Stoneshield Potion']],
  [druid, ['motw', 'mow'], ['Mark of the Wild 7']],
  [priest, ['pws'], ['Power Word: Shield 10']],
  [paladin, ['gbok'], ['Greater Blessing of Kings']],
  [shaman, ['wind fury'], ['Windfury Totem 3', 'Windfury Weapon 4']],
  [rogue, ['kick'], ['Kick 4']],
])('class %i finds %j', (classId, queries, rows) => {
  for (const query of queries) expect(find(classId, query), query).toEqual(rows);
});

it('finds by tag and group, after the names', () => {
  const mana = find(mage, 'mana');
  expect(mana[0]).toMatch(/^Mana Shield/);
  expect(mana).toContain('Dark Rune');
  expect(find(mage, 'gnome')).toEqual(['Escape Artist', 'Eureka!']);
  for (const query of ['windshaper', 'high order']) {
    expect(find(mage, query).filter((name) => name === 'Walk on Air')).toHaveLength(1);
  }
});

it('finds the pings, and the target markers as raid markers', () => {
  const pings = ['Ping', 'Ping: Attack', 'Ping: Warning', 'Ping: On My Way', 'Ping: Assist'];
  expect(find(mage, 'ping')).toEqual([...pings, 'Toggle Ping Target']);
  const shapes = ['Skull', 'Cross', 'Square', 'Moon', 'Triangle', 'Diamond', 'Circle', 'Star'];
  expect(find(mage, 'raid marker')).toEqual([...shapes, 'Clear Target Marker Icon']);
});

it('puts an abbreviation before letters inside one word', () => {
  const [first, ...others] = find(mage, 'fb');
  expect(first).toMatch(/^Fire Blast/);
  expect(others).toEqual(expect.arrayContaining(['Fireball 12', 'Frostbolt 11']));
});

it('puts the whole name before names that only start with it', () => {
  expect(find(mage, 'star').slice(0, 2)).toEqual(['Star', 'Start Autorun']);
});

it('finds a word with a mistake that is still being typed', () => {
  expect(find(mage, 'socrc')).toContain('Scorch 7');
});

it('gives lower ranks from the highest down, and a typed rank alone', () => {
  const ranks = Array.from({ length: 12 }, (_, index) => `Fireball ${12 - index}`);
  expect(find(mage, 'fireball', true)).toEqual(ranks);
  expect(find(mage, 'fireball 4', true)).toEqual(['Fireball 4']);
});

it('puts a number in the name before a rank', () => {
  const rows = find(mage, 'bar 2');
  expect(rows[0]).toBe('Action Bar 2 Button 1');
  expect(rows.slice(-2)).toEqual(['Ice Barrier 2', 'Blizzard 2']);
});

it('finds nothing of another class, and nothing for other texts', () => {
  for (const classId of [druid, UNKNOWN_CLASS]) expect(find(classId, 'fireball')).toEqual([]);
  // "xb" is too short for a mistake, Barbaric Belt doesn't start with the "a" of "abc", and a number
  // isn't looked for inside a word, such as the 9000 of Snowmaster 9000.
  for (const query of ['', '  ', '...', '🔥', 'qqq', 'fireball 99', 'xb', 'abc', '000']) {
    expect(find(mage, query, true), query).toEqual([]);
  }
});

it('shows the Moose Mounts to every class, and the scrolls of the Mage to no other', () => {
  const mounts = ['Black', 'Green', 'White'].map((colour) => `${colour} Druid Moose Mount`);
  for (const classId of prepared.keys()) {
    expect(find(classId, 'moose'), `class ${classId}`).toEqual(mounts);
    expect(find(classId, 'imbue'), `class ${classId}`).toHaveLength(classId === mage ? 16 : 0);
  }
});

it.each([
  ['atiesh', 'item', 22589],
  ['faction banner', 'item', 279972],
  ['find herbs', 'spell', 2383],
])('finds one row for "%s", for every class and with lower ranks too', (query, kind, id) => {
  for (const [classId, entries] of prepared) {
    for (const lowerRanks of [false, true]) {
      const rows = search(entries, query, lowerRanks);
      expect(rows.map(bindableOf), `class ${classId}`).toEqual([{ kind, id }]);
    }
  }
});

it('puts every entry of the Mage first when its name is typed', () => {
  const groups = data.get('mage')?.groups ?? [];
  const names = groups.flatMap((group) => entriesFor(group, mage).map(({ name }) => name));
  expect(names.length).toBeGreaterThan(50);
  for (const name of names) expect(search(entriesOf(mage), name, false)[0]?.name).toBe(name);
});

it('splits a text into plain words', () => {
  expect(wordsOf("Hunter's Mark")).toEqual(['hunters', 'mark']);
  expect(wordsOf('Hunter’s Márk')).toEqual(['hunters', 'mark']);
  expect(wordsOf('PW:S r4')).toEqual(['pw', 's', 'r', '4']);
});

it('gives rows of the class, once each, for any text', async () => {
  const rowId = ({ kind, id }: MenuRow) => `${kind}:${id}`;
  const seen = new Map(
    [...prepared.keys()].map((classId) => {
      const groups = sectionsFor(menu, classId).flatMap(({ id }) => data.get(id)?.groups ?? []);
      const entries = groups.flatMap((group) => entriesFor(group, classId));
      return [classId, new Set(entries.flatMap(rowsOf).map(rowId))];
    }),
  );
  const words = [...new Set([...prepared.values()].flat().flatMap((entry) => entry.words))];
  const word = fc.oneof(fc.constantFrom(...words), fc.nat({ max: 15 }).map(String));
  const text = fc.oneof(
    fc.string({ unit: 'binary', maxLength: 50 }),
    fc.array(word, { maxLength: 4 }).map((parts) => parts.join(' ')),
  );
  await fc.assert(
    fc.property(fc.constantFrom(...prepared.keys()), text, (classId, query) => {
      const all = search(entriesOf(classId), query, true).map(rowId);
      const highest = search(entriesOf(classId), query, false).map(rowId);
      expect(new Set(all).size).toBe(all.length);
      expect(new Set(highest).size).toBe(highest.length);
      expect(all.filter((id) => !seen.get(classId)?.has(id))).toEqual([]);
      expect(highest.filter((id) => !all.includes(id))).toEqual([]);
    }),
  );
});
