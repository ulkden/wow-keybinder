import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { record, startHistory, undo } from './history.ts';
import { KEYS, MOUSE_BUTTONS } from './keys.ts';
import { LAYERS } from './layers.ts';
import {
  assign,
  clear,
  countHidden,
  EMPTY_LAYOUT,
  isVisible,
  plainOf,
  reset,
  setClass,
  setMouseButtons,
  slotOf,
  stepMouseButtons,
  swap,
  unknownParts,
  usesCommand,
  type Bindable,
  type Layout,
  type Slot,
} from './layout.ts';

const spell: Bindable = { kind: 'spell', id: 133 };
const macro: Bindable = { kind: 'macro', name: 'Burst' };
const q = slotOf(0, 'KeyQ');
const shiftQ = slotOf(1, 'KeyQ');
const m7 = slotOf(0, 'M7');
const layout = assign(assign(EMPTY_LAYOUT, q, spell), m7, macro);

const unknown: Bindable = { kind: 'unknown', kindNumber: 7, bytes: [0, 255] };
const onUnknownKeys = new Map<number, Bindable>([
  [126, spell],
  [4095, unknown],
]);
/** What a newer link can hold: another game, more buttons, unknown keys and an unknown kind. */
const newer: Layout = {
  game: 2,
  classId: 8,
  mouseButtons: 25,
  bindings: new Map<Slot, Bindable>([
    [q, spell],
    [shiftQ, unknown],
  ]),
  onUnknownKeys,
};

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
  const otherGame = { ...emptyMage, game: 2 };
  it.each([
    ['assigning the same spell', layout, assign(layout, q, { ...spell })],
    ['assigning the same macro', layout, assign(layout, m7, { ...macro })],
    [
      'assigning the same unknown kind',
      newer,
      assign(newer, shiftQ, { kind: 'unknown', kindNumber: 7, bytes: [0, 255] }),
    ],
    ['clearing an empty slot', layout, clear(layout, shiftQ)],
    ['swapping a slot with itself', layout, swap(layout, q, q)],
    ['swapping two empty slots', layout, swap(layout, shiftQ, slotOf(2, 'KeyQ'))],
    ['swapping equal contents', twice, swap(twice, q, shiftQ)],
    ['setting the same mouse count', layout, setMouseButtons(layout, 5)],
    ['resetting the empty layout', EMPTY_LAYOUT, reset(EMPTY_LAYOUT)],
    ['resetting a layout that was emptied', emptied, reset(emptied)],
    ['resetting an empty layout with a class', emptyMage, reset(emptyMage)],
    ['resetting an empty layout of another game', otherGame, reset(otherGame)],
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
  expect(reset(mage)).toEqual({
    game: 1,
    classId: 8,
    mouseButtons: 5,
    bindings: new Map(),
    onUnknownKeys: new Map(),
  });
});

