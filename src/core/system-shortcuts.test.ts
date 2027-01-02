import { expect, it } from 'vitest';
import { KEYS, type KeyId } from './keys.ts';
import { LAYERS, withModifiers, type Layer } from './layers.ts';
import { SYSTEM_SHORTCUTS, systemNote, systemOf } from './system-shortcuts.ts';

it('names only combinations that exist, each spelled as the page looks it up', () => {
  const all = new Set(LAYERS.flatMap((layer) => KEYS.map((key) => withModifiers(layer, key))));
  const listed = Object.values(SYSTEM_SHORTCUTS).flatMap((shortcuts) => Object.keys(shortcuts));
  expect(listed.filter((combination) => !all.has(combination))).toEqual([]);
});

it.each<[Layer, KeyId, macOS: string | undefined, Windows: string | undefined]>([
  [2, 'ArrowUp', 'opens Mission Control', undefined],
  [2, 'M1', 'refused by the game', undefined],
  [2, 'Tab', "doesn't work in the game", undefined],
  [2, 'Space', 'switches the input source if you use several', 'switches Chinese input'],
  [4, 'F4', undefined, 'closes the window'],
  [13, 'KeyQ', 'logs out at once', undefined],
  [0, 'MetaLeft', undefined, 'opens the Start menu'],
  [1, 'Numpad7', undefined, 'acts as Home if Num Lock is on'],
  // Not named by any source
  [0, 'ArrowUp', undefined, undefined],
  [3, 'ArrowUp', undefined, undefined],
  [2, 'M2', undefined, undefined],
  [1, 'Numpad5', undefined, undefined],
  [1, 'ShiftLeft', undefined, undefined],
])('on layer %i, %s is used by macOS: %s, by Windows: %s', (layer, key, macOS, Windows) => {
  expect(systemNote('macOS', layer, key)).toBe(macOS && `macOS: ${macOS}`);
  expect(systemNote('Windows', layer, key)).toBe(Windows && `Windows: ${Windows}`);
});

it.each([
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', 'macOS'],
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Windows'],
  ['Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', 'Windows'],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15', 'Windows'],
  ['Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36', 'Windows'],
  ['', 'Windows'],
])('takes "%s" for %s', (userAgent, system) => {
  expect(systemOf(userAgent)).toBe(system);
});
