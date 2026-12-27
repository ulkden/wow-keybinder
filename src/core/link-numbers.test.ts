import { expect, it } from 'vitest';
import fixed from './fixtures/link-numbers.json';
import { KEYS } from './keys.ts';
import { MODIFIERS, toggleModifier } from './layers.ts';
import { CLASS_IDS, KEY_ORDER, KIND_NUMBERS } from './link-numbers.ts';

// If one of these fails, links that people have shared could open wrongly (N1). If a number changed,
// correct the code. If one was added, add it at the end of the fixture too.

it('gives every key its fixed number', () => {
  expect(KEY_ORDER).toEqual(fixed.keys.flatMap((row) => row.split(' ')));
});

it('has a number for each key, and only one', () => {
  expect([...KEY_ORDER].sort()).toEqual([...KEYS].sort());
});

it('gives every kind, class and modifier its fixed number', () => {
  expect(KIND_NUMBERS).toEqual(fixed.kinds);
  expect(CLASS_IDS).toEqual(fixed.classes);
  const modifiers = MODIFIERS.map((modifier) => [modifier, toggleModifier(0, modifier)]);
  expect(Object.fromEntries(modifiers)).toEqual(fixed.modifiers);
});
