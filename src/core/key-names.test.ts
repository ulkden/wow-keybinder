import { expect, it } from 'vitest';
import { keyName } from './key-names.ts';
import { KEYS } from './keys.ts';

const names = KEYS.map((key) => keyName(key, 'Windows'));

it.each([
  ['KeyQ', 'Q', 'Q'],
  ['Digit1', '1', '1'],
  ['F12', 'F12', 'F12'],
  ['Numpad1', 'Num Pad 1', '1'],
  ['Escape', 'Esc', 'Esc'],
  ['PrintScreen', 'Print Screen', 'Print'],
  ['Quote', 'Apostrophe', "'"],
  ['ShiftLeft', 'Left Shift', 'Shift'],
  ['Space', 'Spacebar', 'Spacebar'],
  ['ArrowUp', 'Up Arrow', '↑'],
  ['NumpadEnter', 'Num Pad Enter', 'Enter'],
  ['M2', 'M2', 'M2'],
  ['M3', 'Middle Mouse M3', 'Middle Mouse (M3)'],
  ['M12', 'M12', 'M12'],
  ['WheelUp', 'Wheel Up', '↑ Wheel'],
  ['WheelDown', 'Wheel Down', '↓ Wheel'],
] as const)('calls %s "%s", with "%s" on the key', (key, name, label) => {
  expect(keyName(key, 'Windows')).toEqual({ name, label });
});

it('calls only the two Win keys something else on a Mac', () => {
  const onMac = KEYS.map((key) => keyName(key, 'macOS'));
  expect(onMac.filter(({ name }, i) => name !== names[i]!.name)).toEqual([
    { name: 'Left Cmd', label: 'Cmd' },
    { name: 'Right Cmd', label: 'Cmd' },
  ]);
  expect(new Set(onMac.map(({ name }) => name)).size).toBe(126);
});

it('gives every key a name of its own', () => {
  expect(new Set(names.map(({ name }) => name)).size).toBe(126);
});

it('has every word of the label in the name, and no sign in the name', () => {
  for (const { name, label } of names) {
    expect(name).toMatch(/^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/);
    expect(name.split(' ')).toEqual(expect.arrayContaining(label.match(/\w+/g) ?? []));
  }
});
