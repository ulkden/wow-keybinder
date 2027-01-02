import {
  DEFAULT_MOUSE_BUTTONS,
  KEYS,
  MAX_MOUSE_BUTTONS,
  MIN_MOUSE_BUTTONS,
  MOUSE_BUTTONS,
  type KeyId,
} from './keys.ts';
import { hasModifier, LAYERS, type Layer } from './layers.ts';
import { FOREVER } from './link-numbers.ts';

/** Ids are never looked up here, so an id that the data doesn't know is kept (N1). */
export type Bindable =
  | { readonly kind: 'spell' | 'item' | 'function' | 'marker'; readonly id: number }
  | { readonly kind: 'macro'; readonly name: string }
  | UnknownBindable;

/** A kind of assignment from a newer link, kept as it came. */
export interface UnknownBindable {
  readonly kind: 'unknown';
  /** 5 to 7 */
  readonly kindNumber: number;
  readonly bytes: readonly number[];
}

/** One key on one layer. Made only by `slotOf`. */
export type Slot = `${Layer}:${KeyId}`;

/** `bindings` also holds what is on hidden mouse buttons. Its order means nothing. */
export interface Layout {
  /** `FOREVER`, or a game that the page doesn't know. Class and ids belong to it. */
  readonly game: number;
  /** The game's class number, 0 for none. It may be one that the page doesn't know (N1). */
  readonly classId: number;
  /** Up to 63 from a link, though the page shows at most `MAX_MOUSE_BUTTONS`. */
  readonly mouseButtons: number;
  readonly bindings: ReadonlyMap<Slot, Bindable>;
  /** Assignments on keys that the page doesn't know, by slot number. Only `reset` changes them. */
  readonly onUnknownKeys: ReadonlyMap<number, Bindable>;
}

export const EMPTY_LAYOUT: Layout = {
  game: FOREVER,
  classId: 0,
  mouseButtons: DEFAULT_MOUSE_BUTTONS,
  bindings: new Map(),
  onUnknownKeys: new Map(),
};

/** The largest class number that fits in a link. */
const MAX_CLASS_ID = 63;

export function slotOf(layer: Layer, key: KeyId): Slot {
  return `${layer}:${key}`;
}

/**
 * What the plain key does, for a combination with nothing on it. It isn't an assignment of that
 * layer: it can't be cleared, swapped or dragged there.
 */
export function plainOf(bindings: Layout['bindings'], layer: Layer, key: KeyId) {
  return layer === 0 || bindings.has(slotOf(layer, key)) ? undefined : bindings.get(slotOf(0, key));
}

export function sameBindable(a: Bindable, b: Bindable): boolean {
  if (a.kind === 'macro') return b.kind === 'macro' && a.name === b.name;
  if (a.kind === 'unknown') {
    if (b.kind !== 'unknown' || a.kindNumber !== b.kindNumber) return false;
    return a.bytes.length === b.bytes.length && a.bytes.every((byte, i) => byte === b.bytes[i]);
  }
  return a.kind === b.kind && a.id === b.id;
}

// Every edit returns a new layout, or the same object if nothing changes: undo relies on that.
// Untouched entries keep their identity, so the page redraws only the keys that changed (N8).

/** Sets or empties (`undefined`) the named slots. */
function write(layout: Layout, changes: readonly (readonly [Slot, Bindable | undefined])[]) {
  const bindings = new Map(layout.bindings);
  for (const [slot, bindable] of changes) {
    if (bindable) bindings.set(slot, bindable);
    else bindings.delete(slot);
  }
  return { ...layout, bindings };
}

export function assign(layout: Layout, slot: Slot, bindable: Bindable): Layout {
  const current = layout.bindings.get(slot);
  if (current && sameBindable(current, bindable)) return layout;
  return write(layout, [[slot, bindable]]);
}

export function clear(layout: Layout, slot: Slot): Layout {
  return layout.bindings.has(slot) ? write(layout, [[slot, undefined]]) : layout;
}

/** Exchanges two slots. If one is empty, the other's entry moves there. */
export function swap(layout: Layout, a: Slot, b: Slot): Layout {
  const inA = layout.bindings.get(a);
  const inB = layout.bindings.get(b);
  if (inA === inB || (inA && inB && sameBindable(inA, inB))) return layout;
  return write(layout, [
    [a, inB],
    [b, inA],
  ]);
}

/** Only changes what is visible: assignments on hidden buttons stay. */
export function setMouseButtons(layout: Layout, count: number): Layout {
  if (!Number.isInteger(count)) return layout;
  const mouseButtons = Math.min(MAX_MOUSE_BUTTONS, Math.max(MIN_MOUSE_BUTTONS, count));
  return mouseButtons === layout.mouseButtons ? layout : { ...layout, mouseButtons };
}

/** One button more or less than the page shows. At the limits nothing changes, also not above 20. */
export function stepMouseButtons(layout: Layout, step: 1 | -1): Layout {
  const count = Math.min(MAX_MOUSE_BUTTONS, layout.mouseButtons) + step;
  return count > MAX_MOUSE_BUTTONS ? layout : setMouseButtons(layout, count);
}

/** Assignments stay, also those of the other class. A number that can't be one changes nothing. */
export function setClass(layout: Layout, classId: number): Layout {
  const fits = Number.isInteger(classId) && classId >= 0 && classId <= MAX_CLASS_ID;
  return !fits || classId === layout.classId ? layout : { ...layout, classId };
}

/**
 * Clears every layer, the mouse count, and assignments that are hidden or on unknown keys. Keeps
 * the class, and the game that its number belongs to.
 */
export function reset(layout: Layout): Layout {
  const { game, classId, mouseButtons, bindings, onUnknownKeys } = layout;
  const isEmpty = bindings.size === 0 && onUnknownKeys.size === 0;
  if (isEmpty && mouseButtons === DEFAULT_MOUSE_BUTTONS) return layout;
  return { ...EMPTY_LAYOUT, game, classId };
}

/** False only for a mouse button above the count. */
export function isVisible(layout: Pick<Layout, 'mouseButtons'>, key: KeyId): boolean {
  const buttons: readonly KeyId[] = MOUSE_BUTTONS;
  return buttons.indexOf(key) < layout.mouseButtons;
}

/** How many assignments, of all layers, are on mouse buttons above the count. */
export function countHidden({ mouseButtons, bindings }: Pick<Layout, 'mouseButtons' | 'bindings'>) {
  const hidden = MOUSE_BUTTONS.slice(mouseButtons);
  return LAYERS.flatMap((on) => hidden.filter((key) => bindings.has(slotOf(on, key)))).length;
}

/** Something is on a combination with Command, be it on a hidden mouse button. */
export function usesCommand(bindings: Layout['bindings']): boolean {
  const layers = LAYERS.filter((on) => hasModifier(on, 'command'));
  return layers.some((on) => KEYS.some((key) => bindings.has(slotOf(on, key))));
}

/** What the page can't show. Unknown ids and classes aren't here: only the data files can tell. */
export function unknownParts(layout: Layout): {
  /** Not `FOREVER` */
  game: boolean;
  /** More than `MAX_MOUSE_BUTTONS` */
  mouseButtons: boolean;
  /** Assignments on unknown keys */
  keys: number;
  /** Assignments of an unknown kind on known keys */
  kinds: number;
} {
  const bindables = [...layout.bindings.values()];
  return {
    game: layout.game !== FOREVER,
    mouseButtons: layout.mouseButtons > MAX_MOUSE_BUTTONS,
    keys: layout.onUnknownKeys.size,
    kinds: bindables.filter(({ kind }) => kind === 'unknown').length,
  };
}
