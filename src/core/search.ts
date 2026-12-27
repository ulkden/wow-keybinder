// Finds entries of the menu by name, with typing mistakes, by abbreviation, rank, tag and group.
import {
  entriesFor,
  rowsOf,
  sectionsFor,
  type Menu,
  type MenuRow,
  type SectionData,
} from './catalog.ts';

/** An entry prepared for a class, so that a key press only compares. */
export interface Searchable {
  /** From the highest rank down */
  readonly rows: readonly MenuRow[];
  readonly words: readonly string[];
  /** The words of its groups and tags */
  readonly about: string[];
}

/** Everything that a class sees, once each, in the menu's order. */
export function searchables(
  menu: Menu,
  data: ReadonlyMap<string, SectionData>,
  classId: number,
): Searchable[] {
  const found = new Map<string, Searchable>();
  for (const section of sectionsFor(menu, classId)) {
    for (const group of data.get(section.id)?.groups ?? []) {
      for (const entry of entriesFor(group, classId)) {
        const about = [group.name, ...(entry.tags ?? [])].flatMap(wordsOf);
        const key = `${entry.kind}:${entry.ids[0]?.id}`;
        const known = found.get(key);
        // In a second group it is the same entry, found under that group's name too.
        if (known) known.about.push(...about);
        else found.set(key, { rows: rowsOf(entry), words: wordsOf(entry.name), about });
      }
    }
  }
  return [...found.values()];
}

/** Lower case, without accents and apostrophes: "Hunter's Mark" gives "hunters" and "mark". */
export function wordsOf(text: string): string[] {
  const plain = text.normalize('NFKD').replace(/[\p{M}'’]/gu, '');
  return plain.toLowerCase().match(/\p{L}+|\p{N}+/gu) ?? [];
}

/** The best first, and in the menu's order where they are equally good. */
export function search(
  entries: readonly Searchable[],
  query: string,
  lowerRanks: boolean,
): MenuRow[] {
  const typed = wordsOf(query);
  // A number at the end can also be a rank: "fireball 4", "fireball r4", "Fireball (Rank 4)".
  const rank = Number(typed.at(-1));
  const name = typed.slice(0, /^(r|rank)$/.test(typed.at(-2) ?? '') ? -2 : -1);
  const find = (mistakes: boolean) => {
    const rows = matches(entries, typed, mistakes).flatMap((entry) =>
      lowerRanks ? entry.rows : entry.rows.slice(0, 1),
    );
    const ranked = Number.isNaN(rank)
      ? []
      : matches(entries, name, mistakes).flatMap((entry) =>
          entry.rows.filter((row) => row.rank === rank),
        );
    // The same row twice would stop the page, where it is a key.
    return [...new Set([...rows, ...ranked])];
  };
  // Mistakes count only if nothing matches better: "kick" isn't Pick Lock, and "frostbolt 4"
  // isn't Frostwolf Insignia.
  const exact = find(false);
  return exact.length > 0 ? exact : find(true);
}

const MISTAKE = 8;

function matches(
  entries: readonly Searchable[],
  typed: readonly string[],
  mistakes: boolean,
): Searchable[] {
  if (typed.length === 0) return [];
  return entries
    .map((entry) => ({ entry, level: levelOf(entry, typed, mistakes) }))
    .filter(({ level }) => level <= MISTAKE)
    .sort((a, b) => a.level - b.level)
    .map(({ entry }) => entry);
}

/** From 1, the whole name, to `MISTAKE`. Infinity: no match. */
function levelOf({ words, about }: Searchable, typed: readonly string[], mistakes: boolean) {
  const name = words.join(' ');
  const text = typed.join(' ');
  if (name === text) return 1;
  if (name.startsWith(text)) return 2;
  if (typed.every((part) => words.some((word) => word.startsWith(part)))) return 3;
  if (isAbbreviation(typed.join(''), words)) return 4;
  let worst = 0;
  for (const part of typed) {
    worst = Math.max(worst, wordLevel(part, words, about, mistakes));
    if (worst > MISTAKE) break;
  }
  return worst;
}

function wordLevel(
  part: string,
  words: readonly string[],
  about: readonly string[],
  mistakes: boolean,
): number {
  if (words.some((word) => word.startsWith(part))) return 3;
  if (/\p{N}/u.test(part)) return Infinity;
  if (part.length >= 3) {
    if (words.some((word) => word.includes(part))) return 5;
    if (about.some((word) => word.startsWith(part))) return 6;
  }
  if (part.length === 2 || part.length === 3) {
    if (words.some((word) => leavesOutLetters(part, word))) return 7;
  }
  if (mistakes && part.length >= 4 && words.some((word) => isMistyped(part, word))) return MISTAKE;
  return Infinity;
}

const SMALL_WORDS = new Set(['a', 'and', 'in', 'of', 'the', 'to']);

/** The starts of the words in turn, from the first: "motw" and "mow" for Mark of the Wild. */
function isAbbreviation(text: string, words: readonly string[]): boolean {
  if (text === '') return true;
  const [word, ...rest] = words;
  if (word === undefined) return false;
  for (let length = 1; length <= word.length && text.startsWith(word.slice(0, length)); length++) {
    if (isAbbreviation(text.slice(length), rest)) return true;
  }
  return SMALL_WORDS.has(word) && isAbbreviation(text, rest);
}

/** "fb" for "fireball": the same first letter, and the others in this order. */
function leavesOutLetters(part: string, word: string): boolean {
  if (part[0] !== word[0]) return false;
  let next = 0;
  for (const letter of word) if (letter === part[next]) next++;
  return next === part.length;
}

function isMistyped(part: string, word: string): boolean {
  const allowed = part.length >= 8 ? 2 : 1;
  if (word.length < part.length - allowed) return false;
  return leavesOutLetters(part, word) || mistakesIn(part, word) <= allowed;
}

/**
 * Letters that are wrong, missing, too many or swapped with the next, compared with the start of
 * the word that fits best, because the user may still be typing.
 */
function mistakesIn(part: string, word: string): number {
  let beforeLast: number[] = [];
  let last = Array.from({ length: word.length + 1 }, (_, column) => column);
  for (let row = 1; row <= part.length; row++) {
    const current = [row];
    for (let column = 1; column <= word.length; column++) {
      const isSame = part[row - 1] === word[column - 1];
      let least = Math.min(
        at(last, column - 1) + (isSame ? 0 : 1),
        at(last, column) + 1,
        at(current, column - 1) + 1,
      );
      const isSwapped = part[row - 1] === word[column - 2] && part[row - 2] === word[column - 1];
      if (isSwapped) least = Math.min(least, at(beforeLast, column - 2) + 1);
      current.push(least);
    }
    beforeLast = last;
    last = current;
  }
  return Math.min(...last);
}

const at = (row: readonly number[], column: number) => row[column] ?? Infinity;
