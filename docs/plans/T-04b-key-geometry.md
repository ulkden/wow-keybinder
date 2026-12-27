# T-04b: key geometry

## 1. Goal and tier

A pure module that says where each keyboard key sits and how big it is, in key units (1 is the width of a letter key), separate from which keys exist. T-09a draws the keyboard from it. Later layout imports (ZMK, QMK, KLE) can add other geometries for the same keys.

**Tier B:** it's app logic for one later task. No link holds a position, so all of it can change later.

**Decided by the owner, 2026-12-26:** the page draws the full 104-key US (ANSI) keyboard, numpad included. Links can hold every key whatever is drawn, so this can change without breaking any.

## 2. Files and design

| File | Change | Lines, about |
|---|---|---|
| `src/core/geometry.ts` | New | 85 |
| `src/core/geometry.test.ts` | New | 45 |
| `docs/plans/README.md` | See below | 5 |

`keys.ts` doesn't change, and no other file in `src/` imports the geometry yet.

### Types

```ts
export type KeyboardKey = (typeof KEYBOARD_KEYS)[number];

export interface KeyBox {
  readonly key: KeyboardKey;
  readonly x: number; // left edge
  readonly y: number; // top edge
  readonly width: number;
  readonly height: number;
}

export interface Geometry {
  readonly width: number;
  readonly height: number;
  readonly keys: readonly KeyBox[];
}

export const ANSI_104: Geometry;
```

- `x` grows to the right and `y` downwards, from the top left corner of the board.
- `KeyboardKey` leaves out mouse buttons and the wheel, which have their own row (T-09c). `import type { KEYBOARD_KEYS }` is enough for it, so the module needs nothing from `keys.ts` at run time.
- `keys` is a list, not a record with every key, because an imported keyboard may lack some keys or have one twice. That `ANSI_104` is complete is shown by a test, not by the type.
- The list goes row by row from the top, and left to right within a row, across the whole board. T-09a can use that as the order in the page.
- No labels, colours, pixels or gaps between keys: those are T-09a's. No rotation and no L-shaped keys, since this keyboard has neither.

### Positions

Each run starts at the given `x`, and each key starts where the one before it ends. Keys are 1 × 1 unless a width is given in brackets. The board is 22.5 wide and 6.5 high.

| y | Main block | Control pad and arrows | Numpad |
|---|---|---|---|
| 0 | **0** Escape · **2** F1 to F4 · **6.5** F5 to F8 · **11** F9 to F12 | **15.25** PrintScreen, ScrollLock, Pause | |
| 1.5 | **0** Backquote, Digit1 to Digit9, Digit0, Minus, Equal, Backspace (2) | **15.25** Insert, Home, PageUp | **18.5** NumLock, NumpadDivide, NumpadMultiply, NumpadSubtract |
| 2.5 | **0** Tab (1.5), Q W E R T Y U I O P, BracketLeft, BracketRight, Backslash (1.5) | **15.25** Delete, End, PageDown | **18.5** Numpad7, Numpad8, Numpad9, NumpadAdd (2 high) |
| 3.5 | **0** CapsLock (1.75), A S D F G H J K L, Semicolon, Quote, Enter (2.25) | | **18.5** Numpad4, Numpad5, Numpad6 |
| 4.5 | **0** ShiftLeft (2.25), Z X C V B N M, Comma, Period, Slash, ShiftRight (2.75) | **16.25** ArrowUp | **18.5** Numpad1, Numpad2, Numpad3, NumpadEnter (2 high) |
| 5.5 | **0** ControlLeft, MetaLeft, AltLeft (1.25 each), Space (6.25), AltRight, MetaRight, ContextMenu, ControlRight (1.25 each) | **15.25** ArrowLeft, ArrowDown, ArrowRight | **18.5** Numpad0 (2), NumpadDecimal |

This is the "ANSI 104" preset of [keyboard-layout-editor](https://github.com/ijprest/keyboard-layout-editor/blob/master/layouts.json). A draft built from this table matched it on all 104 positions and sizes.

### Building it

Write the data as rows, close to the table, and let a small private helper add up the widths: `row(y, ...runs)`, where a run is its start `x` followed by keys, each a name or `[name, width, height?]`. Prettier puts every string of an array over 100 characters on its own line, so split long runs in two and give the second its own start. The tests catch a wrong start.

Every number is a multiple of 0.25, which floating point holds exactly, so sums and comparisons need no tolerance.

### Ledger

- T-04a: `merged`. T-04b: `in review`, with its PR link. "Resume here" names T-05.
- The `MOUSE_BUTTONS` nit **stays out of this PR** and gets "Do it in T-05" added. It has nothing to do with positions, and T-05 reads those lists and the comment about their order when it fixes the key numbers.

## 3. Acceptance criteria

1. `ANSI_104.keys` has every key of `KEYBOARD_KEYS` exactly once, and nothing else.
2. No two keys overlap. Edges may touch.
3. Every position and size equals the table in section 2.
4. No key lies outside the board, and the board is exactly as wide and as high as its keys reach: 22.5 × 6.5.
5. Below the function row, the main block (`x` 0 to 15) and the numpad (`x` 18.5 to 22.5) have no holes.
6. The list is ordered by `y`, then by `x`.
7. A mouse button or a misspelt key in a geometry is a type error.
8. `src/core/keys.ts` is unchanged. `geometry.ts` imports only from `keys.ts`, and only types. No other file in `src/` apart from its test imports it.
9. The tests can fail: moving one key by 0.25, leaving one out, or listing one twice each makes `npm test` fail. The tester tries all three and restores the file.
10. The ledger is as section 2 says.
11. `./scripts/gate.sh` passes, and the initial JavaScript hasn't grown.

## 4. Tests

**Unit** (`geometry.test.ts`):

- Criteria 1, 2, 4 and 6 over the whole list.
- Criterion 5 by area: with no overlaps, the keys of the main block add up to 15 × 5 = 75, and those of the numpad to 4 × 5 = 20. Check too that each of these keys lies wholly inside its block.
- A few landmarks, because swapped keys pass everything above: `KeyW` is above `KeyS`, with `KeyA` and `KeyD` on either side of `KeyS`; `ArrowUp` is directly above `ArrowDown`; `Digit1` to `Digit0` run left to right.

Don't copy the whole table into a test: that would only repeat the data. The tester checks criterion 3 once, by printing the list and comparing it with the table. `npm run check` covers criterion 7 through the types; the tester tries `M1` and `KeyQQ` and restores the file.

**Property:** none. The data is fixed, so the unit tests already check every key and every pair.

**Browser:** none new, since the page doesn't change.

## 5. Out of scope

- Drawing the keys, their labels and moving between them with the arrow keys (T-09a).
- The mouse row (T-09c).
- Other geometries, a choice of keyboard, and imports.
- Every open nit in the ledger, including `MOUSE_BUTTONS`.

## 6. What only a person can check

Nothing in this task, so there is no `manual-test` issue. How the keyboard looks is first visible in T-09a.
