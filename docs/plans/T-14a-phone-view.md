# T-14a: Phone view

## 1. Goal, tier and split

On a phone, a layout from a link can be read and its layers switched. The menu and every editing control are gone, and a note says why ([the brief](../brief.md), "Scope"). Everywhere else, and above all in a zoomed desktop window, the page stays as it is.

**Tier B:** UI only. Link format, address, data, tokens and dependencies don't change. **No ADR:** nothing here is in a link, and a revert undoes all of it.

Two PRs, in this order. Each can ship alone.

| PR | What | Changed lines, estimated |
|---|---|---|
| **T-14a1**, first | The page knows a phone; editing is gone; the note; the start without a link | 250: 75 in `src/`, 175 of tests |
| **T-14a2** | Reading by touch: the line with a key's full name stays in view and keeps its key | 165: 45 in `src/`, 120 of tests |

After T-14a1 alone, a tap already shows a key's full name in the line below the mouse row, but the reader has to scroll there.

> **Never run WebKit on this Mac:** no `--project=webkit`, no plain `npm run e2e` or `npx playwright test`. Locally: `npx playwright test --project=chromium --project=firefox`. CI covers WebKit.

## 2. What is a phone

**A browser whose `userAgent` contains `Mobi`, on a screen whose shorter side is under 600 CSS px. Read once, when the page loads.** The width of the window plays no part.

