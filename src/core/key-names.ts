// What each key and mouse button is called. The words are the game's own ("Page Up", "Num Pad 1").
import type { KeyId } from './keys.ts';
import type { System } from './system-shortcuts.ts';

export interface KeyName {
  /** For screen readers: all names differ, and words stand in for signs. */
  readonly name: string;
  /** What stands on the key. Its words are all in the name, for people who speak what they see. */
  readonly label: string;
}

/** Keys whose name follows from their id. */
type Regular = `${'Digit' | 'F' | 'M' | 'Numpad'}${number}` | `Key${string}`;

/** The name, and the label where it differs. */
const NAMES: Record<Exclude<KeyId, Regular> | 'M3', string | readonly [string, string]> = {
  Escape: 'Esc',
  PrintScreen: ['Print Screen', 'Print'],
  ScrollLock: 'Scroll Lock',
  Pause: 'Pause',

  Backquote: ['Grave', '`'],
  Minus: ['Minus', '-'],
  Equal: ['Equals', '='],
  Backspace: 'Backspace',
  Tab: 'Tab',
  BracketLeft: ['Left Bracket', '['],
  BracketRight: ['Right Bracket', ']'],
  Backslash: ['Backslash', '\\'],
  CapsLock: 'Caps Lock',
  Semicolon: ['Semicolon', ';'],
  Quote: ['Apostrophe', "'"],
  Enter: 'Enter',
  ShiftLeft: ['Left Shift', 'Shift'],
  ShiftRight: ['Right Shift', 'Shift'],
  Comma: ['Comma', ','],
  Period: ['Period', '.'],
  Slash: ['Slash', '/'],

  ControlLeft: ['Left Ctrl', 'Ctrl'],
  ControlRight: ['Right Ctrl', 'Ctrl'],
  MetaLeft: ['Left Win', 'Win'],
  MetaRight: ['Right Win', 'Win'],
  AltLeft: ['Left Alt', 'Alt'],
  AltRight: ['Right Alt', 'Alt'],
  Space: 'Spacebar',
  ContextMenu: 'Menu',

  Insert: 'Insert',
  Home: 'Home',
  PageUp: 'Page Up',
  Delete: 'Delete',
  End: 'End',
  PageDown: 'Page Down',
  ArrowUp: ['Up Arrow', '↑'],
  ArrowLeft: ['Left Arrow', '←'],
  ArrowDown: ['Down Arrow', '↓'],
  ArrowRight: ['Right Arrow', '→'],

  NumLock: 'Num Lock',
  NumpadDivide: ['Num Pad Divide', '/'],
  NumpadMultiply: ['Num Pad Multiply', '*'],
  NumpadSubtract: ['Num Pad Minus', '-'],
  NumpadAdd: ['Num Pad Plus', '+'],
  NumpadEnter: ['Num Pad Enter', 'Enter'],
  NumpadDecimal: ['Num Pad Period', '.'],

  M3: ['Middle Mouse M3', 'Middle Mouse (M3)'],
  // The sign first: an assigned key cuts its label off.
  WheelUp: ['Wheel Up', '↑ Wheel'],
  WheelDown: ['Wheel Down', '↓ Wheel'],
};

const ON_MAC: Partial<Record<KeyId, KeyName>> = {
  MetaLeft: { name: 'Left Cmd', label: 'Cmd' },
  MetaRight: { name: 'Right Cmd', label: 'Cmd' },
};

export function keyName(key: KeyId, system: System): KeyName {
  const onMac = system === 'macOS' && ON_MAC[key];
  if (onMac) return onMac;
  const names: Partial<Record<KeyId, string | readonly [string, string]>> = NAMES;
  const entry = names[key];
  if (typeof entry === 'string') return { name: entry, label: entry };
  if (entry) return { name: entry[0], label: entry[1] };
  const label = key.replace(/^(Key|Digit|Numpad)/, '');
  return { name: key.startsWith('Numpad') ? `Num Pad ${label}` : label, label };
}
