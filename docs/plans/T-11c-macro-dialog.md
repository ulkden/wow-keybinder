# T-11c: Food, Water, and macros with a name

## 1. Goal, tier and split

The player puts a macro with a name of their own on a key, and "Food" or "Water" without typing. A macro's short text is the start of its name.

**Tier B:** UI and curated data. The link format, `src/core/fixtures/link-v1.json`, `src/core/link.ts`, the tokens, the logic of the data script and the dependencies don't change. **No new ADR.**

**Two PRs,** because the whole comes to about 440 changed lines without documents and generated data:

| Row | What it brings | Needs | Lines, about |
|---|---|---|---|
| **T-11c1** Food and Water, and a macro's short text | Two entries that put a macro on a key; "Aren" for "Arena 2026" | T-11b2 | 120: 50 of code, 70 of tests |
| **T-11c2** Macro/Generic name dialog | The entry "Macro" and its dialog | T-11c1 | 320: 180 of code, 140 of tests |

**The owner's suggestion holds:** Food and Water are the kind `macro` with that name, so links already carry them.

Checked against `main` at `10fb201` on 2026-12-28 with a draft of both parts that was built, tried in Chromium and Firefox and thrown away. **WebKit was not run.**

> **Never run WebKit on this Mac** (owner, 2026-12-28): no `--project=webkit`, no plain `npm run e2e` or `npx playwright test`, no script that launches it. Locally: `npx playwright test --project=chromium --project=firefox`. CI covers WebKit; section 8 says where to expect an extra round. Give every wait loop a time limit, and leave nothing running in the background.

## 2. How it works (both parts)

**Where they are.** Food is the first entry of Consumables, Health Restoration. Water is the first of Power Restoration. The brief's rules say so: Consumables wins, then the more specific group. "Macro" is the only entry of the new last section, "Macro/Generic".

**Food and Water** behave like any other entry: click, Enter, drag, both orders. They go on the key at once. The key's name is "Q, macro Food", because a link can't tell them from a macro that somebody called "Food".

**"Macro" opens the dialog as soon as it is chosen** (the brief). Until "OK", nothing changes: layout, selection, message, steps to undo.

| Before | "Macro" is pressed, or dropped | After "OK" | After "Cancel" or Escape |
|---|---|---|---|
| A key is selected | Dialog "Macro on Shift+Q" | The macro is on that key; "macro Burst is on Shift+Q."; nothing is selected | The key is still selected |
| Nothing, or another entry, is selected | Dialog "Macro" | The macro is selected, "Macro" is the pressed row; "macro Burst is selected. Choose a key." | As before |
| A swap waits | Dialog "Macro" | The swap ends, the macro is selected | The swap still waits |
| "Macro" is the selected entry | No dialog: it is deselected, as any entry | – | – |
| Dropped on a key | Dialog "Macro on Q", whatever is selected | As in the first row | As before |

**The name**

| Question | Answer |
|---|---|
| Rename a macro | Select its key and choose "Macro". If the key holds a macro, its name is in the field, all of it selected, so typing replaces it. The same after a drop |
| Empty, only spaces, or only characters that can't be seen | "OK" and Enter don't close the dialog. The text under the field says "Type a name first." and the focus is in the field |
| Spaces around the name | Removed on "OK" |
| Too long, typed or pasted | The browser's `maxlength="12"` cuts it in the field, so the player sees it before "OK" |
| A longer name from a link (up to 16) | The whole name is in the field. "OK" without a change keeps it. Longer than 12, it can only get shorter |
| Same name as before | No step to undo, as for any assignment that changes nothing |

`maxlength` counts UTF-16 units, so 6 emoji fit. That is within "at most 12".

**Keyboard path.** Enter or Space on the entry "Macro", or Enter in the search field when it is the first result. In the dialog: the field has the focus; Tab goes to "OK", then "Cancel"; Enter in the field is "OK"; Escape is "Cancel". The browser gives the focus back to where it was: the row or the search field. As in T-11a, the focus never moves to the key. Fastest way: select a key, type "macro" in the search field, Enter, type the name, Enter.

