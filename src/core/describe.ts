// What an assignment is called: in full, and in a few characters for the key.
import { everyIdOf, type Entry, type EntryId, type SectionData } from './catalog.ts';
import type { Bindable } from './layout.ts';

/** Every entry of the data files, by kind and id. */
export type Names = ReadonlyMap<string, EntryId & Pick<Entry, 'name' | 'short'>>;

/** For a layout of another game: its ids mean something else, so none is known. */
export const NO_NAMES: Names = new Map();

export interface Description {
  readonly name: string;
  /** Fits on a key, beside the rank if there is one. */
  readonly short: string;
  readonly rank?: number | undefined;
}

/** Whatever an entry's `class`: assignments stay when the class changes. */
export function namesOf(files: readonly SectionData[]): Names {
  const entries = files.flatMap(({ groups }) => groups.flatMap((group) => group.entries));
  return new Map(
    entries.flatMap((entry) => {
      const { kind, name, short } = entry;
      return everyIdOf(entry).map(
        (entryId) =>
          [`${kind}:${entryId.id}`, { ...entryId, name, ...(short && { short }) }] as const,
      );
    }),
  );
}

/** Characters that draw nothing by themselves, such as U+FE0F in "❤️". Some are letters or marks. */
const IGNORABLE = /\p{Default_Ignorable_Code_Point}/gu;
/** Those, spaces, control characters and the blank braille: a link can hold a name of nothing else. */
const INVISIBLE = /[\p{Z}\p{C}\p{Default_Ignorable_Code_Point}\u2800]/gu;
const BLANK_START = /^[\p{Z}\p{C}\u2800]+/u;

/** Nothing of it can be seen, so it is no name. */
export const isBlank = (text: string) => text.replace(INVISIBLE, '') === '';

/** `names` is `undefined` as long as they aren't loaded. */
export function describe(bindable: Bindable, names: Names | undefined): Description {
  if (bindable.kind === 'macro') {
    if (isBlank(bindable.name)) return { name: 'macro without a name', short: startOf('macro') };
    return { name: `macro ${bindable.name}`, short: startOf(bindable.name) };
  }
  if (isUnknown(bindable, names)) return { name: 'unknown assignment', short: '?' };
  const entry = entryOf(bindable, names);
  if (!entry) return { name: 'name not loaded', short: '…' };
  const { name, short, rank } = entry;
  if (rank === undefined) return { name, short: short ?? shortText(name) };
  return { name: `${name} (Rank ${rank})`, short: shortText(name, 3), rank };
}

/** Its key shows "?". As long as the names aren't loaded, no id is unknown. */
export function isUnknown(bindable: Bindable, names: Names | undefined): boolean {
  if (bindable.kind === 'macro') return false;
  return bindable.kind === 'unknown' || (!!names && !entryOf(bindable, names));
}

const entryOf = (bindable: Bindable, names: Names | undefined) =>
  bindable.kind === 'macro' || bindable.kind === 'unknown'
    ? undefined
    : names?.get(`${bindable.kind}:${bindable.id}`);

/**
 * "Q", or "Q, Fireball (Rank 4)". With only `plain`, from `plainOf`: "Shift+Q, empty, plain key:
 * Fireball (Rank 4)". The note of `systemNote` comes last.
 */
export function fullName(
  key: string,
  bindable: Bindable | undefined,
  names: Names | undefined,
  note?: string,
  plain?: Bindable,
): string {
  const does = bindable
    ? describe(bindable, names).name
    : plain && `empty, plain key: ${describe(plain, names).name}`;
  return [key, does, note].filter(Boolean).join(', ');
}

const WORDS = /\p{N}+|\p{L}[\p{L}\p{M}'’]*/gu;
const NUMBER = /^\p{N}/u;

/** The first letters of the words, and numbers whole: "MotW", "AB1". One word: its start. */
export function shortText(name: string, most = 4): string {
  // Composed, so that a letter keeps its accent when it is cut.
  const words = name.replace(IGNORABLE, '').normalize('NFC').match(WORDS) ?? [
    name.replace(INVISIBLE, ''),
  ];
  if (words.length === 1) return cut(words[0] ?? '', most);

  const numbers = words.filter((word) => NUMBER.test(word));
  const start = numbers.length > 1 ? words.findIndex((word) => NUMBER.test(word)) : 0;
  const parts = words.slice(start).map((word) => (NUMBER.test(word) ? word : cut(word, 1)));
  // The first part says the most, and the last is often the number.
  while (parts.length > 1 && [...parts.join('')].length > most) parts.splice(1, 1);
  return cut(parts.join(''), most);
}

/** For a macro, which the player named: "Aren" for "Arena 2026". */
function startOf(name: string): string {
  const visible = name.replace(IGNORABLE, '').replace(BLANK_START, '');
  return cut(visible.normalize('NFC'), 4).trimEnd();
}

/** Counts code points, so that no character is cut in half. */
function cut(text: string, most: number): string {
  return [...text].slice(0, most).join('');
}