it('starts without a class, in the game that we know', () => {
  expect(EMPTY_LAYOUT.classId).toBe(0);
  expect(EMPTY_LAYOUT.game).toBe(1);
  expect(EMPTY_LAYOUT.onUnknownKeys.size).toBe(0);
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

it.each([
  [5, 1, 6],
  [5, -1, 4],
  [1, -1, 1],
  [20, 1, 20],
  [21, 1, 21],
  [21, -1, 19],
  [63, 1, 63],
] as const)('%d mouse buttons and a step of %d give %d', (mouseButtons, step, expected) => {
  const before = { ...layout, mouseButtons };
  const after = stepMouseButtons(before, step);
  expect(after).toEqual({ ...before, mouseButtons: expected });
  if (expected === mouseButtons) expect(after).toBe(before);
});

describe('an assignment of an unknown kind', () => {
  it('can be assigned, replaced, cleared, swapped and undone', () => {
    const assigned = assign(layout, shiftQ, unknown);
    expect(assigned.bindings.get(shiftQ)).toBe(unknown);
    expect(assign(assigned, shiftQ, macro).bindings.get(shiftQ)).toBe(macro);
    expect(clear(assigned, shiftQ)).toEqual(layout);
    const swapped = swap(assigned, q, shiftQ);
    expect([swapped.bindings.get(q), swapped.bindings.get(shiftQ)]).toEqual([unknown, spell]);
    const history = record(startHistory(assigned), clear(assigned, shiftQ));
    expect(undo(history).present).toBe(assigned);
  });

  it.each<[string, Bindable]>([
    ['another kind number', { kind: 'unknown', kindNumber: 6, bytes: [0, 255] }],
    ['another byte', { kind: 'unknown', kindNumber: 7, bytes: [0, 254] }],
    ['a byte less', { kind: 'unknown', kindNumber: 7, bytes: [0] }],
    ['a byte more', { kind: 'unknown', kindNumber: 7, bytes: [0, 255, 0] }],
    ['a known kind', spell],
  ])('differs from one with %s', (_, other) => {
    expect(assign(newer, shiftQ, other).bindings.get(shiftQ)).toBe(other);
    expect(assign(assign(newer, shiftQ, other), shiftQ, unknown).bindings.get(shiftQ)).toBe(
      unknown,
    );
  });
});

describe('a layout from a newer link', () => {
  it('keeps the game and the unknown keys through every edit but reset', () => {
    const edited = [
      assign(newer, m7, macro),
      clear(newer, q),
      swap(newer, q, shiftQ),
      setMouseButtons(newer, 3),
      setClass(newer, 5),
    ];
    for (const after of edited) {
      expect(after).not.toBe(newer);
      expect(after.game).toBe(2);
      expect(after.onUnknownKeys).toBe(onUnknownKeys);
    }
  });

  it('loses the unknown keys in a reset, but not the game and the class', () => {
    const history = record(startHistory(newer), reset(newer));
    expect(history.present).toEqual({ ...EMPTY_LAYOUT, game: 2, classId: 8 });
    expect(undo(history).present).toBe(newer);
    expect(newer.onUnknownKeys.size).toBe(2);
  });

  it('is reset even if only an unknown key is assigned', () => {
    expect(reset({ ...EMPTY_LAYOUT, onUnknownKeys })).toEqual(EMPTY_LAYOUT);
  });

  it('shows all 20 mouse buttons, and counts from there once the user sets a number', () => {
    expect(MOUSE_BUTTONS.every((key) => isVisible(newer, key))).toBe(true);
    expect(setMouseButtons(newer, 19).mouseButtons).toBe(19);
  });
});

it('finds what the plain key does only where the layer has nothing of its own', () => {
  const { bindings } = assign(layout, shiftQ, macro);
  expect(plainOf(bindings, 0, 'KeyQ')).toBeUndefined();
  expect(plainOf(bindings, 1, 'KeyQ')).toBeUndefined();
  expect(plainOf(bindings, 2, 'KeyQ')).toBe(spell);
  expect(plainOf(bindings, 2, 'KeyW')).toBeUndefined();
  const onlyShift = assign(EMPTY_LAYOUT, shiftQ, macro).bindings;
  expect(plainOf(onlyShift, 3, 'KeyQ')).toBeUndefined(); // Shift+Ctrl
});

describe('countHidden', () => {
  const everyLayer = LAYERS.reduce((all, on) => assign(all, slotOf(on, 'M6'), spell), layout);
  it.each<[string, Layout, number]>([
    ['nothing hidden', setMouseButtons(layout, 7), 0],
    ['one on the first hidden button', setMouseButtons(layout, 6), 1],
    ['every layer', everyLayer, 17],
    ['more buttons than the page shows', { ...everyLayer, mouseButtons: 25 }, 0],
    ['unknown keys', { ...layout, onUnknownKeys }, 1],
  ])('is right for %s', (_, given, expected) => {
    expect(countHidden(given)).toBe(expected);
  });

  it('makes up all assignments, with those on visible keys', async () => {
    const places = fc.array(fc.tuple(fc.constantFrom(...LAYERS), fc.constantFrom(...KEYS)), {
      maxLength: 200,
      size: 'max',
    });
    await fc.assert(
      fc.property(places, fc.integer({ min: 1, max: 63 }), (filled, mouseButtons) => {
        const keyOf = new Map(filled.map(([on, key]) => [slotOf(on, key), key]));
        const bindings = new Map([...keyOf.keys()].map((slot) => [slot, spell]));
        const visible = [...keyOf.values()].filter((key) => isVisible({ mouseButtons }, key));
        expect(countHidden({ mouseButtons, bindings }) + visible.length).toBe(bindings.size);
      }),
    );
  });
});

it('finds an assignment with Command on any of its eight layers, and on a hidden button', () => {
  const used = LAYERS.filter((on) => usesCommand(new Map([[slotOf(on, 'M20'), spell]])));
  expect(used).toEqual([8, 9, 10, 11, 12, 13, 14, 15]);
  expect(usesCommand(new Map())).toBe(false);
});

describe('unknownParts', () => {
  const none = { game: false, mouseButtons: false, keys: 0, kinds: 0 };
  it.each<[string, Layout, ReturnType<typeof unknownParts>]>([
    ['the empty layout', EMPTY_LAYOUT, none],
    ['a layout that the page knows', setClass(setMouseButtons(layout, 20), 8), none],
    ['another game', { ...layout, game: 2 }, { ...none, game: true }],
    ['21 mouse buttons', { ...layout, mouseButtons: 21 }, { ...none, mouseButtons: true }],
    ['unknown keys, one with an unknown kind', { ...layout, onUnknownKeys }, { ...none, keys: 2 }],
    ['an unknown kind', assign(layout, q, unknown), { ...none, kinds: 1 }],
    ['all at once', newer, { game: true, mouseButtons: true, keys: 2, kinds: 1 }],
  ])('is right for %s', (_, given, expected) => {
    expect(unknownParts(given)).toEqual(expected);
  });
});

describe('undo', () => {
  it('restores a reset completely, hidden assignments and mouse count included', () => {
    const before = setMouseButtons(layout, 3);
    const after = record(startHistory(before), reset(before));
    expect(after.present).toEqual({
      game: 1,
      classId: 0,
      mouseButtons: 5,
      bindings: new Map(),
      onUnknownKeys: new Map(),
    });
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
