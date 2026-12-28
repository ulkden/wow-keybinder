# T-11a: assign by click and keyboard

## 1. Goal, tier and split

The player puts something on a key: choose a key and then an entry of the menu, or the entry first and then the key. Both ways work by click and by keyboard and give the same result. Whatever is on a key can be replaced, cleared and swapped, and undo covers every edit.

**Tier B:** UI over the core of T-04a, which already has every edit. No link, id or data file changes, and no new dependency.

**Four PRs,** because the whole comes to about 950 changed lines without documents. Each leaves the live page better and whole:

| Row | What it brings | Needs | Lines, about |
|---|---|---|---|
| **T-11a1** Choose a key and an entry, and undo | Assigning in both orders, a message that says what happens, the "Undo" button | T-09a3b, T-09c2, T-10a2 | 300 |
| **T-11a2** Clear, swap and reset | The buttons "Clear key", "Swap" and "Reset"; Delete and Backspace on a key | T-11a1 | 290 |
| **T-11a3** Quick by keyboard | One Tab stop for each list of entries, arrow keys, Enter and Down in the search field, Escape, Ctrl+Z | T-11a2 | 300 |
| **T-11a4** Corrections on the keyboard, and the tests that waited | Split in two, T-11a4a and T-11a4b: see section 6 | T-11a3 | 375 |

**T-11a1 to T-11a3 are built from this spec as it stands.** So are T-11a4a and T-11a4b, whose section was written again after T-11a3.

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

Checked against T-11a1's code on 2026-12-28, with a draft that was built and tried in three browsers and then thrown away. One PR, about 290 changed lines: 140 of code, 150 of tests.

| File | Change |
|---|---|
| `src/core/catalog.ts` | `export type EntryRef = Pick<MenuRow, 'kind' \| 'id'>`, after `MenuRow`: what an assignment keeps of a row. A type only |
| `src/ui/App.svelte` | The swap's state, the three edits, the buttons. Its own type `Entry` goes: `EntryRef` |
| `src/ui/Bindables.svelte` | `EntryRef` in its two props, nothing else |
| `src/ui/Keyboard.svelte` | `onclear`, called on Delete and Backspace |
| `src/ui/App.test.ts`, `e2e/edit.spec.ts` (new), `e2e/assign.spec.ts`, `e2e/keyboard.spec.ts` | See "Tests" |

**`Key.svelte` doesn't change,** so what section 3 lists under "Keep" stays as it is. The rest of `src/core/`, `src/data/`, `src/theme/` and the configuration don't change either.

### The buttons

`<div class="edit" role="group" aria-label="Edit">` takes the place of "Undo" in the bar of the modifiers, under the same `{#if gameKnown}`. In this order: "Undo", "Clear key", "Swap", "Reset". It is a flex box that wraps, with `gap: var(--space-2)` and the `margin-inline-start: auto` that "Undo" had. All are `.button`, so there is no new token or colour pair.

Measured: modifiers 467 px, group 419 px, so 902 of the 992 px at 1280. They stay on one line, and with 20 mouse buttons the notice ends at 709 of 720 px. In windows narrower than about 1175 px the group gets a line of its own at the right, and at 320 px it wraps.

**The place** below is the selected key on the current layer, or, while a swap waits, on the layer where the swap began. It is always the one that the message names.

| Button | `aria-disabled="true"` when | What it does | Message |
|---|---|---|---|
| Undo | as now | as now; also ends a waiting swap | as now |
| Clear key | no key is selected, or nothing is on the place | `clear` on the place | "Shift+Q is empty." |
| Swap | the same | starts a swap; pressed again, ends it, and the key stays selected | "Choose the key that swaps with Shift+Q." |
| Reset | `reset(layout) === layout` | `reset`: all layers, hidden assignments, five mouse buttons | "Everything is cleared. Undo brings it back." |

- A disabled button does nothing when it is pressed: no step, no message, and the selection stays.
- **Clearing, swapping and "Reset" end any selection,** of a key or an entry, as assigning does. The mouse button count still doesn't. `put`, clearing, swapping and "Reset" share one small function for that (`edit`, `select(undefined)`, `done`). `put` stays the only caller of `assign`, and one function is the only caller of `swap`, for T-11b.
- **The second click of a double click** (`event.detail > 1`) does nothing on "Clear key", "Swap" and "Reset". On "Undo" it still counts: two quick clicks take back two edits.
- **A held Enter** presses each of the four only once: `.undo` in the selector of `ignoreHeldEnter` becomes the buttons of the group. A held Space needs nothing.
- The focus stays on the pressed button, also when that becomes `aria-disabled`.

### A swap that waits

- **State:** `chosenKey` as before, and `swapLayer`, the layer where the swap began, or `undefined`. `select` empties `swapLayer`, so whatever ends the selection ends the swap. No second key is stored.
- **How it shows:** "Swap" has `aria-pressed="true"` (border, glow and tick) and the message asks for the second key. The first key keeps its `aria-pressed="true"` while its layer is shown. On another layer no key has it, because the same key is a different place there and can be the second one. So still at most one thing is selected on the keyboard, in the mouse row and in the menu.
- **`pressKey`:** the selected entry comes first, as now. With a swap waiting, the same key on the same layer ends it, and nothing is selected; any other place swaps: "Swapped Q and Shift+W." If the second place is empty, the entry moves there, with the same message. If both hold the same, core returns the same layout: the message comes, but no step.
- **`pressEntry`:** with a swap waiting, the entry isn't put on the key. It is selected instead, and the swap ends.

