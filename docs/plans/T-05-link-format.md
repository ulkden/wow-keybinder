# T-05: link format

## 1. Goal and tier

Turn a layout into the text after the `#` of a link, and back. The text is short, the same layout always gives the same text, and a Lua addon can read and write it.

**Tier A:** released links must open forever, so a mistake here can't be corrected later.

**Decided by the owner, 2026-12-26:** the link holds the chosen class (ADR 0004 is amended); the limit stays 1,900 characters for the full address; no compression library; no redo.

### Split

The whole task is about 550 changed lines, so it becomes two PRs, both from this spec. The implementer changes the ledger:

| ID | Task | Tier | Needs | Lines, about |
|---|---|---|---|---|
| T-05a | Class in the layout, fixed numbers for links, and the nits from T-04a | A | T-04a | 150 |
| T-05b | Link format: encode, decode, its description and fixtures | A | T-05a | 400, of which 100 are the description |

- T-05a stays on `feat/T-05-link-format`. T-05b uses `feat/T-05b-link-format`.
- T-12a now needs T-05b.
- Only T-05b touches `docs/adr/`, so only that PR waits for the owner.
- T-05b is still over 300 lines. Code, tests and description stay together, because each is checked against the others.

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
| game | 6 | 1 = World of Warcraft: Forever |
| class | 6 | 0 = none chosen, otherwise the class number |
| mouse buttons | 6 | 1 to 20 |
| count | num(4) | how many entries follow |
| entries | | one for each assignment, in rising order of slot number |
| end | 2 or more | two 0 bits, then 0 bits up to a whole character. Nothing follows |

The first four fields are one character each, so an empty Forever link is `BBAFA`.

The two extra 0 bits keep `-` and `_` out of the last place. GitHub's Markdown leaves a `_` at the end out of a link ([GFM, 6.9](https://github.github.com/gfm/#autolinks-extension-)), and other programs may do the same.

**An entry:**

| Field | Bits | Meaning |
|---|---|---|
| gap | num(4) | how many slot numbers were skipped since the entry before. For the first entry, its slot number |
| kind | 3 | see below |
| id | num(5) | every kind except `macro`: 0 to 2,147,483,647 |
| length, name | num(3), then 8 each | `macro` only: the number of bytes, then the name in UTF-8 |

**Slot number** = layer × 256 + key number. **Layer** is the sum of the held modifiers: Shift 1, Ctrl 2, Alt 4, Command 8.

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

This is the order on the board, which makes the table easy to check. It is not taken from `KEYS`.

- **Kinds:** `spell` 0, `item` 1, `function` 2, `marker` 3, `macro` 4. 5 to 7 are free.
- **Classes**, the game's own numbers: Warrior 1, Paladin 2, Hunter 3, Rogue 4, Priest 5, Shaman 7, Mage 8, Warlock 9, Druid 11. 6, 10, 12 and 13 are classes that Forever doesn't have.
- **Ids:** a spell or item has the game's id. Each spell rank is its own spell, so the id gives the exact rank. A marker is 1 to 8 in the game's order (Star, Circle, Diamond, Triangle, Moon, Square, Cross, Skull), and 0 is "clear the marker". A function's number comes from our data files (T-06d).

### Macro names

At most 16 characters, counted as Unicode code points, so at most 64 bytes. The game's interface has the same limit ([wiki](https://warcraft.wiki.gg/wiki/API:EditMacro)). Any other text is allowed, including an empty name, markup and right-to-left text. The page renders names as text (N3).

### What a reader does with things it doesn't know

| Found | Result | After encoding again |
|---|---|---|
| An id that the data doesn't have | opens; the page shows a placeholder | unchanged |
| A class number that the page doesn't have | opens | unchanged |
| Assignments on hidden mouse buttons | opens; they stay hidden | unchanged |
| A higher version or game, a mouse count above 20, a key number above 125, a kind above 4 | refused as `newer` | – |
| Anything else that breaks a rule above | refused as `damaged` | – |

