import {
  everyIdOf,
  type Entry,
  type EntryId,
  type Section,
  type SectionData,
  type Stamp,
} from '../src/core/catalog.ts';
import { FOREVER, MAX_ID, type CLASS_IDS } from '../src/core/link-numbers.ts';
import type { Row, Tables } from './tables.ts';

/** The list written by hand: what the menu holds, and in which order. */
export interface Curation {
  readonly menu: readonly MenuSection[];
  readonly blocks: readonly Block[];
}

type ClassId = (typeof CLASS_IDS)[keyof typeof CLASS_IDS];

export interface MenuSection extends Section {
  readonly class?: ClassId;
  readonly groups: readonly { readonly id: string; readonly name: string }[];
}

/** Entries for one group. Several blocks for the same group follow each other. */
export interface Block {
  /** `<section id>/<group id>` */
  readonly group: string;
  /** A second group of the section, with the same entries: for a racial that two races share. */
  readonly alsoIn?: string;
  /** Skill lines besides the class's own, for the abilities of its pets. */
  readonly lines?: readonly number[];
  readonly entries: readonly CuratedEntry[];
}

export interface CuratedEntry {
  readonly kind: Entry['kind'];
  /** The game's name for each of the ids. This catches a mistyped id. */
  readonly name: string;
  /** Only this class sees the entry: for a racial with another id for each class. */
  readonly class?: ClassId;
  /** One, or each rank of a spell from 1 up. */
  readonly ids: readonly number[];
  /**
   * Other items or spells of this name that players have too, such as one for each side, or an id
   * that left the menu. The entry stands for all of them. A comment says what tells them apart. A
   * spell with ranks can't have any.
   */
  readonly alsoIds?: readonly number[];
  /**
   * Counts the ranks by place, for a spell where the game doesn't number them all. Check the ids
   * first: with this set, another spell of the same name without a rank isn't noticed.
   */
  readonly countRanks?: boolean;
  /**
   * Ids whose rank is their place in `ids`, although the game's table gives another. Only for what
   * the owner has decided. A comment says where.
   */
  readonly rankByPlace?: readonly number[];
  /** What the game also lists under this name, left out on purpose. A comment says why. */
  readonly leftOut?: readonly number[];
  /** For a talent that SkillLineAbility lacks. */
  readonly talentOnly?: boolean;
  /**
   * File id for every id of the entry, instead of the table's. So with it, `alsoIds` can hold an id
   * with another icon. Functions, markers and macros have no table, so they need one.
   */
  readonly icon?: number;
  /** Extra words that the search finds the entry by, such as `mana` for a rune. */
  readonly tags?: readonly string[];
  /**
   * Instead of the first letters of the name on a key, where another entry has the same ones or
   * they are too wide for a key.
   */
  readonly short?: string;
}

/** The target markers are 1 to 8, and 0 clears. */
const MAX_MARKER = 8;

/** Section and group ids. A section's is also a file name, so upper case and `/` would do harm. */
const MENU_ID = /^[a-z][a-z0-9-]*$/;

/** Reports a problem of one entry, with the ids that have it. */
type Report = (problem: string, ...ids: readonly number[]) => void;

