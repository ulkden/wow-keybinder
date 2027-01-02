// Where each icon is in the sheets of src/icons/. tools/ makes them, and the page shows them.

/** `sheets.json`: the file ids of each sheet's icons, in the order of its cells. */
export type Sheets = Readonly<Record<string, readonly number[]>>;

/** An icon is a square of this many px. */
export const ICON_SIZE = 64;

/** Around it, its own outermost px are repeated this often, so that no neighbour shines through. */
export const ICON_EDGE = 2;

const CELL = ICON_SIZE + 2 * ICON_EDGE;
const CELLS_IN_ROW = 16;

/** In px. `x` and `y` are those of the icon itself, inside its edge. */
export interface SheetCell {
  readonly x: number;
  readonly y: number;
  readonly sheetWidth: number;
  readonly sheetHeight: number;
}

/** `undefined` for an icon that the sheet doesn't have. */
export function cellOf(icons: readonly number[], icon: number): SheetCell | undefined {
  const at = icons.indexOf(icon);
  if (at < 0) return undefined;
  return {
    x: (at % CELLS_IN_ROW) * CELL + ICON_EDGE,
    y: Math.floor(at / CELLS_IN_ROW) * CELL + ICON_EDGE,
    sheetWidth: Math.min(icons.length, CELLS_IN_ROW) * CELL,
    sheetHeight: Math.ceil(icons.length / CELLS_IN_ROW) * CELL,
  };
}
