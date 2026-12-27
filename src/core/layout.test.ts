import { describe, expect, it } from 'vitest';
import { record, startHistory, undo } from './history.ts';
import { LAYERS } from './layers.ts';
import {
  assign,
  clear,
  EMPTY_LAYOUT,
  reset,
  setClass,
  setMouseButtons,
  slotOf,
  swap,
  type Bindable,
  type Slot,
} from './layout.ts';

const spell: Bindable = { kind: 'spell', id: 133 };
const macro: Bindable = { kind: 'macro', name: 'Burst' };
const q = slotOf(0, 'KeyQ');
const shiftQ = slotOf(1, 'KeyQ');
const m7 = slotOf(0, 'M7');
const layout = assign(assign(EMPTY_LAYOUT, q, spell), m7, macro);

it('assigns on one layer only', () => {
  const filled = LAYERS.reduce(
    (all, id) => assign(all, slotOf(id, 'KeyQ'), { kind: 'item', id }),
    EMPTY_LAYOUT,
  );
  const edited = assign(filled, shiftQ, spell);
  for (const id of LAYERS) {
    const expected = id === 1 ? spell : { kind: 'item', id };
    expect(edited.bindings.get(slotOf(id, 'KeyQ'))).toEqual(expected);
  }
});

it('keeps the same entry on several keys', () => {
  const twice = assign(layout, shiftQ, spell);
  expect([twice.bindings.get(q), twice.bindings.get(shiftQ)]).toEqual([spell, spell]);
});

describe('swap', () => {
  it('exchanges two filled slots', () => {
    expect(swap(layout, q, m7).bindings).toEqual(
      new Map<Slot, Bindable>([
        [q, macro],
        [m7, spell],
      ]),
    );
  });

  it.each([
    ['from', q, shiftQ],
    ['to', shiftQ, q],
  ])('moves an entry across layers %s the first slot', (_, a, b) => {
    expect(swap(layout, a, b).bindings).toEqual(
      new Map<Slot, Bindable>([
        [shiftQ, spell],
        [m7, macro],
      ]),
    );
  });
});

describe('an edit that changes nothing returns the same object', () => {
  const twice = assign(layout, shiftQ, { ...spell });
  const emptied = clear(assign(EMPTY_LAYOUT, q, spell), q);
  const emptyMage = setClass(EMPTY_LAYOUT, 8);
  it.each([
    ['assigning the same spell', layout, assign(layout, q, { ...spell })],
    ['assigning the same macro', layout, assign(layout, m7, { ...macro })],
    ['clearing an empty slot', layout, clear(layout, shiftQ)],
    ['swapping a slot with itself', layout, swap(layout, q, q)],
    ['swapping two empty slots', layout, swap(layout, shiftQ, slotOf(2, 'KeyQ'))],
    ['swapping equal contents', twice, swap(twice, q, shiftQ)],
    ['setting the same mouse count', layout, setMouseButtons(layout, 5)],
    ['resetting the empty layout', EMPTY_LAYOUT, reset(EMPTY_LAYOUT)],
    ['resetting a layout that was emptied', emptied, reset(emptied)],
    ['resetting an empty layout with a class', emptyMage, reset(emptyMage)],
    ['setting the same class', emptyMage, setClass(emptyMage, 8)],
  ])('%s', (_, before, after) => {
    expect(after).toBe(before);
  });
});

it('resets a layout where only the mouse count changed', () => {
  expect(reset(setMouseButtons(EMPTY_LAYOUT, 3))).toEqual(EMPTY_LAYOUT);
});

it('resets everything but the class', () => {
  const mage = setMouseButtons(setClass(layout, 8), 3);
  expect(reset(mage)).toEqual({ classId: 8, mouseButtons: 5, bindings: new Map() });
});

it('starts without a class', () => {
  expect(EMPTY_LAYOUT.classId).toBe(0);
});

it.each([0, 1, 6, 63])('setClass(%d) changes only the class', (classId) => {
  const mage = setClass(layout, 8);
  expect(setClass(mage, classId)).toEqual({ ...layout, classId });
});

it.each([-1, 64, 1.5, NaN, Infinity])('setClass(%d) changes nothing', (classId) => {
  expect(setClass(layout, classId)).toBe(layout);
});

it('tells kinds apart when their ids match', () => {
  const item: Bindable = { kind: 'item', id: 133 };
  expect(assign(layout, q, item).bindings.get(q)).toBe(item);
});

it.each([
  [-3, 1],
  [0, 1],
  [1, 1],
  [20, 20],
  [21, 20],
])('setMouseButtons(%d) gives %d', (count, expected) => {
  expect(setMouseButtons(layout, count).mouseButtons).toBe(expected);
});

it.each([NaN, Infinity, -Infinity, 2.5])('setMouseButtons(%d) changes nothing', (count) => {
  expect(setMouseButtons(layout, count)).toBe(layout);
});

describe('undo', () => {
  it('restores a reset completely, hidden assignments and mouse count included', () => {
    const before = setMouseButtons(layout, 3);
    const after = record(startHistory(before), reset(before));
    expect(after.present).toEqual({ classId: 0, mouseButtons: 5, bindings: new Map() });
    expect(undo(after).present).toBe(before);
    expect(before.mouseButtons).toBe(3);
    expect(before.bindings.get(m7)).toBe(macro);
  });

  it('brings back the earlier class with every assignment', () => {
    const mage = setClass(layout, 8);
    const after = record(startHistory(mage), setClass(mage, 5));
    expect(after.present.classId).toBe(5);
    expect(undo(after).present).toBe(mage);
    expect(mage).toEqual({ ...layout, classId: 8 });
  });

  it('does nothing without a past', () => {
    const history = startHistory(layout);
    expect(undo(history)).toBe(history);
  });

  it('gets no step from an edit that changed nothing', () => {
    const history = startHistory(layout);
    expect(record(history, clear(layout, shiftQ))).toBe(history);
  });
});
