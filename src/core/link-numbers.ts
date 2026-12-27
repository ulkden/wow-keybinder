import type { KeyId } from './keys.ts';
import type { Bindable } from './layout.ts';

// The numbers that links hold (ADR 0004). One is never changed or used again, or old links would
// open wrongly (N1). New ones go at the end: here, in fixtures/link-numbers.json and in the tables of
// docs/link-format.md, which describes the whole format. The numbers of the modifiers are in
// layers.ts.

/** World of Warcraft: Forever, the only game so far. */
export const FOREVER = 1;

/** The largest id that fits in a link. */
export const MAX_ID = 2 ** 31 - 1;

const KEY_ROWS: readonly (readonly KeyId[])[] = [
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'],
  ['Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace'],
  ['Tab', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'],
  ['BracketLeft', 'BracketRight', 'Backslash'],
  ['CapsLock', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'],
  ['Semicolon', 'Quote', 'Enter'],
  ['ShiftLeft', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'],
  ['Comma', 'Period', 'Slash', 'ShiftRight'],
  ['ControlLeft', 'MetaLeft', 'AltLeft', 'Space'],
  ['AltRight', 'MetaRight', 'ContextMenu', 'ControlRight'],
  ['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  ['PrintScreen', 'ScrollLock', 'Pause'],
  ['Insert', 'Home', 'PageUp', 'Delete', 'End', 'PageDown'],
  ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'],
  ['NumLock', 'NumpadDivide', 'NumpadMultiply', 'NumpadSubtract', 'NumpadAdd'],
  ['NumpadEnter', 'NumpadDecimal', 'Numpad0', 'Numpad1', 'Numpad2', 'Numpad3'],
  ['Numpad4', 'Numpad5', 'Numpad6', 'Numpad7', 'Numpad8', 'Numpad9'],
  ['WheelUp', 'WheelDown'],
  ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10'],
  ['M11', 'M12', 'M13', 'M14', 'M15', 'M16', 'M17', 'M18', 'M19', 'M20'],
];

/** A key's number is its place in this list. */
export const KEY_ORDER: readonly KeyId[] = KEY_ROWS.flat();

/** An `unknown` bindable has its own number: 5 to 7. */
export const KIND_NUMBERS: Readonly<Record<Exclude<Bindable['kind'], 'unknown'>, number>> = {
  spell: 0,
  item: 1,
  function: 2,
  marker: 3,
  macro: 4,
};

/** The game's own numbers. 6, 10, 12 and 13 are classes that Forever doesn't have. */
export const CLASS_IDS = {
  warrior: 1,
  paladin: 2,
  hunter: 3,
  rogue: 4,
  priest: 5,
  shaman: 7,
  mage: 8,
  warlock: 9,
  druid: 11,
} as const;