- **`newer` refuses the whole link.** Opening the rest would drop assignments without saying so, and the next edit would make that permanent. Only an out-of-date page or addon can meet this, because each new page knows every number the older ones used. Nothing is lost: the link still holds everything.
- So a new key, kind, class, game or mouse button doesn't need a new version. A change to the fields does.
- 0 as the version, game or mouse count is `damaged`.
- The first problem from the left decides. A wrong character can therefore look like `newer`, so T-12a's message has to allow for both.
- **Readers are strict:** a slot beyond layer 15, bytes that aren't valid UTF-8, a name over 16 characters, an end that isn't all 0 bits, missing or extra characters are all `damaged`. That is why every text that opens gives exactly the same text when encoded again.

### Bounds

Every field has a largest size. Slot numbers only rise and stop at 4,095, so a reader handles at most 4,096 entries, whatever the count says. It reads from the left and stops at the first problem, so the length of a hostile text doesn't matter. No separate limit on the text is needed. A layout over 1,900 characters still opens (ADR 0004, decision 7).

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

## 3. T-05a: files and design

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
| `src/core/link.ts` | New |
| `src/core/link.test.ts` | New |
| `src/core/fixtures/link-v1.json` | New: the texts in section 6 and their layouts |
| `docs/link-format.md` | New: section 2, written for someone who doesn't know this repo |
| `docs/adr/0004-the-link-is-the-save.md` | See below |
| `docs/plans/README.md` | T-05a merged; T-05b in review with its PR; "Resume here" names T-06a |

```ts
export const MAX_ID = 2 ** 31 - 1; // T-06a's validation uses it too
export const MAX_MACRO_NAME = 16;

export type LinkResult =
  | { readonly ok: true; readonly layout: Layout }
  | { readonly ok: false; readonly reason: 'newer' | 'damaged' };

export function encodeLink(layout: Layout): string;
export function decodeLink(text: string): LinkResult;
export function fitMacroName(text: string): string;
```

- **`fitMacroName`** makes any text a name that fits: half a surrogate pair becomes U+FFFD, then the first 16 code points are kept. `encodeLink` applies it, so what a person types never makes encoding fail. T-11c's dialog uses it too, so the name on screen is the one in the link. `maxlength` alone isn't enough: it counts UTF-16 units and can cut an emoji in half.
- **`encodeLink` throws a `RangeError`** for an id that isn't whole or is outside 0 to `MAX_ID`, and for a class or mouse count that doesn't fit. Those can only come from a mistake in the data or the code, and a wrong link would be worse.
- **Order:** go through the layers and `KEY_ORDER` and look each slot up. That sorts the entries without parsing slot strings.
- **Slots are built only with `slotOf`** when decoding, from a layer found in `LAYERS`.
- `decodeLink` wraps the reader in `try`/`catch`, so nothing can escape, including `TextDecoder`'s `TypeError`.
- `TextEncoder` and `TextDecoder` are allowed in `src/core/` by the lint rules (checked).

Traps found while drafting:

- `ALPHABET.indexOf(text.charAt(i))` is **0** past the end, because `indexOf('')` is 0. The text would seem to go on with `A`s, and cut links would open.
- `new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })` needs both options. Without the first, bad bytes turn into U+FFFD. Without the second, a leading U+FEFF is dropped. Either way the text changes when encoded again.
- Bit operators work on signed 32 bits. Build numbers with `* 2 +`.
- `String.prototype.toWellFormed` isn't in our `lib` (ES2023). `/\p{Surrogate}/gu` matches exactly the lone halves.

### ADR 0004