| Meanwhile | The swap |
|---|---|
| Undo (with a step to take back), Clear key, Reset, Change class, Delete on any key that has something | ends |
| Shift, Ctrl, Alt, Command; folding, searching, lower ranks | waits on |
| − or + | waits on, so that a button can be added and then chosen |
| − takes away the first key | not there while the key is gone: "Swap" is disabled and not pressed. It is back with the key, as a selected key is, unless something was selected in between |

### Delete and Backspace

- `Keyboard` gets `onclear?: ((key: KeyId) => void) | undefined`; `App` passes it only when `gameKnown`. The handler that moves the focus checks the four modifiers first, as now, and then calls `onclear` for the two keys. It sits on the keys, so the search field, the menu and the other buttons aren't affected.
- They clear the **focused** key on the current layer, selected or not, with the message of "Clear key". If something was there, any selection ends. If nothing was there, nothing changes, not even the message. A held key needs no check, because its repeats find an empty key.
- **Always `preventDefault()` when `onclear` is there,** on an empty key too: in Playwright's WebKit, Backspace on a button goes back a page, and the layout would be lost.

### Keyboard path and names

Tab: the modifiers, "Undo", "Clear key", "Swap", "Reset", the keyboard. Screen readers hear the group "Edit", "Swap" as a toggle button, and the message as a status.

### Acceptance criteria

1. "Clear key", "Swap" and "Reset" do what the table says by click, Enter and Space, with their messages. The focus stays on the button after Enter and Space. One press of "Undo" takes each back whole.
2. "Clear key" and "Swap" are `aria-disabled` with nothing selected, with an entry selected, and with an empty key selected, also when a modifier makes the selected key an empty one. "Reset" is `aria-disabled` when nothing is assigned and there are five mouse buttons; one assignment on another layer, or a sixth button alone, enables it. A press on a disabled one changes nothing.
3. Delete and Backspace clear the focused key on the current layer only, and the focus stays on it. On an empty key they add no step, and the page stays open. With Shift, Ctrl, Alt or Command nothing is cleared. In the search field they edit the text, with a key selected too.
4. A swap works between two keys, from Q to Shift+Q and to Shift+W, with an empty key, and between the keyboard and the mouse row.
5. While a swap waits, "Swap" is pressed and has its tick, and the first key is pressed on its own layer only. The same key, "Swap" again, and an entry end it without a change to the layout; the state afterwards is as described above.
6. The table "Meanwhile" holds. "Clear key" clears the first key also while another layer is shown.
7. Between two keys of the current layer, the second press of a swap changes only those two keys, the message, "Clear key" and "Swap" (N8).
8. After "Reset", every layer is empty, also what was on hidden mouse buttons, and there are five of them. The class and the current layer stay.
9. A double click on "Swap" leaves the swap waiting. A held Enter on it does too.
10. A layout of game 2 has no group "Edit", and `App` passes no `onclear` for it (by reading).
11. At 1280 × 720 with 20 mouse buttons the group is on the line of the modifiers and the notice is wholly in view. At 1280 px, "Swapped Shift+Ctrl+Alt+Command+Num Pad Multiply and Shift+Ctrl+Alt+Command+Num Pad Period." doesn't change the height of `<main>`. (At 1024 px it took 740 of 760 px, so with another font it may need a second line there. That is accepted.) At 320 px the page doesn't scroll sideways.
12. axe finds nothing while a swap waits.
13. By reading: `Key.svelte` is unchanged and no `Key` gets the layout or the map; `<main>` has the only `h1` and the footer no control; nothing is stored (N2). `EntryRef` is the only type of its shape.
14. Each of these makes a test fail in `npm run e2e`, after a build: `swapLayer` isn't kept (the swap uses the current layer for both); `pressEntry` doesn't look at the swap; the `event.detail` check on "Swap" removed; the modifier check moved below Delete; `preventDefault` for Backspace removed (WebKit).
15. The initial JavaScript is under 30 KB gzipped. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers. The ledger is as below.

### Tests

- **Unit** (`App.test.ts`): criterion 10, one line in the present table for the group. Rendering on the server can't press Delete, and no page can open game 2 yet; the test in the browser is for T-12a.
- **Property:** none new. `edits.test.ts` has them for `clear`, `swap` and `reset`, with undo.
- **Browser** (`e2e/edit.spec.ts`): criteria 1 to 9, 11 and 12, with small helpers of its own, as the other files have. For the notice, take "the notice stays in view with 20 mouse buttons" from `git show c58cbe1:e2e/assign.spec.ts`. Save pictures at 1280 px for the design review: a selected key that has something, and a waiting swap.
- **Existing tests.** Two change, because there are new buttons. With the draft, all others passed as they are:
  - `keyboard.spec.ts`, "is one Tab stop": the stop before the keyboard is "Reset".
  - `assign.spec.ts`, "one assignment changes only…": the first assignment also enables "Reset", so `'Reset'` joins the first list. The second list stays.

### Ledger, in this PR

