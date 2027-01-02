// Where each keyboard key and mouse button sits and how big it is, apart from which exist (keys.ts).
// Links hold no positions, so a geometry can change or be added without breaking one.
import { MOUSE_BUTTONS, type KEYBOARD_KEYS, type KeyId } from './keys.ts';

export type KeyboardKey = (typeof KEYBOARD_KEYS)[number];
export type MouseKey = Exclude<KeyId, KeyboardKey>;

/** In key units: 1 is the width of a letter key. `x` grows to the right and `y` downwards. */
export interface KeyBox<K extends KeyId = KeyboardKey> {
  readonly key: K;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Geometry<K extends KeyId = KeyboardKey> {
  readonly width: number;
  readonly height: number;
  /** Row by row from the top, and left to right within a row. An import may lack or repeat keys. */
  readonly keys: readonly KeyBox<K>[];
}

/** A key of 1 × 1, or its name, width and height. */
type KeySpec = KeyboardKey | readonly [key: KeyboardKey, width: number, height?: number];
/** Where the first key starts, then keys that touch each other. */
type Run = readonly [x: number, ...keys: KeySpec[]];

function row(y: number, ...runs: Run[]): KeyBox[] {
  return runs.flatMap(([start, ...specs]) => {
    let x = start;
    return specs.map((spec) => {
      const [key, width, height = 1] = typeof spec === 'string' ? ([spec, 1] as const) : spec;
      const box = { key, x, y, width, height };
      x += width;
      return box;
    });
  });
}

/** The full US keyboard: the "ANSI 104" preset of keyboard-layout-editor. */
export const ANSI_104: Geometry = {
  width: 22.5,
  height: 6.5,
  keys: [
    ...row(
      0,
      [0, 'Escape'],
      [2, 'F1', 'F2', 'F3', 'F4'],
      [6.5, 'F5', 'F6', 'F7', 'F8'],
      [11, 'F9', 'F10', 'F11', 'F12'],
      [15.25, 'PrintScreen', 'ScrollLock', 'Pause'],
    ),
    ...row(
      1.5,
      [0, 'Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'],
      [7, 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', ['Backspace', 2]],
      [15.25, 'Insert', 'Home', 'PageUp'],
      [18.5, 'NumLock', 'NumpadDivide', 'NumpadMultiply', 'NumpadSubtract'],
    ),
    ...row(
      2.5,
      [0, ['Tab', 1.5], 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY'],
      [7.5, 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', ['Backslash', 1.5]],
      [15.25, 'Delete', 'End', 'PageDown'],
      [18.5, 'Numpad7', 'Numpad8', 'Numpad9', ['NumpadAdd', 1, 2]],
    ),
    ...row(
      3.5,
      [0, ['CapsLock', 1.75], 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH'],
      [7.75, 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', ['Enter', 2.25]],
      [18.5, 'Numpad4', 'Numpad5', 'Numpad6'],
    ),
    ...row(
      4.5,
      [0, ['ShiftLeft', 2.25], 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB'],
      [7.25, 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', ['ShiftRight', 2.75]],
      [16.25, 'ArrowUp'],
      [18.5, 'Numpad1', 'Numpad2', 'Numpad3', ['NumpadEnter', 1, 2]],
    ),
    ...row(
      5.5,
      [0, ['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25]],
      [10, ['AltRight', 1.25], ['MetaRight', 1.25], ['ContextMenu', 1.25], ['ControlRight', 1.25]],
      [15.25, 'ArrowLeft', 'ArrowDown', 'ArrowRight'],
      [18.5, ['Numpad0', 2], 'NumpadDecimal'],
    ),
  ],
};

/** M1 to M`count`, then the wheel. Up to 19 buttons it isn't wider than the keyboard. */
export function mouseRow(count: number): Geometry<MouseKey> {
  const buttons = MOUSE_BUTTONS.slice(0, count);
  const box = (key: MouseKey, x: number, width = 1) => ({ key, x, y: 0, width, height: 1 });
  /** M3 is two units wide, for its label. */
  const after = (buttonsBefore: number) => buttonsBefore + (buttonsBefore > 2 ? 1 : 0);
  const wheel = after(buttons.length) + 0.5;
  return {
    width: wheel + 2,
    height: 1,
    keys: [
      ...buttons.map((key, i) => box(key, after(i), key === 'M3' ? 2 : 1)),
      box('WheelUp', wheel),
      box('WheelDown', wheel + 1),
    ],
  };
}

export type Direction = 'left' | 'right' | 'up' | 'down';

/** The nearest key in a direction, or undefined at the edge. */
export function neighbour<K extends KeyId>(
  { keys }: Geometry<K>,
  from: K,
  direction: Direction,
): K | undefined {
  const sideways = direction === 'left' || direction === 'right';
  const forwards = direction === 'right' || direction === 'down';
  /** `start` and `end` lie along the direction, `low` and `high` across it. */
  const span = ({ x, y, width, height }: KeyBox<K>) =>
    sideways
      ? { start: x, end: x + width, low: y, high: y + height }
      : { start: y, end: y + height, low: x, high: x + width };

  const origin = keys.find((box) => box.key === from);
  if (!origin) return undefined;
  const here = span(origin);
  const candidates = keys.flatMap((box) => {
    const there = span(box);
    const gap = forwards ? there.start - here.end : here.start - there.end;
    const shared = Math.min(here.high, there.high) - Math.max(here.low, there.low);
    // Up and down, a column that only touches counts too: otherwise nothing is above the 1.
    if (gap < 0 || shared < 0 || (sideways && shared === 0)) return [];
    const offset = there.low + there.high - here.low - here.high;
    // Of two equally near keys, the right one going down and the left one going up, so that both
    // ways follow the fingers' columns, such as 2, W, S, X. Sideways, the upper one.
    const tie = direction === 'down' ? -offset : offset;
    return [{ key: box.key, gap, distance: Math.abs(offset), tie }];
  });
  candidates.sort((a, b) => a.gap - b.gap || a.distance - b.distance || a.tie - b.tie);
  return candidates[0]?.key;
}