**There is no "quick mode"** in the page. The row T-11a3 is called "Quick by keyboard", and the paths above are how the dialog fits it.

**Names for screen readers:** dialog "Macro on Shift+Q" or "Macro" (`aria-labelledby`, its `h2`); field "Name" (`<label>`), described by "At most 12 characters." or "Type a name first." (`role="status"`, so the change is read) and `aria-invalid`; buttons "OK" and "Cancel".

**Tokens:** `dialog.panel`, `.field`, `.button` as they are. `--color-text-muted` for the hint and `--color-text-warning` for the missing name, both on panel and already in `tokens.test.ts`. No new pair. No animation.

## 3. T-11c1: Food and Water, and a macro's short text

| File | Change |
|---|---|
| `src/core/catalog.ts` | `Entry.kind` also `macro`; `bindableOf`; `EntryRef` goes |
| `src/core/describe.ts` | `startOf` for macros |
| `src/ui/Bindables.svelte`, `src/ui/App.svelte` | `Bindable` and `sameBindable` in place of `EntryRef` |
| `tools/curation/consumables.ts`, `src/data/consumables.json` | Two entries |
| `docs/data-sources.md` | One paragraph |
| `src/core/catalog.test.ts`, `src/core/describe.test.ts`, `e2e/assign.spec.ts` | See "Tests" |

```ts
// catalog.ts
/** What a row puts on a key */
export function bindableOf({ kind, id, name }: MenuRow): Bindable {
  return kind === 'macro' ? { kind, name } : { kind, id };
}
```

- **The id of a macro entry** only tells the entries apart. Food is 1, Water 2; 0 is for "Macro" (T-11c2). Say so at `Entry.kind`. `tools/catalog.ts` needs no change: like functions and markers, macros have no table and need an `icon`.
- **`Bindables`** calls `onpress` and `ongrab` with `bindableOf(row)`, and keeps that in `tabStops`. `isSame` becomes `sameBindable(bindableOf(row), other)`. The key of the `{#each}` stays kind and id.
- **`App`:** only the types, and `sameBindable` in `pressEntry`.
- **`startOf(name)`,** only for macros: remove `IGNORABLE`, then spaces, control characters and U+2800 at the start, compose (NFC), `cut` to 4, `trimEnd()`. The blank name keeps "macr". `shortText` stays as it is for all other names.
- **Entries:** `{ kind: 'macro', name: 'Food', ids: [1], icon: 133964 }` (the icon of Conjured Sourdough) and `{ kind: 'macro', name: 'Water', ids: [2], icon: 132794, tags: ['drink'] }` (Conjured Fresh Water), each first in its block. The tag "eat" doesn't help: words like "Greater" win.
- **Data:** `npm run data -- tools/raw/client/1.60.1.71619`. The diff of `src/data/` is exactly two new lines.
- **`docs/data-sources.md`,** after "Functions and raid markers": entries of the kind `macro` are the page's own names, a link holds the name and not the id, and renaming one doesn't change keys that already have it.

### Acceptance criteria

1. Food and Water are where section 2 says, for every class. A click in both orders and Enter in the search field put them on a key at once: "Q, macro Food", "macro Food is on Q.", one step to undo. A drag does the same, and its label says "macro Food on Q".
2. The search finds Food first for "food", and Water first for "water" and "drink".
3. With Water selected, only Water's row is pressed.
4. Short texts of macros: "Arena 2026" gives `Aren`, "My Burst" `My B`, "abc def" `abc`, "⚔️ Charge" `⚔ Ch`, `abce` with a combining accent `abcé`, a U+2800 and then "Burst" `Burs`. "Snowmaster 9000" as an item still gives `S`.
5. A layout with Food on a key gives the same after `encodeLink` and `decodeLink`. `link.ts`, `link-v1.json` and `docs/link-format.md` are unchanged.
6. `src/data/` differs by two lines, and running the script again changes nothing. `tools/catalog.ts` is unchanged.
7. By reading: no `Key` gets the layout or a map (N8); `put` is the only caller of `assign`; `Key.svelte` is unchanged.
8. Existing tests pass unchanged, except for added cases. The initial JavaScript stays under 31 KB gzipped (the draft: 29.9). `./scripts/gate.sh` passes, in a quiet session with `env -u KEYBINDER_ORCH_QUIET`, and in CI `e2e` in three browsers.

