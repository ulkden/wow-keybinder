import { expect, it } from 'vitest';
import { KEYS, type KeyId } from './keys.ts';
import { LAYERS, withModifiers, type Layer } from './layers.ts';
import { SYSTEM_SHORTCUTS, systemNote } from './system-shortcuts.ts';

it('names only combinations that exist, each spelled as the page looks it up', () => {
  const all = new Set(LAYERS.flatMap((layer) => KEYS.map((key) => withModifiers(layer, key))));
  const listed = Object.values(SYSTEM_SHORTCUTS).flatMap((shortcuts) => Object.keys(shortcuts));
  expect(listed.filter((combination) => !all.has(combination))).toEqual([]);
});

it.each<[Layer, KeyId, string | undefined]>([
  [2, 'ArrowUp', 'macOS: opens Mission Control'],
  [2, 'M1', 'macOS: refused by the game'],
  [2, 'Tab', "macOS: doesn't work in the game"],
  [
    2,
    'Space',
    'macOS: switches the input source if you use several, Windows: switches Chinese input',
  ],
  [4, 'F4', 'Windows: closes the window'],
  [13, 'KeyQ', 'macOS: logs out at once'],
  [0, 'MetaLeft', 'Windows: opens the Start menu'],
  [1, 'Numpad7', 'Windows: acts as Home if Num Lock is on'],
  // Not named by any source
  [0, 'ArrowUp', undefined],
  [3, 'ArrowUp', undefined],
  [2, 'M2', undefined],
  [1, 'Numpad5', undefined],
  [1, 'ShiftLeft', undefined],
])('on layer %i, %s has the note %s', (layer, key, note) => {
  expect(systemNote(layer, key)).toBe(note);
});
