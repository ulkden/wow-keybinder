# T-11a: assign by click and keyboard

## 1. Goal, tier and split

The player puts something on a key: choose a key and then an entry of the menu, or the entry first and then the key. Both ways work by click and by keyboard and give the same result. Whatever is on a key can be replaced, cleared and swapped, and undo covers every edit.

**Tier B:** UI over the core of T-04a, which already has every edit. No link, id or data file changes, and no new dependency.

**Four PRs,** because the whole comes to about 950 changed lines without documents. Each leaves the live page better and whole:

| Row | What it brings | Needs | Lines, about |
|---|---|---|---|
| **T-11a1** Choose a key and an entry, and undo | Assigning in both orders, a message that says what happens, the "Undo" button | T-09a3b, T-09c2, T-10a2 | 300 |
| **T-11a2** Clear, swap and reset | The buttons "Clear key", "Swap" and "Reset"; Delete and Backspace on a key | T-11a1 | 220 |
| **T-11a3** Quick by keyboard | One Tab stop for each list of entries, arrow keys, Enter and Down in the search field, Escape, Ctrl+Z | T-11a2 | 220 |
| **T-11a4** Corrections on the keyboard, and the tests that waited | Clicks between keys, the line below, the tests of T-09a3, T-09b and T-09c that needed an assigned key | T-11a1 | 210 |

**Only T-11a1 is built from this spec as it stands.** The others have their criteria and decisions here. Their planner checks them against the code first.

T-11b, T-11c and T-11d need T-11a1. T-11b also needs T-11a2, for the swap. T-12a needs all four.

Settled by the owner, so not decided here: a layout of an unknown game is view only; undo, no redo; faded assignments and hidden ones are T-11d; macro, food and water are T-11c; dragging is T-11b.

## 2. How choosing works (all four rows)

- **At most one thing is selected:** a key or an entry. It has `aria-pressed="true"`, so the glow, the gold border and the tick of `components.css`.
- **Pressing** is a click, Enter or Space:

| Selected | Press on a key | Press on an entry |
|---|---|---|
| nothing | selects the key | selects the entry |
| a key | the same key: nothing is selected. Another key: that one is selected | goes on the selected key; nothing is selected |
| an entry | the entry goes on the key; nothing is selected | the same entry: nothing is selected. Another: that one is selected |

- **A selected key is a place on the keyboard, not on a layer.** With Q selected, pressing "Shift" means Shift+Q. A selected entry stays selected too.
- **A selected entry stays selected when its row isn't shown:** folded, not among the results, or a lower rank that is hidden again. The message still names it, and its row is pressed again when it is back. Compare by `kind` and `id`, so an entry in two groups is pressed in both.
- **The selection ends** when it is used, when the same thing is pressed again, with "Change class", and with undo. A selected mouse button that is taken away isn't selected while it is gone.
- **The second click of a double click does nothing** on a key or an entry (`event.detail > 1`). So a double click on a class can't select the key that appears under the pointer, and a double click on an entry doesn't select it, put it on a key and select it again.
- **A held Enter presses only once** on a key, an entry and "Undo": its repeats (`event.repeat`) would flip the selection, or undo everything.
- **The focus never moves by itself:** it stays on what was pressed.

## 3. T-11a1: choose a key and an entry, and undo

| File | Change | Lines, about |
|---|---|---|
| `src/ui/App.svelte` | History, selection, message, "Undo" | 65 |
| `src/ui/Bindables.svelte` | Entries are buttons | 40 |
| `src/ui/Key.svelte`, `src/ui/Keyboard.svelte` | Pressing, selected | 20 |
| `src/ui/Modifiers.svelte`, `src/ui/ClassPage.svelte` | One margin; one sentence | 4 |
| `src/ui/App.test.ts` | Another game; "Undo" at the start | 8 |
| `e2e/assign.spec.ts` | New | 135 |
| `e2e/keyboard.spec.ts`, `e2e/menu.spec.ts`, `e2e/search.spec.ts` | See "Existing tests" | 28 |
| `docs/plans/README.md` | Section 8 | – |