### Tests

- **Unit:** criterion 4 in `describe.test.ts`, beside "describes the macro". `bindableOf` for an item, a ranked spell and a macro in `catalog.test.ts`. Criterion 5 in one of them.
- **Property:** none new. "gives any macro one to four characters, and one that is visible" covers `startOf`, and passed with it.
- **Browser** (`e2e/assign.spec.ts`): criteria 1 to 3 in one test. A dragged Food in `e2e/drag.spec.ts`.

### Ledger, in this PR

1. T-11b2 is `merged`. The row T-11c becomes the two of section 1: T-11c1 `in review` with its link, T-11c2 `todo`. "Resume here" names **T-11c2**. "Done when" for T-11a1–c stays.
2. Remove "For T-11c, decided by the owner: a macro's short text…". In the note from T-06c1, "and T-11c for food and water" becomes "T-11c1 has food and water". In the note on dropping the Macro entry, remove the sentence on "Food" and "Water". The other notes "For T-11c" say T-11c2.
3. New, for T-13a: a link holds only a macro's name. A key whose macro is called "Food" or "Water" can show that entry's icon; every other macro has the question mark (134400).

## 4. T-11c2: the dialog

| File | Change |
|---|---|
| `src/ui/MacroDialog.svelte` (new) | The dialog, about 105 lines |
| `src/ui/App.svelte` | When it opens, what "OK" does, the keys on the window |
| `src/ui/Bindables.svelte` | One line: Enter in the search field |
| `src/core/catalog.ts`, `src/core/describe.ts` | `UNNAMED`; `isBlank` exported |
| `tools/curation/macro.ts` (new), `tools/curation/index.ts`, `src/data/` | The section "Macro/Generic", last |
| `e2e/macro.spec.ts` (new), and five existing tests | See "Tests" |

### Core and data

```ts
/** What the entry "Macro" gives, the macro with id 0: the page asks the player for its name. */
export const UNNAMED: Bindable = { kind: 'macro', name: '' };
```

- `bindableOf` returns this object for a macro with id 0, so `entry === UNNAMED` works in `App` (its state is `$state.raw`).
- `isBlank(text)` is the test that `describe` already makes with `INVISIBLE`.
- Section `macro`, name "Macro/Generic", one group with the same id and name, as Raid Markers has. Entry `{ kind: 'macro', name: 'Macro', ids: [0], icon: 134400, tags: ['custom'] }`. The icon is the question mark.

### `MacroDialog.svelte`

Props: `title`, `start` (the name at the start, read once), `onname(name)`, `onclose`.

