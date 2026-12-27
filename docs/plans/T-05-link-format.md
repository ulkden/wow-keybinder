# T-05: link format

## 1. Goal and tier

Turn a layout into the text after the `#` of a link, and back. The text is short, the same layout always gives the same text, and a Lua addon can read and write it.

**Tier A:** released links must open forever, so a mistake here can't be corrected later.

**Decided by the owner, 2026-12-26:** the link holds the chosen class; the limit stays 1,900 characters for the full address; no compression library; four modifiers. And, on what a page does with a link that holds something it doesn't know:

> "Open what it knows": The page opens the rest and marks what is missing. The next edit could permanently drop the unknown parts unless they are carried along. An unknown version would still have to be refused, and the spec goes back to the planner first.

### Decided: the unknown parts are carried along

The first answer left this open. The owner then chose, also on 2026-12-26, to **carry them along**. The alternative is kept here for the record.

| | Carry them along (chosen) | Drop them at the next edit, with a warning |
|---|---|---|
| An old page edits a newer link | nothing is lost; a newer page shows all of it again | the unknown assignments are gone for good |
| Rule N1 | the same for keys and kinds as for ids | true for ids only |
| Tests | every text that opens encodes back to itself | only texts without unknown parts do |
| Cost | about 60 lines in `layout.ts` and `link.ts` | saves most of them, but needs the warning |

The format is the same either way: a reader has to be able to step over unknown parts.

### Split

T-05b has grown from about 400 lines to about 740 (the code is measured on a draft, the rest estimated). So it becomes two PRs, and the whole task three, all from this spec:

| ID | Task | Tier | Needs | Lines, about |
|---|---|---|---|---|
| T-05a | Class in the layout, fixed numbers for links, and the nits from T-04a | A | T-04a | merged, [#10](https://github.com/ulkden/wow-keybinder/pull/10) |
| T-05b | Link format: its description, fixtures and ADR, and a place in the layout for what the page doesn't know | A | T-05a | 350, of which 150 are the description |
| T-05c | Link format: encode and decode | A | T-05b | 390 |

- T-05b stays on `feat/T-05b-link-format`. T-05c uses `feat/T-05c-link-codec`.
- Everything that waits for the owner is in T-05b: it is the only one that touches `docs/adr/`.
- The tester writes the Lua reader in T-05b, when there is no `link.ts` to look at. So the fixtures are checked before our own code meets them.
- T-05c is still over 300 lines. Code and tests stay together.

### When the format is fixed

From T-05b's merge the fixtures aren't edited. No link exists until T-12a is live, so a mistake found before then can still be corrected, but only with the owner's agreement. After that, never.

## 2. The format

T-05b turns this section into `docs/link-format.md`, the lasting description for anyone who writes a reader. `link.ts` points there.

### Text and bits

- The text is what follows the `#`, without the `#`.
- Each character is 6 bits, highest first: `A`–`Z` are 0–25, `a`–`z` 26–51, `0`–`9` 52–61, `-` 62, `_` 63 (base64url, no `=`).
- All characters together are one row of bits. Fields follow each other without gaps, highest bit first.
- **num(p)** is a whole number. First, `p` bits hold its length `n` in binary digits. Then come its lowest `n − 1` digits; the top one is always 1 and is left out. 0 is `n = 0` and nothing more. The largest are 127 for num(3), 32,767 for num(4) and 2,147,483,647 for num(5).

| Value | num(4) |
|---|---|
| 0 | `0000` |
| 1 | `0001` |
| 5 (`101`) | `0011 01` |
| 15 (`1111`) | `0100 111` |

Every number has exactly one form, so two different texts can't mean the same thing.

### Fields

| Field | Bits | Meaning |
|---|---|---|
| version | 6 | 1. Every later version also starts with these 6 bits |
| game | 6 | 1 = World of Warcraft: Forever. Never 0 |
| class | 6 | 0 = none chosen, otherwise the class number |
| mouse buttons | 6 | 1 to 63. Our page shows at most 20 |
| count | num(4) | how many entries follow |
| entries | | one for each assignment, in rising order of slot number |
| end | 2 or more | two 0 bits, then 0 bits up to a whole character. Nothing follows |

The first four fields are one character each, so an empty Forever link is `BBAFA`.

The two extra 0 bits keep `-` and `_` out of the last place. GitHub's Markdown leaves a `_` at the end out of a link ([GFM, 6.9](https://github.github.com/gfm/#autolinks-extension-)), and other programs may do the same.

**An entry:**

| Field | Bits | Meaning |
|---|---|---|
| gap | num(4) | how many slot numbers were skipped since the entry before. For the first entry, its slot number |
| kind | 3 | decides what follows |
| id | num(5) | kinds 0 to 3: 0 to 2,147,483,647 |
| length, bytes | num(3), then 8 each | kinds 4 to 7: how many bytes, at most 127, then the bytes. For a macro they are its name in UTF-8 |

So a reader can step over a kind that it doesn't know, and keep its bytes.

**Slot number** = layer × 256 + key number, 0 to 4,095. **Layer** is the sum of the held modifiers: Shift 1, Ctrl 2, Alt 4, Command 8.

### Fixed numbers

A number is never changed or used again. New ones go at the end.

| From | Keys, counting up |
|---|---|
| 0 | Backquote, Digit1 to Digit9, Digit0, Minus, Equal, Backspace |
| 14 | Tab, KeyQ, KeyW, KeyE, KeyR, KeyT, KeyY, KeyU, KeyI, KeyO, KeyP, BracketLeft, BracketRight, Backslash |
| 28 | CapsLock, KeyA, KeyS, KeyD, KeyF, KeyG, KeyH, KeyJ, KeyK, KeyL, Semicolon, Quote, Enter |
| 41 | ShiftLeft, KeyZ, KeyX, KeyC, KeyV, KeyB, KeyN, KeyM, Comma, Period, Slash, ShiftRight |
| 53 | ControlLeft, MetaLeft, AltLeft, Space, AltRight, MetaRight, ContextMenu, ControlRight |
| 61 | Escape, F1 to F12 |
| 74 | PrintScreen, ScrollLock, Pause |
| 77 | Insert, Home, PageUp, Delete, End, PageDown |
| 83 | ArrowUp, ArrowLeft, ArrowDown, ArrowRight |
| 87 | NumLock, NumpadDivide, NumpadMultiply, NumpadSubtract, NumpadAdd, NumpadEnter, NumpadDecimal, Numpad0 to Numpad9 |
| 104 | WheelUp, WheelDown |
| 106 | M1 to M20 |

126 to 255 are free. This is the order on the board, which makes the table easy to check. It is not taken from `KEYS`.

- **Kinds:** `spell` 0, `item` 1, `function` 2, `marker` 3, `macro` 4. 5 to 7 are free, and always have a length and bytes.
- **Games:** 1 is Forever. The fields and the numbers of keys, modifiers, kinds and markers are the same for every game. What a class, spell, item or function number means depends on the game.
- **Classes**, the game's own numbers: Warrior 1, Paladin 2, Hunter 3, Rogue 4, Priest 5, Shaman 7, Mage 8, Warlock 9, Druid 11. 6, 10, 12 and 13 are classes that Forever doesn't have.
- **Ids:** a spell or item has the game's id. Each spell rank is its own spell, so the id gives the exact rank. A marker is 1 to 8 in the game's order (Star, Circle, Diamond, Triangle, Moon, Square, Cross, Skull), and 0 is "clear the marker". A function's number comes from our data files (T-06d).

### Macro names

At most 16 characters, counted as Unicode code points, so at most 64 bytes. The game's interface has the same limit ([wiki](https://warcraft.wiki.gg/wiki/API:EditMacro)). Any other text is allowed, including an empty name, markup and right-to-left text. The page renders names as text (N3).

The bytes must be valid UTF-8. Lua and other simple readers have to check that themselves, by this table (bytes in hexadecimal):

| First byte | Second byte | Bytes after that, each 80–BF |
|---|---|---|
| 00–7F | none | none |
| C2–DF | 80–BF | none |
| E0 | A0–BF | 1 |
| E1–EC, EE, EF | 80–BF | 1 |
| ED | 80–9F | 1 |
| F0 | 90–BF | 2 |
| F1–F3 | 80–BF | 2 |
| F4 | 80–8F | 2 |

Anything else is `damaged`. The table leaves out longer forms than needed (`/` as C0 AF), U+D800 to U+DFFF (halves of surrogate pairs), everything above U+10FFFF, and characters that are cut short. U+FEFF at the start is a character like any other and is kept.

These rules hold for every entry of kind 4, also on an unknown key or in an unknown game.

### What a reader does with things it doesn't know

Normally only an out-of-date page or addon meets these, because each new page knows every number that older ones used. A link with a wrong character can hold them too.

| Found | Result | After encoding again |
|---|---|---|
| An id that the data doesn't have | opens; the page shows a placeholder | unchanged |
| A class number that the page doesn't have | opens | unchanged |
| Assignments on hidden mouse buttons | opens; they stay hidden | unchanged |
| A game other than 1 | opens; ids and class can't be looked up | unchanged |
| More than 20 mouse buttons | opens with 20 | unchanged, until the user sets a count or resets the layout |
| A key number from 126 to 255 | the rest opens; the page says how many assignments it can't show | unchanged, until a reset |
| A kind from 5 to 7 | opens; the key shows a placeholder | unchanged, until the user clears or replaces it, or resets the layout |
| Version 2 to 63 | refused as `newer` | – |
| Anything that breaks a rule above | refused as `damaged` | – |

- **The first character alone decides `newer`:** what follows it can't be read. Everything else that is refused is `damaged`, so the order of the other checks doesn't matter.
- 0 as the version, game or mouse count is `damaged`.
- **Readers are strict:** a slot beyond layer 15 (whatever its key number), bytes that aren't valid UTF-8, a name over 16 characters, an end that isn't all 0 bits, missing or extra characters are all `damaged`. That is why every text that opens gives exactly the same text when encoded again.
- **A link that was cut short is always refused.** There is no checksum, though: a wrong character can give another valid link, or one with unknown parts. T-12a's messages have to allow for that.

### What can be added later

| Change | How | On an older page |
|---|---|---|
| A key, kind, class, game, or more mouse buttons, up to 63 | the next free number | opens, with that part marked |
| Longer macro names, a macro with its own icon | a new kind. Kind 4 never changes | opens, with that part marked |
| **A fifth modifier.** Slots from 4,096 on are `damaged` in version 1 | new version | refused as `newer` |
| A key number above 255, a ninth kind, an id above 2,147,483,647, more than 127 bytes in one assignment (such as a macro's full text), any new or changed field | new version | refused as `newer` |

A new kind has to have exactly one form for each content, like everything else here.

### Bounds

Every field has a largest size. Slot numbers only rise and stop at 4,095, so a reader handles at most 4,096 entries of at most 127 bytes, whatever the count says. It reads from the left and stops at the first problem, so the length of a hostile text doesn't matter. No separate limit on the text is needed: the longest valid one has 704,519 characters. A layout over 1,900 characters still opens (ADR 0004, decision 7).

### Worked example

Mage, five mouse buttons, Fireball rank 1 (spell 133) on Q: `BBIFFOEBQ`.

| Bits | Meaning |
|---|---|
| `000001` `000001` `001000` `000101` | version 1, game 1, class 8, 5 buttons |
| `0001` | count 1 |
| `0100 111` | gap 15: layer 0, key 15, KeyQ |
| `000` | spell |
| `01000 0000101` | 8 digits, `1` and `0000101`: 133 |
| `0000` | the end |

## 3. T-05a: files and design (merged, kept as history)

| File | Change |
|---|---|
| `src/core/layout.ts` | `classId`, `setClass`, `reset`, the `Slot` type |
| `src/core/keys.ts` | `MOUSE_BUTTONS` readonly, header comment |
| `src/core/layers.ts` | A comment on `BITS`: links hold these numbers |
| `src/core/link-numbers.ts` | New: the fixed numbers |
| `src/core/link-numbers.test.ts`, `src/core/fixtures/link-numbers.json` | New |
| `src/core/layout.test.ts`, `src/core/edits.test.ts` | The class |
| `docs/plans/README.md` | See "Ledger" |

### The class in the layout

`Layout` gets `readonly classId: number`: the game's class number, 0 for none.

- **It lives in `Layout`,** not beside it, so one value is encoded, decoded and undone. Kept apart, undoing a class change could leave the wrong class beside the assignments.
- `EMPTY_LAYOUT` has 0.
- `setClass(layout, classId)` changes only the class. Assignments stay, also those of the other class. The same number, or one that isn't whole or is outside 0 to 63, returns the same object. A number without a known class is accepted (N1).
- **Undo** treats it as an edit like any other. Choosing the class at the start isn't one: T-08 starts the history with the class already set, so undo never leads back to "no class".
- **Reset keeps the class.** It empties the keyboard; without a class the menu would lose its first section. A layout with no assignments and five buttons comes back as the same object, whatever its class.

### Fixed numbers (`link-numbers.ts`)

- `KEY_ORDER: readonly KeyId[]`, a list of its own in the order of the table; a key's number is its place. Short inner arrays with `.flat()` keep Prettier from giving each key a line.
- `KIND_NUMBERS`, typed `Record<Bindable['kind'], number>`, so that a new kind without a number is a type error.
- `CLASS_IDS`: `warrior: 1` and so on. T-06b and T-08 use it.
- `fixtures/link-numbers.json` is a second copy, written from this spec and not generated from the code: keys as strings of space-separated names, kinds, classes and modifiers. The test compares the two in full. A later key is added at the end of both. A `note` field in the file says so.

### Nits closed here

- `Slot` becomes `` `${Layer}:${KeyId}` ``, so `99:KeyQ` is a type error. Checked with `tsc` 6.0.3 on a copy: `slotOf` needs no cast.
- `MOUSE_BUTTONS` becomes a readonly tuple (`as const`, spread instead of `.flat()`). The header comment in `keys.ts` says that order means nothing except in `MOUSE_BUTTONS`, where `isVisible` counts on M1 to M20.
- **Key names against the standard: done while planning.** All 104 are in the [W3C list](https://www.w3.org/TR/uievents-code/) as published on 2026-12-26, which has 172 codes. The mouse and wheel names are our own.

### Ledger

- T-04b `merged`. The two rows from section 1; T-05a `in review` with its PR; "Resume here" names T-05b; T-12a needs T-05b.
- "Done when": T-05's text goes to T-05b. T-05a: "the layout holds the class, and a test fails if a key, modifier, kind or class number changes."
- Remove the three nits closed above. The other two from T-04a stay.
- Add: "From T-04b: `geometry.test.ts:47` misses some wrong key heights in the function row, control pad and arrows. Adding the height to the groups in the gap test closes it."
- Add: "For T-06d: links hold the number of each game function, so it's never changed or used again. Give the numbers a frozen copy and a test like `link-numbers.test.ts`. Markers are 1 to 8, and 0 clears."

## 4. T-05b: files and design

| File | Change |
|---|---|
| `docs/link-format.md` | New: section 2, written for someone who doesn't know this repo |
| `src/core/fixtures/link-v1.json` | New: the texts in section 7 and their layouts |
| `docs/adr/0004-the-link-is-the-save.md` | See below |
| `src/core/layout.ts` | `game`, `onUnknownKeys`, the kind `unknown`, `unknownParts`, `sameBindable`, `reset` |
| `src/core/link-numbers.ts` | `FOREVER`, `MAX_ID`, the type of `KIND_NUMBERS` |
| `src/core/layout.test.ts`, `src/core/edits.test.ts` | Section 7 |
| `src/core/link-numbers.test.ts` | The comment on line 7 |
| `docs/brief.md` | One sentence |
| `docs/plans/README.md` | See "Ledger" |

### What the page doesn't know, in the layout

```ts
export type Bindable =
  | { readonly kind: 'spell' | 'item' | 'function' | 'marker'; readonly id: number }
  | { readonly kind: 'macro'; readonly name: string }
  | UnknownBindable;

export interface UnknownBindable {
  readonly kind: 'unknown';
  readonly kindNumber: number; // 5 to 7
  readonly bytes: readonly number[];
}

export interface Layout {
  readonly game: number; // FOREVER, or a game that the page doesn't know
  readonly classId: number;
  readonly mouseButtons: number; // up to 63 from a link
  readonly bindings: ReadonlyMap<Slot, Bindable>;
  readonly onUnknownKeys: ReadonlyMap<number, Bindable>; // by slot number
}

export function unknownParts(layout: Layout): {
  game: boolean; // not FOREVER
  mouseButtons: boolean; // more than MAX_MOUSE_BUTTONS
  keys: number; // assignments on unknown keys
  kinds: number; // assignments of an unknown kind on known keys
};
```

- **In `Layout`,** not beside it, for the same reason as the class: one value is encoded, decoded and undone.
- **An unknown kind is an assignment like any other.** `assign`, `clear` and `swap` need no change. `sameBindable` compares the kind number and every byte.
- **Assignments on unknown keys** are out of reach of every edit but `reset`, and `{ ...layout }` keeps them. Putting them into `bindings` under slots like `0:#126` was tried: with TypeScript 6.0.3, `edits.test.ts` then fails with TS2590 ("union type that is too complex"). Kept apart, every `Slot` is also sure to be a real key.
- **`reset`** clears both maps and the mouse count. It keeps the game along with the class, because the class number belongs to that game. The same object comes back only if both maps are empty and the count is five.
- **Mouse count:** `isVisible` works for 21 to 63 as it is. `setMouseButtons` still caps at 20, so a count that the user sets replaces the unknown one.
- **`EMPTY_LAYOUT`** has `game: FOREVER` and an empty `onUnknownKeys`.
- An unknown class or id isn't in `unknownParts`: only the data files can tell.
- `FOREVER = 1` and `MAX_ID = 2 ** 31 - 1` go in `link-numbers.ts`; T-06a uses `MAX_ID`. `layout.ts` then imports from `link-numbers.ts`, which only takes types back, so there is no import cycle at run time. `KIND_NUMBERS` becomes a record of `Exclude<Bindable['kind'], 'unknown'>`.

### ADR 0004

- **Status:** Accepted; `docs/link-format.md` describes the format. Amended 2026-12-26: the class, and what a page doesn't know.
- **Decision 4:** "**Contents:** the class, the mouse button count, ids (spell, item, game function, marker) and macro names. Each spell rank has its own id, so the id gives the exact rank. Icons and names come from the data files."
- **Decision 6:** "**Released versions decode forever.** Each has fixtures that are never edited. Only a link with an unknown version is refused, because its fields can't be read. Anything else that a page doesn't know doesn't stop the link from opening: an id, class, game, key or kind of assignment, or more mouse buttons than it can show. The page marks it, and it survives being encoded again unless the user changes or clears it."
- **First consequence,** replacing the estimates: "Measured, with the site address (40 characters), every id as large as today's largest spell id (1,337,374), and 18 macros with 16-letter names, spread evenly over all keys and layers: **120 binds take 1,099 characters and 250 take 1,805.** The most that fit in 1,900 are 266. Beyond that the layout gets the warning." The line that said 250 binds are over the limit goes.

### Small corrections

- `docs/brief.md`, line 19: "Undo and reset cover everything." becomes "Undo covers every edit. Reset clears every layer and goes back to five mouse buttons, but keeps the class."
- `link-numbers.test.ts`, line 7: "If one of these fails, links that people have shared could open wrongly (N1). If a number changed, correct the code. If one was added, add it at the end of the fixture too."

### Ledger

- T-05b's row gets the new title, `in review` and its PR. A new row T-05c after it. "Resume here" names T-05c.
- "Needs": T-06a gets T-05b (for `MAX_ID`), and T-12a needs T-05c instead of T-05b.
- "Done when", T-05b: "a Lua reader written from the description alone reads every fixture. The layout has a place for everything a link can hold, known or not. Real lengths replace the estimates in ADR 0004." T-05c: "round trips hold for random layouts, with unknown parts too. Random and hostile input never throws or hangs."
- New lines under "Open nits", so that the UI marks what is missing:
  - "For T-08 and T-10a: a link can hold a class or ids that the page doesn't know; they get a placeholder. If `layout.game` isn't `FOREVER`, don't look up any class, spell, item or function: the numbers mean something else in another game."
  - "For T-09a: an assignment can have the kind `unknown`. Its key shows the same placeholder as an unknown id, and its name says 'unknown assignment'. It can be cleared, replaced and swapped like any other."
  - "For T-09c: `mouseButtons` can be 21 to 63. Show 20 buttons and count from 20, not from that number, because `setMouseButtons` caps at 20."
  - "For T-11a, the owner decides: can a layout of an unknown game be edited? Recommended: only looked at, like the phone view, because our menu's ids would be wrong in it."
  - "For T-12a: `unknownParts(layout)` says what the page can't show. The message gives the number of assignments on unknown keys, says that they stay in the link and that reloading may bring a newer page, and allows for a damaged link. `newer` now means an unknown version only."

## 5. T-05c: files and design

| File | Change |
|---|---|
| `src/core/link.ts` | New; points to `docs/link-format.md` |
| `src/core/link.test.ts` | New |
| `docs/plans/README.md` | T-05b merged; T-05c in review with its PR; "Resume here" names T-06a |

```ts
export const MAX_MACRO_NAME = 16;

export type LinkResult =
  | { readonly ok: true; readonly layout: Layout }
  | { readonly ok: false; readonly reason: 'newer' | 'damaged' };

export function encodeLink(layout: Layout): string;
export function decodeLink(text: string): LinkResult;
export function fitMacroName(text: string): string;
```

- **What is missing isn't part of the result.** `unknownParts(layout)` works it out from the layout, so it stays right after edits and undo.
- **`fitMacroName`** makes any text a name that fits: half a surrogate pair becomes U+FFFD, then the first 16 code points are kept. `encodeLink` applies it, so what a person types never makes encoding fail. T-11c's dialog uses it too, so the name on screen is the one in the link. `maxlength` alone isn't enough: it counts UTF-16 units and can cut an emoji in half.
- **`encodeLink` throws a `RangeError`** for anything that has no place in a link: an id that isn't whole or is outside 0 to `MAX_ID`; a game, class or mouse count that doesn't fit; an unknown kind outside 5 to 7, with over 127 bytes or a byte above 255. Those can only come from a mistake in the data or the code, and a wrong link would be worse.
- **Order:** go through the layers and the key numbers 0 to 255. If `KEY_ORDER` has the number, look the slot up in `bindings`, otherwise look the slot number up in `onUnknownKeys`. That sorts the entries without parsing slot strings. If fewer entries are found than the two maps hold, throw the `RangeError` too: nothing is dropped unnoticed.
- **Slots are built only with `slotOf`** when decoding, from a layer found in `LAYERS`.
- `decodeLink` wraps the reader in `try`/`catch`, so nothing can escape, including `TextDecoder`'s `TypeError`.
- `TextEncoder` and `TextDecoder` are allowed in `src/core/` by the lint rules (checked).

Traps found while drafting:

- `ALPHABET.indexOf(text.charAt(i))` is **0** past the end, because `indexOf('')` is 0. The text would seem to go on with `A`s, and cut links would open.
- `new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })` needs both options. Without the first, bad bytes turn into U+FFFD. Without the second, a leading U+FEFF is dropped. Either way the text changes when encoded again.
- Bit operators work on signed 32 bits. Build numbers with `* 2 +`.
- `String.prototype.toWellFormed` isn't in our `lib` (ES2023). `/\p{Surrogate}/gu` matches exactly the lone halves.

## 6. Acceptance criteria

### T-05a (merged)

1. `EMPTY_LAYOUT.classId` is 0. `setClass` changes only the class, accepts any whole number from 0 to 63, and otherwise returns the same object.
2. Every other edit except reset leaves the class alone, and so does reset. Reset returns the same object when there is nothing to clear, whatever the class.
3. Undoing a class change brings back the earlier class with every assignment.
4. `KEY_ORDER`, `KIND_NUMBERS`, `CLASS_IDS` and the modifier bits equal section 2, and `KEY_ORDER` has every key of `KEYS` exactly once.
5. The tests can fail: swapping two neighbours in `KEY_ORDER`, or changing one kind, class or modifier number, makes `npm test` fail. Reordering `KEYS` in `keys.ts` doesn't change any number. The tester tries each and restores the file.
6. `'99:KeyQ'` as a `Slot`, `MOUSE_BUTTONS.push('M1')`, a misspelt key in `KEY_ORDER` and a missing kind in `KIND_NUMBERS` are type errors.
7. The header comment in `keys.ts` is true.
8. The ledger is as section 3 says.
9. `./scripts/gate.sh` passes, and the initial JavaScript hasn't grown.

### T-05b

1. **The description is enough:** the tester writes a reader in Lua from `docs/link-format.md` alone, before opening sections 4, 5 and 7 of this spec. `luajit` is closest to the game's Lua 5.1. The reader stays out of the repo.
2. That reader gives the layout of every fixture in `link-v1.json`, and the result shown for every text in the two tables "Opens with something unknown" and "Refused".
3. The texts in `link-v1.json` are those of section 7, character for character.
4. `docs/link-format.md` says everything in section 2, including the UTF-8 table, what an unknown part does, and that a fifth modifier needs a new version.
5. `EMPTY_LAYOUT` has game 1 and nothing on unknown keys.
6. An assignment of an unknown kind can be assigned, replaced, cleared, swapped and undone. Assigning an equal copy returns the same layout object; one with another kind number or another byte doesn't.
7. No edit but `reset` changes `game` or `onUnknownKeys`. `reset` empties `onUnknownKeys` and keeps the game and the class, and undo brings everything back.
8. `unknownParts` is false, false, 0 and 0 for the empty layout, and right for each unknown part alone and for all together. An unknown kind on an unknown key counts only under `keys`.
9. With 25 mouse buttons in the layout, all 20 are visible, and `setMouseButtons(layout, 19)` gives 19.
10. The tests can fail: `reset` keeping `onUnknownKeys`, `reset` setting the game to 1, and `sameBindable` ignoring the bytes each make `npm test` fail. The tester restores the file after each.
11. The ADR, the brief, the comment in `link-numbers.test.ts` and the ledger are as section 4 says.
12. `./scripts/gate.sh` passes, and the initial JavaScript hasn't grown.

### T-05c

1. Every fixture decodes to its layout and encodes to its text. `link-v1.json` is unchanged.
2. Any layout comes back equal that is made of ids from 0 to 2,147,483,647, names that fit, unknown kinds 5 to 7 with up to 127 bytes, known and unknown keys on all 16 layers, games 1 to 63, classes 0 to 63 and 1 to 63 mouse buttons. Hidden assignments are included.
3. The order in which assignments were made doesn't change the text.
4. Any text that `decodeLink` accepts encodes back to exactly that text.
5. For any text, `decodeLink` returns a result and doesn't throw. Each case in the tables "Opens with something unknown" and "Refused" gives the result shown.
6. Every fixture with characters missing at the end, down to the empty text, is `damaged`.
7. A million characters (all `A`; `BBAF` and then all `_`) are refused at once, and the largest possible layouts come back equal: all 4,096 slots with 127 unknown bytes each, and with 16 four-byte characters each.
8. The text holds only `A`–`Z`, `a`–`z`, `0`–`9`, `-` and `_`, and never ends in `-` or `_`.
9. `fitMacroName` leaves a name that fits unchanged, cuts by code points, and replaces half a surrogate pair. A layout with a name that doesn't fit encodes as if it had been fitted.
10. `encodeLink` throws a `RangeError` for each case in the table "Throws".
11. After an edit to another key, a decoded layout with unknown parts still encodes all of them.
12. The lengths in ADR 0004 are the ones a test measures.
13. The tests can fail: each of these makes `npm test` fail, and the tester restores the file after each: not checking the end bits, dropping `fatal`, dropping `ignoreBOM`, treating the end of the text as `A`, leaving out hidden mouse buttons, leaving out `onUnknownKeys`, decoding the game as 1, and capping the mouse count at 20.
14. `link.ts` imports only from `src/core/`, and `dependencies` is still absent from `package.json`.
15. The ledger is as section 5 says.
16. `./scripts/gate.sh` passes.

## 7. Tests

### T-05a (merged)

- **Unit:** criteria 1 to 4. The test that expects `reset` to return `EMPTY_LAYOUT` itself becomes `toEqual`, and a second one covers a layout with a class.
- **Property:** `edits.test.ts` gets `setClass` as a sixth edit, with numbers from −1 to 64 and `NaN`. After every edit the class is the expected one, which covers criteria 2 and 3 in long sequences.

### T-05b, unit and property

- **Unit,** in `layout.test.ts`: criteria 5 to 9. Two tests that write a whole layout out (lines 91 and 130) need `game: 1` and an empty `onUnknownKeys`. In the draft those were the only two that failed.
- **Property,** in `edits.test.ts`: `bindable` also makes unknown kinds, with 0 to 4 bytes from few values, so that equal ones meet. The long sequences start from a layout with game 2 and one assignment on an unknown key. After every edit both are the same as before, except that a reset empties the map.
- The fixtures have no automatic test until T-05c. In T-05b the tester's Lua reader checks them.

### T-05b, fixtures

`link-v1.json` holds a name, the text, and the layout as plain data (`game`, `classId`, `mouseButtons`, and `bindings` as an object from slot to bindable). A `note` says that the file is never edited. It holds only things that have a number today: once 126 is a key, a text with key 126 gives another layout.

The new rules change none of these texts. All were encoded again by a new throwaway draft that had only this spec to go by, and came out the same. A separate Lua reader, run with LuaJIT and Lua 5.5, read them all back correctly.

| Name | Layout | Text |
|---|---|---|
| empty | no class, 5 buttons | `BBAFA` |
| one spell | class 8, 5 buttons; `0:KeyQ` spell 133 | `BBIFFOEBQ` |
| one macro | class 8, 5 buttons; `1:KeyE` macro `Pet` | `BBIFGRGKoMroA` |
| every kind | class 8, 5 buttons; `0:KeyQ` spell 133, `0:KeyE` item 294110, `1:KeyQ` spell 1337374, `2:Space` function 1, `4:F1` marker 8, `8:M4` marker 0, `15:WheelDown` macro `Burst` | `BBIFPThAUTMfN6PoqjQPSUINAVkFhcwXfcahOrk5ug` |
| hidden buttons | class 3, 2 buttons; `0:M2` spell 75, `0:M3` spell 1978, `15:M20` spell 5118 | `BBDCK9YOWAX3WcQDT_g` |
| unknown class, smallest and largest id | class 63, 1 button; `0:Backquote` spell 0, `0:Digit1` spell 2147483647 | `BB_BIAAA_____-A` |
| macro names | class 1, 20 buttons; macros on layer 0: `KeyA` empty, `KeyS` `Größe`, `KeyD` 🔥 16 times, `KeyF` `__proto__`, `KeyG` U+FEFF and then `<b>` | `BBBUNXYAj0dyw7bDn2UJwPCflKXwn5Sl8J-UpfCflKXwn5Sl8J-UpfCflKXwn5Sl8J-UpfCflKXwn5Sl8J-UpfCflKXwn5Sl8J-UpfCflKUJCvr7g5N7o3r6-Ed33d-eMR8A` |

In "macro names", `ö` and `ß` are single code points (U+00F6, U+00DF). Write U+FEFF as `\ufeff` in the JSON.

**Every key:** no class, 20 buttons; key number `i`, from 0 to 125, is on layer `i mod 16` with id `i`, and its kind is `spell`, `item`, `function` or `marker` for `i mod 4` = 0 to 3. The test builds this layout from the keys in `link-numbers.json`, so the fixture holds only the text:

```text
BBAUf4ABOCgnBgJwaCcHATg6CcHgTg-EECFOSinJgpyaKcnBTk6KcnhTk-MEEInRSTowk6NJOjhJ0dJOjxJ0fKCDFTspp2YadmmnZw07OmnZ407PnBADE4KicGInBqJwcRODqJweROD6QQI1OSqnJipyaqcnFTk6qcnlTk-sEEOTorJ0YydGsnRxk6OsnR5k6PtBBj07K6dmOnZrp2cdOzrp2edOz7wQBAnBYTgyE4NhODkJwdhOD0JwfiCBIU5LKcmSnJspyclOTspyelOT8wQREnRaToyk6NpOjlJ0dpOj1J0fqCDI07LadmWnZtp2ctOztp2etOz9wQBInBcTgzE4NxODmJwdxOD2JwfyCBJU5LqcmanJupyc1OTupye1OT-wQRMnReTozk6N5OjnJ0d5Oj3QgZOnZfTsz07N9Oznp2d9Oz3g
```

If the Lua reader or the new code disagrees with a text, work the case out by hand from section 2 before changing either. If the text is wrong, stop and report it.

### T-05b and T-05c, opens with something unknown

T-05b's tester uses this table and the next with the Lua reader. In T-05c both are ordinary tests, not fixtures: the results change when a number comes into use. Each text encodes back to itself.

| Case | Text | Layout, class 8 and 5 buttons unless it says otherwise |
|---|---|---|
| game 2 | `BCIFFOEBQ` | game 2; `0:KeyQ` id 133, kind `spell` |
| game 63 | `B_AFA` | game 63, no class |
| 21 mouse buttons | `BBAVA` | no class, 21 buttons |
| 63 mouse buttons | `BBA_A` | no class, 63 buttons |
| key 126 | `BBIFF_gA` | slot 126: spell 0 |
| the last slot, 4,095 | `BBIFHP_gA` | slot 4,095: spell 0 |
| kind 5 without bytes | `BBIFEKA` | `0:Backquote` kind 5, no bytes |
| kind 7 | `BBIFFP0AP8` | `0:KeyQ` kind 7, bytes 00 FF |
| all at once | `B___NThAUOf-W6oAgT_RVBldMr8Ro` | game 63, class 63, 63 buttons; `0:KeyQ` spell 133; `0:KeyW` kind 7, byte FF; slot 383 (layer 1, key 127) kind 5, bytes 01 02; slot 510 (layer 1, key 254) macro `Pet`; `15:M20` item 5 |

### T-05b and T-05c, refused

| Case | Text | Reason |
|---|---|---|
| nothing | (empty) | `damaged` |
| version 0 | `ABAFA` | `damaged` |
| version 2 | `CBAFA` | `newer` |
| version 2, then a character outside the alphabet | `C+` | `newer` |
| game 0 | `BAAFA` | `damaged` |
| 0 mouse buttons | `BBAAA` | `damaged` |
| slot 4,096, beyond layer 15 | `BBIFHQAAA` | `damaged` |
| slot 4,222, beyond layer 15 and with key number 126 | `BBIFHQfgA` | `damaged` |
| count 2, but one entry | `BBIFIAAA` | `damaged` |
| kind 7 with length 2, but one byte | `BBIFEOgAA` | `damaged` |
| a name of 17 letters | `BBIFEJRYWFhYWFhYWFhYWFhYWFhYWE` | `damaged` |
| byte FF in a name | `BBIFEIf8` | `damaged` |
| `/` written in two bytes (C0 AF) | `BBIFEImBXg` | `damaged` |
| `/` written in three bytes (E0 80 AF) | `BBIFEIvBAV4` | `damaged` |
| half a surrogate pair in a name (ED A0 BD) | `BBIFEIvbQXo` | `damaged` |
| above U+10FFFF (F4 90 80 80) | `BBIFEIz0kICAA` | `damaged` |
| a character cut short (E2 82) | `BBIFEInFBA` | `damaged` |
| an end that isn't 0 | `BBAFB` | `damaged` |
| one character too many | `BBAFAA` | `damaged` |
| characters outside the alphabet | `BB+FA`, `BBAFA=`, `BBAFA` and a space | `damaged` |

These open, and show that the hand-made texts around them fail for the reason given: `BBIFEAA` (spell 0 on key 0), `BBIFEIvbP34` (a macro named U+D7FF, bytes ED 9F BF) and `BBIFEIz0j7-_A` (a macro named U+10FFFF, bytes F4 8F BF BF).

**How the texts in both tables were checked:** the refused texts and the ones with a single unknown entry were built from raw bits by a third script, without the encoder. The draft and the Lua reader gave the result shown for all of them. The two readers also agreed on 124,992 other texts: changed links, random characters, and macro names with every first byte of UTF-8 and the edges of the bytes after it.

### T-05c, throws

| In the layout | Values |
|---|---|
| an id | −1, 1.5, `NaN`, 2 ** 31 |
| the game, the mouse count | 0, 64 |
| the class | 64 |
| an unknown kind | kind number 4 or 8, a byte 256, 128 bytes |
| a slot number in `onUnknownKeys` | 15 (a key that we know), 4,222 |

### T-05c, properties

- **Round trip and order** (criteria 2, 3 and 8): up to 60 different slot numbers from 0 to 4,095, so about half are on unknown keys, and the same assignments added in reverse. Ids from `fc.nat()`, small ones, and the edges 0, 1 and `MAX_ID`. Names from `fc.string({ unit: 'binary', maxLength: 16 })`. Unknown kinds with 0 to 127 bytes.
- **Changed links** (criteria 4 and 5): take a fixture or a text with something unknown, remove up to three characters at a random place and insert up to four from the alphabet. The result is refused, or encodes back to itself. Use 1,000 runs; 3,000 took about 0.1 seconds in the draft, and about 7% were accepted. Purely random text almost never opens, so on its own it would prove little.
- **Any text** (criterion 5): `fc.string({ unit: 'binary' })`, and random alphabet characters after `BBAF`.
- `await` every `fc.assert`. Without `size: 'max'`, fast-check keeps lists and strings near 10 whatever the maximum is. Its records have no prototype, so compare with `toEqual`, not `toStrictEqual`.

### T-05c, lengths

For criterion 12: class 8, 20 buttons, `n` binds. Bind `i`, from 0, is on place `⌊i × 2016 / n⌋` of all slots, counted layer by layer in `KEY_ORDER`. The first 18 are macros named `Sixteen letters!`, the rest spell 1337374. With `https://ulkden.github.io/wow-keybinder/#` in front, 120 binds give 1,099 characters, 250 give 1,805, 266 give 1,896 and 267 give 1,902.

**Browser:** none in any of the PRs, since the page doesn't use the code yet. T-12a opens a fixture in all three browsers.

## 8. Out of scope

- Reading and writing the page address, messages for refused links, and history entries (T-12a). The length warning (T-12b).
- Showing what is missing: the placeholder, the messages, and whether a layout of an unknown game can be edited. Section 4's ledger lines give each task what it needs.
- Class names and icons (T-06b), the class page (T-08), and what the menu shows for no class or an unknown one (T-10a).
- The numbers of game functions (T-06d).
- The macro dialog (T-11c).
- An addon, a Lua file in the repo, and a table from our key numbers to the game's binding names.
- Redo: the brief asks only for undo. The owner was told and hasn't answered.
- A fifth modifier, a second game, and a checksum.

**For T-12a:** pass the text without `#`, and treat an empty one as "no layout" before decoding. After a refusal, don't write to the address until the user has chosen to start a new layout, or their link is gone. The text for `newer` says that the link was made by a newer version of the page or is damaged, and suggests a reload. The message about unknown parts is described in the ledger line. **For T-09a and T-11c:** isolate the text direction of a macro name (`<bdi>`), so that right-to-left characters can't rearrange what is next to it.

## 9. What only a person can check

Nothing, so there is no `manual-test` issue. Issue [#5](https://github.com/ulkden/wow-keybinder/issues/5) already showed that a 1,900-character link of these characters stays clickable in Discord.

## Unconfirmed, and how to settle it

| Point | Settle by |
|---|---|
| Forever uses the usual class numbers. The wiki lists them for the game in general | Not needed for the format: the numbers are ours once fixed. T-06b compares them with the client's class table. If they differ, only an addon has to translate |
| Forever's interface also stops macro names at 16 characters | Not needed: 16 is our limit. A longer name from a later addon would be cut |
| The draft behind the texts and lengths ran only under Node 26, outside Vitest | T-05c's fixtures and length test. CI runs Node 24 |
| The line counts of the split: `link.ts` (199) and the change to `layout.ts` (40) are measured, the tests and the description are estimated | The PRs. If T-05c goes well past 390, the implementer says so in the PR; it isn't split again |