/** Where an entry is in the menu. */
interface Place {
  readonly group: string;
  readonly section: MenuSection | undefined;
  readonly entry: Entry;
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
  const places = new Map<string, (Place & { row: EntryId })[]>();
  const names = new Map<string, Place[]>();
  const unknownGroups = new Set<string>();
  for (const { group, alsoIn, entries } of blocks) {
    const inBlock = alsoIn === undefined ? [group] : [group, alsoIn];
    for (const id of inBlock) {
      if (groups.has(id) || unknownGroups.has(id)) continue;
      unknownGroups.add(id);
      problems.push(`${id}: the menu has no such group`);
    }
    const [target, second] = inBlock.map((id) => groups.get(id));
    const section = target?.section;
    if (target && second && (second === target || second.section !== section)) {
      problems.push(`${group}: its \`alsoIn\` must be another group of the same section`);
    }

    for (const curated of entries) {
      const { kind, name } = curated;
      // By problem, so that one mistake in a spell with many ranks gives one line.
      const found = new Map<string, readonly number[]>();
      const report: Report = (problem, ...ids) => {
        found.set(problem, [...(found.get(problem) ?? []), ...ids]);
      };
      const entry = toEntry(curated, tables, report);
      for (const id of new Set(inBlock)) groups.get(id)?.entries.push(entry);
      if (alsoIn !== undefined && kind !== 'spell') report('only a spell can be in two groups');
      if (section?.class !== undefined && curated.class !== undefined) {
        report('its section is for one class, so it has no `class` of its own');
      }

      // A block with `alsoIn` is one place, because the same players see both of its groups.
      const place: Place = { group, section, entry };
      const clashes = everyIdOf(entry).map((row): Entry | undefined => {
        const key = `${kind}/${row.id}`;
        const others = places.get(key) ?? [];
        places.set(key, [...others, { ...place, row }]);
        const clash = others.find((other) => seenTogether(place, other));
        if (clash) report(`already in ${clash.group} as '${clash.entry.name}'`, row.id);
        // Only the first with another icon or rank, not each class after it.
        else if (others[0] && others.every((other) => differs(other.row, row))) {
          report(`its icon or rank differs from ${others[0].group}`, row.id);
        }
        return clash?.entry;
      });

      // Two spells of one name can be told apart by their group, other entries can't.
      for (const home of kind === 'spell' ? new Set(inBlock) : [group]) {
        const nameKey = `${kind}/${kind === 'spell' ? home : ''}/${name}`;
        const others = names.get(nameKey) ?? [];
        names.set(nameKey, [...others, { ...place, group: home }]);
        const namesake = others.find((other) => seenTogether(place, other));
        // An entry listed twice is reported by its ids.
        if (namesake && clashes.some((clash) => clash !== namesake.entry)) {
          report(`another ${kind} in ${namesake.group} has this name`);
        }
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
  for (const entry of groups.flatMap((group) => group.entries)) {
    const { kind, name } = entry;
    if (kind !== 'spell' && kind !== 'item') continue;
    for (const { id, ...row } of everyIdOf(entry)) tables[kind].set(id, { name, ...row });
  }
  return tables;
}

/** Looks up the ids of one entry, and checks all that doesn't depend on other entries. */
function toEntry(curated: CuratedEntry, tables: Tables, report: Report): Entry {
  const { kind, name, short, class: classId, tags, alsoIds = [], rankByPlace = [] } = curated;
  const table = kind === 'spell' || kind === 'item' ? tables[kind] : undefined;
  const ids = [...new Set(curated.ids)];
  const allIds = [...new Set([...ids, ...alsoIds])];
  for (const id of new Set(repeated([...curated.ids, ...alsoIds]))) {
    report('it lists an id twice', id);
  }
  if (ids.length === 0) report('it has no id');
  if (ids.length > 1 && kind !== 'spell') report('only a spell can have several ids');
  const misplaced = rankByPlace.filter((id) => kind !== 'spell' || !ids.includes(id));
  if (misplaced.length > 0) {
    report('only an id in the `ids` of a spell can be in `rankByPlace`', ...misplaced);
  }
  if (curated.icon !== undefined && !isIcon(curated.icon)) report(notAnIcon(curated.icon));
  if (short !== undefined && !/^\S{1,4}$/u.test(short)) {
    report(`its \`short\` '${short}' isn't 1 to 4 characters without spaces`);
  }

  // An id that the game lacks, or that stands for something else than the others, is one mistake.
  // Its icon and rank say nothing then.
  const isNamed = (id: number) => table?.get(id)?.name === name;
  const isMeant = (id: number) => !table || isNamed(id) || (table.has(id) && !allIds.some(isNamed));

  const countRanks = kind === 'spell' && curated.countRanks;
  const allRows = allIds.map((id, i): EntryId => {
    const row = table?.get(id);
    const icon = curated.icon ?? row?.icon ?? 0;
    const rank = rankByPlace.includes(id) ? i + 1 : (row?.rank ?? (countRanks ? i + 1 : undefined));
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
  const rows = allRows.slice(0, ids.length);
  const others = allRows.slice(ids.length);
  const isRanked = rows.some(({ rank }) => rank !== undefined);
  if (alsoIds.length > 0 && kind !== 'item' && (kind !== 'spell' || isRanked)) {
    report('only an item, or a spell without ranks, can have `alsoIds`');
  }
  const [first] = rows;
  for (const { id, icon } of others) {
    if (first && isMeant(first.id) && isMeant(id) && icon !== first.icon) {
      report("its icon differs from the first id's", id);
    }
  }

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
  return {
    kind,
    name,
    ...(short && { short }),
    ...(classId && { class: classId }),
    ...(tags && { tags }),
    ids: rows,
    ...(others.length > 0 && { alsoIds: others.map(({ id }) => id) }),
  };
}

const isIcon = (icon: number) => Number.isInteger(icon) && icon > 0;
const notAnIcon = (icon: number) => `its \`icon\` ${icon} can't be a file id`;

const differs = (a: EntryId, b: EntryId) => a.icon !== b.icon || a.rank !== b.rank;

/**
 * Whether one player sees both: a class sees its own sections and entries, and those without a
 * class. Only a spell can be in the menu once for each class.
 */
function seenTogether(a: Place, b: Place): boolean {
  if (a.entry.kind !== 'spell') return true;
  if (!a.section || !b.section) return false;
  const [classA, classB] = [a, b].map(({ section, entry }) => section?.class ?? entry.class);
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