- `<dialog class="panel" aria-labelledby>` with `h2`, and a `<form>` with label, `<input class="field" type="text" maxlength="12" autocomplete="off" spellcheck="false">`, hint, "OK" (submits) and "Cancel" (`type="button"`).
- **Opening:** `onMount`: `showModal()`, then `field.select()`.
- **`onsubmit`:** `preventDefault()`. If `isBlank(text)`, show the message and focus the field. Otherwise `dialog.close()` **first**, because it gives the focus back, and then `onname(fitMacroName(text.trim()))`. `fitMacroName` replaces half a surrogate pair and keeps 16, not 12, so a long name from a link survives.
- **Use the form's own submit,** not a handler for Enter: the browser knows when an input method is still composing.
- **A held Enter:** `onkeydown` on the field prevents the default of an Enter with `event.repeat`. Without it, the Enter that opened the dialog confirms it at once.
- **"Cancel"** closes only if `event.detail <= 1`: below 1024 px the second click of a double click on "Macro" can land on it.
- **Escape** is the browser's. A click beside the dialog does nothing, so a typed name isn't lost.
- `onclose` on the `<dialog>` calls the prop, and `App` then takes the component away.
- **Styles:** `display: block` and `margin-bottom: var(--space-2)` on the label (room for the focus ring); `overflow-wrap: anywhere` on the `h2`; the buttons at the right in a flex box with `gap: var(--space-2)`. Never `display` on the dialog itself.

### `App.svelte`

```ts
/** What it puts on a key: for the entry "Macro", the macro with its name */
let chosen = $state.raw<Bindable>();
/** The dialog for a macro's name is open: for a key, or for the key that is pressed next. */
let naming = $state.raw<{ readonly key: KeyId | undefined }>();

function select(key: KeyId | undefined, entry?: Bindable, bindable = entry) {…} // sets `chosen` too
function askName(key: KeyId | undefined) {
  drag?.cancel();
  naming = { key };
}
function named(name: string) {
  const macro: Bindable = { kind: 'macro', name };
  if (naming?.key) put(naming.key, macro);
  else select(undefined, UNNAMED, macro);
}
```

- `chosenEntry` stays the row that is pressed. `pressKey` and the message use `chosen`.
- `pressEntry`: `UNNAMED`, unless it is already selected, calls `askName(swapping ? undefined : selectedKey)`. The rest is as now.
- `grabEntry`: for `UNNAMED`, the label says "Macro" and "Macro on Q", and `drop` calls `askName(key)`.
- `keyPressed`: Escape doesn't end the selection while `naming`, and **must not be prevented**, or Chromium leaves the dialog open. Ctrl+Z outside a field is still prevented, but undoes nothing. Backspace outside a field stays prevented: from "OK", WebKit would leave the page.
- `<MacroDialog>` after `<Drag>`, in `{#if naming}`. `start` is the name of the macro on that key of the shown layer, or `''`. The layer can't change meanwhile: a modal dialog makes the rest of the page inert. For the same reason no drag can start.

### `Bindables.svelte`

Enter in the search field calls `preventDefault()` before `onpress`. Otherwise the same Enter goes on to the dialog's field and confirms it.

**Don't touch** `Key.svelte`, `Keyboard.svelte`, `Drag.svelte`, `ignoreStrayClick` and `ignoreHeldEnter`.

### Acceptance criteria

