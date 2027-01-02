import { expect, it } from 'vitest';
import { ANSI_104, type KeyboardKey, type KeyBox, mouseRow, neighbour } from './geometry.ts';
import { KEYBOARD_KEYS } from './keys.ts';

const { keys } = ANSI_104;
const right = (box: KeyBox) => box.x + box.width;
const bottom = (box: KeyBox) => box.y + box.height;

function find(key: KeyboardKey): KeyBox {
  const box = keys.find((candidate) => candidate.key === key);
  if (!box) throw new Error(`${key} is missing`);
  return box;
}

it('has every keyboard key exactly once', () => {
  expect(keys.map((box) => box.key).sort()).toEqual([...KEYBOARD_KEYS].sort());
});

it('has no overlapping keys', () => {
  const overlaps = keys.flatMap((a, i) =>
    keys
      .slice(i + 1)
      .filter((b) => a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a))
      .map((b) => `${a.key} and ${b.key}`),
  );
  expect(overlaps).toEqual([]);
});

it('is exactly as big as its keys reach', () => {
  expect(Math.min(...keys.map((box) => box.x))).toBe(0);
  expect(Math.min(...keys.map((box) => box.y))).toBe(0);
  expect(Math.max(...keys.map(right))).toBe(ANSI_104.width);
  expect(Math.max(...keys.map(bottom))).toBe(ANSI_104.height);
  expect([ANSI_104.width, ANSI_104.height]).toEqual([22.5, 6.5]);
});

it.each([
  { block: 'main block', from: 0, to: 15, area: 75 },
  { block: 'numpad', from: 18.5, to: 22.5, area: 20 },
])('has no holes in the $block', ({ from, to, area }) => {
  // Without overlaps, keys that lie inside the block and add up to its area leave no hole.
  const inside = keys.filter((box) => box.y >= 1.5 && box.x < to && right(box) > from);
  expect(inside.filter((box) => box.x < from || right(box) > to || bottom(box) > 6.5)).toEqual([]);
  expect(inside.reduce((sum, box) => sum + box.width * box.height, 0)).toBe(area);
});

it('has gaps only between the groups of the function row, control pad and arrows', () => {
  // The keys that the check for holes leaves out, with touching keys joined: [y, from, to].
  const groups: [number, number, number][] = [];
  for (const box of keys.filter(({ x, y }) => y < 1.5 || (x >= 15 && x < 18.5))) {
    const last = groups.at(-1);
    if (last?.[0] === box.y && last[2] === box.x) last[2] = right(box);
    else groups.push([box.y, box.x, right(box)]);
  }
  expect(groups).toEqual([
    [0, 0, 1],
    [0, 2, 6],
    [0, 6.5, 10.5],
    [0, 11, 15],
    [0, 15.25, 18.25],
    [1.5, 15.25, 18.25],
    [2.5, 15.25, 18.25],
    [4.5, 16.25, 17.25],
    [5.5, 15.25, 18.25],
  ]);
});

it('is ordered by row, then from left to right', () => {
  expect(keys).toEqual([...keys].sort((a, b) => a.y - b.y || a.x - b.x));
});

it('has familiar keys where they belong', () => {
  const [w, a, s, d] = [find('KeyW'), find('KeyA'), find('KeyS'), find('KeyD')];
  expect(bottom(w)).toBe(s.y);
  expect(w.x < right(s) && s.x < right(w)).toBe(true);
  expect([a.y, d.y]).toEqual([s.y, s.y]);
  expect([right(a), right(s)]).toEqual([s.x, d.x]);

  const [up, down] = [find('ArrowUp'), find('ArrowDown')];
  expect([up.x, bottom(up)]).toEqual([down.x, down.y]);

  const digits = keys.filter((box) => box.key.startsWith('Digit')).map((box) => box.key.slice(5));
  expect(digits.join('')).toBe('1234567890');
});

it.each([
  ['KeyS', 'KeyA', 'KeyD', 'KeyW', 'KeyX'],
  ['Escape', undefined, 'F1', undefined, 'Backquote'],
  ['Digit1', 'Backquote', 'Digit2', 'Escape', 'KeyQ'],
  ['Enter', 'Quote', 'Numpad4', 'Backslash', 'ShiftRight'],
  ['Space', 'AltLeft', 'AltRight', 'KeyB', undefined],
  ['Delete', 'Backslash', 'End', 'Insert', 'ArrowUp'],
  ['ArrowUp', 'ShiftRight', 'Numpad1', 'End', 'ArrowDown'],
  ['NumpadAdd', 'Numpad9', undefined, 'NumpadSubtract', 'NumpadEnter'],
  ['NumpadEnter', 'Numpad3', undefined, 'NumpadAdd', undefined],
] as const)('finds the keys next to %s', (key, ...expected) => {
  const directions = ['left', 'right', 'up', 'down'] as const;
  expect(directions.map((direction) => neighbour(ANSI_104, key, direction))).toEqual(expected);
});

it.each(['1QAZ', '2WSX', '3EDC', '4RFV', '5TGB', '6YHN', '7UJM'])(
  'follows the column %s down and up',
  (column) => {
    const path = [...column].map((char, i) => (i ? `Key${char}` : `Digit${char}`) as KeyboardKey);
    for (const [i, upper] of path.slice(0, -1).entries()) {
      const lower = path[i + 1]!;
      expect(neighbour(ANSI_104, upper, 'down')).toBe(lower);
      expect(neighbour(ANSI_104, lower, 'up')).toBe(upper);
    }
  },
);

it('reaches every key from every key', () => {
  for (const { key: start } of keys) {
    const reached = new Set([start]);
    for (const key of reached) {
      for (const direction of ['left', 'right', 'up', 'down'] as const) {
        const next = neighbour(ANSI_104, key, direction);
        if (next) reached.add(next);
      }
    }
    expect(reached.size, start).toBe(104);
  }
});

it('puts the mouse buttons in a row, then the wheel', () => {
  const places = (count: number) => mouseRow(count).keys.map(({ key, x }) => `${key} ${x}`);
  expect(places(1)).toEqual(['M1 0', 'WheelUp 1.5', 'WheelDown 2.5']);
  expect(places(2)).toEqual(['M1 0', 'M2 1', 'WheelUp 2.5', 'WheelDown 3.5']);
  expect(places(3)).toEqual(['M1 0', 'M2 1', 'M3 2', 'WheelUp 4.5', 'WheelDown 5.5']);
  expect(places(20).slice(2, 4)).toEqual(['M3 2', 'M4 4']);
  expect(places(20).slice(18)).toEqual(['M19 19', 'M20 20', 'WheelUp 21.5', 'WheelDown 22.5']);
  expect([2, 3, 19, 20].map((count) => mouseRow(count).width)).toEqual([4.5, 6.5, 22.5, 23.5]);
  expect(mouseRow(20).height).toBe(1);
  expect(mouseRow(20).keys.every(({ height }) => height === 1)).toBe(true);
  const wide = mouseRow(20).keys.filter(({ width }) => width !== 1);
  expect(wide.map(({ key, width }) => `${key} ${width}`)).toEqual(['M3 2']);
  expect(neighbour(mouseRow(5), 'M5', 'right')).toBe('WheelUp');
  expect(neighbour(mouseRow(5), 'M5', 'down')).toBeUndefined();
});
