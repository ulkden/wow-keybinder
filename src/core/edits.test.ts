import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { record, startHistory, undo } from './history.ts';
import { KEYS, MOUSE_BUTTONS, type KeyId } from './keys.ts';
import type { Layer } from './layers.ts';
import * as model from './layout.ts';
import type { Bindable, Layout, Slot } from './layout.ts';

type Edit =
  | { type: 'assign'; slot: Slot; bindable: Bindable }
  | { type: 'clear'; slot: Slot }
  | { type: 'swap'; a: Slot; b: Slot }
  | { type: 'setMouseButtons'; count: number }
  | { type: 'setClass'; classId: number }
  | { type: 'reset' };

// Few slots, so that random edits meet: over all 2,016 a broken swap would pass.
const layers: Layer[] = [0, 1, 15];
const keys: KeyId[] = ['KeyQ', 'M1', 'M7', 'WheelUp'];
const SLOTS = layers.flatMap((layer) => keys.map((key) => model.slotOf(layer, key)));

const slot = fc.constantFrom(...SLOTS);
const name = fc.oneof(fc.string({ unit: 'binary' }), fc.constantFrom('', '__proto__', '🔥'));
// Few values, so that equal ones meet.
const bytes = fc.array(fc.constantFrom(0, 255), { maxLength: 4 });
const bindable: fc.Arbitrary<Bindable> = fc.oneof(
  fc.record({ kind: fc.constantFrom('spell', 'item', 'function', 'marker'), id: fc.nat() }),
  fc.record({ kind: fc.constant('macro'), name }),
  fc.record({ kind: fc.constant('unknown'), kindNumber: fc.integer({ min: 5, max: 7 }), bytes }),
);
const count = fc.oneof(fc.integer({ min: -2, max: 23 }), fc.constantFrom(NaN, Infinity, 2.5));
const classId = fc.oneof(fc.integer({ min: -1, max: 64 }), fc.constant(NaN));
const edit: fc.Arbitrary<Edit> = fc.oneof(
  { weight: 8, arbitrary: fc.record({ type: fc.constant('assign'), slot, bindable }) },
  { weight: 2, arbitrary: fc.record({ type: fc.constant('clear'), slot }) },
  { weight: 5, arbitrary: fc.record({ type: fc.constant('swap'), a: slot, b: slot }) },
  { weight: 2, arbitrary: fc.record({ type: fc.constant('setMouseButtons'), count }) },
  { weight: 2, arbitrary: fc.record({ type: fc.constant('setClass'), classId }) },
  { weight: 1, arbitrary: fc.record({ type: fc.constant('reset') }) },
);
// Without `size`, fast-check stops at 10 edits whatever the maximum is.
const upTo40 = { maxLength: 40, size: 'max' } as const;
const edits = fc.array(edit, upTo40);

function apply(layout: Layout, edit: Edit): Layout {
  switch (edit.type) {
    case 'assign':
      return model.assign(layout, edit.slot, edit.bindable);
    case 'clear':
      return model.clear(layout, edit.slot);
    case 'swap':
      return model.swap(layout, edit.a, edit.b);
    case 'setMouseButtons':
      return model.setMouseButtons(layout, edit.count);
    case 'setClass':
      return model.setClass(layout, edit.classId);
    case 'reset':
      return model.reset(layout);
  }
}

/** From a newer link: no edit but `reset` may change its game or its unknown key. */
const START: Layout = {
  ...model.EMPTY_LAYOUT,
  game: 2,
  mouseButtons: 25,
  onUnknownKeys: new Map([[126, { kind: 'spell', id: 133 }]]),
};
const applyAll = (list: Edit[]) => list.reduce(apply, START);
const copy = (layout: Layout) => structuredClone(layout);

/** What the edit should leave in the slots it names. */
function expectedChanges(before: Layout, edit: Edit): Map<Slot, Bindable | undefined> {
  switch (edit.type) {
    case 'assign':
      return new Map([[edit.slot, edit.bindable]]);
    case 'clear':
      return new Map([[edit.slot, undefined]]);
    case 'swap':
      return new Map([
        [edit.a, before.bindings.get(edit.b)],
        [edit.b, before.bindings.get(edit.a)],
      ]);
    case 'setMouseButtons':
    case 'setClass':
      return new Map();
    case 'reset':
      return new Map(SLOTS.map((slot) => [slot, undefined]));
  }
}