If the code comes to more than about 330 lines, move the tests of criteria 12 and 13 to T-11a4, and say so in the PR. The criteria still hold and the tester checks them by hand.

### `App.svelte`

```ts
/** Whole layouts. `$state.raw`: a proxy would break their identity. */
let edits = $state.raw(untrack(() => startHistory(start)));
const layout = $derived(edits.present);
/** Not `layout.classId` in the markup: every edit would then work out the menu again. */
const classId = $derived(layout.classId);
const edit = (next: Layout) => (edits = record(edits, next));

let chosenKey = $state<KeyId>();
let chosenEntry = $state.raw<Pick<MenuRow, 'kind' | 'id'>>();
const selectedKey = $derived(chosenKey && isVisible(layout, chosenKey) ? chosenKey : undefined);
/** What the last edit did, until something is selected */
let done = $state('');
```

- `pressKey(key)`, `pressEntry(entry)` and `put(key, entry)` follow the table in section 2. `put` is the only place that calls `assign(layout, slotOf(layer, key), entry)`, so both orders give the same result, and T-11b uses it too.
- **Never set both `chosenKey` and `chosenEntry`.** When `selectedKey` is `undefined` because its button is gone, choosing an entry also empties `chosenKey`.
- **An entry is `{ kind, id }`** and never the whole `MenuRow`: name, icon and rank don't belong in a layout.
- `choose` records `setClass`, and `onstep` records `stepMouseButtons`. Choosing the same class adds no step, because core returns the same object.
- `changeClass` ends the selection and empties `done`.
- **Undo:** nothing if `edits.past` is empty. Otherwise `edits = undo(edits)`, the selection ends, and `done` is set. If `choosing` is true afterwards (the first choice of a class was undone), `flushSync()` and `heading.focus()`, because the button is gone.
- **Another game (`!gameKnown`):** no `onpress`, no "Undo", no message. Keys can still get the focus and show their names. Core's rule stays: no id is looked up.
- Remove the sentence below the keyboard.

### The message

`<p class="status" role="status">` in the `.bar` of the heading, after "Change class", when `inEditor`. It must be in the page before its text changes, or screen readers don't announce it.

| State | Text |
|---|---|
| Key selected | "Shift+Q is selected. Choose what goes on it." |
| Entry selected | "Fireball (Rank 12) is selected. Choose a key." |
| After assigning | "Fireball (Rank 12) is on Shift+Q." |
| After undo | "Undone. Steps left: 3." (`edits.past.length`; the number makes a second undo audible) |
| Otherwise | "Choose a key, then what goes on it, or the other way round." |

- Key names from `withModifiers(layer, keyName(key).name)`, entry names from `describe(entry, data?.names).name`. As text, never `{@html}` (N3).
- **Its size never changes the page's:** `margin: 0`, `flex: 1 1 24rem`, `min-height: calc(1em * var(--line-height-body))` from `64rem` up, and two lines (`2em`) below. At 1280 and 1024 px the longest text (about 90 characters) fits on one line by estimate; criterion 11 checks it.
- **Don't use the word "mouse" in it:** `e2e/mouse.spec.ts` finds the other status by that word, whatever its case.
- Tokens: text on page. No new colour pair.

### "Undo"

- A `.bar` around `Modifiers` and `<button class="button">Undo</button>`, with `margin-inline-start: auto` on the button. `Modifiers.svelte` loses its `margin-bottom`, because `.bar` has one.
- `aria-disabled={edits.past.length === 0}`, not `disabled`, so that the last press doesn't lose the focus. The style exists.
- On the class page there is no "Undo": "Cancel" is there.

### `Key.svelte` and `Keyboard.svelte`

