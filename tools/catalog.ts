import type { Entry, EntryId, Section, SectionData, Stamp } from '../src/core/catalog.ts';
import { FOREVER, MAX_ID, type CLASS_IDS } from '../src/core/link-numbers.ts';
import type { Row, Tables } from './tables.ts';

/** The list written by hand: what the menu holds, and in which order. */
export interface Curation {
  readonly menu: readonly MenuSection[];
  readonly blocks: readonly Block[];
}

export interface MenuSection extends Section {
  readonly class?: (typeof CLASS_IDS)[keyof typeof CLASS_IDS];
  readonly groups: readonly { readonly id: string; readonly name: string }[];
}

/** Entries for one group. Several blocks for the same group follow each other. */
export interface Block {
  /** `<section id>/<group id>` */
  readonly group: string;
  readonly entries: readonly CuratedEntry[];
}

export interface CuratedEntry {
  readonly kind: Entry['kind'];
  /** The game's name for each of the ids. This catches a mistyped id. */
  readonly name: string;
  /** One, or each rank of a spell from 1 up. */
  readonly ids: readonly number[];
  /** Counts the ranks by place, for a spell where the game doesn't number them all. */
  readonly countRanks?: boolean;
  /** File id, instead of the table's. Functions and markers have no table, so they need one. */
  readonly icon?: number;
  readonly tags?: readonly string[];
}

/** The raid markers are 1 to 8, and 0 clears. */
const MAX_MARKER = 8;

/** Where an id is in the menu. */
interface Place {
  readonly group: string;
  readonly section: MenuSection | undefined;
  readonly row: EntryId;
}

/** The text of each data file by its name, or every problem and no files. */
export function buildCatalog(
  curation: Curation,
  tables: Tables,
  build: string,
): { files: ReadonlyMap<string, string>; problems: readonly string[] } {
  const { menu, blocks } = curation;
  const problems: string[] = [];
  if (!/^\d+(\.\d+){3}$/.test(build)) {
    problems.push(`the build '${build}' isn't four numbers with dots`);
  }
  // menu.json has its own use.
  for (const id of repeated(['menu', ...menu.map((section) => section.id)])) {
    problems.push(`${id}: this section id is taken`);
  }
  for (const { id, groups } of menu) {
    for (const group of repeated(groups.map((group) => group.id))) {
      problems.push(`${id}/${group}: this group id is taken`);
    }
  }

  const groups = new Map(
    menu.flatMap((section) =>
      section.groups.map(({ id }) => [`${section.id}/${id}`, { section, entries: [] as Entry[] }]),
    ),
  );
  const places = new Map<string, Place[]>();
  const names = new Map<string, string>();
  for (const { group, entries } of blocks) {
    const target = groups.get(group);
    if (!target) problems.push(`${group}: the menu has no such group`);

    for (const curated of entries) {
      const { kind, name } = curated;
      const report = (problem: string) => problems.push(`${group}, ${name}: ${problem}`);
      const entry = toEntry(curated, tables, report);
      target?.entries.push(entry);

      // Two spells of one name can be told apart by their group, other entries can't.
      const nameKey = `${kind}/${kind === 'spell' ? group : ''}/${name}`;
      const namesake = names.get(nameKey);
      if (namesake === undefined) names.set(nameKey, group);
      else report(`another ${kind} in ${namesake} has this name`);

      for (const row of entry.ids) {
        const place: Place = { group, section: target?.section, row };
        const key = `${kind}/${row.id}`;
        const others = places.get(key) ?? [];
        const clash = others.find((other) => kind !== 'spell' || seenTogether(place, other));
        const different = others.find(
          (other) => other.row.icon !== row.icon || other.row.rank !== row.rank,
        );
        if (clash) report(`${kind} ${row.id} is already in ${clash.group}`);
        else if (different) {
          report(`${kind} ${row.id} has another icon or rank in ${different.group}`);
        }
        places.set(key, [...others, place]);
      }
    }
  }
  for (const [group, { entries }] of groups) {
    if (entries.length === 0) problems.push(`${group}: the group has no entry`);
  }
  if (problems.length > 0) return { files: new Map(), problems };

  const stamp: Stamp = { game: FOREVER, build };
  const sections = menu.map(({ id, name, class: classId, icon }): Section => {
    return { id, name, ...(classId && { class: classId }), ...(icon && { icon }) };
  });
  const files = new Map([['menu.json', `${withList(stamp, 'sections', sections.map(toJson))}\n`]]);
  for (const section of menu) {
    const texts = section.groups.map(({ id, name }) => {
      const { entries } = groups.get(`${section.id}/${id}`)!;
      return withList({ id, name }, 'entries', entries.map(toJson));
    });
    files.set(`${section.id}.json`, `${withList(stamp, 'groups', texts)}\n`);
  }
  return { files, problems };
}

