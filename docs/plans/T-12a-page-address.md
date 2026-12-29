# T-12a: layout in the page address

## 1. Goal, tier and split

The page opens the layout after the `#` in its address, and the address follows every edit. So a refresh keeps the work, a bookmark saves it, two tabs never affect each other, and Back returns to a layout that was reset.

**Tier A:** tab state, and the PR that makes the link format live. The format, `src/core/fixtures/`, `src/data/`, the tokens and the dependencies don't change. **No new ADR:** ADR 0004 (decisions 1, 2 and 6) already decides this.

**Three PRs,** because the whole comes to about 700 changed lines without documents:

| Row | What it brings | Needs | Lines, about |
|---|---|---|---|
| **T-12a1** Open a layout from the address | Reading only: first load, a changed address, Back and Forward, refused links | T-06e1 | 290: 90 of code, 200 of tests |
| **T-12a2** Say what the page doesn't know | A note below the keyboard for unknown parts | T-12a1 | 150: 55 of code, 95 of tests |
| **T-12a3** The address follows each edit | Writing. **Goes live** | T-12a2, [issue #37](https://github.com/ulkden/wow-keybinder/issues/37), the owner's merge | 260: 50 of code, 210 of tests |

T-12b and T-14a then need T-12a3.

**T-12a3 is the merge that can't be undone.** `docs/link-format.md` and the T-06d spec make the numbers final "when the page first makes links". T-12a1 and T-12a2 make none: a visitor can only open a link that somebody built by hand, and a revert takes everything back. So they can be merged as usual. T-12a3 is built, tested and reviewed as usual, then waits for the owner.

Checked against `main` at `62a9d5f` on 2026-12-28, with a draft of all three parts together, run in Chromium 161 and Firefox 162 and thrown away. The parts weren't run separately. **WebKit was not run.**

> **Never run WebKit on this Mac** (owner, 2026-12-28): no `--project=webkit`, no plain `npm run e2e` or `npx playwright test`, no script that launches it. Locally: `npx playwright test --project=chromium --project=firefox`. CI covers WebKit. Look at `uptime` before trusting a timeout, give every wait loop a time limit, and leave nothing running in the background.

## 2. How it works (all parts)

### Ways in

| Event | What happens |
|---|---|
| First load, refresh, a link opened in a new tab | The layout is read once, before the first paint. Nothing takes the focus |
| Empty text (no `#`, or `#` alone) | No layout: the class page. Checked before decoding, because `decodeLink('')` says `damaged` |
| A link without a class (`BBAFFOEBQ`) | The class page. Its assignments stay and show once a class is chosen |
| Address changed or pasted in the same tab, Back, Forward | `hashchange`. The page starts anew with that layout |
| The same address again | Nothing. The page compares the text with the one that it knows |
| Back to this page from another site | Loaded again: as a first load. From the browser's back/forward cache: the page is as it was left, and so is its address, so nothing is needed |
| "Change class" | An edit like any other. "Cancel" writes nothing |
| "Reset" | The only edit that adds a step to the history |
| "Start a new layout" on a refused link | `location.hash = ''`: a step in the history, and `hashchange` does the rest |

`replaceState` and `pushState` fire neither `hashchange` nor `popstate`, so the page never hears its own writing. Back between two entries fires both; one listener is enough.

**"Starts anew" is meant literally:** `main.ts` unmounts `App` and mounts another. A changed address then does what opening the link in a new tab does, and nothing of the old layout can stay behind, state that later tasks add included.

| What was going on | After a change from outside |
|---|---|
| Undo | Empty, as after a refresh. The old layout is one Back away |
| Selection, waiting swap | Gone |
| Drag | Gone. Letting go of the mouse presses and changes nothing |
| Dialog for a macro's name | Closed without a name. The page can be used at once |
| "Change class" in progress | Gone |
| Layer, open sections, search text | As at the start: base layer, closed, empty |

Not chosen: putting the new layout into the running `App`. Each of these states would need its own line, and a forgotten one puts an old selection on a new layout.

### When the address is written (T-12a3)

| Question | Answer | Why |
|---|---|---|
| When? | At once, after every edit and every undo that changed something | A refresh right after an edit must keep it. A drag writes once, at the drop. Moving the mouse writes nothing |
| Which call? | `history.replaceState(null, '', '#…')` | Back must not walk through every edit |
| "Reset"? | `history.pushState`, same arguments | It replaces the whole layout. The entry before already holds that layout, so Back returns to it, even after a refresh |
| First choice of a class, "Change class"? | `replaceState` | The assignments stay, so nothing is replaced |
| Undo of a reset? | `replaceState` | Both entries then hold the same layout, so the next Back changes nothing. Accepted |
| At load, or for a layout that is only looked at? | Never | N1: the visitor's link stays as it came |
| `history.state`? | Always `null` | N2: the address is the only save |
| Not the text that the page knows? | Don't write | A link was just opened, and its `hashchange` is on its way. It wins |
| The browser refuses? | Try again each second with the newest layout | See below |

**The browsers' limits:**

| Browser | Limit | Beyond it | Known from |
|---|---|---|---|
| Chromium 161 | 200 calls in 10 s | Does nothing, with a console warning. Google has planned to throw instead | Tried |
| Firefox 162 | 200 calls in 10 s | Does nothing, with a console error | Tried |
| WebKit | 100 calls in 10 s; older ones, 100 in 30 s | Throws `SecurityError` | Its source, and bug 257269 |

One edit is one call and held keys don't repeat edits, so nobody gets there by normal use. Still, an exception would break the edit half-way, and a lost write would lose work without a word. So: catch, compare the address with what was meant, and try again after a second. In the draft both browsers took the write after about 10 seconds. Playwright switches the limits off in both browsers, so the repo's browser tests can't show this; unit tests do.

Encoding takes about 8 ms for a macro on all 2,016 slots, so nothing needs to be delayed.

### Refused links

`decodeLink` gives `newer` or `damaged`. A third screen takes the place of the class page and the editor, with the same `h1` and footer:

- **`h2`:** This link can't be opened
- **`newer`:** It was made by a newer version of this page, or it is damaged. Reload the page to get the newest version. If that does not help, copy the link again.
- **`damaged`:** Part of it may be missing, or a character may have changed on the way. Copy the whole link again and open it.
- **Both:** The link stays in the address until you start a new layout.
- **Button:** Start a new layout

Nothing on this screen can edit, so nothing can write over the link. The button adds a step to the history, so Back returns to the link.

### Fragments that aren't layouts

There are none: no `href="#…"` and no skip link in `src/ui` or `index.html`. The whole fragment belongs to the layout, and a comment in `address.ts` says so. No percent-decoding: valid links have none of those characters. Browsers take out `:~:text=…` themselves.

### Focus, screen readers, keyboard, colours

- **After a change from outside** the focus moves to the `h2`, as on every change of screen since T-08. It reads "Mage", "Choose your class" or "This link can't be opened". No live region repeats it. The ring follows `:focus-visible`, as now.
- **After an edit** nothing changes: focus and message are the present ones. Writing is never announced.
- **Refusal screen:** one Tab stop, the button, by Enter, Space or click. Its name is its text.
- **Note (T-12a2):** a paragraph below the keyboard, no live region, no Tab stop. In reading order it comes after the keyboard and before the footer.
- **Tokens:** no new token or pair. Text on the page (`--color-text` on `--color-page`), `.button`, `.panel`. No raw colours.

## 3. T-12a1: open a layout from the address

| File | Change |
|---|---|
| `src/ui/address.ts` (new) | `readAddress()` and the type `Refusal`. Keeps the last known text |
| `src/main.ts` | Mounts from the address, and anew on `hashchange` |
| `src/ui/RefusedLink.svelte` (new) | The texts and the button, prop `reason` |
| `src/ui/App.svelte` | Prop `refused`; the third screen; `export function focusHeading`; `firstPressed` moves to a `<script module>` |
| `docs/link-format.md` | Two corrections, below |
| Tests | `src/ui/address.test.ts` and `e2e/address.spec.ts` (new), `App.test.ts`, `Keyboard.test.ts` |

- `readAddress(): LinkResult | undefined`. `undefined` means that the address is the one already known. An empty text gives `{ ok: true, layout: EMPTY_LAYOUT }`.
- `main.ts`: `unmount(before)`, `mount(App, …)`, then `focusHeading()`, which already calls `flushSync()`. Not at the first load.
- `App` keeps `start`, read once. With `refused` there is no `start`.
- **`firstPressed` must outlive the page:** `ignoreStrayClick` stops the second click of a double click by it. In the draft, a double click on "Start a new layout" chose Paladin in both browsers until the variable moved to `<script module>`.
- After a change from outside the names are loaded again from memory. In Firefox the keys show "…" for one frame. Accepted.
- **Until T-12a3** an edit doesn't reach the address, so a refresh goes back to the link. The class page keeps "layouts can't be saved yet".
- `docs/link-format.md`: "These are the bindings of World of Warcraft: Forever" becomes "These are the bindings that the game's Key Bindings window shows". "What can be added later" gets functions, in the row of keys and kinds.

### Acceptance criteria

1. `./#BBIFRJwyIgB8W0COqDIAjUJ1cnN0CKeMR8A9uayf8MQEBUzkla6MA` opens as Mage, with exactly these keys: "Page Up, Action Button 1"; "Q, Fireball (Rank 4)"; "W, Fireball (Rank 12)"; "E, Action Bar 2 Button 12"; "R, Skull"; "T, macro Burst"; "Y, macro <b>"; "U, unknown assignment"; "I, unknown assignment"; "O, Eureka!". Nothing has the focus, the address is unchanged, and there is no `<b>` element.
2. `BBIFFPKCm0vDoysrcQNjK6OjK5OZCA` shows "Q, macro Sixteen letters!".
3. `./` and `./#` show the class page. `BBAFFOEBQ` does too, and after "Mage" Q has an assignment.
4. With the page open, another link in the address shows its layout, the focus is on the `h2`, and "Undo" is `aria-disabled`. Back and Forward do the same.
5. Criterion 4 also holds with a key selected, a swap waiting, "Change class" open, a drag in progress and the macro dialog open. Afterwards nothing is pressed or selected, no dialog or drag label is left, letting go of the mouse changes nothing, and a key can be selected.
6. `BBAFB` and `BBAFAA` show the text for `damaged`, `CBAFA` the one for `newer`. Reloading keeps the address.
7. "Start a new layout" works by click, Enter and Space: class page, focus on the `h2`, one more step in the history. Back shows the refusal again with the same address. A double click, with the second click after the class page has appeared, chooses no class.
8. `BB_BIAAA_____-A` and `BCIFFOEBQ` show "Unknown class". For the first, "Change class" then "Cancel" keeps it. For the second, there is no menu, and Delete and Backspace on Q change nothing.
9. In the link of criterion 1, the unknown assignments on U and I can be swapped, cleared and replaced like any other.
10. "Undo" while `aria-disabled` changes nothing, by click and by Ctrl+Z or Cmd+Z.
11. `BBIoA` shows 20 mouse buttons. + does nothing, and − gives 19.
12. Nothing is stored (N2), no request leaves the site (N4), there is no console error, and axe finds nothing on the refusal screen or on an opened layout.
13. The two sentences in `docs/link-format.md` are corrected. No other rule or number in it changes.

### Tests

- **Unit, `address.test.ts`:** Vitest runs without a DOM, so stub `location` with `vi.stubGlobal`, and import the module anew for each test (`vi.resetModules`). Empty text, a valid link, both refusals, the same text twice.
- **Unit, `App.test.ts`:** both refusals: heading, text and footer, no menu and no "Undo". **`Keyboard.test.ts`:** the case with 40 buttons gets `onstep`, and checks the status "Mouse buttons: 20" and `aria-disabled` on +.
- **Property:** none new. The codec's properties already cover any text.
- **Browser, `e2e/address.spec.ts`:** criteria 1 to 12. From `./`, `goto('./#…')` only changes the fragment. For a real load, go to `about:blank` first. A test that opens a link must move the mouse twice before the line below the keyboard follows it.
- After `hashchange`, wait with `expect(locator)`, never with an immediate read. WebKit may load the data files again (see the comment in `App.svelte`).

## 4. T-12a2: say what the page doesn't know

| File | Change |
|---|---|
| `src/core/unknown-note.ts` (new) | `unknownNote(layout, menu, names): string \| undefined`, pure |
| `src/core/describe.ts` | `isUnknown(bindable, names)`: the same rule that gives "unknown assignment" |
| `src/ui/App.svelte` | `<p class="panel">` in a grid item of its own below the keyboard, in the editor and for another game. The item keeps its room |
| `src/app.css` | `overflow-y: scroll` on `html` |
| Tests | `src/core/unknown-note.test.ts` (new), `e2e/address.spec.ts` |

The sentences, in this order, each only if it applies:

| When | Text |
|---|---|
| Another game | This page doesn't know the game of this layout, so it can only be looked at. |
| Unknown class, known game | This page doesn't know the class of this layout. |
| "?" on a key or mouse button that the page shows, on any layer | A "?" on a key is an assignment that this page doesn't know. |
| Keys that the page doesn't have | 1 assignment is on a key that this page doesn't have. / 2 assignments are on keys that this page doesn't have. |
| More than 20 mouse buttons | The layout has 40 mouse buttons, and this page shows 20. |
| Any of these, at the end | All of it stays in the link. A reload may bring a newer version of this page that knows it. If not, the link may be old or damaged. |

- **No number for "?":** `unknownParts().kinds` also counts hidden mouse buttons and doesn't know about missing ids. So the note looks at visible keys itself (`isVisible`), and hidden ones are T-11d's.
- While the names load, an id isn't unknown yet. The sentence about "?" appears with the names.
- The note follows the layout: when the last unknown part is cleared, it goes.
- **It is below the keyboard, because it comes and goes with an edit.** Above it, the keyboard moved down by about 100 px under the mouse: further clicks on + hit C and replaced what was on it. Nothing that can be pressed is below the note. It isn't in the box of the keyboard either, because the menu is as high as that box and its list would move. The cost: on a small window the note may need scrolling.
- **Its room stays.** Once the note has been shown, the page keeps the most room that it has taken, also when its text gets shorter or it goes. Otherwise a page that is scrolled to its end gets shorter, and everything moves down under the mouse. The room is empty: no text, nothing for screen readers. It goes when the page starts anew, which another layout does too. A layout that never had a note has no such element. The cost: an empty space below the keyboard once the last unknown part is gone.
- **The scrollbar always has its room** (`overflow-y: scroll`). The note can make the page taller than the window. Where scrollbars take up space, the page then got 15 px narrower, and at some widths the bar above the keyboard wrapped: the keyboard moved down by 44 px, and a further click on + could replace what was on the space bar. The cost: where scrollbars take up space, every screen has about 15 px less, with an empty track if it doesn't scroll, and an open dialog doesn't dim them.
- **Not `scrollbar-gutter: stable`,** which leaves the strip empty: Playwright's Chromium hides its scrollbars but still keeps that room, and the root's `clientWidth` doesn't subtract it. Nine browser tests then fail, and six more would no longer see a page that is up to 15 px too wide.
- The class page and the refusal screen don't show it.
- "Old" is there because an id can leave our data after a correction.

### Acceptance criteria

1. The texts are those of the table, for `BB_BIAAA_____-A` (class, "?"), `BCIFFOEBQ` (game, "?"), `BBIFF_gA` (1 key), `BBIoA` (mouse buttons), `BBIFFP0AP8` ("?") and `B___NThAUOf-W6oAgT_RVBldMr8Ro` (game, "?", 2 keys, 63 buttons).
2. `BBIFFOEBQ` and an empty layout have no note, not even while the names load.
3. `BBIFF8hToR-A`, an unknown id on the hidden button M9, has no note. After four presses of +, it has the one about "?".
4. Clearing the only "?" removes the note, and Undo brings it back.
5. The note isn't a live region and has no Tab stop. The page doesn't scroll sideways at 320 px because of it, and axe finds nothing.
6. Neither the keyboard nor the menu's list moves up or down because the note comes, gets shorter or goes, also at the end of the page. Five clicks on + at one point add five buttons and change no key. The same holds where scrollbars take up space: the page doesn't get narrower when the note brings one.

### Tests

- **Unit:** each row of the table, singular and plural, all together, names not loaded, hidden button, other layer.
- **Property:** none. The sentences are independent conditions, and the unit cases cover each. The layout generator is local to a block of `link.test.ts`, and nearly all of its layouts have an unknown part.
- **Browser:** criteria 3 to 6, and one link of criterion 1. The clicks of criterion 6 go to a fixed point, because `locator.click()` follows a button that moves. At the end of the page they are tested at 320 px, where the mouse row doesn't change its number of lines. Scrollbars that take up space are tested in Chromium only, started without `--hide-scrollbars`.

## 5. T-12a3: the address follows each edit

| File | Change |
|---|---|
| `src/ui/address.ts` | `writeAddress(layout, push = false)` |
| `src/main.ts` | Passes it to `App` as `onchange` |
| `src/ui/App.svelte` | `change(next, isNew)`, through which `edit` and `undoEdit` both go. `resetAll` passes `isNew` |
| `src/ui/ClassPage.svelte` | The sentence |
| `docs/link-format.md` | "The numbers become final when the page first makes links; until then this list can still be corrected." becomes "The numbers are final, because links hold them." |
| Tests | `address.test.ts`, `address.spec.ts`; two existing browser tests, below |

`writeAddress`, in this order:

1. Clear a waiting retry. Encode the layout.
2. Stop if `location.hash` isn't the known text, or if the new text is the known one.
3. Call `pushState` or `replaceState` inside `try`, with an empty `catch`.
4. If `location.hash` is now the new text, it is the known one. Otherwise try again in a second.

A push that isn't written yet stays a push when a later edit takes over the write. It ends when it is written, when the layout is back at the known text, or when the page reads a new address.

- `encodeLink` stays outside `try`: its `RangeError` is a fault in our code and must be seen.
- `readAddress` also clears a waiting retry, or an old layout would replace the link that was just opened.
- `App` calls `onchange` only if the history object changed. No edit can come from an `App` that is gone: every edit happens inside an event handler, and the dialog's late `close` event only clears `naming`.
- **Class page:** "This page is being built, and layouts can't be saved yet." becomes "This page is being built. Your layout is in the address of this page: bookmark or copy it to keep your work."

**Two existing browser tests rely on a reload losing the work.** Adapt them without loosening them:

| Test | Change |
|---|---|
| `e2e/layers.spec.ts`, "the layer stays when the class changes, and a reload starts on the base layer" | After the reload, expect the heading "Druid" instead of clicking "Mage" |
| `e2e/edit.spec.ts`, "Shift+Backspace does not go forward a page" | After the reload, no click on "Mage". Put Fireball on E, and expect Q, W and E |

In the draft these were the only two that failed.

### Acceptance criteria

1. After each of these the address is the encoded layout, and a refresh shows the same layout: choosing a class, assigning by click, by keyboard and by drag, a macro, swapping, clearing, + and −, Undo, Reset.
2. None of them but Reset changes `history.length`. `history.state` stays `null`.
3. A drag writes nothing until the drop, and then once. Selecting, searching, changing the layer, "Cancel", and edits that change nothing write nothing.
4. After Reset, Back shows the layout as it was before, also after a refresh in between, and Forward shows the empty one.
5. Two tabs opened from one address don't affect each other.
6. Opening the links of T-12a1 and T-12a2, known or not, leaves the address as it is.
7. In the link of T-12a1's criterion 1, swapping I with A and back gives the first address again. Any other edit keeps the unknown parts.
8. `BBIoA`: + leaves the address as it is.
9. If a link is opened and an edit follows before the page has heard of it, the link wins and stays in the address.
10. A refused link is never overwritten.
11. If the browser refuses a write, by exception or in silence, the edit still works on the page, and the newest layout is written later. A link opened meanwhile isn't overwritten.
12. Nothing is stored (N2). Initial JavaScript stays within the budget (32.8 KB in the draft, 30.8 before).
13. Issue #37 is done, and what it found is corrected in its own PR ([#87](https://github.com/ulkden/wow-keybinder/pull/87)). The owner merges.

### Tests

- **Unit, `address.test.ts`:** a small stand-in for `location` and `history`, and Vitest's fake timers. Replace, push, same text, unknown text in the address, refusal by exception and in silence, the newest layout wins, reading clears the retry, no timer is left.
- **Property:** none new. `link.test.ts` already covers that any layout survives the way there and back, and that each accepted text encodes to itself. So writing what was read is no change.
- **Browser:** criteria 1 to 10. For 3, wrap `history.replaceState` and `pushState` in the page and count. For 9, set `location.hash` and click + in one `evaluate`. In the draft this test failed as it should without step 2.
- Playwright switches off the back/forward cache, so section 8 covers it.

## 6. Ledger and notes

Line numbers are those of `docs/plans/README.md` at `62a9d5f`. Each PR takes out the notes that it settles.

| Note | Position |
|---|---|
| 112, kind `unknown` and unknown ids by link | T-12a1, criteria 1 and 9 |
| 113, message from `unknownParts` | T-12a2 |
| 114, `kinds` counts hidden buttons | T-12a2: no number, and only visible keys |
| 117, empty text; no writing after a refusal | T-12a1, criteria 3 and 6; T-12a3, criterion 10 |
| 143, function numbers become final | T-12a3, criterion 13 and the sentence |
| 144, 145, `docs/link-format.md` | T-12a1, criterion 13 |
| 177, `start`, class 63, game 2 | T-12a1, criteria 4 and 8; the message T-12a2 |
| 183, names by link, macro of 16 characters | T-12a1, criteria 1 and 2 |
| 184, two mouse moves; the layer isn't in the link | T-12a1, a rule for its tests; T-12a3, the adapted layers test |
| 187, `BBIoA` | T-12a1, criterion 11; the address T-12a3, criterion 8 |
| 191, 40 buttons in `Keyboard.test.ts` | T-12a1 |
| 205, sentence on the class page | T-12a3 |
| 212, "Undo" while `aria-disabled`; keys in game 2 | T-12a1, criteria 8 and 10 |
| 215, `pointerAt` in WebKit | **Deferred to T-14b.** T-12a doesn't touch that check, and only CI can show it: a draft PR without the comparison, closed afterwards |
| 222, address changes while the macro dialog is open | T-12a1, criterion 5 |

**T-12a1's PR also:**

1. T-06e1 is `merged` ([#80](https://github.com/ulkden/wow-keybinder/pull/80)). The row T-12a becomes the three of section 1. T-12b and T-14a need T-12a3. "Resume here" names T-12a2, and says that T-12a3 waits for issue #37 and the owner.
2. `tools/curation/consumables.ts`, line 19: "has most of World" becomes "has part of World".
3. New: items 271899 to 271901 have no name in `ItemSparse`, and have the use spells of the Warsong Gulch bandages. Look there first if issue #81 turns up another id.
4. New row, tier C: "Ctrl-C leaves the session running" in `scripts/orchestrate-test.sh` is flaky. It failed on `main` a second time after PR #80 (exit code 1, two sessions), and passed when run again. It must not be loosened.

**New note, in T-12a3's PR, for T-12b:** "Copy link" must encode the layout, not read `location.href`, because the address can be some seconds behind when the browser refuses a write.

**If T-12a3 has to wait,** T-12b waits too, because copying makes a link. The next task in the owner's order is then T-11d. It also changes `App.svelte`, so T-12a3's branch would need an update before its merge.

## 7. Out of scope

"Copy link", the reminder and the length warning (T-12b); hidden assignments (T-11d); the phone view (T-14a); other page titles for other layouts; redo; the layer, open sections or search text in the link; a "Reload" button; keeping undo over a refresh; anything in the link format.

## 8. What only a person can check

One `manual-test` issue with T-12a3. It doesn't hold up the merge; issue #37 does. In Safari above all, and if possible in Firefox and Chrome:

1. Make some edits and refresh: the layout is there.
2. Paste another link over the address in the same tab and press Enter: the other layout appears. Back brings the first one.
3. Reset, then Back: the old layout is there.
4. Go to another site, then Back: the layout is there, and the next edit reaches the address. This is the back/forward cache, which was only tried in Chromium.
5. After some twenty edits, look at the browser's list of visited pages: is it flooded with entries of this page? Unconfirmed.
6. With VoiceOver or NVDA: after Back, the class is read as a heading, once.
7. Open a bookmark that was made between two edits: it holds the layout as it was then.

## 9. Unconfirmed

| What | How to settle it |
|---|---|
| Everything in WebKit: focus after Back, the closing of the open dialog, `hashchange` after `pushState` | CI's `e2e` job on each PR |
| How long WebKit shows "…" after a change from outside | CI: the tests wait for the names. Look at the trace if one is slow |
| Back/forward cache in Firefox and Safari. By the HTML standard, `hashchange` also comes when the restored entry has another fragment | Steps 2 and 4 of section 8. If it fails, listen to `pageshow` too: `readAddress` does nothing when the address is the known one |
| WebKit's limit in the Safari versions in use | Doesn't matter: exception and silence are both handled |

## 10. Questions for the owner

**1. Should more than issue #37 be done before T-12a3?** From then on links hold ids and numbers.

- **a) Only #37 (recommended).** The function numbers are ours and can't be corrected later. A wrong spell or item id still can: the data gets the right one, and an old link shows "unknown assignment" on that key and keeps it.
- b) Also the open manual tests on ids (#20 to #39, #81). Fewer keys with "?" later, but saving waits until all are done.

**2. The merge of T-12a3 itself.** It makes the link format and all its numbers final. Nothing to choose, but it needs the owner's yes at the time.

## 11. Choices that the owner might have made differently

| Question | Options | Choice | To undo |
|---|---|---|---|
| Does T-12a1 count as going live? | reading; making links | Making links, as `docs/link-format.md` says | Hold T-12a1's merge |
| What adds a step to the history? | every edit; class and reset; reset; nothing | Only Reset: the others replace no layout | One argument |
| Undo after a refresh or Back | starts fresh; kept | Starts fresh: keeping it would need storage (N2) | – |
| Layer, sections and search after Back | reset; kept | Reset, like a newly opened link | Moderate: state outside `App` |
| Refused link | own screen; message above the class page | Own screen, so that nothing can overwrite the link by accident | One component |
| "Reload" button there | yes; no | No: the text says it, and every browser has one | Small |
| Unknown parts | one note; a mark for each; a dialog | One note, there while it applies | One paragraph |
| Place of the note | above the keyboard; above it with room always kept; below it | Below it, and its room stays once shown, so that nothing moves under the mouse. The scrollbar always has its room too (about 15 px), on every screen | One paragraph's place and one line of CSS, but the misclick comes back |
| Texts of the note, the refusal and the class page | – | Sections 2, 4 and 5 | Text only |
| Page title | the same; with the class | The same | Small |