function expectedCount(before: Layout, edit: Edit): number {
  if (edit.type === 'reset') return 5;
  if (edit.type !== 'setMouseButtons' || !Number.isInteger(edit.count)) return before.mouseButtons;
  return Math.min(20, Math.max(1, edit.count));
}

function expectedClass(before: Layout, edit: Edit): number {
  const fits = edit.type === 'setClass' && edit.classId >= 0 && edit.classId <= 63;
  return fits ? edit.classId : before.classId;
}

it('generates long lists of edits', async () => {
  const lengths = (await fc.sample(edits)).map((list) => list.length);
  expect(Math.max(...lengths)).toBeGreaterThan(30);
});

it('each edit does what it says, keeps every other entry and leaves its input alone', async () => {
  await fc.assert(
    fc.property(edits, (list) => {
      let before = START;
      for (const edit of list) {
        const untouched = copy(before);
        const changes = expectedChanges(before, edit);
        const after = apply(before, edit);
        expect(before).toEqual(untouched);
        expect(after.mouseButtons).toBe(expectedCount(before, edit));
        expect(after.classId).toBe(expectedClass(before, edit));
        expect(after.game).toBe(2);
        if (edit.type === 'reset') expect(after.onUnknownKeys.size).toBe(0);
        else expect(after.onUnknownKeys).toBe(before.onUnknownKeys);
        for (const slot of SLOTS) {
          if (changes.has(slot)) expect(after.bindings.get(slot)).toEqual(changes.get(slot));
          else expect(after.bindings.get(slot)).toBe(before.bindings.get(slot));
        }
        const filled = SLOTS.filter((slot) => after.bindings.has(slot));
        expect(after.bindings.size).toBe(filled.length);
        if (edit.type === 'swap') expect(after.bindings.size).toBe(before.bindings.size);
        before = after;
      }
    }),
  );
});

it('lowering the mouse count hides buttons, and raising it gives everything back', async () => {
  const counts = fc.array(fc.integer({ min: 1, max: 20 }), { minLength: 1, maxLength: 5 });
  await fc.assert(
    fc.property(edits, counts, (list, steps) => {
      const full = model.setMouseButtons(applyAll(list), 20);
      const bindings = copy(full).bindings;
      let layout = full;
      for (const step of steps.toSorted((a, b) => b - a)) {
        layout = model.setMouseButtons(layout, step);
        const hidden = KEYS.filter((key) => !model.isVisible(layout, key));
        expect(hidden).toEqual(MOUSE_BUTTONS.slice(step));
      }
      expect(model.setMouseButtons(layout, 20).bindings).toEqual(bindings);
    }),
  );
});

it('undo passes through every earlier layout in reverse, then stops', async () => {
  await fc.assert(
    fc.property(edits, (list) => {
      const start = startHistory(START);
      const seen = [{ layout: start.present, copy: copy(start.present) }];
      let history = start;
      for (const edit of list) {
        const next = apply(history.present, edit);
        if (next !== history.present) seen.push({ layout: next, copy: copy(next) });
        history = record(history, next);
      }
      for (const { layout, copy } of seen.reverse()) {
        expect(history.present).toBe(layout);
        expect(history.present).toEqual(copy);
        history = undo(history);
      }
      expect(history.present).toBe(START);
      expect(undo(history)).toBe(history);
    }),
  );
});

it('keeps an entry with any id or name through every edit that leaves its slot alone', async () => {
  const kept = model.slotOf(2, 'KeyE');
  const others = fc.array(
    edit.filter(({ type }) => type !== 'reset'),
    upTo40,
  );
  await fc.assert(
    fc.property(bindable, others, slot, (entry, list, target) => {
      const original = structuredClone(entry);
      const layout = list.reduce(apply, model.assign(model.EMPTY_LAYOUT, kept, entry));
      expect(layout.bindings.get(kept)).toBe(entry);
      const moved = model.swap(layout, kept, target);
      expect(moved.bindings.get(target)).toEqual(original);
    }),
  );
});