- **Status:** Accepted; `docs/link-format.md` describes the format. Amended 2026-12-26: the class.
- **Decision 4:** "**Contents:** the class, the mouse button count, ids (spell, item, game function, marker) and macro names. Each spell rank has its own id, so the id gives the exact rank. Icons and names come from the data files."
- **Decision 6,** second half: "An unknown id decodes to a placeholder, and it and an unknown class number survive being encoded again. A link with a version, game, key or kind that the page doesn't know was made by a newer page: it is refused whole, so nothing is dropped unnoticed."
- **First consequence,** replacing the estimates: "Measured, with the site address (40 characters), every id as large as today's largest spell id (1,337,374), and 18 macros with 16-letter names, spread evenly over all keys and layers: **120 binds take 1,099 characters and 250 take 1,805.** The most that fit in 1,900 are 266. Beyond that the layout gets the warning." The line that said 250 binds are over the limit goes.

## 5. Acceptance criteria

### T-05a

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

1. Every fixture decodes to its layout and encodes to its text. The texts are copied from section 6, not generated by the new code.
2. Any layout made of known keys, ids from 0 to 2,147,483,647, names that fit, classes 0 to 63 and 1 to 20 mouse buttons comes back equal, hidden assignments included.
3. The order in which assignments were made doesn't change the text.
4. Any text that `decodeLink` accepts encodes back to exactly that text.
5. For any text, `decodeLink` returns a result and doesn't throw. Each case in the "Refused" table gives the reason shown.
6. Every fixture with characters missing at the end, down to the empty text, is `damaged`.
7. A million characters (all `A`; `BBAF` and then all `_`) are refused at once, and the largest possible layout (all 2,016 slots with 16 four-byte characters each) comes back equal.
8. The text holds only `A`–`Z`, `a`–`z`, `0`–`9`, `-` and `_`, and never ends in `-` or `_`.
9. `fitMacroName` leaves a name that fits unchanged, cuts by code points, and replaces half a surrogate pair. A layout with a name that doesn't fit encodes as if it had been fitted.
10. `encodeLink` throws a `RangeError` for the ids −1, 1.5, `NaN` and 2 ** 31.
11. **The description is enough:** the tester writes a reader in Lua from `docs/link-format.md` alone, before opening `link.ts` or this spec's section 4, and it reads every fixture correctly. `luajit` is closest to the game's Lua 5.1. The reader stays out of the repo.
12. The lengths in ADR 0004 are the ones a test measures, and the ADR is as section 4 says.
13. The tests can fail: each of these makes `npm test` fail, and the tester restores the file after each: not checking the end bits, dropping `fatal`, dropping `ignoreBOM`, treating the end of the text as `A`, and leaving hidden mouse buttons out.
14. `link.ts` imports only from `src/core/`, and `dependencies` is still absent from `package.json`.
15. The ledger is as section 4 says.
16. `./scripts/gate.sh` passes.

## 6. Tests

### T-05a

- **Unit:** criteria 1 to 4. The test that expects `reset` to return `EMPTY_LAYOUT` itself becomes `toEqual`, and a second one covers a layout with a class.
- **Property:** `edits.test.ts` gets `setClass` as a sixth edit, with numbers from −1 to 64 and `NaN`. After every edit the class is the expected one, which covers criteria 2 and 3 in long sequences.

### T-05b, fixtures

`link-v1.json` holds a name, the text, and the layout as plain data, with assignments as an object from slot to bindable. A `note` says that the file is never edited.

These texts come from a throwaway draft written before the real code. A separate Lua reader, run with LuaJIT and Lua 5.5, read them all back correctly.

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

If the new code disagrees with a text, work the case out by hand from section 2 before changing either. If the text is wrong, stop and report it.

### T-05b, refused

These are ordinary tests, not fixtures: a `newer` text can become valid later.

