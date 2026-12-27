# T-09b2: marks on combinations that a system takes

## 1. Goal and tier

A combination that macOS or Windows uses itself, or that the game refuses, gets a sign on its key. The key's name and the line below the keyboard say which system it is and what it does there: "Ctrl+Up Arrow, macOS: opens Mission Control". It can be assigned like any other.

**Tier B:** UI and a hand-written list. No link depends on it, and all of it can change later.

**One PR,** on `feat/T-09b2-system-marks`. A complete draft came to 240 changed lines of code and tests; the documents add about 45.

**Settled by the owner:** marked with the system's name, still assignable, no whole layer blocked, Command shown to everyone.

## 2. Files

| File | Change | Lines, about |
|---|---|---|
| `src/core/system-shortcuts.ts` | New: the list and `systemNote` | 95 |
| `src/core/system-shortcuts.test.ts` | New | 30 |
| `src/core/describe.ts` | `fullName` takes a note | 5 |
| `src/ui/Key.svelte` | `note`, and the sign | 20 |
| `src/ui/Keyboard.svelte` | Passes the note on; the line | 10 |
| `src/ui/Keyboard.test.ts` | One case | 11 |
| `e2e/system-shortcuts.spec.ts` | New | 58 |
| `e2e/keyboard.spec.ts`, `e2e/layers.spec.ts` | Names that now have a note | 13 |
| `docs/data-sources.md` | Section 4 | 25 |
| `docs/plans/README.md` | Section 9 | 20 |

## 3. Design

### Core

```ts
/** By modifiers and `KeyId`, in the order of `withModifiers`. */
export const SYSTEM_SHORTCUTS = {
  macOS: { 'Ctrl+ArrowUp': 'opens Mission Control', … },
  Windows: { PrintScreen: 'takes a screenshot', 'Alt+F4': 'closes the window', … },
} as const satisfies Record<string, Readonly<Record<string, string>>>;

/** "macOS: opens Mission Control", or `undefined`. Such a combination can be assigned all the same. */
export function systemNote(layer: Layer, key: KeyId): string | undefined;
```

- The lookup is `withModifiers(layer, key)` with the key's **id**, so "Ctrl+ArrowUp". A test catches a misspelt row.
- With two systems, macOS comes first and a comma separates them.
- **Exact combinations only.** Shift+Ctrl+Up Arrow has no note, because no source names it.
- `fullName(key, bindable, names, note?)` puts the note last: "Ctrl+Up Arrow, Fireball (Rank 4), macOS: opens Mission Control".
- `assign`, `swap` and `clear` know nothing about notes. Nothing goes into the layout or the link.

### The sign

- **"!" at the top right of the key,** 12 px, bold. The label is at the top left, the short text at the bottom left and the rank at the bottom right, so this is the only free corner.
- Drawn by CSS on the button itself, no new element: `class={['slot', { noted: note }]}` and

  ```css
  .noted::before {
    content: '!';
    position: absolute;
    top: 0;
    right: 0;
    padding: 0 3px;
    background: var(--color-well); /* over a long label, and later over an icon */
    color: var(--color-text-warning);
    font-weight: bold;
  }
  ```

  `::after` stays free for the theme's tick.
- **Tokens:** `--color-text-warning` on `--color-well`, 9.55:1. That pair is already in `tokens.test.ts`, so no token, pair or component style changes. The sign's shape and the name carry the meaning, not the colour (N5).
- It covers the end of three long labels: "Print", "Delete" and "Num Lock". The name has them in full.
- **A selected key** (from T-11a on) shows its tick on the same spot, over the sign. The name and the line still say it. T-11a decides whether the sign moves (section 9).
- Tested and only documented rows look the same.

### Names, line and keyboard path

- **Accessible name:** key, assignment, note. No `title`, no live region.
- **The line below the keyboard** says the same as the name. For an empty key it now shows the name if there is a note, and stays empty if not:

  ```ts
  if (!current || !isShown(current)) return '';
  const bindable = bindings.get(slotOf(layer, current));
  const note = systemNote(layer, current);
  if (!bindable && !note) return '';
  return fullName(withModifiers(layer, keyName(current).name), bindable, names, note);
  ```
- **Keyboard path:** unchanged. No new Tab stop; the arrow keys reach marked keys like all others, and the line follows the focus.
- **N8:** `Key` gets one more string, `note={systemNote(layer, box.key)}`, never the list or the layout. The note depends on the layer only, so an edit doesn't touch it.
- **Keep in `Key.svelte`:** `scroll-margin-inline`; `scrollIntoView` on focus only when `:focus-visible`; `focus()` on a click; one Tab stop.

## 4. The list

`docs/data-sources.md` is the record; the code follows it. Every row has its source there.

### How Apple's page is read

