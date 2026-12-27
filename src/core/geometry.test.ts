import { expect, it } from 'vitest';
import { ANSI_104, type KeyboardKey, type KeyBox } from './geometry.ts';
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
