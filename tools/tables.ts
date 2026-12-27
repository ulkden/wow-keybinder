import { parseCsv } from './csv.ts';

/** What the game's tables say about a spell or item. */
export interface Row {
  readonly name: string;
  /** File id, 0 if it has none of its own. */
  readonly icon: number;
  readonly rank?: number;
}

export interface Tables {
  readonly spell: ReadonlyMap<number, Row>;
  readonly item: ReadonlyMap<number, Row>;
}

/** The game's tables give this icon to spells that have none. */
const NO_ICON = 136235;

/** "Rank 4", and "Gorilla - Rank 3" for pets, but not "Rank 0" or "Rank 1.5". */
const RANK = /\bRank ([1-9]\d*)$/;

/** `read` gives the text of an exported table. Throws if a table isn't as expected. */
export function readTables(read: (table: string) => string): Tables {
  /** One column by the ids in another. With `only`, just the rows that have 0 there. */
  function column(table: string, key: string, value: string, only?: string): Map<number, string> {
    const [header = [], ...rows] = parseTable(table, read(table));
    const keyIndex = indexIn(table, header, key);
    const valueIndex = indexIn(table, header, value);
    const onlyIndex = only === undefined ? undefined : indexIn(table, header, only);

    const cells = new Map<number, string>();
    for (const row of rows) {
      if (onlyIndex !== undefined && toNumber(table, row[onlyIndex]!) !== 0) continue;
      const id = toNumber(table, row[keyIndex]!);
      if (cells.has(id)) throw new Error(`${table} has two rows for ${key} ${id}`);
      cells.set(id, row[valueIndex]!);
    }
    return cells;
  }
  function numbers(...[table, ...columns]: Parameters<typeof column>): Map<number, number> {
    const cells = column(table, ...columns);
    return new Map([...cells].map(([id, cell]) => [id, toNumber(table, cell)]));
  }

  const spellNames = column('SpellName', 'ID', 'Name_lang');
  const subtexts = column('Spell', 'ID', 'NameSubtext_lang');
  const spellIcons = numbers('SpellMisc', 'SpellID', 'SpellIconFileDataID', 'DifficultyID');
  const itemNames = column('ItemSparse', 'ID', 'Display_lang');
  const itemIcons = numbers('Item', 'ID', 'IconFileDataID');
  const appearances = numbers(
    'ItemModifiedAppearance',
    'ItemID',
    'ItemAppearanceID',
    'ItemAppearanceModifierID',
  );
  const appearanceIcons = numbers('ItemAppearance', 'ID', 'DefaultIconFileDataID');

  // The tables are exported one by one, so they can come from different builds.
  if (spellNames.size !== subtexts.size || !hasAll(subtexts, spellNames)) {
    throw new Error('SpellName and Spell hold different spells. Export both from the same build');
  }
  if (!hasAll(itemIcons, itemNames)) {
    throw new Error('ItemSparse has items that Item lacks. Export both from the same build');
  }

  const spell = new Map<number, Row>();
  for (const [id, name] of spellNames) {
    const icon = spellIcons.get(id) ?? NO_ICON;
    const rank = RANK.exec(subtexts.get(id)!.trim())?.[1];
    spell.set(id, {
      name: name.trim(),
      icon: icon === NO_ICON ? 0 : icon,
      ...(rank && { rank: Number(rank) }),
    });
  }

  const item = new Map<number, Row>();
  for (const [id, name] of itemNames) {
    const icon = itemIcons.get(id) || appearanceIcons.get(appearances.get(id) ?? 0) || 0;
    item.set(id, { name: name.trim(), icon });
  }
  return { spell, item };
}

/** The place of a column in the table's header. */
export function indexIn(table: string, header: readonly string[], column: string): number {
  const index = header.indexOf(column);
  if (index < 0) throw new Error(`${table} has no column ${column}`);
  return index;
}

export function parseTable(table: string, text: string): string[][] {
  try {
    return parseCsv(text);
  } catch (error) {
    throw new Error(`${table}: ${(error as Error).message}`, { cause: error });
  }
}

export function toNumber(table: string, cell: string): number {
  if (!/^\d+$/.test(cell)) throw new Error(`${table} has '${cell}' instead of a whole number`);
  return Number(cell);
}

function hasAll(map: ReadonlyMap<number, unknown>, ids: ReadonlyMap<number, unknown>): boolean {
  return [...ids.keys()].every((id) => map.has(id));
}