| Case | Text | Reason |
|---|---|---|
| nothing | (empty) | `damaged` |
| version 0 and 2 | `ABAFA`, `CBAFA` | `damaged`, `newer` |
| game 0 and 2 | `BAAFA`, `BCAFA` | `damaged`, `newer` |
| 0 and 21 mouse buttons | `BBAAA`, `BBAVA` | `damaged`, `newer` |
| kind 5 | `BBIFEKA` | `newer` |
| key 126 | `BBIFF_gA` | `newer` |
| slot 4,096, beyond layer 15 | `BBIFHQAAA` | `damaged` |
| count 2, but one entry | `BBIFIAAA` | `damaged` |
| a name of 17 letters | `BBIFEJRYWFhYWFhYWFhYWFhYWFhYWE` | `damaged` |
| byte FF in a name | `BBIFEIf8` | `damaged` |
| `/` written in two bytes | `BBIFEImBXg` | `damaged` |
| half a surrogate pair in a name | `BBIFEIvbQXo` | `damaged` |
| an end that isn't 0 | `BBAFB` | `damaged` |
| one character too many | `BBAFAA` | `damaged` |
| characters outside the alphabet | `BB+FA`, `BBAFA=`, `BBAFA` and a space | `damaged` |

`BBIFEAA` (spell 0 on key 0) is valid; it shows that the hand-made texts around it fail for the reason given.

### T-05b, properties

- **Round trip and order** (criteria 2, 3 and 8): up to 60 assignments over all keys and layers, and the same ones added in reverse. Ids from `fc.nat()`, small ones, and the edges 0, 1 and `MAX_ID`. Names from `fc.string({ unit: 'binary', maxLength: 16 })`.
- **Changed links** (criteria 4 and 5): take a fixture, remove up to three characters at a random place and insert up to four from the alphabet. The result is refused, or encodes back to itself. Use 1,000 runs; 3,000 took well under a second in the draft, and about 9% were accepted. Purely random text almost never opens, so on its own it would prove little.
- **Any text** (criterion 5): `fc.string({ unit: 'binary' })`, and random alphabet characters after `BBAF`.
- `await` every `fc.assert`. Without `size: 'max'`, fast-check keeps lists and strings near 10 whatever the maximum is. Its records have no prototype, so compare with `toEqual`, not `toStrictEqual`.

### T-05b, lengths

For criterion 12: class 8, 20 buttons, `n` binds. Bind `i`, from 0, is on place `⌊i × 2016 / n⌋` of all slots, counted layer by layer in `KEY_ORDER`. The first 18 are macros named `Sixteen letters!`, the rest spell 1337374. With `https://ulkden.github.io/wow-keybinder/#` in front, 120 binds give 1,099 characters, 250 give 1,805, 266 give 1,896 and 267 give 1,902.

**Browser:** none in either PR, since the page doesn't use the code yet. T-12a opens a fixture in all three browsers.

## 7. Out of scope

- Reading and writing the page address, messages for refused links, and history entries (T-12a). The length warning (T-12b).
- Class names and icons (T-06b), the class page (T-08), and what the menu shows for no class or an unknown one (T-10a).
- The numbers of game functions (T-06d).
- The macro dialog (T-11c).
- An addon, a Lua file in the repo, and a table from our key numbers to the game's binding names.
- Redo.

**For T-12a:** pass the text without `#`, and treat an empty one as "no layout" before decoding. After a refusal, don't write to the address until the user has chosen to start a new layout, or their link is gone. The text for `newer` says that the link was made by a newer version of the page or is damaged, and suggests a reload. **For T-09a and T-11c:** isolate the text direction of a macro name (`<bdi>`), so that right-to-left characters can't rearrange what is next to it.

## 8. What only a person can check

Nothing, so there is no `manual-test` issue. Issue [#5](https://github.com/ulkden/wow-keybinder/issues/5) already showed that a 1,900-character link of these characters stays clickable in Discord.

## Unconfirmed, and how to settle it

| Point | Settle by |
|---|---|
| Forever uses the usual class numbers. The wiki lists them for the game in general | Not needed for the format: the numbers are ours once fixed. T-06b compares them with the client's class table. If they differ, only an addon has to translate |
| Forever's interface also stops macro names at 16 characters | Not needed: 16 is our limit. A longer name from a later addon would be cut |
| The draft behind the texts and lengths ran only under Node 26, outside Vitest | The fixtures and the length test. CI runs Node 24 |
