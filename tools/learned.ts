import type { CuratedEntry, Curation } from './catalog.ts';
import { indexIn, parseTable, toNumber, type Tables } from './tables.ts';

/** A skill line has this spell, for these classes. */
export interface Learned {
  readonly spell: number;
  readonly line: number;
  /** Bit mask: `1 << (class - 1)` for each class, -1 for all, 0 if the row doesn't say. */
  readonly classes: number;
}

const TABLE = 'SkillLineAbility';

/** The `AcquireMethod` of parts of other spells and of leftovers. */
const NEVER_LEARNED = 3;

/** All rows of SkillLineAbility, without those that nobody learns. */
export function readLearned(read: (table: string) => string): readonly Learned[] {
  const [header = [], ...rows] = parseTable(TABLE, read(TABLE));
  const [spell, line, classes, method] = [
    indexIn(TABLE, header, 'Spell'),
    indexIn(TABLE, header, 'SkillLine'),
    indexIn(TABLE, header, 'ClassMask'),
    indexIn(TABLE, header, 'AcquireMethod'),
  ];
  return rows
    .filter((row) => toNumber(TABLE, row[method]!) !== NEVER_LEARNED)
    .map((row) => ({
      spell: toNumber(TABLE, row[spell]!),
      line: toNumber(TABLE, row[line]!),
      classes: toMask(row[classes]!),
    }));
}

/** Every problem, in the same form as those of `buildCatalog`. */
export function checkLearned(
  curation: Curation,
  tables: Tables,
  learned: readonly Learned[],
): readonly string[] {
  const problems: string[] = [];
  for (const { group, lines, entries } of curation.blocks) {
    const section = curation.menu.find(({ id, groups }) =>
      groups.some((inMenu) => `${id}/${inMenu.id}` === group),
    );
    if (!section) continue; // buildCatalog reports it
    const rowsOf = (classId?: number) =>
      classId ? rowsFor(classId, lines ?? [], learned) : learned;
    const rows = rowsOf(section.class);
    // With an id for each class, the others are in entries of their own.
    const listed = new Set(
      curation.blocks
        .filter((block) => block.group === group)
        .flatMap((block) => block.entries)
        .flatMap((entry) => (entry.kind === 'spell' ? everyIdIn(entry) : [])),
    );

    for (const entry of entries) {
      const { kind, name, class: classId, leftOut = [], talentOnly, rankByPlace = [] } = entry;
      if (kind !== 'spell') continue;
      const ids = everyIdIn(entry);
      const report = (problem: string, spells: readonly number[]) => {
        if (spells.length === 0) return;
        problems.push(`${group}, ${name}: ${problem} (spell ${spells.join(', ')})`);
      };

      const own = rowsOf(section.class ?? classId).filter(({ spell }) => ids.includes(spell));
      const ownSpells = new Set(own.map(({ spell }) => spell));
      const ownLines = new Set(own.map(({ line }) => line));
      // No row leads to a talent's lines, so any line of the section may have the right id.
      const namesakes = new Set(
        rows
          .filter(({ line }) => talentOnly || ownLines.has(line))
          .filter(({ spell }) => !listed.has(spell))
          .map(({ spell }) => spell)
          .filter((spell) => tables.spell.get(spell)?.name === name)
          .sort((a, b) => a - b),
      );

      const isLearned = (id: number) => ownSpells.has(id);
      if (talentOnly) {
        report(
          "its `talentOnly` isn't needed, because SkillLineAbility has it",
          ids.filter(isLearned),
        );
      } else {
        report(
          'nobody who sees this entry learns it, so use another id, or set `lines` for the ability ' +
            'of a pet, or `talentOnly` for a talent',
          ids.filter((id) => !isLearned(id)),
        );
      }
      report(
        `the game also teaches this name, so add the id ${classId ? 'with its `class`' : 'as a rank'}, ` +
          'or put it in `alsoIds` or `leftOut`',
        [...namesakes].filter((id) => !leftOut.includes(id)),
      );
      report(
        "its `leftOut` isn't needed",
        leftOut.filter((id) => !namesakes.has(id)),
      );
      // CI can't tell, because the data files have the rank of the place.
      report(
        "its `rankByPlace` isn't needed",
        rankByPlace.filter((id) => tables.spell.get(id)?.rank === entry.ids.indexOf(id) + 1),
      );
    }
  }
  // Each class's entry reports the same missing id.
  return [...new Set(problems)];
}

const everyIdIn = ({ ids, alsoIds = [] }: CuratedEntry) => [...ids, ...alsoIds];

/** The rows for a class, and those in `lines` whatever their class. */
function rowsFor(
  classId: number,
  lines: readonly number[],
  learned: readonly Learned[],
): readonly Learned[] {
  const isNamed = ({ classes }: Learned) => (classes & (1 << (classId - 1))) !== 0;
  // A row with 0 is for the classes that other rows of its line name. -1 names none.
  const classLines = new Set(
    learned.filter((row) => row.classes !== -1 && isNamed(row)).map(({ line }) => line),
  );
  return learned.filter(
    (row) =>
      isNamed(row) || (row.classes === 0 && classLines.has(row.line)) || lines.includes(row.line),
  );
}

function toMask(cell: string): number {
  return /^-\d+$/.test(cell) ? Number(cell) : toNumber(TABLE, cell);
}
