# T-12b: Copy link, reminder and length warning

## 1. Goal and tier

A button copies the full address of the layout. Beside it, the page says what a link or bookmark holds and what closing the tab loses. Over 1,900 characters it warns that the link is too long for a Discord message, and still copies it.

**Tier B:** UI only. The link format, `writeAddress` and `readAddress`, the data, the tokens and the dependencies don't change. **No new ADR:** ADR 0004 (7, and its second consequence) already decides this.

**One PR,** about 310 changed lines without documents: 165 in `src/`, 145 of tests. If it grows past 400, the length warning is the part that can become its own PR.

Checked against `main` at `d05ca2c` on 2026-12-28 with a draft in a scratch folder, run in Chromium and Firefox. **WebKit was not run.** "In the draft" below refers to it.

> **Never run WebKit on this Mac:** no `--project=webkit`, no plain `npm run e2e` or `npx playwright test`. Locally: `npx playwright test --project=chromium --project=firefox`. CI covers WebKit.

## 2. Design

### Where things stand

| Part | Place | Why nothing moves under the mouse |
|---|---|---|
| "Copy link" and the reminder | On the line of the `h1`, to its right | Their content never changes with an edit |
| "Link copied." | The message that is there already (`.status`, a live region), one line below the button | It keeps its room already |
| Length warning | Below the keyboard, in the box of the T-12a2 note, before that note | The box keeps its room once shown, and nothing that can be pressed is below it |
| The link, if the browser refuses to copy | A dialog | It lies above the page |

Measured in the draft, in Chromium. Firefox gave the same, except that the 320 px layout was changed afterwards and not measured there again:

| Window width | The reminder | The keyboard moves down, compared with now |
|---|---|---|
| 1280 px and more | beside the button, one line | 0 |
| 1000 to 1182 px | beside the button, two lines | 0 |
| 768 px | beside the button, three lines | 8 px |
| 640 px (1280 px at 200% zoom) | button and reminder below the `h1` | 66 px |
| 320 px | the button, and the reminder below it | 131 px |

Not chosen:

- **A row of its own above or below the keyboard:** 50 px or more at every width, and `e2e/class-page.spec.ts` wants the notice in view at 1280 × 720.
- **The line with "Change class":** the message gets narrower, wraps, and moves the keys.
- **The warning beside the button:** it would need room that is empty for nearly everybody (250 binds take 1,791 characters), or it moves the keys. The message says it at the moment of copying instead.

### Texts

| Where | Text |
|---|---|
| Button | Copy link |
| Reminder | A copied link or a bookmark holds the layout as it was then, without later edits. Closing this tab without one loses your work. |
| Message after copying | Link copied. |
| The same, over the limit | Link copied. It is too long for a Discord message. |
| Warning | The link is over 1,900 characters, too long for a Discord message. You can still copy it: to post it, use the link shortener that you prefer. |
| Dialog, `h2` | Copy the link yourself |
| Dialog, text | The browser did not let the page copy it. The link is selected: press Ctrl+C, or Cmd+C on a Mac. |
| Dialog, field and button | Link (its name), Close |
| Class page | Plan your World of Warcraft: Forever keybinds and share them as a link. This page is being built. Only the link keeps your layout: when you are done, copy it or bookmark the page. Later edits need a new one. |

The class page's text settles review nit 2 of T-12a3: it is true on a first visit too, when the address is still empty.

### The link and its length

In `src/ui/address.ts`:

- `linkTo(layout)` gives `location.origin` + `location.pathname` + `#` + `encodeLink(layout)`. **Never `location.href` or `location.hash`:** after a refused write they are behind. A query (`?…`) isn't part of our links and is left out.
- `isTooLong(link)` is `link.length > 1900`. It counts the whole address, `https://` included. **1,900 gives no warning, 1,901 does.** A link holds only ASCII, so `length` is the number of characters.

