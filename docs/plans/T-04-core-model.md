# T-04: core model

## 1. Goal and tier

The pure model that everything else edits: which keys exist, the 16 layers, what can be assigned, and the edits (assign, swap, clear, reset, mouse count) with undo.

**Tier B:** app logic that T-05 (tier A) builds on, but nothing is released or saved yet, so mistakes can still be corrected.

### Split

The whole task is about 450 changed lines, so it becomes two rows. **This spec covers T-04a.** The implementer changes the ledger:

| ID | Task | Tier | Needs |
|---|---|---|---|
| T-04a | Core model: keys, modifiers, bindables, assign, swap, clear, undo | B | T-02 |
| T-04b | Key geometry: where each key sits on the drawn keyboard | B | T-04a |

- T-05 and T-06a now need T-04a; T-09a needs T-04b.
- Under "Done when", the sentence about geometry moves to T-04b, and the rest stays with T-04a.
- The branch keeps its name, `feat/T-04-core-model`.

**T-04b in short** (it gets its own spec): `src/core/geometry.ts` gives each keyboard key a position and size in key units. Tests show that every keyboard key appears exactly once and that none overlap. Only T-09a uses it, and later layout imports add other geometries for the same keys.

## 2. Files and design

| File | Change | Lines, about |
|---|---|---|
| `src/core/keys.ts` | New: key identities | 45 |
| `src/core/layers.ts` | New: modifiers and layers | 20 |
| `src/core/layout.ts` | New: bindables, slots, layout, edits | 85 |
| `src/core/history.ts` | New: undo | 20 |
| `src/core/*.test.ts` | New: unit and property tests | 130 |
| `package.json`, `package-lock.json` | `fast-check` 5.0.1, exact, in `devDependencies` | 1, and the lockfile |
| `docs/plans/README.md` | The split above; T-03 merged; T-04a in review with its PR; "Resume here" names T-04b | 10 |

Nothing in `src/ui/` changes, and the page doesn't import the model yet.

### Keys (`keys.ts`)