- `Keyboard` gets `selectedKey?: KeyId | undefined` and `onpress?: ((key: KeyId) => void) | undefined`. Without `onpress` the keys are view only, as with `onstep`.
- `Key` gets `isSelected: boolean | undefined` and `onpress: () => void`. `aria-pressed={isSelected}`; `Keyboard` passes `onpress ? selectedKey === box.key : undefined`, so a view-only key has no `aria-pressed`. **No `Key` gets the layout or the map (N8).**
- On a click: `button.focus()` first, as now, for older Safari, then `onpress()` unless `event.detail > 1`.
- **Keep:** `scroll-margin-inline`, `scrollIntoView` on focus only when `:focus-visible`, `focus()` on a click, one Tab stop for each toolbar.
- The tick covers the end of a long label and the "!" of a marked key while it is selected. That stays: the message names the key, and the line below has the system's note.

### `Bindables.svelte`

- New props: `selected: Pick<MenuRow, 'kind' | 'id'> | undefined` and `onpress: (entry: Pick<MenuRow, 'kind' | 'id'>) => void`. Still never the layout (N8).
- In the snippet `rows`, each `li` holds `<button class="row" aria-pressed={…} onclick={…} {onfocus}>` with the name and `Rank 12` as now. The same `onfocus` as the fold buttons.
- **`.list` is no Tab stop any more:** `tabindex="-1"` always (Firefox), no `role`, no `aria-label`, no `svelte-ignore`, no `.list:focus-visible` rule. Svelte 5.63.0 warns only for a `tabindex` of 0 or more. The `ul` of the results gets `aria-label="Results"`.
- **Styles:** the arrow is for `.row[aria-expanded]::before` only. `li` loses its padding and keeps `overflow-wrap: anywhere`. A `ul` is a grid with `gap: var(--space-1)`, room for the glow. Its indent becomes `calc(var(--space-6) - var(--space-1))`, because the row has padding and a border of its own, so the entries still start below the group's name; `.results` has none.
- Tokens: those of `.row` (text on panel; on raised when hovered or selected; the selected border), and text-muted for the rank, also on raised. `tokens.test.ts` has all these pairs.
- Rename the group's `const id` to `foldId`.
- **Each entry is a Tab stop in this row.** That works, and it is long in a big group; T-11a3 makes it one stop for each list.

### `ClassPage.svelte`

"This page is being built." becomes "This page is being built, and layouts can't be saved yet." Until T-12a a reload loses the work, and with the old sentence gone nothing else would say so.

### Keyboard path

Tab: "Change class", the search field, "Clear" if there, "Show lower ranks", each fold and entry, Shift, Ctrl, Alt, Command, "Undo", the keyboard (one stop, arrow keys inside), −, +, the mouse row. Enter and Space press.

### Names for screen readers

Keys keep their names ("Shift+Q, Fireball (Rank 12)") and become toggle buttons. Entries are toggle buttons named by their text, "Fireball Rank 12". "Undo". The message is a status.

### Acceptance criteria

