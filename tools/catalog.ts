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
  /** Skill lines besides the class's own, for the abilities of its pets. */
  readonly lines?: readonly number[];
  readonly entries: readonly CuratedEntry[];
}

export interface CuratedEntry {
  readonly kind: Entry['kind'];
  /** The game's name for each of the ids. This catches a mistyped id. */
  readonly name: string;
  /** One, or each rank of a spell from 1 up. */
  readonly ids: readonly number[];
  /**
   * Counts the ranks by place, for a spell where the game doesn't number them all. Check the ids
   * first: with this set, another spell of the same name without a rank isn't noticed.
   */
  readonly countRanks?: boolean;
  /** Spells of this name that the game also lists, left out on purpose. A comment says why. */
  readonly leftOut?: readonly number[];
  /** For a talent that SkillLineAbility lacks. */
  readonly talentOnly?: boolean;
  /** File id, instead of the table's. Functions and markers have no table, so they need one. */
  readonly icon?: number;
  /** Extra words that the search finds the entry by, such as `mana` for a rune. */
  readonly tags?: readonly string[];
}

/** The raid markers are 1 to 8, and 0 clears. */
const MAX_MARKER = 8;

/** Section and group ids. A section's is also a file name, so upper case and `/` would do harm. */
const MENU_ID = /^[a-z][a-z0-9-]*$/;

/** Reports a problem of one entry, with the ids that have it. */
type Report = (problem: string, ...ids: readonly number[]) => void;

/** Where an id is in the menu. */
interface Place {
  readonly group: string;
  readonly section: MenuSection | undefined;
  readonly entry: Entry;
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
  const checkId = (id: string, path: string) => {
    if (!MENU_ID.test(id)) {
      problems.push(`${path}: an id has only a-z, 0-9 and '-', and starts with a letter`);
    }
  };
  for (const { id, icon, groups } of menu) {
    checkId(id, id);
    for (const group of groups) checkId(group.id, `${id}/${group.id}`);
    if (icon !== undefined && !isIcon(icon)) problems.push(`${id}: ${notAnIcon(icon)}`);
    if (groups.length === 0) problems.push(`${id}: the section has no group`);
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
  const names = new Map<string, { group: string; entry: Entry }>();
  const unknownGroups = new Set<string>();
  for (const { group, entries } of blocks) {
    const target = groups.get(group);
    if (!target && !unknownGroups.has(group)) {
      unknownGroups.add(group);
      problems.push(`${group}: the menu has no such group`);
    }

    for (const curated of entries) {
      const { kind, name } = curated;
      // By problem, so that one mistake in a spell with many ranks gives one line.
      const found = new Map<string, readonly number[]>();
      const report: Report = (problem, ...ids) => {
        found.set(problem, [...(found.get(problem) ?? []), ...ids]);
      };
      const entry = toEntry(curated, tables, report);
      target?.entries.push(entry);

      const clashes = entry.ids.map((row): Entry | undefined => {
        const place: Place = { group, section: target?.section, entry, row };
        const key = `${kind}/${row.id}`;
        const others = places.get(key) ?? [];
        places.set(key, [...others, place]);
        const clash = others.find((other) => kind !== 'spell' || seenTogether(place, other));
        if (clash) report(`already in ${clash.group} as '${clash.entry.name}'`, row.id);
        // Only the first with another icon or rank, not each class after it.
        else if (others[0] && others.every((other) => differs(other.row, row))) {
          report(`its icon or rank differs from ${others[0].group}`, row.id);
        }
        return clash?.entry;
      });

      // Two spells of one name can be told apart by their group, other entries can't.
      const nameKey = `${kind}/${kind === 'spell' ? group : ''}/${name}`;
      const namesake = names.get(nameKey);
      if (!namesake) names.set(nameKey, { group, entry });
      // An entry listed twice is reported by its ids.
      else if (clashes.length === 0 || clashes.some((clash) => clash !== namesake.entry)) {
        report(`another ${kind} in ${namesake.group} has this name`);
      }

      for (const [problem, ids] of found) {
        const about = ids.length > 0 ? ` (${kind} ${ids.join(', ')})` : '';
        problems.push(`${group}, ${name}: ${problem}${about}`);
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
function toEntry(curated: CuratedEntry, tables: Tables, report: Report): Entry {
  const { kind, name, tags } = curated;
  const table = kind === 'spell' || kind === 'item' ? tables[kind] : undefined;
  const ids = [...new Set(curated.ids)];
  for (const id of new Set(repeated(curated.ids))) report('it lists an id twice', id);
  if (ids.length === 0) report('it has no id');
  if (ids.length > 1 && kind !== 'spell') report('only a spell can have several ids');
  if (curated.icon !== undefined && !isIcon(curated.icon)) report(notAnIcon(curated.icon));

  // An id that the game lacks, or that stands for something else than the others, is one mistake.
  // Its icon and rank say nothing then.
  const isNamed = (id: number) => table?.get(id)?.name === name;
  const isMeant = (id: number) => !table || isNamed(id) || (table.has(id) && !ids.some(isNamed));

  const countRanks = kind === 'spell' && curated.countRanks;
  const rows = ids.map((id, i): EntryId => {
    const row = table?.get(id);
    const icon = curated.icon ?? row?.icon ?? 0;
    const rank = row?.rank ?? (countRanks ? i + 1 : undefined);
    if (!Number.isInteger(id) || id < 0 || id > (kind === 'marker' ? MAX_MARKER : MAX_ID)) {
      report('this id is impossible', id);
    } else if (table && !row) {
      report('the game has no such id', id);
    }
    if (row && row.name !== name) report(`the game's name is '${row.name}'`, id);
    if (isMeant(id) && curated.icon === undefined && !isIcon(icon)) {
      report('there is no valid icon, so set `icon`', id);
    }
    return { id, icon, ...(rank !== undefined && { rank }) };
  });

  const isWrong = ({ id, rank }: EntryId, i: number) =>
    isMeant(id) && rank !== i + 1 && (rank !== undefined || ids.length > 1);
  if (kind === 'spell' && rows.some(isWrong)) {
    const ranks = rows.map(({ id, rank }) => (isMeant(id) ? (rank ?? 'none') : '?'));
    // Another spell of the same name often has no rank, so the ids are the likelier mistake.
    const hint = ranks.includes('none')
      ? ". Check the ids first. Only if the game doesn't number this spell's ranks, set `countRanks`"
      : '';
    report(`its ranks are ${ranks.join(', ')}, but must count up from 1${hint}`);
  }
  return { kind, name, ...(tags && { tags }), ids: rows };
}

const isIcon = (icon: number) => Number.isInteger(icon) && icon > 0;
const notAnIcon = (icon: number) => `its \`icon\` ${icon} can't be a file id`;

const differs = (a: EntryId, b: EntryId) => a.icon !== b.icon || a.rank !== b.rank;

/** Whether one player sees both: a class sees its own sections and those without a class. */
function seenTogether(a: Place, b: Place): boolean {
  if (!a.section || !b.section) return false;
  const [classA, classB] = [a.section.class, b.section.class];
  return classA === undefined || classB === undefined || classA === classB;
}

function repeated<T>(ids: readonly T[]): T[] {
  return ids.filter((id, i) => ids.slice(0, i).includes(id));
}

const toJson = (value: Section | Entry) => JSON.stringify(value);

/** An object as JSON, with a list as its last field. Each item starts a line, so diffs are small. */
function withList(object: object, field: string, items: readonly string[]): string {
  return `${JSON.stringify(object).slice(0, -1)},"${field}":[\n${items.join(',\n')}\n]}`;
}