In `App.svelte`, `link` is derived from the layout, and is `''` outside the editor. `App.test.ts` renders without a browser, so it needs a stub for `location`.

### Copying

`copyLink()` in `App.svelte`:

1. Empty the message, so that copying again is announced again.
2. `await navigator.clipboard.writeText(link)`, with nothing awaited before it: Safari accepts it only straight from the click.
3. Success: the message. **Any** exception, a missing `navigator.clipboard` included: cancel a drag and open the dialog with the link of that moment.

- **The message wins over "Q is selected…"** until the next edit or selection. The key stays selected and shows it. So `message` checks `done` first, and `pressSwap` must empty `done`, or "Choose the key that swaps with Q." never shows.
- The next edit removes "Link copied.", so it never speaks about a layout that wasn't copied.
- A held Enter copies once: add the button to the selector in `ignoreHeldEnter`.
- Not `window.prompt`: browsers may cut its text, and a cut link is a lost layout. Not `document.execCommand('copy')`: it is deprecated, and the dialog is needed all the same.

### The dialog (`src/ui/LinkDialog.svelte`, new, about 60 lines)

A `<dialog class="panel">` with `showModal()`, like `MacroDialog`. Inside: `h2`, text, a `<textarea class="field" readonly rows="4">` with the link, "Close".

