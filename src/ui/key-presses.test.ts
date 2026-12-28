import { expect, test } from 'vitest';
import { isUndo } from './key-presses.ts';

const CTRL = { ctrlKey: true };
const META = { metaKey: true };

test.each<[key: string, code: string, held: Partial<KeyboardEvent>, expected: boolean]>([
  ['z', 'KeyZ', CTRL, true],
  ['z', 'KeyZ', META, true],
  ['Z', 'KeyZ', CTRL, true], // Caps Lock
  ['z', 'KeyY', CTRL, true], // German
  ['я', 'KeyZ', CTRL, true], // Russian
  ['я', 'KeyZ', META, true],
  ['ζ', 'KeyZ', CTRL, true], // Greek
  ['ז', 'KeyZ', CTRL, true], // Hebrew
  ['y', 'KeyZ', CTRL, false], // German
  ['w', 'KeyZ', CTRL, false], // French
  [';', 'KeyZ', CTRL, false], // Dvorak
  ['à', 'KeyZ', CTRL, false], // Bépo
  ['Dead', 'KeyZ', CTRL, false],
  ['н', 'KeyY', CTRL, false], // Russian
  ...['z', 'я'].flatMap((key): [string, string, Partial<KeyboardEvent>, boolean][] => [
    [key, 'KeyZ', {}, false],
    [key, 'KeyZ', { ...CTRL, ...META }, false],
    [key, 'KeyZ', { ...CTRL, shiftKey: true }, false],
    [key, 'KeyZ', { ...META, altKey: true }, false],
  ]),
])('"%s" on %s with %o: undo is %s', (key, code, held, expected) => {
  const none = { ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
  expect(isUndo({ ...none, key, code, ...held } as KeyboardEvent)).toBe(expected);
});