1. Each row of the first table in section 2 holds, by click and by keyboard. "OK" on a key is one step to undo.
2. Enter in the search field with "Macro" as the first result opens the dialog as a click does, with the field empty or holding the key's macro, and without "Type a name first.". Enter held down, there or on the row, opens it and nothing more. An Enter that confirms, in the field or on "OK", and is held does nothing after the dialog has closed.
3. "Macro" dragged onto E: the label says "Macro on E", the dialog "Macro on E" opens, the field has the focus, and nothing on the keyboard has changed. "Cancel" leaves it so.
4. With "Burst" on W: select W, choose "Macro", type "Peel", Enter. W has "Peel", in one step.
5. "", "   " and U+200B with U+2800 aren't accepted, by "OK" and by Enter: the message shows, the focus is in the field. The next letter brings the hint back.
6. "Arena 2026 burst macro" pasted gives "Arena 2026 b". " Burst " gives "Burst". `Sixteen letters!` in the field takes no more letters, and "OK" keeps it whole.
7. While the dialog is open, Ctrl+Z, Command+Z, Backspace and Delete on "OK", on "Cancel" and after a click beside the dialog change nothing, and the page stays. In the field, Backspace deletes a letter. Escape closes the dialog and leaves the selected key; a second Escape ends the selection.
8. If the dialog opens by Enter during a drag, the drag ends and the release changes nothing. No drag starts while it is open.
9. After closing, the focus is on the row or in the search field, wherever it was.
10. A second click (`detail` 2) on "Cancel" doesn't close it.
11. Names as in section 2. axe finds nothing with the dialog open, with the hint and with the message.
12. At 320 px, neither page nor dialog scrolls sideways with the title "Macro on Shift+Ctrl+Alt+Command+Num Pad Multiply", nor the page while the line shows `WWWWWWWWWWWW` on that key. The key is called "…, macro WWWWWWWWWWWW".
13. By reading: a name is rendered as text (N3); nothing is stored (N2); the "Don't touch" list; label and field are at least `--space-2` apart; another game never shows the dialog, because it has no menu.
14. Each of these makes a test fail, after a build: no `preventDefault` for Enter in the search field; a held Enter isn't stopped in the dialog; `naming` isn't asked for Ctrl+Z; nor for Escape; no `select()`; `text === ''` in place of `isBlank`; `askName` doesn't cancel the drag; the drop calls `put`; no `focus()` after a blank name; no `maxlength`.
15. `link.ts`, `link-v1.json`, `tools/catalog.ts` and the tokens are unchanged. The initial JavaScript is under 32 KB gzipped (the draft: 30.7). Gate and CI as in section 3.

### Tests

- **Unit:** `bindableOf` gives `UNNAMED` for id 0 (`catalog.test.ts`).
- **Property:** none. Names of any text have theirs in `describe.test.ts` and `link.test.ts`.
- **Browser** (`e2e/macro.spec.ts`): criteria 1 to 12. The draft had 7 tests, and 14 runs in two browsers took 8 seconds.
  - **Wait for `page.locator('dialog')` to be gone, not `getByRole('dialog')`.** Chromium sends `close` up to 10 ms after it hides the dialog, and until then `naming` is set. A test that pressed Escape in between failed.
  - Criterion 6: paste with `document.execCommand('insertText', false, text)` in the focused field. For the long name, set `value` in a script and send `input`.
  - Criterion 9: focus the row by script and press Enter. WebKit doesn't focus a clicked button, so expect no focus after a click.
  - Criterion 10: `dispatchEvent('click', { detail: 2 })`.
  - Pictures for the design review: the dialog at 1280 px, with the message, and at 320 px.
- **Existing tests that change, because there is one more section and one more file:** `COMMON` in `catalog.test.ts` and `menu.spec.ts`; the last section in `menu.spec.ts` ("Raid Markers" near the end of the Tab test); 15 files in `describe.test.ts` become 16; 16 scripts in `names.spec.ts` become 17, twice. No others failed.

If the PR comes to more than about 350 lines, say so in it. Don't split the entry from its dialog: without the dialog it would put a macro without a name on a key.

### Ledger, in this PR

1. T-11c1 is `merged`, T-11c2 `in review` with its link. "Resume here" names **T-11d**.
2. Remove the remaining notes "For T-11c2".

## 5. What only a person can check

One `manual-test` issue, with T-11c2. It doesn't hold up the merge.

*Expected:* naming a macro is as quick as in the game. *Steps:* on the live page, put five of your macros on keys, some by dragging, some by keyboard alone; rename one; put Food and Water on keys. In Chrome, Firefox and Safari, and on Windows.

- [ ] 12 characters are enough, or could be fewer
- [ ] "Aren" for "Arena 2026", "Food" and "Wate" help on the key
- [ ] It is found without help that renaming is: select the key, then "Macro"
- [ ] Food and Water are found where they are, and "macro Food" as a name doesn't puzzle
- [ ] The dialog looks as if it belongs to the game
- [ ] Windows: a macro called "❤️" or "⚔️ Burst" has a readable sign on the key
- [ ] Safari in full screen: Escape closes the dialog. Does it also leave full screen?
- [ ] An input method (Japanese or Chinese), or an accent from the popup: the Enter that ends the composition doesn't confirm the dialog
- [ ] VoiceOver, and NVDA if you can: title, field and hint are read when it opens, "Type a name first." when it shows

