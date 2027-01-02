// The data files in src/data/. tools/ makes them from the game's tables and a list written by hand.

import type { Bindable, Layout } from './layout.ts';

/** Where a data file comes from. */
export interface Stamp {
  /** `FOREVER` */
  readonly game: number;
  readonly build: string;
}

/** `menu.json`, small enough to load at the start. */
export interface Menu extends Stamp {
  readonly sections: readonly Section[];
}

export interface Section {
  /** Also the name of its file. */
  readonly id: string;
  readonly name: string;
  /** If set, only this class sees the section. */
  readonly class?: number;
  /** File id, for the class page. */
  readonly icon?: number;
}

/** `<section id>.json` */
export interface SectionData extends Stamp {
  readonly groups: readonly Group[];
}

export interface Group {
  readonly id: string;
  readonly name: string;
  readonly entries: readonly Entry[];
}

/** One row of the menu. */
export interface Entry {
  /**
   * The id of a `macro` only tells the entries apart: 0 is "Macro", Food 1, Water 2.
   * What goes on a key is the name.
   */
  readonly kind: 'spell' | 'item' | 'function' | 'marker' | 'macro';
  readonly name: string;
  /** At most 4 characters for the key, instead of the first letters of the name. Not for ranks. */
  readonly short?: string;
  /** If set, only this class sees the entry. */
  readonly class?: number;
  readonly tags?: readonly string[];
  /** One, or each rank from 1 up. */
  readonly ids: readonly EntryId[];
  /**
   * Other items or spells of this name, also an id that left the menu. The menu gives the one in
   * `ids`, but a link can hold any of them.
   */
  readonly alsoIds?: readonly number[];
}

export interface EntryId {
  readonly id: number;
  /** File id */
  readonly icon: number;
  readonly rank?: number;
}

/** All that a link can hold for this entry. The `alsoIds` look like the first id. */
export function everyIdOf({ ids, alsoIds = [] }: Entry): EntryId[] {
  return [...ids, ...alsoIds.map((id) => ({ ...ids[0]!, id }))];
}

export interface ClassSection {
  readonly class: number;
  readonly name: string;
}

/** The game's classes, in the menu's order. */
export function classesOf(menu: Menu): ClassSection[] {
  return menu.sections.flatMap(({ class: id, name }) => (id ? [{ class: id, name }] : []));
}

/**
 * `undefined` for no class, for one that the menu doesn't have, and for every class of another
 * game, where the number means something else.
 */
export function classNameOf(menu: Menu, layout: Layout): string | undefined {
  if (layout.game !== menu.game) return undefined;
  return classesOf(menu).find((section) => section.class === layout.classId)?.name;
}

/** What this class sees, its own section first. An unknown class sees what all classes have. */
export function sectionsFor(menu: Menu, classId: number): Section[] {
  return menu.sections.filter((section) => isFor(section, classId));
}

/** One line of the menu: an entry, or one of its ranks. */
export interface MenuRow extends EntryId, Pick<Entry, 'kind' | 'name'> {}

/** What the entry "Macro" gives, the macro with id 0: the page asks the player for its name. */
export const UNNAMED: Bindable = { kind: 'macro', name: '' };

/** What a row puts on a key. For "Macro" always the same object, `UNNAMED` */
export function bindableOf({ kind, id, name }: MenuRow): Bindable {
  if (kind === 'macro' && id === 0) return UNNAMED;
  return kind === 'macro' ? { kind, name } : { kind, id };
}

/** The entries of a group that this class sees. */
export function entriesFor(group: Group, classId: number): Entry[] {
  return group.entries.filter((entry) => isFor(entry, classId));
}

/** Every rank of an entry, from the highest down. */
export function rowsOf({ kind, name, ids }: Entry): MenuRow[] {
  return ids.toReversed().map((id) => ({ ...id, kind, name }));
}

/**
 * The highest rank of each entry, or all of them from the highest down. In a group, `kind` and `id`
 * together are unique.
 */
export function rowsFor(group: Group, classId: number, lowerRanks: boolean): MenuRow[] {
  return entriesFor(group, classId).flatMap((entry) =>
    lowerRanks ? rowsOf(entry) : rowsOf(entry).slice(0, 1),
  );
}

const isFor = (item: Section | Entry, classId: number) =>
  item.class === undefined || item.class === classId;