1. T-11a1 is `merged`, T-11a2 `in review` with its link. "Resume here" names **T-11a3**.
2. Remove the two notes that begin "For T-11a2": the unknown game (`owner-decisions.md` has it) and the type `Entry`.
3. Shorten the T-11a4 note on criteria 12 and 13 of section 3 to the click on an entry that is partly outside the list. The notice has its test now.
4. The T-11b note on `put` also names the function that swaps.
5. The T-12a note on "Undo" while `aria-disabled` gets: test with a link of game 2 that Delete and Backspace on a key do nothing.
6. New, for T-11a3: in Playwright's WebKit, Backspace on any button that isn't a key goes back a page. If Safari does it too (issue #69), stop it outside text fields.

### What only a person can check

No new issue: a comment on [#69](https://github.com/ulkden/wow-keybinder/issues/69), once the PR is open. It doesn't hold up the merge.

> **More to check, with T-11a2** ("Clear key", "Swap", "Reset", and Delete or Backspace on a key). Once it is deployed, clear a few keys, swap two keys, swap a key with one on another layer, reset, and undo each.
>
> - [ ] It is clear how a swap works: select a key, "Swap", then the other key. The message is noticed
> - [ ] A swap with a key on another layer (press Shift in between) makes sense
> - [ ] It is right that "Reset" doesn't ask first, and that undo brings everything back is noticed
> - [ ] It is right that Delete clears the key with the focus even if it isn't selected
> - [ ] In Safari: press Tab until "Undo" has the focus, then Backspace. The page stays open
> - [ ] On Windows, in a window 1280 px wide, the four edit buttons are on the line of the modifiers
> - [ ] VoiceOver or NVDA reads "Swap" as pressed while a swap waits, and reads each message

### Unconfirmed

- **Widths with other fonts.** Measured on macOS only. 90 px are free at 1280; criterion 11 settles it for Linux in CI, the comment on #69 for Windows. If the line is too long in CI, make the gap between the two groups `--space-2` first, and tell the orchestrator if that isn't enough.
- **Backspace in the real Safari:** seen only in Playwright's WebKit. `preventDefault` is right either way.

## 5. T-11a3: quick by keyboard

Checked against T-11a2's code on 2026-12-28, with a draft that was built and tried in three browsers and then thrown away. One PR, about 300 changed lines: 110 of code, 190 of tests.

| File | Change |
|---|---|
| `src/ui/key-presses.ts` | New: `isPlain(event)`, one function for three components |
| `src/ui/Bindables.svelte` | One Tab stop for each list, its arrow keys, Enter and Down in the search field |
| `src/ui/App.svelte` | Escape, Ctrl+Z and Backspace on the window; the focus after undo |
| `src/ui/Keyboard.svelte` | `isPlain` in place of its own check of the modifiers; the `preventDefault()` for Delete and Backspace goes, because the window has it now |
| `e2e/menu.spec.ts`, `e2e/search.spec.ts`, `e2e/edit.spec.ts` | See "Tests" |

**`Key.svelte` doesn't change,** so what section 3 lists under "Keep" stays. `src/core/`, `src/data/`, `src/theme/` and the configuration don't change either. There is nothing new to see: no new element, text, token or colour pair.

### Which key presses are ours

`isPlain(event)` is true without Shift, Ctrl, Alt and Command, and when no text is being composed: `!event.isComposing && event.keyCode !== 229`. The second condition is for Safari, which is said to send the Enter that ends a composition with `isComposing` false; without it, that Enter would assign something. `keyCode` is deprecated, but nothing else shows it, and lint accepts it.

All keys below need `isPlain`, except Ctrl+Z.

### The lists (`Bindables.svelte`)

- **State:** `tabStops`, a `$state` record from the list to the `EntryRef` that last had the focus there, like `tabStops` in `Keyboard.svelte`. A group's list has its `foldId`, the results have a constant. The snippet `rows` gets that id as a parameter.
- **The Tab stop of a list** is that entry if it is among the rows, or else the first row. Work it out once for each list, with `$derived` at the top of the snippet, not once for each row. `tabindex` is 0 on it and −1 on all others.
- So a list that is folded and opened again, or whose lower ranks come back, still knows its entry. **Typing, and clearing the search, forget the one of the results** (in `toTop`): new results start at the top.
- `onfocus` of an entry stores it and then does what it does now. Fold buttons keep the present `onfocus`, and stay Tab stops of their own.
- **Up, Down, Home and End** on an entry move the focus in its own list, without wrapping round. `preventDefault()` for all four, at the ends too, or the list would scroll. The handler is on the button, not on the `ul` (Svelte warns there), and can go by the `li` beside its own. Page Up and Page Down stay the browser's.
- **Up on the first result** goes to the search field. On the first entry of a group it does nothing.
- **No `focus()` on a click:** with a `tabindex` on it, the button gets the focus by itself in Playwright's WebKit too.
- `selected?.kind === kind && …` is now needed twice: one small function.

### The search field (`Bindables.svelte`)

| Key | With results | Without |
|---|---|---|
| Enter | `onpress` with the first result, as a click on it. Not on a repeat. Text, results and focus stay | nothing |
| Down | focus on the **first** result, and `preventDefault()` | the browser's |
| Escape | with text, whatever it is: as now, clears it with `preventDefault()` | the same |

`onpress` gets only `{ kind, id }`, so `put` and `pressEntry` don't change: with a swap waiting, Enter selects the entry and the swap ends, as a click does.

### The window (`App.svelte`)

One handler takes the place of `ignoreHeldEnter` on `<svelte:window>`. It calls `ignoreHeldEnter` first. Svelte runs the handlers of the controls before it, so it returns if `event.defaultPrevented`: that is how Escape in the search field clears the text and only that. "In a text field" means that `event.target` is an `HTMLInputElement`.

| Key | Where | What it does |
|---|---|---|
| Backspace (`isPlain`) | everywhere outside text fields, on the class page and in another game too | `preventDefault()`, nothing else. A key has cleared itself by then |
| Escape (`isPlain`) | in the editor (`inEditor`), search field included, if `chosenKey` or `chosenEntry` is set | `preventDefault()` and `select(undefined)`. On a repeat only the `preventDefault()`: a held Escape clears the search and leaves the selection |
| Ctrl+Z, Command+Z | in the editor, outside text fields | `preventDefault()` always, and `undoEdit()` unless it is a repeat |

- **Escape while a swap waits** ends the swap and the selection in one press, because `select` does. The message is the one at the start. With nothing selected Escape does nothing, so "Undone. …" or "Q is empty." stays.
- **Ctrl+Z** is `event.key.toLowerCase() === 'z'` (Caps Lock) with exactly one of Ctrl and Command, on every system, and without Shift and Alt. It calls the function of the "Undo" button, so the message, the end of a selection or a swap, and "nothing to take back" are the same. `preventDefault()` also then, because Safari may open a closed tab again and other browsers may undo typing in the search field.
- **Held,** it takes back one step, as a held Enter on "Undo" does: there is no redo.
- **In the search field** Ctrl+Z is the browser's, also right after Enter has assigned something.
- **Backspace** doesn't wait for the answer in [#69](https://github.com/ulkden/wow-keybinder/issues/69): the line is right whether Safari goes back or not.

**The focus after undo.** Until now undo was only pressed on its button. With Ctrl+Z the focus can be on something that the undo takes away:

- a mouse button: `Keyboard`'s `$effect.pre` hands the focus to the last one left. Nothing to change, but to test;
- an entry, when the undo changes the class: the focus would be lost. In `undoEdit`, after `flushSync()`, the heading gets the focus if `choosing` is true, as now, or if something had the focus before and `document.activeElement` is now `document.body`.

### Keyboard path and names

Tab: "Change class", the search field, "Clear" if there, "Show lower ranks", then each fold and one entry of each open list, or one result, then the modifiers and on as in section 4. Names and roles stay: a list of toggle buttons. Screen readers hear the message after Enter in the field, because it is a status.

### Acceptance criteria

1. Each open list has exactly one element with `tabindex="0"`. Tab goes from a group's fold to one entry and then to the next fold, and Shift+Tab goes back to the entry that had the focus. Down reaches all 129 entries of Accessories, each with at least 6 px around it inside the list, in Firefox too. Home and End work; at both ends nothing moves or scrolls. With Shift, Ctrl, Alt or Command an arrow doesn't move the focus.
2. When the entry with the Tab stop is hidden with its lower rank, the first entry is the Tab stop. After typing or clearing, the first result is.
3. With Q selected, "fireball 4" and Enter put rank 4 on Q, and the field keeps text and focus. With nothing selected Enter selects that entry. A held Enter does it once. Enter with no results does nothing.
4. Down in the field goes to the first result, and Up on it goes back to the field. With no results Down leaves the focus. One Tab leads from the results to "Shift".
5. While text is composed, Escape, Enter and Down change neither the text nor the focus nor the selection: with `isComposing`, and with `keyCode` 229 alone.
6. Undo:
   - Ctrl+Z and Command+Z take back one step, held too. With Shift or Alt they don't. In the search field they leave the layout and the selection.
   - With the focus on M6, which the undo takes away, M5 has the focus.
   - With the focus on an entry of the Warrior, undoing the change from Mage to Warrior gives the focus to the heading "Mage"; undoing the first choice gives it to "Choose your class".
7. Escape ends the selection of a key, of an entry, and a waiting swap, with nothing pressed afterwards and the layout unchanged. With text in the search field, a first Escape there clears only the text, held too; a second ends the selection. With Shift, or with nothing selected, Escape changes nothing.
8. Backspace with the focus on "Undo", a modifier, a fold, an entry, "+", "Change class", a class, or on nothing leaves the page open and the layout as it was. On a key it still clears the key, and in the search field it still deletes a letter.
9. A click on an entry gives it the focus without a ring, and Down then moves on, with a ring. A click on an entry that is partly outside the list doesn't move the list.
10. An arrow key in a list changes only the `tabindex` of two entries (N8). The search still answers within 50 ms (the existing test, unchanged).
11. By reading: `Key.svelte` is unchanged; `put` is still the only caller of `assign`; `Bindables` doesn't get the layout; nothing is stored (N2).
12. Each of these makes a test fail in `npm run e2e`, after a build: the check of `isComposing` removed; that of `keyCode` removed; `tabindex` 0 on every entry; `toTop` doesn't forget the Tab stop; the exception for text fields in Ctrl+Z removed; the check of `defaultPrevented` removed; `event.repeat` ignored for Ctrl+Z; `:focus-visible` removed from `onfocus`; the focus on the heading after an undone change of class removed; `preventDefault()` for Backspace removed (WebKit).
13. `./scripts/gate.sh` passes with the budgets as they are, and `npm run e2e` in three browsers. The ledger is as below.

### Tests

- **Unit and property:** none new. Rendering on the server can't press a key, and core doesn't change.
- **`e2e/menu.spec.ts`:** criteria 1, 2 (ranks), 9 and 10. The list of Accessories is `h4:has-text("Accessories") + ul`. Take the click on a partly hidden entry from `git show c58cbe1:e2e/assign.spec.ts` ("a click on an entry that is partly outside the list does not move it"): it is due now, because the `tabindex` changes how WebKit gives the focus on a click. Go by position, not by name: the first entry of "Fire" isn't Fireball.
- **`e2e/search.spec.ts`:** criteria 2 (typing) to 5, and the part of 7 about the field. For criterion 5 use `dispatchEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true })`, and once more with `keyCode: 229` in its place, both with a key selected.
- **`e2e/edit.spec.ts`:** criteria 6, 7 and 8, with its helpers for a swap. For a held Ctrl+Z press `Control` down, then `z` down three times: Playwright's `keyboard.down` doesn't take "Control+z". For criterion 8 wait 300 ms after each press, as the test of Delete does.
- **Tab tests** skip WebKit, as the present ones do.
- **Existing tests.** With the draft two fail in Chromium and Firefox (WebKit skips them), because they expect every entry to be a Tab stop. The rest of `menu`, `search` and `edit` passed as they are in three browsers, and `assign`, `keyboard` and `mouse` in Chromium and WebKit; the other files weren't run:
  - `menu.spec.ts`, "Tab reaches every row…": the stops are the buttons before the list, every fold, and the **first** entry of each open list. The check of 6 px and the way back stay. All other entries are now criterion 1's.
  - `search.spec.ts`, "Tab goes through the search in order…": in the part with "mana", one Tab from "Show lower ranks" to the first result and one more to "Shift".

### Ledger, in this PR

1. T-11a2 is `merged` ([#70](https://github.com/ulkden/wow-keybinder/pull/70)), T-11a3 `in review` with its link. "Resume here" names **T-11a4**.
2. Remove the five notes that begin "For T-11a3" or "From T-10b2, for T-11a3": undo of a focused mouse button, one Tab stop, Enter and Down, Escape while composing, Backspace. All are done here.
3. Remove the T-11a4 note on the click on an entry that is partly outside the list: criterion 9 has its test.
4. The T-11c note on Escape and Ctrl+Z also says: Backspace is handled there too, and Enter in the search field calls `onpress`, so on the Macro entry it must open the dialog as a click does.
5. The T-12a note on "Undo" while `aria-disabled` gets: the same for Ctrl+Z with nothing to take back.
6. New, for T-11a4, from the review of PR #70:
   - No test covers a swap of two keys that hold the same thing: the message comes, no step is added, and the swap ends (`swapKeys` in `src/ui/App.svelte`).
   - `once` has no effect on "Clear key" and "Reset" (`src/ui/App.svelte`), because the first click already disables them. Section 4 of this spec asks for it, so either take it out or leave it as a safeguard and say so.
   - "what ends a waiting swap, and what does not" (`e2e/edit.spec.ts`) checks four things in one test. Three tests would say more.

### What only a person can check

No new issue: a comment on [#69](https://github.com/ulkden/wow-keybinder/issues/69), once the PR is open. It is about the same page and the same try-out, and #69 already asks about Safari, VoiceOver and NVDA. It doesn't hold up the merge.

> **More to check, with T-11a3** (quicker by keyboard). Once it is deployed, assign about ten things without the mouse: arrow keys on the keyboard, Enter on a key, then the search field, a few letters and Enter. Try Down from the field, the arrow keys, Home and End in a list, Escape, and Ctrl+Z or Command+Z.
>
> - [ ] The way from a key to the search field and back isn't too long
> - [ ] It is right that Enter in the search field takes the first result, and it is noticed what was assigned
> - [ ] It is right that Ctrl+Z in the search field changes the text and not the layout, also just after Enter
> - [ ] It is right that Escape ends a waiting swap and the selection at once
> - [ ] It is noticed that Tab stops once in each list and the arrow keys do the rest
> - [ ] In Safari: Command+Z outside the search field takes back an edit and doesn't open a closed tab
> - [ ] In Safari: after a click on an entry, the arrow keys move in the list
> - [ ] In Safari: Backspace on "Undo", on an entry and on nothing at all leaves the page open (this answers the point above, too)
> - [ ] VoiceOver and NVDA read each entry as the arrow keys reach it, and the message after Enter in the field
> - [ ] If you use an input method (or hold a letter for the accent popup on a Mac): Enter and Escape there don't assign or clear anything

### Unconfirmed

- **The real Safari:** `keyCode` 229 on the Enter that ends a composition, and Command+Z opening a closed tab, are from general knowledge; the tests use Playwright's WebKit and events made by hand. Both lines are harmless if it isn't so. The comment settles it.
- **Linux in CI:** the draft ran on macOS only. Criterion 1 on Firefox is the one to watch.

## 6. T-11a4: corrections on the keyboard, and the tests that waited

Checked against T-11a3's code on 2026-12-28, with a draft that was built and tried in three browsers on macOS and then thrown away. Both together come to about 375 changed lines, so there are **two PRs, both tier B, in this order:**

| Row | What it brings | Needs | Lines, about |
|---|---|---|---|
| **T-11a4a** Corrections for clicks, keys and the line | Five small faults that a player can meet, each with its test | T-11a3 | 200: 75 of code, 125 of tests |
| **T-11a4b** Tests for what already works | The tests that waited for an assigned key, and those from the review of PR #70. Nothing in `src/` changes | T-11a4a | 175, all tests |

T-12a needs both: T-11a4b is its safety net in `App.svelte` and `Keyboard.svelte`.

**Why tier B:** T-11a4a changes how the page behaves, and T-11a4b fixes in tests how it has to behave. Neither touches the link format or the data.

### T-11a4a: corrections for clicks, keys and the line

| File | Change |
|---|---|
| `src/ui/Keyboard.svelte` | A click between two keys; the line after a removed button |
| `src/ui/App.svelte` | Double clicks; Backspace; `once` goes; `isUndo` moves out |
| `src/ui/key-presses.ts`, `src/ui/key-presses.test.ts` (new) | `isUndo`, for letters that aren't Latin too |
| `src/ui/Key.svelte` | One comment, nothing else |
| `e2e/line.spec.ts` (new), `e2e/keyboard.spec.ts`, `e2e/assign.spec.ts`, `e2e/edit.spec.ts` | See "Tests" |

`src/core/`, `src/data/`, `src/theme/` and the configuration don't change. There is nothing new to see: no new element, text, name, token or colour pair. The Tab order stays as in section 5.

**1. A click between two keys** leaves the focus where it was. Today the toolbar takes it, and then no arrow key works. In `Keyboard.svelte`, `onmousedown` calls `preventDefault()` if `event.target` matches `.board`.

- The handler sits on the toolbar (`.scroller`), not on the board: Svelte warns about a `mousedown` handler on a `div` without a role, and warnings are errors.
- Pressing the scrollbar has the toolbar itself as its target, so it isn't touched.
- The 8 px around the keys belong to the toolbar too. A click there still takes the focus away, as one beside the keyboard does.

**2. The line forgets a mouse button that goes away under the pointer.** In the `$effect.pre`, after the line that hands on the focus: `if (withPointer && !isShown(withPointer)) pointerLeft();`. Emptying only `withPointer` isn't enough, because `current` names the button too. When the button comes back under a pointer that hasn't moved, the line stays empty until the pointer or the focus moves.

**3. The second click of a double click does nothing if what the first one pressed is gone.** Today a double click on "Warlock" also presses "Add a mouse button" (1280 px) or "Remove a mouse button" (1440 and 1920 px), and one on "Cancel" also presses "Ctrl". `event.detail > 1` on − and + would be wrong: quick clicks there must all count. So one handler in `App.svelte`, `<svelte:window onclickcapture={…}>`, before all others:

```ts
/** What the first click of a double click has pressed */
let firstPressed: Element | null = null;

/** If that is gone, the next click was meant for it too, and not for what is in its place. */
function ignoreStrayClick(event: MouseEvent) {
  if (event.detail <= 1) {
    firstPressed = event.target instanceof Element ? event.target.closest('button') : null;
  } else if (firstPressed && !firstPressed.isConnected) {
    event.preventDefault();
    event.stopPropagation();
  }
}
```

- `closest('button')`, because what is inside a key is drawn again when its assignment changes.
- The checks of `event.detail` in `Key.svelte`, `Bindables.svelte` and on "Swap" **stay**: they are for a double click on the same button. The comment in `Key.svelte` says the old reason; now it is that the second click would take back what the first one did.

**4. `once` goes** (`App.svelte`). On "Clear key" and "Reset" it does nothing, because the first click leaves nothing to clear. "Swap" keeps its check, written out as in `Bindables.svelte`. This replaces what section 4 says about the second click on the first two: the result is the same, and now has a test.

**5. Backspace never leaves the page, with Shift either.** In Playwright's WebKit, Shift+Backspace outside a text field goes forward a page. In `keyPressed`, the check for Backspace comes first and doesn't ask `isPlain` any more; "not in a text field" stays. Escape still needs `isPlain`. With Ctrl, Alt or Command the browser does nothing here, so there is nothing to take away from it. On a key, Shift+Backspace still doesn't clear.

**6. Ctrl+Z on a keyboard with other letters.** On a Russian keyboard `event.key` is "я". `isUndo` moves to `key-presses.ts`, where a unit test can reach it, and "Z" becomes:

```ts
key.toLowerCase() === 'z' || (code === 'KeyZ' && /[^\p{Script=Latin}\p{Script=Common}]/u.test(key))
```

"Not a Latin letter", as the ledger's note has it, would be too wide: on a Dvorak keyboard that key is ";", and Ctrl+; isn't undo. The condition above leaves out signs, "à" (Bépo) and names such as "Dead". Ctrl and Command, Shift and Alt are checked as before.

#### Acceptance criteria

1. With the focus on Q, a click between Q and W leaves it there, and Right then moves to W. The same between Right Ctrl and Left Arrow. A click on a key still gives that key the focus.
2. With Fireball on M5 and the pointer resting on it, M5 is removed by keyboard: the line is empty. After the pointer has left and M5 is back, it is still empty. With the pointer on M5 again, it names it.
3. At 1280 × 720 a double click on "Warlock", from the first class page, leaves five mouse buttons and the message at its start, although the second click hits +. One on "Cancel" turns no modifier on, although it hits "Ctrl". Three quick clicks on + add three buttons.
4. A double click on a key selects it. One on "Clear key" or "Reset" is one step to undo, and one on "Swap" leaves the swap waiting.
5. Shift+Backspace on "Undo" and on a key leaves the page open when there is a page to go forward to, and the key as it was. Section 5's criterion 8 still holds.
6. `isUndo` is true for Ctrl or Command with "z", "Z", "z" on the key Y (German), and "я", "ζ" and "ז" on the key Z. It is false for "y", "w", ";", "à" and "Dead" on the key Z, for "н" on the key Y, without Ctrl and Command, with both, and with Shift or Alt.
7. By reading: `Key.svelte` changes only in its comment, and "Keep" in section 3 holds; no `Key` gets the layout or the map (N8); `put` and `swapKeys` are still the only callers of `assign` and `swap`; nothing is stored (N2).
8. Each of these makes a test fail. In `npm test`: the part with `code` removed from `isUndo`. In `npm run e2e`, after a build: `keepFocus` prevents nothing; the new line in the `$effect.pre` removed; `onclickcapture` removed; `isConnected` not asked, so that every second click is stopped; the check of `event.detail` in `Key.svelte` removed; `isPlain` asked for Backspace again (WebKit).
9. All existing tests pass unchanged, except for the lines added to "the second click of a double click does nothing". `./scripts/gate.sh` passes with the budgets as they are, and `npm run e2e` in three browsers. The ledger is as below.

#### Tests

- **Unit** (`src/ui/key-presses.test.ts`): criterion 6, one table.
- **Property:** none. Core doesn't change.
- **Browser:**
  - `keyboard.spec.ts`: criterion 1, with `page.mouse.click` 2 px to the right of the key. Set the focus with `focus()`, not with a click, which would select the key.
  - `line.spec.ts`: criterion 2. T-11a4b adds to this file. Its helper `put` works with `press('Enter')` only, so that the mouse stays where it is. For keys use a name that ends in "," or the end: `new RegExp(`^${name}(,|$)`)`.
  - `assign.spec.ts`: criterion 3 in a new test, and in the existing one: a double click on Q selects it. Without that, no test would notice if the check in `Key.svelte` went.
  - For criterion 3, load the page again first: after "Change class" the list is at another height. Measure "Add a mouse button" (or "Ctrl") and the button that goes away, click the middle of what the two have in common, and check that there is such a place. The middle of "Warlock" and "Cancel" works on macOS, but only by 5 px for "Cancel", so other fonts could miss it. For three quick clicks: `click({ clickCount: 3 })`.
  - `edit.spec.ts`: criterion 4 for "Clear key" and "Reset", and criterion 5. Open `./?next` and go back first, so that there is a page to go forward to; wait 300 ms after each press. Playwright waits for ever for an `aria-disabled` button, so "Clear key" needs a key with something on it.

#### Ledger, in T-11a4a's PR

1. T-11a3 is `merged` ([#71](https://github.com/ulkden/wow-keybinder/pull/71)). The row T-11a4 becomes the two above: T-11a4a `in review` with its link, T-11a4b `todo`. T-12a needs T-11a4a and T-11a4b in place of T-11a4. No other row names it. "Resume here" names **T-11a4b**.
2. Remove the six notes that are done: the click in the gap, `withPointer`, the double click on a class, `once`, `isUndo`, Shift+Backspace.
3. Remove two more that the third correction settles: "After "Change class", a double click on "Cancel" also turns a modifier on", and "From T-09c1, from T-12a on: at 320 px with "Unknown class"…".
4. The four that are left for T-11a4 say "For T-11a4b".

#### What only a person can check

No new issue: a comment on [#69](https://github.com/ulkden/wow-keybinder/issues/69), once the PR is open. It doesn't hold up the merge.

> **More to check, with T-11a4a.** Once it is deployed:
>
> - [ ] With a Russian, Greek or other keyboard that isn't Latin, on Windows if you can: Ctrl+Z outside the search field takes back an edit
> - [ ] In Safari: open another page, go back, choose a class, press Tab until "Undo" has the focus, then Shift+Backspace. The page stays open
> - [ ] In Safari and Firefox, with scrollbars set to always show and the window about 640 px wide: the keyboard's scrollbar can be dragged

#### Unconfirmed

- **A real keyboard with other letters.** Tried only with made-up events. The comment settles it; nothing else depends on it.
- **A scrollbar that is always there, in Firefox.** In Chromium and WebKit, dragging one that was drawn for the trial scrolled the keyboard just as far with the handler as without. Firefox showed only the kind that lies over the page; the press had the toolbar as its target and wasn't prevented. No committed test: Playwright shows no such scrollbar on macOS.
- **Fonts on Linux** move − and + and "Ctrl" sideways. The way of measuring above allows for it, but CI has to show it.

### T-11a4b: tests for what already works

Only files in `e2e/` and the ledger change. **If one of these tests shows a fault, stop and report it:** correcting it is another task, and no test is bent to fit.

**Already covered,** so not written again:

| What waited | Test that has it |
|---|---|
| T-09a3, criterion 6: a spell with a rank, an item, a function, a marker | `assign.spec.ts`, "every kind of entry can be assigned…"; short text and rank in "key first and entry first…" and `Keyboard.test.ts` |
| T-09a3, criteria 7, 10 and 11 | `assign.spec.ts`, "one assignment changes only…" and "axe finds nothing…"; `names.spec.ts`, "loading can be tried again" |
| T-09b, criterion 8: the line reads the shown layer | `assign.spec.ts`, "a selected key follows the modifiers" |
| T-09c, criterion 10: hidden buttons keep what is on them | `edit.spec.ts`, "reset clears every layer and hidden mouse buttons", and core's tests; the link is T-12a's |
| T-09c, criterion 11: the line for a removed button | `line.spec.ts`, from T-11a4a |
| T-09c, criterion 12, first half: M3 changes only itself | A mouse button is the same component in the same snippet as Q, which `assign.spec.ts` watches |

#### Acceptance criteria

1. **The line** (T-09a3, criterion 8; `line.spec.ts`), with something on W, E and R: focus on E, it names E. Pointer on W, it names W; on the empty T, it is empty; pointer gone, E again. Pointer on E and then Right: it names R. The height of `<main>` is the same each time.
2. **Keys that scroll under a resting mouse** (T-09b, criterion 10, and the case at 640 px; `line.spec.ts`). After the arrow keys have scrolled the keyboard, another key is under the mouse and the line still names the focused one. A real move then takes it over. Three cases, each a test of its own:

   | The mouse rests | Window | Moves until the line follows |
   |---|---|---|
   | over a key | 640 px | 1 |
   | since the click on a class | 1024 px, where a key appears under it | 1 |
   | since before the page's script ran | 640 px | 2: the first only sets the position |

3. **A modifier** (T-09b, criterion 9; `layers.spec.ts`): with Fireball on F1 and the focus there, "Shift" changes its own `aria-pressed`, the names of all 111 keys, what stands on F1, the line, and the `class` of keys whose sign changes. Nothing else.
4. **Removing a mouse button** (T-09c, criterion 12; `mouse.spec.ts`): from five to four, with M5 as the Tab stop, changes only the row's children and width, the places of the two wheel keys, the number, M4's `tabindex`, and "Reset", which is enabled now.
5. **Another class's entry** (`names.spec.ts`): the Mage's "Eureka!" on Q is still "Q, Eureka!" after changing to Druid, which has none.
6. **A swap of two keys with the same on them** (`edit.spec.ts`) says "Swapped Q and E.", ends, and adds no step.
7. "What ends a waiting swap, and what does not" is three tests: what it waits through; a first key that goes and comes back; what ends it. **Every check that it has today is still in one of them.** Compare them one by one in the PR.
8. Each of these makes a test fail, after a build: the comparison with `pointerAt` removed from `pointerMoved` (WebKit, all three cases); only `!pointerAt` removed there (WebKit, the third case); `pointerLeft` leaves `current` as it is; `focusChanged` prefers the pointer; `swapKeys` returns early when nothing changes.
9. Nothing in `src/` differs from `main`. No existing test is loosened. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers. The ledger is as below.

#### Notes for the tests

- **Criterion 2.** Use only the keyboard after the mouse has its place: `press('Enter')` and `focus()`. Put Fireball on Page Up, focus Esc and then Backspace, and press Right three times. Then check that `scrollLeft` has grown, wait 300 ms for a `pointermove` that nobody made, and check that exactly one `.slot:hover` is there. For the move, go to the middle of that key; the line becomes empty, because the key is.
  - A window 1000 px high keeps the page itself from scrolling.
  - Third case: open the editor once to measure D. Then hold `**/index-*.js` back with `page.route`, `goto` with `waitUntil: 'commit'`, move the mouse, let the file go, and choose the class with Enter. Go 4 px into D from its left edge, not to its middle: the browsers scroll by different amounts (382 and 191 px), and from the middle the mouse was between two keys afterwards.
- **Criterion 3.** Press "Shift" with `element.click()` in a script, so that the focus stays on F1. The old text of T-09b's criterion 9 is out of date: since then the mouse row and the signs have come.
- **Criteria 3 and 4** use `watchChanges` from `checks.ts`. The row itself has no name there, so it appears by its text, "M1M2M3M4↑ Wheel↓ Wheel".
- **Criterion 7.** In the first test, + and then − with a button that isn't the first key both leave the swap waiting. Take the texts of `says` whole, not by a pattern.
- **Unit and property:** none.

#### Ledger, in T-11a4b's PR

1. T-11a4a is `merged`, T-11a4b `in review` with its link. "Resume here" names **T-11b**.
2. Remove the notes on T-09c's criteria 11 and 12, on the swap of two keys with the same on them, and on the test with four checks.
3. The note that begins "For T-11a4: move criteria 6 and 8 in section 3 of the T-09a3 spec" goes, and two short ones stay from it:
   - For T-11c: test that a key names a macro, and that at 320 px the page doesn't scroll sideways while the line shows one called `WWWWWWWWWWWW` (criteria 6 and 9 in section 3 of the T-09a3 spec).
   - For T-12a: test the names with a link, as criterion 6 there says, also with a macro of 16 characters.

   What it says about moving the mouse twice has its own note for T-12a.

**What only a person can check:** nothing.

**Unconfirmed:** Linux in CI. The scroll amounts were seen on macOS only. If `.slot:hover` isn't there in CI, move the mouse to another place on the key; don't drop the check.

### Out of scope, for both

Dragging (T-11b), the zoom and the moved window (the ledger's note from T-09a3b), the case with 40 buttons in `Keyboard.test.ts` (T-12a or sooner), other shortcuts than undo on keyboards that aren't Latin, and faults that these tests may find.

### Where section 7's references are now

Section 7 counts the criteria of an earlier draft of this section: 1 is T-11a4a's 1; 2 is T-11a4a's 2; 3 and 4 are T-11a4b's 1 to 3; 5 is T-11a4a's 2 and T-11a4b's 4; 6 is T-11a4b's 5 and the table of what is covered.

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

For T-11a1, by reading only: no draft was built, and no test was run. For T-11a2 and T-11a3, see sections 4 and 5.

**Confirmed** in the code and in `node_modules`: Svelte 5.63.0's rule for `tabindex`; that no entry is named like a button of the page or a group; that the notes' points about `Bindables.svelte` and `App.svelte` still hold; that all colour pairs are in `tokens.test.ts`.

**Unconfirmed:** the points at the end of sections 3 and 6, and all line estimates.