1. Key first and entry first give the same result: the same name, short text and rank on the key, and nothing is selected afterwards. By click, by Enter and by Space, on the keyboard and on a mouse button.
2. The table in section 2 holds. There is never more than one selected thing on the keyboard, the mouse row and in the menu together, and it has the tick.
3. The message has the texts above, in each of the five states.
4. With Q selected on the base layer, pressing "Shift" and then an entry puts it on Shift+Q and leaves Q empty. With the focus on Q, the line below says "Shift+Q, Fireball (Rank 12)" while Shift is on and nothing while it is off.
5. A spell with a rank, an item, a function, a marker, and a rank below the highest can be assigned. Something else on the same key replaces it. A marked combination, Ctrl+Up Arrow, works like any other and keeps its note.
6. A selected entry stays selected when it is folded away, when the search hides it, and when its rank is hidden again: the message still names it, a press on a key assigns it. "Change class" ends any selection, also after "Cancel".
7. "Undo" takes back one edit at a time: assigning, replacing, the mouse button count and the class. Changing the class keeps the assignments. If undo changes the class, the menu shows the new class's section and the focus stays on "Undo". Undoing the first choice shows the class page with the focus on its heading, and choosing a class then starts with an empty keyboard.
8. One assignment changes only elements of that key, the message, and `aria-pressed` on what was selected (N8).
9. A double click on a class at 1280 px selects nothing, although its second click hits a key. A double click on an entry leaves it selected if nothing was, and only assigns it if a key was.
10. A layout of game 2 has no "Undo", no message and no `aria-pressed` on a key. A layout that opens with a class has "Undo" with `aria-disabled="true"`, and a press does nothing.
11. No message changes the height of `<main>` at 1280 × 720 and at 1024 × 720, not even "EZ and SAF Field Transporter: Mt. Hyjal is on Shift+Ctrl+Alt+Command+Num Pad Multiply." At 320 px the page doesn't scroll sideways.
12. At 1280 × 720 with 20 mouse buttons the notice is wholly in view.
13. A mouse click on an entry that is partly outside the list doesn't move the list. Tab reaches every row with at least 6 px around it, in Firefox too.
14. axe finds nothing with a selected key, with a selected entry and with something assigned.
15. By reading: the points under "Keep"; `put` is the only caller of `assign`; `classId` is `$derived`; an entry in a layout has only `kind` and `id`; nothing is stored (N2).
16. Each of these makes a test fail, and the tester restores the file after each. In `npm test`: `onpress` passed for every game. In `npm run e2e`, after a build: the line below reads layer 0; the selection isn't ended after assigning; `choose` doesn't record; the `event.detail` check removed; `:focus-visible` removed from the menu's `onfocus`.
17. The search still answers within 50 ms (the existing test, unchanged). The initial JavaScript is under 29 KB gzipped.
18. `src/core/`, `src/data/`, `components.css`, `tokens.css`, `package.json`, the lockfile and the configuration files are unchanged.
19. The ledger is as section 8 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

### Tests

- **Unit** (`App.test.ts`): criterion 10, in the present table where it fits.
- **Property:** none new. `edits.test.ts` has the properties of assign and undo, for the kinds `macro` and `unknown` too.
- **Browser** (`e2e/assign.spec.ts`): criteria 1 to 9 and 11 to 14.
  - Criterion 1: a loop over a click, Enter and Space, as `WAYS` in `class-page.spec.ts`. For the keys use `focus()` and then `press`: WebKit on macOS doesn't tab to buttons.
  - Criterion 8: the `MutationObserver` of `keyboard.spec.ts`. Look at the assigned key, and at an empty one.
  - Criterion 9: with `page.mouse` at the middle of the class button, once with two clicks (`dblclick`). Check first that the focus is in a toolbar afterwards, so that the second click did hit a key.
  - Criterion 13: scroll the list so that an entry is half cut off, then `page.mouse.click` on its visible part. Not `click()`, which scrolls first.
  - Save pictures at 1280 px: a selected key, a selected entry, and a keyboard with about ten assignments, for the design review.
- **Existing tests.** These change because the task changes what they describe. Nothing else in them is loosened:
  - `keyboard.spec.ts`, "pressing a key changes nothing": now Enter on W sets W's `aria-pressed` and the message, Space takes both back, and nothing else changes. The last expectation, that no key has `aria-pressed`, becomes: every key is "false".
  - `keyboard.spec.ts`, "is one Tab stop": the stop before the keyboard is "Undo".
  - `keyboard.spec.ts`, "at 320 px a click on a key that is partly in view does not scroll": the page is about 100 px longer above the keyboard, so scroll the window to its end first.
  - `menu.spec.ts`, "Tab reaches every row": entries are among the stops now. Its comment about a row that isn't a button goes.
  - `search.spec.ts`: the results are `getByRole('list', { name: 'Results' })`. In the Tab test, the stop after "Show lower ranks" is the first result; Page Down from there scrolls the list; the step from the results to "Shift" stays: type a query with a few results and Tab through all of them.