## 6. Out of scope

Choosing an icon for a macro, the macro's text, a list of names used before, more generic entries, a rename button, changing the 16 of the link format, icons (T-13a), showing long names from a link in a test with a real link (T-12a), and skipping the group in a section that has only one.

## 7. Choices made for the owner

None is on the "Always the owner's" list: the owner gave the section to the planner, and the brief leaves the rest open.

| # | Question | Options | Choice and reason | To undo |
|---|---|---|---|---|
| 1 | Where are Food and Water? | Health and Power Restoration; Macro/Generic; a group of their own | Health and Power Restoration: the brief's rules for one home | move two lines in the curation |
| 2 | What is a key with Food called? | "Q, macro Food"; "Q, Food" | "macro Food": the link can't tell the two apart, and "Food" could be taken for an item of the game | one branch in `describe.ts` |
| 3 | When does the dialog open if no key is selected? | at once, and the key comes after; only when the key is pressed | At once: "Choosing it opens a dialog" (brief) | `pressEntry` and `pressKey`, and tests |
| 4 | How is a macro renamed? | select its key and choose "Macro"; a button "Rename" | "Macro": no new control, and the old name is there | a button of its own |
| 5 | An empty name? | refused with a message; "OK" disabled; the key is cleared | Refused with a message: a disabled button doesn't say why, and "Clear key" exists | a few lines in the dialog |
| 6 | A name that is too long? | cut in the field; accepted, and refused on "OK" | Cut in the field: the player sees it at once | `maxlength` |
| 7 | A 16-letter name from a link, confirmed unchanged? | kept; cut to 12 | Kept: opening the dialog must not lose anything | one line |
| 8 | A click beside the dialog? | nothing; closes it | Nothing: a slip would lose the name | one handler |
| 9 | Where is the focus afterwards? | where it was; on the key | Where it was, as everywhere since T-11a | one line in `named` |
| 10 | What do the buttons say? | "OK", "Cancel"; "Save" | "OK": nothing is saved until the link is copied | one word |
| 11 | "Macro" behind a section and a group? | two folds, as Raid Markers; no group | Two folds: no special case, and typing "macro" is quicker | a change in `Bindables.svelte` |
| 12 | One PR or two? | one of about 440 lines; two | Two | – |

## 8. Confirmed and not

**Confirmed with the draft,** in Chromium and Firefox on macOS: types, lint, unit tests, build and budget (one by one, not the gate as a whole); all existing browser tests, with T-11c1 alone and with both, except the ones that section 4 lists; the behaviour in criteria 1 to 9, 11 and 12 of section 4; every change in criterion 14 fails a test in both browsers; the real export gives the two new lines of T-11c1 and no problem.

**Unconfirmed, and what settles it:**

- **WebKit.** Expect an extra round in CI for T-11c2. Watch: that the Enter in the search field and on the row doesn't reach the dialog; that Escape closes the dialog after our handler has run; where the focus is afterwards; `maxlength` with emoji, which WebKit may count differently, so test only that at most 12 characters come out; `execCommand`. If a test fails, look first whether the page or the way of testing is at fault.
- **Criteria not tried:** in section 4, Enter held on the button "OK" in criterion 2 (in the field it was tried), criterion 10, "" with Enter in criterion 5, " Burst " in criterion 6, a waiting swap in criterion 1, and dragging Food in section 3. The tests settle them.
- **A double click on "Macro" that lands on "Cancel"** wasn't seen: at 700 px the two were apart. It is possible when the list has scrolled.
- **Safari in full screen, input methods, screen readers, emoji on Windows:** the issue.
- **The line counts** are estimates. The draft's tests were rougher than the real ones.
