// Keys are named by physical position with the standard KeyboardEvent.code values, so another
// keyboard layout doesn't change them (ADR 0004). https://www.w3.org/TR/uievents-code/
// The groups are kinds of key, not places on the board. Their order means nothing, because links
// have their own fixed numbers (link-numbers.ts). Only MOUSE_BUTTONS must stay in order:
// `isVisible` counts on M1 to M20.

const LETTERS = [
  ['KeyA', 'KeyB', 'KeyC', 'KeyD', 'KeyE', 'KeyF', 'KeyG', 'KeyH', 'KeyI'],
  ['KeyJ', 'KeyK', 'KeyL', 'KeyM', 'KeyN', 'KeyO', 'KeyP', 'KeyQ', 'KeyR'],
  ['KeyS', 'KeyT', 'KeyU', 'KeyV', 'KeyW', 'KeyX', 'KeyY', 'KeyZ'],
] as const;
const DIGITS = [
  ['Digit0', 'Digit1', 'Digit2', 'Digit3', 'Digit4'],
  ['Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'],
] as const;
const PUNCTUATION = [
  ['Backquote', 'Backslash', 'BracketLeft', 'BracketRight', 'Comma', 'Equal', 'Minus'],
  ['Period', 'Quote', 'Semicolon', 'Slash'],
] as const;
const FUNCTIONAL = [
  ['AltLeft', 'AltRight', 'Backspace', 'CapsLock', 'ContextMenu', 'ControlLeft', 'ControlRight'],
  ['Enter', 'MetaLeft', 'MetaRight', 'ShiftLeft', 'ShiftRight', 'Space', 'Tab'],
] as const;
const CONTROL_PAD = ['Delete', 'End', 'Home', 'Insert', 'PageDown', 'PageUp'] as const;
const ARROWS = ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'] as const;
const NUMPAD = [
  ['Numpad0', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7'],
  ['Numpad8', 'Numpad9', 'NumpadAdd', 'NumpadDecimal', 'NumpadDivide', 'NumpadEnter'],
  ['NumpadMultiply', 'NumpadSubtract', 'NumLock'],
] as const;
const SYSTEM = [
  ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  ['Escape', 'Pause', 'PrintScreen', 'ScrollLock'],
] as const;

/** The 104 keys of a US keyboard. */
export const KEYBOARD_KEYS = [
  ...LETTERS.flat(),
  ...DIGITS.flat(),
  ...PUNCTUATION.flat(),
  ...FUNCTIONAL.flat(),
  ...CONTROL_PAD,
  ...ARROWS,
  ...NUMPAD.flat(),
  ...SYSTEM.flat(),
] as const;

/** Numbered as in the game (left, right, middle, extra), unlike the browser's MouseEvent.button. */
export const MOUSE_BUTTONS = [
  ...(['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10'] as const),
  ...(['M11', 'M12', 'M13', 'M14', 'M15', 'M16', 'M17', 'M18', 'M19', 'M20'] as const),
] as const;

export const KEYS = [...KEYBOARD_KEYS, ...MOUSE_BUTTONS, 'WheelUp', 'WheelDown'] as const;
export type KeyId = (typeof KEYS)[number];

export const MIN_MOUSE_BUTTONS = 1;
export const DEFAULT_MOUSE_BUTTONS = 5;
/** Our limit, not the game's. It can be raised, but not lowered once links exist. */
export const MAX_MOUSE_BUTTONS = 20;