- **On opening** the field has the focus and all of it is selected. A click into it selects everything again.
- **A press anywhere else in the dialog keeps focus and selection** (`preventDefault` on `mousedown` unless the target is the field). Without it, the second press of a double click on "Copy link" takes the focus away, and Ctrl+C copies nothing. Seen in the draft.
- **A `textarea`, not an `input`:** the handler for keys in `App.svelte` leaves Backspace and Ctrl+Z to inputs. In a read-only field, Backspace could then go back a page in WebKit.
- **Escape and Ctrl+Z:** `App.svelte` checks `!naming` for both. It must check for either dialog. Otherwise, with a key selected, the first Escape only deselects the key and the dialog stays open. Seen in the draft.
- Closing gives the focus back to "Copy link", by the browser itself. (Safari doesn't focus buttons on a click, so there it goes to nothing, as after the macro dialog.)

### Keyboard, screen readers, colours

- **Tab order:** "Copy link" comes before "Change class", as on the screen. After a change of screen the focus is on the `h2`, so it is one Shift+Tab away. Enter and Space press it. In the dialog: field, "Close"; Escape closes.
- **Name:** its text. **Description** (`aria-describedby`): the reminder, and the warning too while it shows. The ids come from `$props.id()`.
- **The warning is no live region,** like the note. It is heard on the button and in the message after copying.
- **Tokens:** no new token or pair. Reminder: `--color-text-muted` on `--color-page`, `--font-size-sm`. The rest: `.button`, `.panel`, `.field`.

### Where it doesn't show

On the class page, the refusal screen and for an unknown game. The last can only be looked at, so its link is the one in the address.

## 3. Files

| File | Change |
|---|---|
| `src/ui/address.ts` | `linkTo`, `isTooLong` |
| `src/ui/App.svelte` | Section 2. `.note` becomes a grid with a gap, for two paragraphs, and `align-content: start`: without it a shorter note is stretched into the kept room |
| `src/ui/LinkDialog.svelte` (new) | The dialog |
| `src/ui/ClassPage.svelte` | The text |
| `src/ui/address.test.ts`, `src/ui/App.test.ts` | Section 5 |
| `e2e/copy-link.spec.ts` (new) | Section 5 |
| `e2e/address.spec.ts` | One line, below |
| `e2e/menu.spec.ts` | "fits at … with everything open": at 320 × 640 the menu now ends below the window, so Chromium scrolls by 28 px for a click. Scroll the menu into view before `before` is measured. **The assertions stay as they are**, so the test still notices a page that scrolls by itself |
| `docs/plans/README.md` | Section 7 |

`docs/link-format.md:203` ("The page warns when the full address is over 1,900 characters") becomes true and stays as it is.

## 4. Acceptance criteria

1. In the editor, "Copy link" by click, Enter and Space puts the full address of the layout on the clipboard: `<origin><path>#<text>`. Opening it shows the same layout.
2. If the browser has refused to write the address, the copied link still holds the newest edit.
3. Afterwards the message is "Link copied.", also with a key selected, and the key stays selected. The next edit or selection replaces it. With "Swap" pressed after copying, the message is "Choose the key that swaps with Q."
4. A held Enter copies once.
5. The reminder is visible beside or directly below the button at every width, and is the button's description.
6. An address of exactly 1,900 characters has no warning, one of 1,901 has. The warning recommends a link shortener without naming or linking to one. It is part of the button's description while it shows.
7. Over the limit the button still copies the whole link, and the message is "Link copied. It is too long for a Discord message."
8. When an edit brings the warning or takes it away, "Copy link", the keyboard, the mouse row and the menu stay where they are, at 1280, 1024 and 320 px, also with the page scrolled to its end. The T-12a2 note and the warning can show together.
9. If the clipboard refuses or is missing, the dialog opens with the whole link focused and selected, by click, double click, Enter and Space. Ctrl+C or Cmd+C then copies it, also after a click on the dialog's text.
10. The dialog closes with one Escape, also with a key selected, and by "Close". After opening by keyboard, the focus is on "Copy link" again. In the dialog, Backspace and Ctrl+Z change neither page nor layout.
11. The class page, the refusal screen and a layout of an unknown game have no "Copy link", reminder or warning. The class page has the text of section 2.
12. At 1280 × 720 the notice is in view in the editor. At 320 px nothing scrolls sideways. axe finds nothing with the warning, nor with the dialog open.
13. Nothing is stored (N2), no request leaves the site (N4), and initial JavaScript stays within the budget (33.2 KB before, 33.9 KB in the draft).

## 5. Tests

**Unit**

- `address.test.ts`: `linkTo` with a stubbed `location` whose `hash`, `search` and `href` hold something else; `isTooLong` at 1,900 and 1,901.
- `App.test.ts`: a stub for `location`. The button and the reminder in the editor only (its table has the class page and game 2; the refusal test already lists all buttons). The warning for a layout over the limit.

**Property:** none new. `link.test.ts` covers that every layout survives the way there and back.

**Browser, `e2e/copy-link.spec.ts`.** The clipboard differs between the browsers, so most tests replace `navigator.clipboard` before the page loads (`addInitScript` and `Object.defineProperty`) with one that records, one that rejects with `NotAllowedError`, or `undefined`. That works the same everywhere.

| Test | Clipboard | Criteria |
|---|---|---|
| Copy after an edit, then paste into the search field with `ControlOrMeta+V`, and open the pasted address in a new tab: the same layout | **real** | 1 |
| Copy while writes are refused (as `refuseWrites` in `address.spec.ts`) | records | 2 |
| Selected key, Swap, held Enter | records | 3, 4 |
| 1,900 characters, one more assignment, copy, Undo; at 1280, 1024 and 320 px, places compared | records | 5 to 8, 12 |
| Dialog by click, double click, Enter and Space, with a key selected; then Ctrl+C and paste | rejects | 9, 10, 12 |
| No clipboard | `undefined` | 9 |

- **Permissions for the real one:** Playwright's Chromium denies writing until `context.grantPermissions(['clipboard-write'])`. Firefox knows no such permission and needs none. Playwright's WebKit only knows `clipboard-read`. So grant it in Chromium only, and never read with `readText()`: pasting by keyboard needs no permission.
- In the draft, headless Chromium and Firefox left the Mac's own clipboard alone.
- **Length:** build the layout in the test with `encodeLink` from `src/core`, with macros on layers 1 to 15, whose name lengths are varied until the address has exactly 1,900 characters. The test server's address is longer than the live one, so compute with `baseURL`. "+" doesn't change the length, an assignment does.
- `e2e/address.spec.ts:90`: after `goBack()`, also expect "Mouse buttons: 6" (review nit 3 of T-12a3).

In the draft each of these breaks made a test fail: no `mousedown` handler, only `!naming` for Escape, no kept room, no `align-content`.

## 6. Out of scope

A shortener or a link to one; the share menu of phones; a counter of characters; a warning before closing the tab (`beforeunload`); the phone view (T-14a); any change to how the address is written.

**For T-14a:** button and reminder are one element (`.share`), so it can show or hide them together. At 320 px they take 131 px above the menu.

## 7. Ledger, in this PR

1. T-12a3 is `merged` ([#84](https://github.com/ulkden/wow-keybinder/pull/84)). T-12b gets its PR. T-14a needs T-12b.
2. "Resume here": the page is live with its links; T-11d is next, in the owner's order. The sentences about waiting for T-12a3's merge go. The ids that are waited for stay.
3. Out: the last note ("For T-12b, from T-12a3").
4. New: "From T-12a3: an edit whose write the browser refused, followed by Reset within the same second, is missing after Back and a refresh (`src/ui/address.ts:40`). It takes some 100 edits in 10 seconds first." **Not fixed here:** it changes how the address is written, which is tier A.
5. New: "For T-14a, from T-12b: at 320 px, "Copy link" and its reminder push the menu and the keyboard down by 131 px."

## 8. What only a person can check

A `manual-test` issue. It doesn't hold up the merge.

1. Safari on a Mac, and if possible on an iPhone: "Copy link", then paste elsewhere. No dialog appears.
2. Chrome, Edge and Firefox on Windows: the same.
3. Paste the link into a Discord message: it is whole and can be clicked, and opens the layout.
4. A layout over 1,900 characters: the warning shows, and the whole link is copied.
5. VoiceOver and NVDA: the button is read with the reminder. "Link copied." is read after each press, the second time too.
6. Block the clipboard in the browser's settings for the site, if it has such a setting: the dialog opens, and Ctrl+C or Cmd+C copies the link.

A comment on [#85](https://github.com/ulkden/wow-keybinder/issues/85): with a screen reader, also listen after an edit and after Reset. The changed address itself shouldn't be read.

## 9. Unconfirmed

| What | How to settle it |
|---|---|
| Copying for real and pasting by keyboard in Playwright's WebKit on Linux | CI on the draft PR. If only the test's browser can't do it, leave WebKit out of the real-clipboard steps with a comment that says why. The tests with a replaced clipboard still run there, and step 1 of section 8 covers Safari |
| Focus and selection of the dialog's field in WebKit | CI |
| Not tried in the draft: the swap message after copying, a held Enter, copying while writes are refused, warning and note together, a copied link opened again | Their tests in section 5 |

"fits at … with everything open" takes 26 to 28 s of its 30 s in Firefox on this Mac, and two of the three timed out in a full run with three workers. The ledger already has a note about it. Run it with `--workers=1`.

## 10. Choices that the owner might have made differently

None of these needs an answer before the work starts.

| Question | Options | Choice | To undo |
|---|---|---|---|
| Where is "Copy link"? | beside the title; beside "Change class"; below the keyboard | Beside the title: no room lost on a large screen, and nothing moves | Some CSS |
| Where is the warning? | below the keyboard; beside the button, with room always kept | Below the keyboard, and the message repeats it after copying | One paragraph's place |
| If the browser refuses | dialog with the link; a field on the page; only a message | Dialog: nothing moves | One component |
| "Link copied." with a key selected | replaces "Q is selected…"; ends the selection; a line of its own | Replaces it until the next step; the key stays selected | One line |
| Unknown game | no button; button | No button: the page can't change that link | Small |
| Which address? | the one of the open page; always `www.bindon.click` | The one of the open page, so that a local build copies local links | One line |
| Texts | – | Section 2 | Text only |