### Unconfirmed

- **`event.detail` for a second click on another element.** It should be 2 in all three browsers, because the click count goes by time and place and not by element. From general knowledge, not tried. Settle it first, with the test of criterion 9. If a browser gives 1, ignore presses that come less than 500 ms after `choose`, and tell the orchestrator.
- **Widths.** Modifiers, "Undo" and later T-11a2's three buttons should come to about 930 of 992 px. An estimate from letter widths, not measured.
- **The number of Tab presses in "Tab reaches every row"** grows to about 80 each way. If it runs into the time limit in CI, open smaller groups; don't drop the check.

## 4. T-11a2: clear, swap and reset

Three buttons after "Undo", in a group named "Edit" (`role="group"`): "Undo", "Clear key", "Swap", "Reset". All use `aria-disabled` when they can't do anything. If they don't fit beside the modifiers at 1280 px, "Undo" and "Reset" go into the bar of the heading.

- **"Clear key"** empties the selected key on the current layer. The selection ends. Message: "Shift+Q is empty."
- **Delete and Backspace** on a focused key do the same, selected or not. With a modifier held, the key press is the browser's.
- **"Swap"** works if the selected key has something on it. Then the message says "Choose the key that swaps with Shift+Q.", and the next press on a key swaps the two. The first slot is remembered with its layer, so Q can swap with Shift+W. If the other is empty, the entry moves. Pressing the same key on the same layer, "Swap" again, or an entry ends it without a change. This is what dragging one key onto another does (the brief), for people who don't drag (N5).
- **"Reset"** clears all layers and goes back to five mouse buttons. No question first, because undo brings everything back. Message: "Everything is cleared. Undo brings it back."

**Acceptance criteria**

1. Each of the three does what core's `clear`, `swap` and `reset` do, by click, Enter and Space, and one press of "Undo" takes it back whole.
2. Delete and Backspace clear the focused key on the current layer only; on an empty key they do nothing and add no step.
3. A swap works between two keys, between two layers, with an empty key, and between the keyboard and the mouse row. It changes only elements of the two keys.
4. After "Reset" every layer is empty, there are five mouse buttons, the class and the current layer stay.
5. Each button is `aria-disabled` when it would change nothing, and keeps the focus.
6. In a layout of game 2 none of them is there, and Delete does nothing.
7. At 1280 × 720 with 20 mouse buttons the notice is still wholly in view; axe finds nothing.

**Tests:** unit in `App.test.ts` for 6; browser in `e2e/edit.spec.ts` for the rest; no new property. **Files:** `App.svelte`, `Key.svelte`, `Keyboard.svelte`, tests. If `App.svelte` gets hard to read, the buttons become a component of their own.

## 5. T-11a3: quick by keyboard

- **Each list of entries is one Tab stop,** the results too: the last entry that had the focus there, or the first. Up, Down, Home and End move inside, without wrapping round. With a modifier held, the key press is the browser's. Sections and groups stay Tab stops of their own.
- **In the search field:** Enter presses the first result, as a click on it would. Text, results and focus stay. A held key (`event.repeat`) does nothing. Down goes to the results, and Up on the first result goes back to the field.
- **While text is being composed** (`event.isComposing`), Escape, Enter and Down do nothing of ours.
- **Escape** anywhere in the editor ends the selection or a started swap. In the search field with text it clears the text first, and only that.
- **Ctrl+Z and Command+Z** undo, anywhere in the editor except in a text field, where they are the browser's. Not with Shift or Alt.

**Acceptance criteria**

