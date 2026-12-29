import type { Curation } from './catalog.ts';
import type { Tables } from './tables.ts';

/**
 * Items of an entry's name that nobody decided about, and needless `leftOut`s, in the same form as
 * the problems of `buildCatalog`. Only the game's own tables have them all, so CI can't tell.
 */
export function checkNamesakes({ blocks }: Curation, { item }: Tables): readonly string[] {
  return blocks.flatMap(({ group, entries }) =>
    entries.flatMap(({ kind, name, ids, alsoIds = [], leftOut = [] }) => {
      if (kind !== 'item') return [];
      const others = [...item]
        .filter(([id, row]) => row.name === name && ![...ids, ...alsoIds].includes(id))
        .map(([id]) => id);
      const problems: [string, number[]][] = [
        [
          'the game has other items of this name, so put each in `alsoIds` or `leftOut`',
          others.filter((id) => !leftOut.includes(id)).sort((a, b) => a - b),
        ],
        ["its `leftOut` isn't needed", leftOut.filter((id) => !others.includes(id))],
      ];
      return problems
        .filter(([, items]) => items.length > 0)
        .map(([problem, items]) => `${group}, ${name}: ${problem} (item ${items.join(', ')})`);
    }),
  );
}