Apple's page (published 2026-09-14) mixes shortcuts of the system with those of the Finder and of text fields. A row is taken when all of these hold:

1. It is a key of our keyboard with Shift, Ctrl, Alt or Command. Not with Fn, the power button, brightness, volume, a double press, or a click or drag.
2. The page says that it acts on the system, the screen, the login, the input, or an app and its windows as a whole. Not on a file, a folder, text, a document or a control inside a window.
3. It isn't under "Text-editing shortcuts", whose behaviour "may vary with the app you're using", and isn't said to work in the Finder only.
4. The page doesn't say that a player has to turn it on first. That leaves out Ctrl+Alt+Command with 8, Comma and Period.

So these stay out, among others: Command with C, V, X, Z, A, F, O, P, S, T and Comma; all of the Finder's folders and views; Command with arrows; Shift+Command+Slash (Help menu, under text editing); Shift+Ctrl+Tab (moves between controls).

Microsoft's two pages are read by the same rules. Combinations with the Windows key have no layer of their own on Windows, so they are left out.

### Rows that are in the table already: 35 for macOS, 9 for Windows

All rows whose verdict is "mark". Wording for the four that need care:

| Combination | Note | Why |
|---|---|---|
| Ctrl+Tab | macOS: doesn't work in the game | tested; no source says that macOS takes it |
| Ctrl+M1 | macOS: refused by the game | tested |
| Ctrl+Space | macOS: switches the input source if you use several, Windows: switches Chinese input | it did work in the owner's test |
| Ctrl+Alt+Space | macOS: switches the input source if you use several | the same shortcut |

### New rows, all documented only

| Combination | Note | Source |
|---|---|---|
| Shift+Alt+Command+Q | macOS: logs out at once | [Apple] |
| Shift+Command+6 | macOS: asks Siri | [Apple] |
| Alt+Command+D | macOS: shows or hides the Dock | [Apple] |
| Shift+Ctrl+F6 | macOS: moves the focus to the previous panel | [Apple] |
| Shift+Command+Grave | macOS: switches the window | [Apple] |
| Alt+Command+Grave | macOS: moves the focus to the window drawer | [Apple] |
| Alt+Command+F5 | macOS: opens the Accessibility Shortcuts | [Apple] |
| Shift+Ctrl+Command+3 and 4 | macOS: takes a screenshot | [Shots] |
| Print Screen alone | Windows: takes a screenshot | [Microsoft] |
| Left Win, Right Win alone | Windows: opens the Start menu | [Microsoft] |
| Alt+Print Screen | Windows: takes a screenshot | [Microsoft] |
| Shift+Alt+Print Screen | Windows: switches High Contrast | [Sticky] |
| Shift+Alt+Num Lock | Windows: switches Mouse Keys | [Sticky] |
| Shift+Num Pad 0 to 4, 6 to 9 | Windows: acts as Insert if Num Lock is on (End, Down Arrow, Page Down, Left Arrow, Right Arrow, Home, Up Arrow, Page Up) | [NumLock] |

That makes **44 rows for macOS and 24 for Windows.** Marked keys on layers 0 to 15: 3, 9, 15, 2, 5, 2, 3, 0, 7, 7, 3, 2, 8, 1, 0, 0.

New links: `[Shots]` https://support.apple.com/en-us/102646, `[NumLock]` https://devblogs.microsoft.com/oldnewthing/20040906-00/?p=37953

### What evidence a row needs

- An official page of Apple or Microsoft that names the combination, or a test in the game, linked. Not a forum, not memory.
- **"Tested"** only for what was pressed in the game, with the system and the build. All else is "documented only".
- A row whose test shows that WoW gets the key all the same **stays** if the system also acts on it, and goes if the system does nothing.

### The drawn modifier keys: not marked

"Shift+Left Shift" gets no note. What is known:

- The client's own Lua code (build 1.60.1.71619, `BindingUtil.lua` and `Blizzard_Keybindings.lua`, branch `forever` of [Gethe/wow-ui-source]) skips Shift, Ctrl, Alt and Command as the key of a binding, left and right, on every layer. So they probably can't be bound in the Key Bindings window at all.
- The same code also skips M1 and M2, yet the owner's test ([#4]) says that the window accepts them. So the code alone isn't enough evidence.
- It would be a rule of the game about eight keys, not of a system about a combination.

The issue in section 8 settles it. If the game refuses them, a follow-up says so on all 16 layers. The Windows key alone is marked, because Microsoft documents what it does.

### Changes to `docs/data-sources.md`