1. Tab goes from a group's fold to one entry and then to the next fold; the arrows reach every entry of Accessories, with the ring wholly in view, in Firefox too.
2. An entry that had the focus and is gone (folded, another rank, other results) leaves the first one as the Tab stop.
3. With Q selected: typing "fireball 4" and Enter puts rank 4 on Q, and the field keeps text and focus. With nothing selected it selects that entry. Enter with no results does nothing.
4. Down and Up work as above. In the Tab test of `search.spec.ts`, one Tab leads from the results to "Shift".
5. With `isComposing`, Escape leaves the text, and Enter and Down do nothing.
6. Escape and Ctrl+Z work as above. Undo with the focus on the last mouse button, which the undo takes away, gives the focus to the last one left.
7. The changes named under "Tests" fail a test.

**Tests:** browser, in `e2e/menu.spec.ts`, `search.spec.ts` and `assign.spec.ts`. Check that these fail a test: no `isComposing` check, `tabindex` 0 on every entry, no exception for text fields in Ctrl+Z. No unit or property tests.

## 6. T-11a4: corrections on the keyboard, and the tests that waited

**Corrections**

- **A click in the 4 px between two keys** leaves the focus where it was: `preventDefault` on `mousedown` in a toolbar, if the target is the `.board` itself. Not for the toolbar element, whose scrollbar must work.
- **`withPointer`** is forgotten when its mouse button goes, so the line doesn't name the button when it comes back (the ledger's note).

**Acceptance criteria**

1. With the focus on Q, a click between Q and W leaves the focus on Q, and Right then moves to W. In a window of 640 px the keyboard can still be scrolled by its scrollbar.
2. The case of the `withPointer` note: the line stays empty until the pointer or the focus moves.
3. T-09a3, criterion 8: focus on E and pointer on W shows W; pointer gone, E; Right with the pointer still on E, the key to its right; empty for an empty key; the height of `<main>` never changes.
4. T-09b, criteria 9 and 10, and the case at 640 px: arrow keys that scroll the keyboard under a resting mouse leave the line on the focused key, and a real move of the mouse then takes it over. Once more with the mouse resting since the click on a class.
5. T-09c, criteria 11 and 12: the line for a removed button; which elements change.
6. The notes of T-09a3 about names: one test puts a spell with a rank, a function, an item, a marker and, after a change of class, another class's "Eureka!" on keys and reads all their names.

**Tests:** all browser, in `names.spec.ts`, `layers.spec.ts`, `mouse.spec.ts` and `keyboard.spec.ts`. No tester's build is needed any more. **Unconfirmed:** that `preventDefault` on the board leaves scrollbars alone in all three browsers; criterion 1 settles it.

## 7. The ledger's notes for T-11a

