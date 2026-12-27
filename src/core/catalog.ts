// The data files in src/data/. tools/ makes them from the game's tables and a list written by hand.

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
  readonly kind: 'spell' | 'item' | 'function' | 'marker';
  readonly name: string;
  /** If set, only this class sees the entry. */
  readonly class?: number;
  readonly tags?: readonly string[];
  /** One, or each rank from 1 up. */
  readonly ids: readonly EntryId[];
}

export interface EntryId {
  readonly id: number;
  /** File id */
  readonly icon: number;
  readonly rank?: number;
}