1. "Marking rule (T-09b)" becomes "Marking rule", and says that the list is `src/core/system-shortcuts.ts`, and that a new row goes into the table first.
2. The new rows above. In the row for Command+H, M, W and the like nothing changes. The table keeps its words; the code has the short ones.
3. "The single-key rows are a selection…" is replaced by the four reading rules and the date of Apple's page.
4. "Unconfirmed, for T-09b to check" becomes "Unconfirmed", with a link to [#51](https://github.com/ulkden/wow-keybinder/issues/51).
5. One line each for the drawn modifier keys and for Shift with the number pad: Microsoft's blog says that Shift overrides Num Lock; what WoW receives is untested. Num Pad 5 and Num Pad Period aren't marked, because the post doesn't name them.

## 5. Acceptance criteria

**(U)** unit, **(B)** browser test on the page as it ships, **(H)** the build of section 5 of [the T-09b spec](T-09b-modifier-layers.md), **(R)** by reading.

1. (U) Every row in `SYSTEM_SHORTCUTS` is a combination of one of the 16 layers and a key, spelled as `withModifiers` gives it.
2. (U) `systemNote` gives the notes of section 4 for Ctrl with Up Arrow, M1, Tab and Space, Alt+F4, Shift+Alt+Command+Q, Left Win and Shift+Num Pad 7. It gives `undefined` for Up Arrow alone, Shift+Ctrl+Up Arrow, Ctrl+M2, Shift+Num Pad 5 and Shift+Left Shift.
3. (R) The code and the table in `docs/data-sources.md` have the same rows, 44 and 24. Each has a source, and the tester finds five of the new ones on the linked pages.
4. (U) With a macro on Ctrl+Up Arrow, the key is named "Ctrl+Up Arrow, macro Burst, macOS: opens Mission Control" and has the sign's class. Empty Ctrl+M1 has it too; Ctrl+Q doesn't.
5. (B) On the base layer, exactly Print Screen, Left Win and Right Win show the sign. With Ctrl on, 15 keys do, among them Esc, Up Arrow, Spacebar and M1.
6. (B) The line says the full name for a marked empty key under the pointer and with the focus, and is empty for an unmarked empty key.
7. (B) axe finds nothing with Ctrl on. The other browser tests pass; only the names in section 6 change.
8. (H) `put` on Ctrl+Up Arrow changes elements of that key only. Then pressing Shift changes one `aria-pressed`, the 111 names, the class of 13 keys, what stands on keys whose assignment differs, and the line. Nothing else.
9. (H) With a spell of rank 4 on Print Screen, Ctrl+Alt+Delete and Shift+Alt+Num Lock, the sign, the short text and the rank are all readable and don't touch, in three browsers.
10. (R) The points under "Keep in `Key.svelte`"; no `Key` gets the list, the layout or the map; nothing is stored (N2); no `{@html}` (N3).
11. Each of these makes a test fail, and the tester restores the file after each. In `npm test`: "Alt+Ctrl+Delete" in place of "Ctrl+Alt+Delete"; the note left out of the `aria-label`; the keys read the notes of layer 0; no class; only the first system's note. In `npm run e2e`, after a build: no "!"; the line ignores an empty marked key; the line without the note.
12. The initial JavaScript is under 26 KB gzipped (24.5 in the draft).
13. `src/theme/`, `src/core/layout.ts`, `layers.ts`, everything about links, `src/data/`, `package.json`, the lockfile and the configuration files are unchanged.
14. The ledger is as section 9 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

## 6. Tests

- **Unit:** criteria 1 and 2 in `system-shortcuts.test.ts`, criterion 4 in `Keyboard.test.ts`.
- **Property:** none. Criterion 1 goes through every layer and key.
- **Browser** (`e2e/system-shortcuts.spec.ts`): criteria 5 to 7. Read the sign with `getComputedStyle(key, '::before').content`. Hover an unmarked key first, because the first move of the mouse only sets the position. Save a picture with Ctrl on for the design review.
- **Existing tests that change:**
  - `keyboard.spec.ts`, "draws all 104 keys": the names of Print Screen, Left Win and Right Win get their notes, from a small map. The list splits at ":", so they can't go into it.
  - `layers.spec.ts`: use F1 (index 1) in place of Esc in the loop and for "Alt+Esc", because Esc is marked on four layers. F1 is marked on none.

## 7. Out of scope

Assigning (T-11a), a warning while assigning, the sign beside the tick (T-11a), a filter or setting for the player's own system, detecting the system, marks for the drawn modifier keys, shortcuts of other programs (Discord, graphics drivers), what an empty combination does in the game ([#51](https://github.com/ulkden/wow-keybinder/issues/51)), and the phone view (T-14a).

## 8. What only a person can check

Two `manual-test` issues. Neither holds up the merge.

1. **The page.** *Expected:* it is clear that "!" is a hint and not a ban. *Steps:* open the live page, choose a class, press Ctrl, Shift, and Alt with Command. Point at marked keys, walk through them with the arrow keys, then listen with VoiceOver and, if there is a Windows PC, NVDA. *Checklist:* the sign is easy to see and doesn't shout; without pointing at a key, it is clear enough what "!" means; the text on the line is understandable; nine signs on the number pad with Shift aren't annoying on a Mac; the names aren't too long to listen to.
2. **The game.** *Expected:* unknown. *Steps:* in the Key Bindings window, bind a free function to each combination, press it, and see whether the game or the system reacts. Put the old bindings back. *Checklist, on a Mac:* Left Shift alone, and Left Shift while the right one is held: does the window accept it? Ctrl with Down, Left, Right and F3; Shift+Ctrl+Up; Shift+Ctrl+Tab; Shift+Ctrl+M1; Command+H, Command+M and Alt+Command+D. Command+Q and Command+W last, because they may close the game. *On Windows:* Shift+Num Pad 1, 5 and Period with Num Lock on and off, and Shift+Ctrl+Num Pad 1; Alt+F4 last; Ctrl+Shift+Esc; Print Screen.

## 9. Ledger

1. T-09c2: `merged` ([#54](https://github.com/ulkden/wow-keybinder/pull/54)). T-09b2: `in review`, with its link. "Resume here" names **T-10a**; the two tasks that wait for the owner stay.
2. Remove the nit "For T-09b2".
3. New, for T-11a: the tick of a selected key covers the "!" of a marked one. Look at it, and move the sign beside the tick if it is missed. Assigning to a marked key works like any other; add one to the browser tests.
4. New, for T-13a: the "!" has a dark ground so that it can stand on an icon. Check it on the lightest one.
5. New, after the second issue of section 8: if the game refuses the drawn modifier keys, say so on them; correct rows that the test disproves, in `docs/data-sources.md` first.
6. From the reviews of PR #54:
   - For T-11a: criteria 11 and 12 in section 4 of [the T-09c spec](T-09c-mouse-buttons.md) (the line for a removed button; which elements change) have no committed test.
   - For T-12a or sooner: the case with 40 buttons in `src/ui/Keyboard.test.ts` doesn't check the number beside the row or the limit on +. Pass `onstep`, and check the status and `aria-disabled`.

## 10. Decisions taken without the owner

None is hard to reverse. They are in the owner's review list too.

| Question | Options | Choice and reason | Settled by |
|---|---|---|---|
| What is the sign, and where? | "!" at the top right; "Mac" and "Win" as text; a dashed border | "!" at the top right: the only free corner. "Mac" doesn't fit beside "Esc", and a selected key changes its border | the eye |
| Where is the system's name? | in the key's name and on the line; also in a legend that is always visible | Name and line: pointing at a key explains the sign, and the page has about 15 px left at 1280 × 720 | the eye |
| What does the note say? | "macOS: opens Mission Control"; "taken by macOS" | What the system does: the player sees whether it matters to them, and "taken" isn't proven for most rows | the owner's word |
| Does the assignment or the note come first in the name? | assignment; note | Assignment: it is what people listen for | a screen reader user |
| What does the line say for an empty marked key? | name and note; nothing | Name and note, or the sign would stay unexplained | the eye |
| Do tested and only documented rows look the same? | yes; two signs | Yes: only a handful is tested, and a player can't act on the difference. `docs/data-sources.md` keeps it | the owner's word |
| Which of Apple's shortcuts count? | the four rules in section 4; all of them | The rules: with the Finder's and the text fields' shortcuts, most Command keys would be marked although they do nothing in the game | the owner's word; the second issue |
| Are keys marked that a system uses without a modifier? | yes: Print Screen, and Win; no | Yes: Windows takes them in the same way | the owner's word |
| Shift with the number pad on Windows? | marked now, "if Num Lock is on"; only after a test | Marked: Microsoft's own blog describes it and names a hotkey on Shift+Numpad0 as the case that fails | the second issue |
| The drawn modifier keys? | no mark; marked as refused by the game | No mark: the only evidence is code that a test contradicts in another point | the second issue |

## 11. Confirmed and not

**Confirmed** with a complete draft outside the repo (Svelte 5.63.0, axe 4.14.1, Playwright 1.66.1, three browsers, macOS):

- Types, lint and format are clean, 619 unit tests and 151 browser tests pass, 5 are skipped in WebKit. Before the changes of section 6, exactly the three tests named there failed, in all three browsers.
- Criterion 8 in three browsers. Criterion 9 from pictures: Print Screen in Chromium and WebKit, Num Lock in WebKit, Delete in Chromium, the last two with a macro and not a rank.
- Every change in criterion 11 fails a test; the last three were tried in Chromium only.
- Apple's and Microsoft's pages of section 4 were read in full on 2026-12-27.

**Unconfirmed**

- **Whether a documented shortcut wins over WoW,** for all rows but the five tested ones. The second issue covers the most useful ones.
- **What WoW on Windows receives for Shift with the number pad.** The same issue.
- **How screen readers say the names.** The first issue.