/**
 * The names, ranks and icons in the data files. `buildCatalog` gives the same files again from
 * them, so CI can check the files without the game's tables.
 */
export function tablesOf(sections: readonly SectionData[]): Tables {
  const tables = { spell: new Map<number, Row>(), item: new Map<number, Row>() };
  const groups = sections.flatMap((section) => section.groups);
  for (const { kind, name, ids } of groups.flatMap((group) => group.entries)) {
    if (kind !== 'spell' && kind !== 'item') continue;
    for (const { id, ...row } of ids) tables[kind].set(id, { name, ...row });
  }
  return tables;
}

/** Looks up the ids of one entry, and checks all that doesn't depend on other entries. */
function toEntry(curated: CuratedEntry, tables: Tables, report: (problem: string) => void): Entry {
  const { kind, name, ids, tags } = curated;
  const table = kind === 'spell' || kind === 'item' ? tables[kind] : undefined;
  if (ids.length === 0) report('it has no id');
  if (ids.length > 1 && kind !== 'spell') report('only a spell can have several ids');

  const countRanks = kind === 'spell' && curated.countRanks;
  const rows = ids.map((id, i): EntryId => {
    const row = table?.get(id);
    const icon = curated.icon ?? row?.icon ?? 0;
    const rank = row?.rank ?? (countRanks ? i + 1 : undefined);
    if (!Number.isInteger(id) || id < 0 || id > (kind === 'marker' ? MAX_MARKER : MAX_ID)) {
      report(`${id} can't be the id of a ${kind}`);
    } else if (table && !row) {
      report(`the game has no ${kind} ${id}`);
    }
    if (row && row.name !== name) report(`the game's name for ${kind} ${id} is '${row.name}'`);
    if ((row || !table) && !(Number.isInteger(icon) && icon > 0)) {
      report(`${kind} ${id} has no icon`);
    }
    return { id, icon, ...(rank !== undefined && { rank }) };
  });

  // An id that the game lacks is reported above, and its rank isn't known.
  const isWrong = ({ id, rank }: EntryId, i: number) =>
    table?.has(id) && rank !== i + 1 && (rank !== undefined || ids.length > 1);
  if (kind === 'spell' && rows.some(isWrong)) {
    const ranks = rows.map(({ rank }) => rank ?? 'none').join(', ');
    report(`its ranks are ${ranks}, but must count up from 1`);
  }
  return { kind, name, ...(tags && { tags }), ids: rows };
}

/** Whether one player sees both: a class sees its own sections and those without a class. */
function seenTogether(a: Place, b: Place): boolean {
  if (!a.section || !b.section) return false;
  const [classA, classB] = [a.section.class, b.section.class];
  return classA === undefined || classB === undefined || classA === classB;
}

function repeated(ids: readonly string[]): string[] {
  return ids.filter((id, i) => ids.indexOf(id) < i);
}

const toJson = (value: Section | Entry) => JSON.stringify(value);

/** An object as JSON, with a list as its last field. Each item starts a line, so diffs are small. */
function withList(object: object, field: string, items: readonly string[]): string {
  return `${JSON.stringify(object).slice(0, -1)},"${field}":[\n${items.join(',\n')}\n]}`;
}
