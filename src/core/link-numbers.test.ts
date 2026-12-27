import { expect, it } from 'vitest';
import description from '../../docs/link-format.md?raw';
import fixed from './fixtures/link-numbers.json';
import { KEYS } from './keys.ts';
import { MODIFIERS, toggleModifier } from './layers.ts';
import { CLASS_IDS, KEY_ORDER, KIND_NUMBERS } from './link-numbers.ts';

// If one of these fails, links that people have shared could open wrongly (N1). If a number changed,
// correct the code. If one was added, add it at the end of the fixture too, and to the tables in
// docs/link-format.md.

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

it('has the same keys in docs/link-format.md', () => {
  const section = description.slice(
    description.indexOf('### Keys'),
    description.indexOf('### Kinds'),
  );
  const rows = [...section.matchAll(/^\| (\d+) \| ([A-Z]\w+(?:(?:,| to) .+)?) \|$/gm)];
  const keys = rows.flatMap(([, from, names = '']) => {
    // "F1 to F12" stands for all twelve.
    const row = names.split(', ').flatMap((name) => {
      const [, letters, first, last] = /^(\D+)(\d+) to \D+(\d+)$/.exec(name) ?? [];
      if (!letters) return [name];
      const numbers = Array.from({ length: Number(last) + 1 }, (_, i) => i);
      return numbers.slice(Number(first)).map((number) => letters + number);
    });
    return row.map((name, i) => [Number(from) + i, name]);
  });
  expect(keys).toEqual([...KEY_ORDER.entries()]);
});

it('has the same kinds, classes and modifiers in docs/link-format.md', () => {
  for (const [kind, number] of Object.entries(KIND_NUMBERS)) {
    expect(description).toContain(`| ${number} | \`${kind}\` |`);
  }
  const classes = Object.entries(CLASS_IDS).map((entry) => entry.join(' '));
  expect(description.toLowerCase()).toContain(`: ${classes.join(', ')}.`);
  const [, modifiers] = /^\*\*Layer\*\* is the sum .*?: (.+?)\./m.exec(description) ?? [];
  const numbers = Object.entries(fixed.modifiers).map((entry) => entry.join(' '));
  expect(modifiers?.toLowerCase()).toBe(numbers.join(', '));
});