- A key is named by its physical position, with the standard [`KeyboardEvent.code`](https://www.w3.org/TR/uievents-code/) values (`KeyQ`, `Digit1`, `ArrowUp`). They don't change with the user's keyboard layout, which is what ADR 0004, decision 5 needs.
- `KEYBOARD_KEYS`: the 104 keys of a US keyboard. That is 47 writing keys, 14 of `AltLeft`, `AltRight`, `Backspace`, `CapsLock`, `ContextMenu`, `ControlLeft`, `ControlRight`, `Enter`, `MetaLeft`, `MetaRight`, `ShiftLeft`, `ShiftRight`, `Space`, `Tab`, then 6 in the control pad, 4 arrows, 17 on the numpad, and `Escape`, `F1` to `F12`, `PrintScreen`, `ScrollLock`, `Pause`.
- `MOUSE_BUTTONS`: `M1` to `M20`, numbered as in the game: left, right, middle, then the extra buttons. The browser's `MouseEvent.button` numbers them differently, which matters to T-09c. Then `WheelUp` and `WheelDown`.
- `KEYS` is all 126. `KeyId` is a closed union made from these lists, so a misspelt key is a type error.
- `MIN_MOUSE_BUTTONS` 1, `DEFAULT_MOUSE_BUTTONS` 5, `MAX_MOUSE_BUTTONS` 20. The maximum can be raised later but not lowered once links exist.
- **No positions, sizes, rows or labels here.** Group the lists by kind (letters, digits, numpad), not by row. Say in a comment that the order means nothing: T-05 keeps its own fixed numbering.
- The model lets every key be assigned, including Escape and the keyboard's own modifier keys. Whether the page offers or marks those is for T-09a and T-09b.

Prettier puts each string of an array over 100 characters on its own line. Short inner arrays, joined with `.flat()`, keep this file small.

### Modifiers and layers (`layers.ts`)

- `MODIFIERS`: `shift`, `ctrl`, `alt`, `command`.
- `Layer` is a number from 0 to 15 with one bit for each modifier; 0 is the base layer. `LAYERS` lists all 16.
- `toggleModifier(layer, modifier)` and `hasModifier(layer, modifier)`.
- The current layer is what the page is showing, not part of the layout, so undo doesn't change it.
- Combinations that a system takes aren't refused or marked here (T-09b).

### Bindables (`layout.ts`)

```ts
export type Bindable =
  | { readonly kind: 'spell' | 'item' | 'function' | 'marker'; readonly id: number }
  | { readonly kind: 'macro'; readonly name: string };
```

- These are the contents that ADR 0004 lists. Names, icons and categories come from the data files.
- **The model never looks an id up**, so it can't drop one that the data doesn't know (N1). The placeholder is the page's work.
- **Rank:** in Classic each rank is its own spell with its own id, so the id alone gives the exact rank. Unconfirmed for Forever, see the end.
- `sameBindable(a, b)` compares by value.
- The length of a macro name isn't limited here. T-05 sets the limit, and T-11c's dialog uses the same one.

### Layout and edits (`layout.ts`)

```ts
export type Slot = `${number}:${KeyId}`; // made only by slotOf(layer, key)

export interface Layout {
  readonly mouseButtons: number;
  readonly bindings: ReadonlyMap<Slot, Bindable>;
}
```

A slot is a string, so it works as a map key and compares with `===`. A `Map` also keeps hostile names away from object prototypes.

| Function | Result |
|---|---|
| `slotOf(layer, key)` | the slot |
| `EMPTY_LAYOUT` | no assignments, five mouse buttons |
| `assign(layout, slot, bindable)` | puts it there, replacing what was there |
| `clear(layout, slot)` | empties the slot |
| `swap(layout, a, b)` | exchanges two slots. If one is empty, the other's entry moves there |
| `setMouseButtons(layout, count)` | sets the count, kept within 1 to 20. A count that isn't a whole number changes nothing |
| `reset(layout)` | `EMPTY_LAYOUT`: every layer, hidden assignments and the mouse count |
| `isVisible(layout, key)` | false only for a mouse button above the count |

Rules for all edits:

1. They return a new layout and never change the one they were given.
2. **An edit that changes nothing returns the same object.** Undo relies on this to skip it: assigning what is already there, clearing an empty slot, swapping a slot with itself or two slots with equal contents, the same count, resetting an empty layout.
3. Untouched entries keep their object identity, so the page can redraw only the keys that changed (N8).
4. The mouse count only decides what is visible. Assignments on hidden buttons stay in `bindings`, so raising the count shows them again. T-05 must encode them too.
5. The same entry may be on several keys, as in the game. Assigning it to a second key doesn't remove it from the first.
6. Map order means nothing.

### Undo (`history.ts`)

```ts
export interface History {
  readonly past: readonly Layout[];
  readonly present: Layout;
}
```

- `startHistory(layout)`, `record(history, layout)` and `undo(history)`.
- `record` returns the same history when the layout is the same object. `undo` with nothing in the past does too.
- It keeps whole layouts, not reverse edits, so one rule covers assign, swap, clear, reset and the mouse count. A step costs one copied map, which is fine at the speed of a person, so there is no limit on steps.
- There is no redo: the brief asks only for undo. A `future` list can be added later without changing the rest.
- For T-11a: hold the history in `$state.raw`, because `$state` would wrap entries in proxies and break the identity rules above.

### The new development dependency

`fast-check` 5.0.1 (MIT, one dependency: `pure-rand`, also MIT). Property tests need random sequences of edits, and a failure needs shrinking to the few edits that matter. T-05 needs it even more, for random and hostile links. It never reaches the page.

Checked against the published 5.0.1 package, because version 5 differs from what most examples show:

- **`fc.assert` always returns a promise.** Write `await fc.assert(...)` in an `async` test. Without `await` the test can pass while the property fails, and no lint rule here catches it.
- `fc.property` takes synchronous and asynchronous predicates; `fc.asyncProperty` is deprecated.
- There is no default export: `import * as fc from 'fast-check'`.
- It needs Node 22.12 or later.

Don't add `@fast-check/vitest`.

## 3. Acceptance criteria

1. `KEYBOARD_KEYS` has 104 different keys, `MOUSE_BUTTONS` has 20, and `KEYS` has 126 without repeats.
2. There are four modifiers and 16 layers. Every set of modifiers gives a different layer, and toggling a modifier twice returns to the start.
3. `keys.ts` has no positions, sizes, rows or labels.
4. Assigning on one layer leaves the same key on the other 15 layers unchanged.
5. In any sequence of edits, each edit does what the table in section 2 says, and every slot it doesn't name keeps its entry. A swap keeps the same entries in the same number.
6. No edit changes the layout it was given.
7. Each edit in rule 2 that changes nothing returns the same object.
8. Lowering the mouse count, in any steps, and raising it again gives back every assignment on every layer. While lowered, `isVisible` is false for the hidden buttons and true for all other keys, the wheel included.
9. `setMouseButtons` stays within 1 to 20, and `NaN`, infinity or a fraction change nothing.
10. After any sequence of edits, undoing step by step passes through every earlier layout in reverse and ends at the first. One more undo changes nothing.
11. Undo restores a reset completely, hidden assignments and the mouse count included.
12. Entries with ids that no data file has, and macros with any text as their name (empty, emoji, `__proto__`), survive every edit unchanged.
13. The property tests can fail: making `swap` drop one entry, or `setMouseButtons` delete hidden ones, makes `npm test` fail. The tester tries both and restores the file.
14. Every `fc.assert` is awaited.
15. `src/core/` imports only from itself, and its tests also from `vitest` and `fast-check`. `dependencies` is still absent from `package.json`.
16. The ledger has the split from section 1, T-03 as merged and T-04a's PR link, and "Resume here" names T-04b.
17. `./scripts/gate.sh` passes, and the initial JavaScript hasn't grown.

## 4. Tests

**Unit** (`keys.test.ts`, `layers.test.ts`, `layout.test.ts`, `history.test.ts`; small ones can share a file):

- Criteria 1, 2, 4, 7, 9 and 11, with one named case for each "changes nothing" edit.
- `swap` with both slots filled, with one empty, and across two layers.
- `undo` with nothing in the past.

**Property** (criteria 5, 6, 8, 10 and 12):

- Generate edits as data: `{ type: 'assign', slot, bindable }` and so on, up to 40 in a list, and apply them in order.
- **Draw slots from a small pool,** about 12: three layers (0, 1, 15) with `KeyQ`, `M1`, `M7`, `WheelUp`. With all 2,016 slots, random edits almost never meet, and a broken swap would pass.
- Draw bindables from all five kinds, with ids across `fc.nat()` and names from `fc.string({ unit: 'binary' })`.
- After each edit, check the slots it names and that all others are the same objects as before.
- Keep the default 100 runs and a random seed. If a property fails, fix the cause and add the shrunk example as a unit test. Never re-run until it passes.

**Browser:** none new, since the page doesn't change. The existing tests run in CI.

## 5. Out of scope

- Key geometry (T-04b), and key labels (T-09a).
- The link format, numbers for keys and kinds in it, and the limit on macro names (T-05).
- Looking up names, icons and ranks, and placeholders for unknown ids (T-06, T-11a).
- Marking combinations that a system takes (T-09b).
- Selection, dragging and the undo button (T-11a, T-11b).
- The chosen class. ADR 0004 doesn't list it among a link's contents, though the menu needs it after a refresh. T-05 settles that with the owner first.
- Redo.

## 6. What only a person can check

Nothing in this task, so there is no `manual-test` issue.

## Unconfirmed, and how to settle it

| Point | Settle by |
|---|---|
| Each rank in Forever has its own spell id. In the owner's `SpellName` export many spells share a name under different ids, which fits but proves nothing | Before T-05 fixes the format: ask the owner to export a table that holds the ranks, together with those T-06a still needs. If ranks share an id, `spell` gets a `rank` |
| How many mouse buttons the game can bind. The wiki names five and states no maximum | Not needed now: 20 is our limit, not the game's. If the game's turns out higher, raise it |
| `fast-check` 5.0.1 works with Vitest 5.1.2 and TypeScript 6.0.3 here. Only its published types and README were read; it wasn't installed or run | `npm run check` and `npm test`. If it fails, stop and report; 4.11.1 is the fallback |
| `npm ci` on Node 24 accepts the changed lockfile | CI on the draft PR |