- `Mobi` is the sign that browsers give for this, and [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Browser_detection_using_the_user_agent) names it: a device too large to be marked with it should get the desktop site. Chromium [keeps it](https://www.chromium.org/updates/ua-reduction) in its reduced `userAgent`. The page already reads the `userAgent` for the system (`systemOf`).
- 600 is Android's own line between phones and larger devices, [folded or not](https://android-developers.googleblog.com/2023/06/detecting-if-device-is-foldable-tablet.html).

### Why not something else

| Sign | Why not |
|---|---|
| Width of the window | 1280 px at 200% zoom counts as 640 px. Zooming would take editing away (WCAG 1.4.4, 1.4.10, N5) |
| Primary pointer is coarse, and the screen is small | A Windows tablet has a coarse pointer too. If its browser counts the screen in zoomed pixels, zooming takes editing away again. A mouse on a phone could flip the page. "Desktop site" wouldn't help |
| `hover`, `any-pointer` | Styluses and mice change them on phones |
| `userAgent` alone | An open foldable and an iPad's mobile site can say `Mobi` and have room to edit |

MDN also advises against reading the `userAgent` where a feature can be tested. Here no feature answers the question, and both mistakes are mild. A phone that isn't recognised gets today's page, which works at 320 px. Only a browser that calls itself mobile can lose editing.

### Each case

| Case | Result |
|---|---|
| Phone, upright or on its side | Phone view. Turning it doesn't change the shorter side |
| Phone with a mouse or keyboard | Phone view. Everything in it works with both |
| Phone that shows on a large external screen | Editor, if the browser reports that screen at page load (unconfirmed) |
| Foldable: closed / open | Phone view / editor, as it was when the page loaded |
| Tablet, also in split view | Editor: its screen is large, or it doesn't say `Mobi` |
| Touch laptop, Windows tablet | Editor |
| Desktop window, narrow or zoomed to any degree | Editor, as now |
| "Desktop site" on a phone | Editor. The browser's own way out for someone who wants to edit there all the same (unconfirmed on real phones) |

### Why it doesn't change while the page is open

Only folding, unfolding or another screen could change it. A change would have to end a selection, a drag and an open dialog with half a macro name in it, and move the focus. Read once, it can do none of that. Someone who unfolds a phone reloads the page: the address holds the layout. Someone who folds one keeps the editor, as on any narrow window. A link opened in the same tab keeps the answer too.

## 3. What shows

`canEdit` is new: `inEditor && !phone`. The page already has a read-only state, for a layout of an unknown game: no menu, no "Edit" group, a `Keyboard` without `onpress`, `ongrab`, `onclear` and `onstep`. The phone view uses the same paths. What is hidden **isn't rendered**, so neither Tab nor a screen reader can find it. Nothing is hidden by CSS.

| Part | On a phone | Why |
|---|---|---|
| Class as heading, footer notice | Shown | N7 |
| Windows/Mac switch | Shown | It changes names and marks, not the layout |
| Modifier buttons | Shown | The brief. "Command" follows its present rules |
| "Mouse buttons: 5", "2 assignments hidden" | Shown | − and + go by themselves without `onstep` |
| Keyboard, mouse row, line | Shown | Keys stay focusable buttons, without `aria-pressed` |
| "Copy link" | Shown | It edits nothing, and passing a layout on is a use of a phone |
| Its reminder | Hidden | It speaks of later edits and lost work |
| Warning about the length, notes on unknown parts, "could not be loaded" with "Try again" | Shown | They are about reading and sharing |
| Menu, search, "Change class", Undo, Clear key, Swap, Reset, − and +, `Drag`, macro dialog | Gone | Editing |
| The message "Choose a key, then what goes on it…" | Gone | Editing |
| Ctrl+Z, Escape, Delete and Backspace on a key | Do nothing | Backspace still doesn't go back a page |

### The note

A plain paragraph between the heading's row and the modifier buttons, `--font-size-sm`, `--color-text` on `--color-page`:

> View only: this screen is too small for editing. To change the layout, open its link on a computer or a tablet.

If nothing at all is on any layer, hidden or unknown keys included, it starts with "This layout is empty. ".

Not for a layout of an unknown game: the note that is there already says that it can only be looked at, and a computer wouldn't help.

### "Copy link"

Only the button, under the title. Beside it, in the place of the reminder, is the live region for "Link copied." (`role="status"`, always there, showing `done`). The one in `.bar` goes with its message. `aria-describedby` names only the length warning, or is missing without one. The long message, "…too long for a Discord message.", may move what is below it. "Link copied." may not.

If the browser refuses, `LinkDialog` opens as now, but Ctrl+C is no help on a phone. Its hint there:

> The browser did not let the page copy it. Hold your finger on the link, then choose Copy.

### Without a layout: the class page

Choosing a class is the first edit, and the keyboard after it would be empty and fixed. So **a phone doesn't start a layout.** In place of the class list:

- Heading (`h2`): "Open a shared layout"
- "Plan your World of Warcraft: Forever keybinds and share them as a link."
- "Layouts are made on a larger screen, such as a computer or a tablet. On a phone, open a link that someone shared to read the layout."

A link can hold assignments and no class. On a phone nobody could choose the class that leads to them, so such a layout shows its keyboard, under "Unknown class". `reset(layout) !== layout` tells that there is something to show.

A link that can't be opened says what it says now, without "Start a new layout" and the sentence before it ("The link stays in the address until…").

### Reading the keyboard

- **The keys keep their size:** 40 px, 44 px from one to the next. Fitted into 320 px, the 22.5 units would be 14 px each, and nobody could read them.
- **Only the keyboard and the mouse row scroll sideways, each in its own box, as now.** WCAG 1.4.10 exempts what needs two dimensions, such as a diagram. The page itself doesn't scroll sideways. It starts at the left, where most binds are. At 320 to 430 px some key is always cut off at the right edge, which shows that there is more.
- **On its side,** a phone shows all six rows, and most of their width.
- **Zoom stays free:** the viewport tag doesn't change, and nothing uses `user-scalable` or `maximum-scale`.
- **Names too long for a key:** a tap shows the full name in the line below (T-14a2).

### N1 and N2

Without an edit, `onchange` is never called, so nothing writes the address. It stays as it came, character by character, unknown parts included. "Copy link" copies `linkTo(layout)`, as now. Nothing is stored, and the phone view isn't part of a link.

## 4. T-14a1: the phone view

### Files

| File | Change |
|---|---|
| `src/ui/phone.ts` (new) | `isPhone(userAgent: string, shorterSide: number): boolean`. Pure, with the reasons from section 2 in a short comment |
| `src/main.ts` | Calls it once, with `navigator.userAgent` and `Math.min(screen.width, screen.height)`. Passes `phone` to `App` on each mount |
| `src/ui/App.svelte` | The prop `phone = false`, `canEdit`, and what section 3 says |
| `src/ui/RefusedLink.svelte` | `phone`: without the button and the sentence before it |
| `src/ui/LinkDialog.svelte` | `phone`: the other hint |
| `src/ui/phone.test.ts`, `e2e/phone.spec.ts` (new); `src/ui/App.test.ts` | Tests |
| `docs/plans/README.md` | Section 7 |

Notes on `App.svelte`:

- `choosing` also needs `!(phone && reset(layout) !== layout)`. `choosing && phone` shows the text of section 3 in place of `ClassPage`. It is short enough to stay in `App`.
- `inEditor` keeps its meaning, a known game's layout on the page, and still loads the data: the keys need the names.
- `canEdit` replaces `inEditor` or `gameKnown` for "Change class", the message, `.menu` on the grid, `Bindables`, the "Edit" group, the five callbacks of `Keyboard`, `Drag`, and Escape and undo in `keyPressed`. "Copy link" keeps `inEditor`.

### Acceptance criteria

"On a phone" means the set-up of the browser tests below.

1. `isPhone` is true only with `Mobi` in the `userAgent` and a shorter side under 600. The rows under "Tests" hold.
2. With a desktop `userAgent`, at a window and screen of 320 × 640 too, the menu, the "Edit" group, "Change class", − and +, and the reminder are there. No existing browser test changes.
3. On a phone, with a link of a known class, the document holds no search box, no region "Abilities, items and functions", no group "Edit", and no button Undo, Clear key, Swap, Reset, "Change class", "Add a mouse button" or "Remove a mouse button". This counts hidden elements too.
4. Tab from the top of the page reaches, in this order and nothing else: "Copy link", "Windows", "Mac", the modifier buttons that show, one key of the keyboard, one of the mouse row. (Chromium and Firefox; WebKit on macOS doesn't tab to buttons.)
5. Each modifier button changes the keys' names and what they show as on a desktop, also with two on. The Windows/Mac switch changes marks and names.
6. The note stands above the modifier buttons, word for word as in section 3. An empty layout of a class adds "This layout is empty." A layout of an unknown game has only its own note.
7. Viewing changes nothing. After taps on keys, modifiers and the switch, and after Enter, Space, Delete, Backspace, Escape and Ctrl+Z on a key, `location.hash` and `history.length` are as they were, and nothing is stored. This holds for a link with unknown parts.
8. "Copy link" copies the full address, and a live region beside it says "Link copied." without moving the keyboard. If the browser refuses, the dialog opens with the phone's hint and the whole link selected. Closing it gives the focus back to "Copy link".
9. Without a layout in the address, the page shows the heading and the two texts of section 3, no class and no button. The address stays empty. The notice in the footer is there.
10. A link with assignments and no class shows them on a phone. On a desktop it still opens the class page.
11. A link that can't be opened says why, and has no button.
12. Another link opened in the same tab shows its layout, in the phone view, with the focus on the heading.
13. A change of the window's or the emulated screen's size while the page is open hides and adds nothing, and a typed macro name in an open dialog stays.
14. At 320 × 568, 390 × 664 and 750 × 342 the page doesn't scroll sideways and axe finds nothing. At the first two, the keyboard starts at most 400 px from the top. (Today's read-only page: 259 px. Button and note add about 130.) If it comes out higher, report it rather than shorten the note.
15. Initial JavaScript stays under 60 KB. It is 35.3 KB now; expect less than 1 KB more.

### Tests

**Unit, `phone.test.ts`,** a table of `userAgent`, shorter side and result:

| Browser | Shorter side | Phone |
|---|---|---|
| Safari on an iPhone; Firefox on an iPhone (`FxiOS`) | 320, 430 | yes |
| Chrome on Android with `Mobile Safari`; Firefox on Android with `Mobile;` | 412, 599 | yes |
| The same Chrome, on an open foldable | 600, 700 | no |
| Chrome on an Android tablet, without `Mobile` | 590, 800 | no |
| iPad as `iPad; … Mobile/15E148`; iPad as `Macintosh` | 744 | no |
| Windows, Mac, Linux | 320, as in a zoomed window | no |
| Empty text | 390 | no |

**Unit, `App.test.ts`,** rendered with `phone: true`: a known class, an empty one, an unknown game, no class and nothing, no class with an assignment, and a refused link. Check the heading, the buttons that exist, and the note. The present rows stay as they are. They cover `phone: false`.

**Browser, `e2e/phone.spec.ts`:** `test.use` with the `userAgent` of `devices['iPhone 13']`, `viewport`, `screen` and `hasTouch: true`. Not the whole device: `isMobile` doesn't work in Firefox, and `defaultBrowserType` can't be set in a `describe`. Tap with `tap()`. Criteria 2 to 14. Use `e2e/checks.ts` for storage, requests and errors. Import the links from the existing specs' constants or build them with `encodeLink`.

**Property:** none. The one new function has two conditions, and its table covers both sides of each.

### Out of scope

- The line that stays in view (T-14a2).
- Any change to the narrow desktop page.
- A way to edit on a phone (section 6).

## 5. T-14a2: reading by touch

Measured on `main` with a view-only layout: at 320 × 568 and 390 × 664, the line starts 681 px from the top, before the note of T-14a1 adds its height. So a tap on a key shows its name out of view. And a tap on "Shift" empties the line, because the focus has left the key, although "and what does Shift do here?" is the next question.

### Design

- **The line stays at the lower edge of the window** as long as the keyboard or the mouse row is in view: `position: sticky; bottom: 0`. `Keyboard.svelte` gets a wrapper around its three parts, which limits it: it can't cover the modifier buttons above or the footer below. It looks like a panel: `--color-panel`, `--color-text`, a top border in `--color-border`, padding `--space-2` and `--space-3`, and `z-index: 2`, above a focused key. All of these pairs are tested tokens.
- **It keeps its key** when the focus goes to a modifier button or the switch: "Q, Fireball (Rank 4)" becomes "Shift+Q, macro Burst".
- **Before the first tap** it says "Tap a key to read it in full."
- **A key with nothing on it** gives its name and "empty": "Shift+R, empty". An empty line would look as if the tap had failed. The key's own name for screen readers doesn't change.
- **A swipe isn't a tap.** `pointerMoved` ignores `pointerType === 'touch'`, or each sideways scroll would change the line. This also applies on touch laptops, where a tap still gives the focus.
- **It doesn't keep the most room it has taken** (`lineRoom`), as it does on a desktop: three lines kept from upright would cover the keyboard on its side. It grows upwards while it sticks, so no key moves.
- **With a keyboard attached,** a focused key must not be under it (WCAG 2.4.11). On a phone the wrapper sets `--covered: 9rem`, and `Key.svelte` uses `scroll-margin-block-end: var(--covered, var(--space-6))`, so the desktop keeps its value. 9rem is room for four lines at 320 px. The browser scrolls before the new text is in the line, so its present height wouldn't do.
- Not a live region: a screen reader hears the key's name already. No animation, so nothing to reduce.

### Files

`src/ui/Keyboard.svelte` (the prop `phone = false`), `src/ui/Key.svelte` (one line), `src/ui/App.svelte` (passes it), `src/ui/Keyboard.test.ts`, `e2e/phone.spec.ts`, the ledger.

### Acceptance criteria

1. On a phone at 320 × 568, 390 × 664 and 750 × 342, with Q scrolled into view, a tap on Q shows its full name, and the whole line is inside the window.
2. After a tap on Q, each tap on a modifier button or on the switch updates the line for Q. Another key takes its place, one of the mouse row too.
3. Before the first tap the line has its hint. A tap on an empty key names it with "empty".
4. A swipe across the keyboard leaves the line as it is.
5. With the longest name ("EZ and SAF Field Transporter: Mt. Hyjal") and all four modifiers on, at 320 px, the line shows the whole text, and no key moves in the window when it appears.
6. Scrolled to the top, the line covers no modifier button. Scrolled to the end, it covers neither the last row of keys nor the footer.
7. Moved by arrow keys through every row, and by Tab into the mouse row, the focused key and its ring are fully above the line.
8. All 104 keys and the mouse row can be reached by touch. Every control is at least 24 × 24 px (WCAG 2.5.8), and a key is 40 × 40.
9. Without `phone`, nothing changes except criterion 4: the line keeps its room, is empty without a key, and doesn't stick. The existing tests pass unchanged.
10. axe finds nothing, with the hint and with the longest text. The page doesn't scroll sideways.

### Tests

- **Unit, `Keyboard.test.ts`:** with `phone`, the hint is there; without it, the line is empty.
- **Browser, `phone.spec.ts`:** criteria 1 to 8 and 10. For criterion 4, dispatch `pointermove` and `pointerleave` with `pointerType: 'touch'`, because Playwright has no swipe for every browser. For criterion 5, compare `getBoundingClientRect` of Q before and after. Take a picture at each size.
- **Property:** none.

### Out of scope

- A list of all assignments (section 6).
- The room of the line on a desktop.

## 6. Questions

None holds up either PR. "Decide" means that it isn't on the "Always the owner's" list, and goes in the log.

| # | Question | Options | Recommendation | Whose |
|---|---|---|---|---|
| 1 | How does the page know a phone? | Window width; pointer and screen; `userAgent` and screen | The last (section 2) | Decide |
| 2 | Does it follow a change while the page is open? | Live; once at load | Once at load | Decide |
| 3 | Can a phone start a layout? | Choose a class and see an empty keyboard; only an explanation | The explanation. The brief hides editing, and a class is an edit | Decide |
| 4 | "Copy link" on a phone? | As now; button without reminder; neither | Button without reminder: the brief hides only what edits | Decide |
| 5 | The wording of the note, the start and the dialog's hint | Section 3 | As written | Decide |
| 6 | An "Edit anyway" button? | Yes; no | **No, and leave it out.** The brief has "Editing on small screens" under "Later". "Desktop site" is there for whoever insists | **Owner:** scope, and against the brief |
| 7 | A list of a layer's assignments under the keyboard ("Q: Fireball")? | Now; later; never | **Later, if the manual test shows that reading by tap is slow.** It would read better on a phone than any keyboard, but it is a new feature | **Owner:** scope |

## 7. The ledger's notes

Each note that names T-14a. The implementer of T-14a1 updates them, with the two new rows, T-14c's need (T-14a2), and the rows of T-09d3 and T-13a1, which are merged.

| Note | Here |
|---|---|
| "Done when" for T-14a–b: axe, screen reader pass, budgets, manual tests | axe and budget are criteria; the screen reader pass is in section 8, and again in T-14b |
| A disabled slot with an icon looks like a default one | **Doesn't apply:** no slot is disabled, because a tap reads it. Change it to "For the first task that disables a slot" |
| T-09d1: a swap message of three lines moves the keyboard, between 880 and 1000 px | **Not here:** a phone has no such message. Retag for T-14b |
| Without `onstep`, `Keyboard` shows no − and + | Used in T-14a1. Remove it |
| T-09b2: below 768 px, long notes wrap the line and move what is below | On a phone, T-14a2's line grows upwards. On a narrow desktop it stays, and only text is below. Retag for T-14c, which puts links in the footer |
| Width alone would take the menu away from people who zoom | Section 2, and criterion 2 of T-14a1. Remove it |
| T-12b: at 320 px, "Copy link" and its reminder push the keyboard down by 123 px | On a phone the reminder goes, which leaves about 52 px. A narrow desktop keeps it. Remove it |

## 8. What only a person can check

One `manual-test` issue after T-14a2, for an iPhone and an Android phone:

- A link opened from Discord, in its own browser and in the phone's, shows the phone view. Everything in section 3 that should be gone is gone.
- Reading: tap keys, switch layers, swipe the keyboard, turn the phone. Is the text on the keys readable? Is reading by tap quick enough (question 7)?
- Pinch to zoom, and the system's largest text. Nothing is out of reach, and zooming out brings the line back.
- The line isn't behind the browser's bar or the home indicator.
- "Copy link" works. Where the browser refuses, holding a finger on the link offers "Copy".
- "Desktop site" gives the editor.
- VoiceOver and TalkBack: the keys' names with their assignments, the modifier buttons' state, "Link copied.", and no trace of the menu.
- If at hand: a tablet, also in split view, and an open foldable show the editor.
- On a computer, at 200% and 400% zoom, the menu is there.

## 9. Checked, and not confirmed

Checked on 2027-01-02 against the built page, in Chromium and Firefox from Playwright 1.66.1, with a layout of an unknown game:

- `screen` and `hasTouch` in a context's options work in both, without `isMobile`.
- A tap puts the key's name in the line, and shows no focus ring. A tap on "Shift" afterwards empties it.
- At 320 px the modifier buttons take two rows, 80 px.

Unconfirmed, with the way to settle it:

- **WebKit takes the `screen` option.** CI shows it. If not, set `screen.width` and `screen.height` in an init script.
- **"Desktop site" takes `Mobi` out** of the `userAgent`, on both systems, and in-app browsers keep it. From memory: the manual test. Neither changes the code.
- **What an open foldable or an external screen reports.** The manual test, if someone has one. Both answers leave a page that works.
- **Holding a finger on the link offers "Copy"**, although the dialog prevents the default of `mousedown`. The manual test. If it doesn't, don't prevent it on a phone.
- **9rem is enough** for the longest line. Criteria 5 and 7 of T-14a2 show it.
- **The heights after T-14a1** are added up, not measured (criterion 14).