| Note (line of `README.md` at `e35be15`) | Disposed of |
|---|---|
| 94: all three ways give the same result; a drag redraws only the keys involved | Two of the ways: T-11a1, criteria 1 and 8. The drag: T-11b, which calls `put` too |
| 106: placeholder for an unknown id; no lookup in another game | Already so in `describe` and `App.svelte`, with unit tests. T-11a1, criterion 10, for the rest. In the browser: T-12a, because only a link can hold such an id |
| 107: kind `unknown` can be cleared, replaced and swapped | Core's properties cover it, and the page never looks at the kind. In the browser: T-12a |
| 108: unknown game is view only; no redo | T-11a1, criterion 10; T-11a2, criterion 6 |
| 131: a disabled slot looks like a default one | T-14a. Nothing here disables a slot |
| 135: `onfocus` on entries; Tab in Firefox; a click on a partly hidden row | T-11a1, criterion 13 |
| 175: history, class change, undo to the class page, assignments kept | T-11a1, criterion 7 |
| 180: sentence, tick over a long label, `focus()` on a click, one edit changes one key | T-11a1: the sentence goes, `focus()` stays, criterion 8. The tick stays where it is (choice 9) |
| 182: a click between keys | T-11a4, criterion 1 |
| 184: ❤ and ⚔ on Windows | T-11c's issue: only a macro can have such a name |
| 185: T-09a3's criteria 6 to 11 | 6: T-11a4, criterion 6; the links T-12a, the macros T-11c. 7: T-11a1, criterion 8. 8: T-11a4. 9: the long macro T-11c; the widths by eye, in the issue, because CSS draws the texts and no test can measure them. 10: T-11a1, criterion 14. 11: `names.spec.ts` already tests trying again |
| 185: T-09a3's section 6; T-09b's criteria 8 to 10; the case at 640 px | The issue of section 9. Criterion 8: T-11a1, criterion 4. The rest: T-11a4, criterion 4 |
| 190: record `stepMouseButtons`; undo of a focused button; 20 buttons | T-11a1, criteria 7 and 12; T-11a3, criterion 6 |
| 195: the line after a removed button | T-11a4, criterion 2 |
| 196: the tick covers the "!"; assign to a marked key | Choice 9; T-11a1, criterion 5 |
| 199: T-09c's criteria 11 and 12 | T-11a4, criterion 5 |
| 208: Tab stops; hidden selection; undo of the class | T-11a3, criterion 1; T-11a1, criteria 6 and 7 |
| 209: a double click on a class | T-11a1, criterion 9 |
| 211: `$derived` class; `foldId` | T-11a1, criterion 15 |
| 217: `.list` no Tab stop; Enter and Down; an entry that the search hides | T-11a1; T-11a3, criteria 3 and 4; T-11a1, criterion 6 |
| 218: Escape while composing | T-11a3, criterion 5 |
| T-09b spec, section 7: the line could say what an empty combination does | T-11d |

## 8. Ledger, in T-11a1's PR

1. The row T-11a becomes the four of section 1, all tier B: T-11a1 `in review` with its link, the others `todo`. T-11b needs T-11a2; T-11c and T-11d need T-11a1; T-12a needs T-11a2 to T-11a4 in place of T-11a. T-10b2 is already `merged`.
2. "Resume here" names **T-11a2**. "Done when": the line of T-11a–c is for **T-11a1–c**.
3. Remove the notes of lines 108, 135, 175, 180, 196, 209 and 211. The others marked for T-11a name their new row, as section 7 says; those that stay in part are shortened to that part.
4. New, for T-12a: take out "and layouts can't be saved yet" on the class page.
5. New, for T-12a: test with a link that an assignment of the kind `unknown` can be replaced, cleared and swapped, and that an unknown id has its placeholder.
6. New, for T-11b: `put` in `App.svelte` is the one place that assigns.
7. New, for T-11c: Escape and Ctrl+Z are handled on the window (T-11a3). They must do nothing while the dialog is open.

## 9. What only a person can check

One `manual-test` issue, with T-11a1. It doesn't hold up the merge. T-11a3 adds its points in a comment.

*Expected:* you can put your real bars on the keyboard without thinking about how. *Steps:* open the live page, choose your main class, and assign about twenty things, on two layers and a mouse button, starting sometimes with the key and sometimes with the ability. Undo a few. Then once with the keyboard alone, with VoiceOver in Safari, and on Windows, with NVDA if you can. *Checklist:*

- Assigned and selected keys look right (you wanted to judge this again now).
- The short texts help rather than puzzle, and are readable on Windows too. No rank is cut off.
- The message beside "Change class" and the line below the keyboard are noticed, and don't seem to say the same thing twice.
- It is right that nothing stays selected after assigning.
- The tick over "!" or over the end of "Delete" isn't missed.
- It is clear that a reload loses the work for now.
- The screen reader says whether a key or entry is selected and what was assigned, reads "Q, Fireball (Rank 4)" well, and doesn't read the short text.
- After T-11a3: the way from a key to the search field by keyboard isn't too long.

## 10. Out of scope

