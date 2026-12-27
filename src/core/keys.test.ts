import { expect, it } from 'vitest';
import { KEYBOARD_KEYS, KEYS, MOUSE_BUTTONS } from './keys.ts';
import {
  hasModifier,
  LAYERS,
  MODIFIERS,
  toggleModifier,
  withModifiers,
  type Layer,
} from './layers.ts';

it('has 104 keyboard keys, 20 mouse buttons and the wheel, without repeats', () => {
  expect(new Set(KEYBOARD_KEYS).size).toBe(104);
  expect(KEYBOARD_KEYS).toHaveLength(104);
  expect(MOUSE_BUTTONS).toEqual(Array.from({ length: 20 }, (_, i) => `M${i + 1}`));
  expect(new Set(KEYS).size).toBe(126);
  expect(KEYS).toHaveLength(126);
});

it('has a different layer for every set of the four modifiers', () => {
  expect(MODIFIERS).toHaveLength(4);
  const heldOn = (layer: Layer) => MODIFIERS.filter((modifier) => hasModifier(layer, modifier));
  expect(heldOn(0)).toEqual([]);
  expect(new Set(LAYERS.map((layer) => heldOn(layer).join())).size).toBe(16);
});

it('toggles one modifier, and twice returns to the start', () => {
  for (const layer of LAYERS) {
    for (const modifier of MODIFIERS) {
      const toggled = toggleModifier(layer, modifier);
      expect(LAYERS).toContain(toggled);
      for (const other of MODIFIERS) {
        const changed = hasModifier(toggled, other) !== hasModifier(layer, other);
        expect(changed).toBe(other === modifier);
      }
      expect(toggleModifier(toggled, modifier)).toBe(layer);
    }
  }
});

it('puts the modifiers in front of a key, always in the same order', () => {
  expect(withModifiers(0, 'Q')).toBe('Q');
  expect(withModifiers(1, 'Q')).toBe('Shift+Q');
  expect(withModifiers(6, 'Page Up')).toBe('Ctrl+Alt+Page Up');
  expect(withModifiers(15, 'M1')).toBe('Shift+Ctrl+Alt+Command+M1');
  expect(new Set(LAYERS.map((layer) => withModifiers(layer, 'Q'))).size).toBe(16);
});