Dragging (T-11b), macros, food and water (T-11c), faded and hidden assignments (T-11d), saving (T-12a), icons (T-13a), hiding the editing on a phone (T-14a), redo, assigning by pressing a real key, one entry on several keys at once, copying a whole layer, and a key that jumps from the keyboard to the search field.

## 11. Choices made for the owner

**Nothing here is on the "Always the owner's" list,** so nothing is parked. All are easy to undo, in `App.svelte` unless it says otherwise.

| # | Question | Options | Choice and reason | To undo |
|---|---|---|---|---|
| 1 | One PR or more? | one of about 950 lines; four | Four: the limit is about 300 | – |
| 2 | What stays selected after assigning? | nothing; the key; the entry | Nothing: the same in both orders, and no stray press changes another key | one line in `put`, and tests |
| 3 | What does a second key do while a key is selected? | it is selected instead; the two swap | Selected instead: a change of mind must not move anything. "Swap" is a button (T-11a2) | `pressKey`, before T-11a2 |
| 4 | Does a selected key follow the modifiers? | yes, Q becomes Shift+Q; no, it stays on its layer | Yes: the modifier can be pressed before or after the key | remember the slot in place of the key |
| 5 | What happens to a selected entry that isn't shown any more? | stays selected, and the message names it; the selection ends | Stays: folding a group to see more shouldn't lose it | an effect in `Bindables.svelte` |
| 6 | Where does the page say what is selected? | beside "Change class", always there; on the line below the keyboard; only for screen readers | Beside "Change class": it also explains how to begin, and at 1280 × 720 it needs no room | move one element |
| 7 | Does a click on a key move the focus to the search field? | no; yes | No: the arrow keys work after a click today, and a focus that jumps confuses screen readers. The issue asks whether the way is too long | a line in `pressKey` |
| 8 | Is each entry a Tab stop? | one for each list, arrows inside; each | One for each list (T-11a3): Accessories has 129. Until then, each | T-11a3 as a whole |
| 9 | The tick covers the "!" and the end of a long label. Move it? | leave it; put the "!" beside the tick | Leave it: a key is selected only for a moment, and message and line name it | two lines in `Key.svelte` |
| 10 | Where are the edit buttons? | on the modifiers' line; beside the class name | On the modifiers' line, at the right: near the keys. One more Tab stop before the keyboard in T-11a1, four after T-11a2 | move the elements, and two tests |
| 11 | Does "Reset" ask first? | no; yes, in a dialog | No: undo brings everything back | a dialog in T-11a2 |
| 12 | How can keys be swapped without dragging? | a "Swap" button; only by assigning both again | A button: N5, and the brief wants the swap | leave it out of T-11a2 |
| 13 | What does Enter in the search field do? | presses the first result; nothing | Presses it: typing is then the quickest way. Undo helps if it was the wrong one | one line, in T-11a3 |
| 14 | Do Ctrl+Z, Delete and Escape work? | yes; only the buttons | Yes: players expect them | T-11a2 and T-11a3 |
| 15 | What tells the player that nothing is saved yet? | a sentence on the class page; one in the editor; nothing | On the class page: in the editor the ledger wants the room for the notice. T-12a takes it out | one sentence in `ClassPage.svelte` |
| 16 | A quick second click on the same key or entry? | does nothing; counts | Nothing: otherwise a double click selects by accident. Taking a selection back needs a short pause | one condition each in `Key.svelte` and `Bindables.svelte` |

## 12. Confirmed and not

By reading only: no draft was built, and no test was run.

**Confirmed** in the code and in `node_modules`: Svelte 5.63.0's rule for `tabindex`; that no entry is named like a button of the page or a group; that the notes' points about `Bindables.svelte` and `App.svelte` still hold; that all colour pairs are in `tokens.test.ts`.

**Unconfirmed:** the points at the end of sections 3 and 6, and all line estimates.
