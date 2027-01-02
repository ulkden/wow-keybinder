# T-09d: The Windows/Mac switch, and the middle mouse button's label

## 1. Goal and tier

A switch chooses Windows or Mac. Only that system's "!" marks show, the "Win" keys say "Cmd" on a Mac, and Windows hides the Command button unless it is needed. M3 says "Middle Mouse (M3)". Both are [the owner's decisions](owner-decisions.md) of 2026-12-27.

**Tier B:** UI and small pure functions. The link format, the address, the data, the tokens and the dependencies don't change. **No ADR:** all of it is easy to undo.

**Three PRs,** in this order, each mergeable alone. In one PR, the draft came to about 560 changed lines.

| | T-09d1 | T-09d2 | T-09d3 |
|---|---|---|---|
| What | The switch, its start, the names and the marks | The Command button on Windows | The label of M3, and a mouse row that stays put |
| Criteria | 1 to 8 | 9 to 15 | 16 to 20 |
| Changed lines, estimated from the draft | 340, of which about 200 are tests | 150 | 80 |

Until T-09d2, Command stays visible on both systems, as today.

Checked against `main` at `428aa06` on 2027-01-02 with a draft in a scratch folder, in Chromium and Firefox. "In the draft" refers to it. The draft was made in two steps (T-09d1 with T-09d2, then T-09d3); T-09d1 alone was never run. **WebKit was not run.**

> **Never run WebKit on this Mac:** no `--project=webkit`, no plain `npm run e2e` or `npx playwright test`. Locally: `npx playwright test --project=chromium --project=firefox`. CI covers WebKit.

### Choices that the owner might have made differently

None of them holds up the work. **The owner decided A (b) and G (two units) on 2027-01-02**, as chosen below.

| # | Question | Options | Choice | Undoing it |
|---|---|---|---|---|
| A | The last assignment with Command is removed on Windows while Command is on | a) Jump to the plain layer and hide the button at once. b) Keep both until the player turns Command off | **b.** With a), a second Delete would clear the plain key, and the next assignment would land on a layer that the player didn't choose. **For that moment the button shows although nothing is on Command**, which the decision's wording doesn't allow | A few lines in `App.svelte` |
| B | The switch goes to Windows while Command is on | a) Always turn Command off. b) Only if nothing is on Command | **b.** With something there, the button stays, so its layer can too | One condition |
| C | The browser reports neither system (Linux, a phone) | Windows, Mac, or ask | **Windows.** It has no Command key, and the game has no third system | One line in `systemOf` |
| D | Another link opens in the same tab | The choice stays, or starts again | **It stays until the page is reloaded.** It lives in a variable, so nothing is stored (N2) | Drop `onsystem` |
| E | Form and place | Two buttons, radio buttons, a list, or one button that flips; beside "Change class" or beside the modifiers | **Two buttons beside "Change class".** A lit "Windows" beside Shift, Ctrl and Alt could be taken for a held Windows key | Move one line |
| F | A hidden Command button | Leaves a gap, or the row closes up | **The gap stays,** so nothing moves | One CSS rule |
| G | M3's label | Two units wide with two lines, or three units with one line | **Two units.** The label is whole on an empty key. With an assignment it is cut to one line, "Middle Mouse (", like other long labels. Three units would keep it whole, but make the row wrap and scroll earlier | One number in `mouseRow` |

## 2. Files and design

### T-09d1: the switch

**`src/core/system-shortcuts.ts`**

```ts
export type System = keyof typeof SYSTEM_SHORTCUTS; // 'macOS' | 'Windows'

/** From the browser's `userAgent`. Whatever isn't a Mac counts as Windows, Linux and phones too. */
export function systemOf(userAgent: string): System {
  return userAgent.includes('Macintosh') ? 'macOS' : 'Windows';
}
```

`systemNote(system, layer, key)` returns only that system's note. The text still starts with the system's name ("macOS: opens Mission Control"), because screen readers hear it without the switch. `userAgent` and not `navigator.platform`: Playwright fakes only the first.

**`src/core/key-names.ts`**: `keyName(key, system)`, with `system` required, so that no caller can forget it. On `macOS`, `MetaLeft` and `MetaRight` are named "Left Cmd" and "Right Cmd", both with the label "Cmd". The layer's prefix stays "Command+".

**`src/ui/SystemSwitch.svelte`** (new, about 30 lines)

- `<div role="group" aria-label="System">` with two `button.button`, "Windows" and "Mac", and `aria-pressed`. Props: `system`, `onchoose`.
- Pressing the chosen one again does nothing.
- **Tokens:** only those of `.button` and its pressed state. The theme's tick is the second sign beside the glow (N5). No new token or colour pair, so no new contrast test.

**`src/ui/App.svelte`**

- New props `system = 'Windows'` and `onsystem?`. `chooseSystem(next)` sets `system` and calls `onsystem`. It touches neither the layout nor the history.
- The switch stands after "Change class" and before the status. It shows when `!choosing && !refused`, so for a layout of an unknown game too.
- `nameOf` uses `keyName(key, system)`. `Keyboard` gets `system`.
- **The status line keeps room for two lines at every width.** The switch takes about 217 px from it, so the longest message needs two lines at 1024 px, and with a wider font (Linux) at 1280 px too. From `64rem`, a negative `margin-block` lets the two lines reach into the space around the row, so the row stays as high as its buttons (36 px), and `align-content: center` puts a single line beside their middle. Corrected after the first CI run: one line from `80rem` broke criterion 7.

**`src/ui/Keyboard.svelte`**: new prop `system`, passed on to every `keyName` and `systemNote`. `Key.svelte` doesn't change: it still gets plain strings (N8).

**`src/main.ts`**: `let system = systemOf(navigator.userAgent)` outside `showAddress`, passed to each mount with `onsystem: (chosen) => (system = chosen)`. App is mounted anew on every `hashchange`, so without this the choice would be lost (choice D).

**Keyboard path:** Tab goes "Change class", "Windows", "Mac", then the menu. Enter and Space press. The focus stays on the pressed button. Nothing is announced beyond the button's own state, because the status would repeat it.

**Docs:** the marking rule in `docs/data-sources.md` ("names the system") gets "only the marks of the chosen system show".

### T-09d2: Command on Windows

**`src/core/layout.ts`**: `usesCommand(bindings)` is true when any key has something on one of the eight layers with Command. Hidden mouse buttons count, because "+" brings them back. Assignments on unknown keys (`onUnknownKeys`) don't, because no layer can show them.

**`src/ui/App.svelte`**

```ts
const commandUsed = $derived(usesCommand(layout.bindings));
/** On Windows only if it is needed, or still on: without the button, nothing could turn it off. */
const hasCommand = $derived(system === 'macOS' || commandUsed || hasModifier(layer, 'command'));
```

| Case, on Windows | Result |
|---|---|
| Nothing on Command | No button |
| A link with something on Command opens | The button is there, not pressed. The system stays Windows, with no macOS marks |
| The switch goes to Windows, Command is on, nothing is on Command | Command turns off; Shift, Ctrl, Alt and the selected key stay |
| The same with something on Command | Button and layer stay |
| The last assignment on Command goes while Command is on | Button and layer stay. Once Command is turned off, the button goes |
| The same while Command is off ("Reset", an undo) | The button goes at once |
| An undo brings an assignment on Command back | The button is there again, not pressed |

- `chooseSystem` does nothing when `next` is already chosen: otherwise, pressing "Windows" again after the last assignment on Command went would turn Command off (choice A). Going to Windows, it turns Command off when `!commandUsed` and it is on.
- Add `.modifiers > .button` to the selector in `ignoreHeldEnter`. Otherwise a held Enter on Command would go on to press Alt, which gets the focus.

**`src/ui/Modifiers.svelte`**

- New prop `hasCommand`. Without it, Command gets a class with `visibility: hidden`: no focus, no name for screen readers, and its room stays. Not `display: none`: at 1024 and 320 px the page then moves.
- An `$effect.pre` hands the focus from Command to Alt when Command goes. Before the page changes, because afterwards the browser may have dropped it.
- The label "Command (Mac only)" stays on both systems.

### T-09d3: the middle mouse button

**`src/core/key-names.ts`**: `M3` has the name "Middle Mouse M3" and the label "Middle Mouse (M3)". The name has no brackets because names hold words, not signs (an existing test).

**`src/core/geometry.ts`**: in `mouseRow`, M3 is 2 units wide, and everything after it moves by one. The label measured 109.7 px on one line, and a 2-unit key has 84 px, so it takes two lines: "Middle", "Mouse (M3)". Consequences:

- The row gets a line of its own from 14 buttons at 1280 px, not from 15.
- With 20 buttons it is 23.5 units wide, one more than the keyboard, so at 1280 px it scrolls sideways by 42 px. It has scrolled in narrow windows all along. Correct the comment on `mouseRow`.

**`src/ui/Keyboard.svelte`**: this settles two notes in [the ledger](README.md) ("From T-11d2", "From T-12a2"): "−" and "+" move under the mouse when the row starts or stops wrapping.

- `.mouse` keeps the most height it has taken, as the line below already does: `bind:offsetHeight={mouseRoom}` and `style:min-height`. With `align-content: start`, or the lines would share the kept room.
- `.count` gets `min-height: var(--size-slot)`, as high as the row, so it stays when the row goes below it.
- Reword the comment on `.numbers`, "nothing moves when the second one comes": the label "Mouse buttons: N" does move by about 7 px.

### The ledger

Replace the row T-09d by T-09d1, T-09d2 and T-09d3, and the name in the acceptance line. Set T-06e3 to done (#97 is merged) and update "Resume here". T-09d3 removes the three notes it settles: two "From T-11d2" and the one "From T-12a2" about 44 px.

## 3. Acceptance criteria

**T-09d1**

1. With a user agent that contains "Macintosh" the page starts on Mac, with any other on Windows.
2. On Windows the two keys beside the space bar say "Win" and are named "Left Win" and "Right Win". On Mac they say "Cmd" and are named "Left Cmd" and "Right Cmd", in the status too.
3. Only the chosen system's marks and notes show. With no modifier: on Mac none; on Windows Print Screen and both Win keys. With Ctrl: on Mac 14; on Windows Ctrl+Esc and Ctrl+Spacebar.
4. The switch changes neither the address nor the undo history, and nothing is stored.
5. The choice stays when another link opens in the tab and when the class changes. A reload goes back to the browser's system.
6. The switch is a group "System" with the buttons "Windows" and "Mac". Exactly one is pressed, and it has the tick. It works by mouse, Enter and Space, and the focus stays on it.
7. Switching moves no key and no other button at 1280, 1024 and 320 px, with the page scrolled to its end, and the page never scrolls sideways. No message moves the page at 1280 and 1024 px.
8. Switching changes nothing in the page but the two buttons and the keys whose label, name or mark differs (N8), and from T-09d2 on the Command button.

**T-09d2**

9. On Windows with nothing on Command, the button can't be seen, reached by Tab or found by a screen reader.
10. On Windows, a layout with something on Command has the button, also if that is only on a hidden mouse button.
11. Going to Windows with Command on and nothing on it turns only Command off. Shift, Ctrl, Alt and the selected key stay.
12. Going to Windows with something on Command keeps the layer.
13. When the last assignment on Command goes while Command is on, the layer stays, and a second Delete clears nothing.
14. When Command is then turned off by keyboard, the button goes and Alt has the focus. A held Enter doesn't press Alt.
15. Nothing moves when the button comes or goes.

**T-09d3**

16. M3 shows "Middle Mouse (M3)" in full when nothing is on it. Its name is "Middle Mouse M3". All other labels are unchanged.
17. M3 is two units wide, all other mouse buttons and the wheel one. With 1 or 2 buttons, the row is as before.
18. With the mouse still, 19 clicks on "+" reach 20 buttons and 19 clicks on "−" reach 1, at 1280, 1024 and 768 px, with the page scrolled to its end.
19. During that, neither the keyboard nor "−" and "+" move vertically.
20. The arrow keys still go through the whole row.

**All three**

21. Links from before decode as before: no change in `link*.ts`, `address.ts` or a fixture (N1).
22. axe finds nothing on either system. `./scripts/gate.sh` passes. Initial JavaScript stays under 60 KB (35.1 KB in the draft without T-09d3).

## 4. Tests

### Unit

| File | What | PR |
|---|---|---|
| `system-shortcuts.test.ts` | `systemOf` for Mac, Windows, Linux, iPhone, Android and an empty text; `systemNote` gives only the asked system's note | 1 |
| `key-names.test.ts` | The names on both systems; names differ and labels are in the names on both; M3 | 1, 3 |
| `Keyboard.test.ts` | Passes `system` | 1 |
| `layout.test.ts` | `usesCommand` finds an assignment on exactly the layers 8 to 15, with `M20` and the default count; false for an empty layout | 2 |
| `geometry.test.ts` | `mouseRow` with 2, 3, 19 and 20 buttons; only M3 is wide | 3 |

No property test: the inputs are small enough to list, and the existing ones cover layouts and links.

### Browser

**`playwright.config.ts`:** Chromium and Firefox get the user agent of `devices['Desktop Safari']`, so that all three browsers start on the same system, the one with the Command button. Their own says Windows. With that, 30 existing tests failed in the draft.

New `e2e/system.spec.ts`. Tests 1 to 3 use the user agent of `devices['Desktop Chrome']`, which says Windows.

1. (PR 1) Criteria 1, 2, 4 and 5: start, switch, select "Left Cmd", another link, "Change class", reload. In PR 2 it also checks the Command button.
2. (PR 2) A link with `8:KeyQ`: criteria 10 and 13 to 15, then an undo. Hold Enter with exactly **two** `keyboard.down`: with three, Alt goes on and off again and the test passes without the fix.
3. (PR 1) A layout with `game: 2` has the switch.
4. (PR 2) Criteria 11 and 12.
5. (PR 1) Criterion 7 at 1280, 1024 and 320 px, with axe on both systems. Press with `element.click()`, because Playwright's click may scroll.
6. (PR 1) Criterion 8, with `watchChanges`.
7. (PR 1) The Tab order. In PR 2, Tab goes from "Alt" to "Undo" on Windows. Skipped in WebKit, like the other Tab tests.

`e2e/mouse.spec.ts` (PR 3): the label isn't cut off (`scrollWidth` and `scrollHeight`), and criteria 18 and 19 with `page.mouse.click` at a fixed spot.

**Existing tests that change because the behaviour does** (none is loosened):

| File | Change | PR |
|---|---|---|
| `address.spec.ts`, `macro.spec.ts` | Counting `[aria-pressed="true"]` leaves out the group "System" | 1 |
| `keyboard.spec.ts` | The Windows user agent, for the names; 320 × 950 instead of 900, because the switch adds a line there | 1 |
| `menu.spec.ts`, `search.spec.ts` | Tab starts from "Mac" instead of "Change class" | 1 |
| `system-shortcuts.spec.ts` | The marks of criterion 3, on both systems | 1 |
| `mouse.spec.ts` | `expectRow` and the row's text expect M3's new name and label | 3 |

**The tests must fail** without each of these (all seen in Chromium): turning Command off, the focus on Alt, the held Enter, `visibility` instead of `display`, `onsystem`, the `hasModifier` part of `hasCommand`, the status line's `margin-block` and `align-content`, `system` in `nameOf`, the kept room, `align-content`, the height of `.count`, M3's width.

**Known failure, not from this task:** `address.spec.ts:372` ("nothing moves when the note brings a scrollbar that takes up space") fails in Chromium on the owner's Mac, on `main` too: its scrollbar takes up no space there. It passes in Firefox. Don't change it here.

### Unconfirmed

- **WebKit:** the whole draft. CI settles it. Most likely to differ: the focus going to Alt, and the height of the 320 px page.
- **T-09d1 without T-09d2:** run the suite on it. Its line count is an estimate too.
- **The label's width on Windows fonts.** Measured only with this Mac's `system-ui`. CI on Linux gives a second font; section 6 covers Windows.
- **What a real browser on Linux or a tablet reports.** An iPad asks for the desktop page and may say "Macintosh". Accepted: one press changes it.

## 5. Out of scope

- The choice in the link, or stored anywhere (N1, N2).
- Different keyboards: a Mac's key order, "Option" instead of "Alt", or "Delete" instead of "Backspace". The decision names only the "Win" keys.
- New or changed marks.
- Labels of other mouse buttons.
- The scroll position when the row with 20 buttons is wider than the page.

## 6. What only a person can check

One `manual-test` issue for T-09d1 and T-09d2, one for T-09d3. Neither holds up a merge.

**Switch**

1. On a real Mac (Safari, Chrome) and a real Windows PC (Edge, Firefox), the page starts on the right system.
2. The switch is understood as "which computer do I have", and not taken for a modifier.
3. On Windows, the gap where Command was doesn't look like a mistake.
4. VoiceOver and NVDA say "System", the button and whether it is pressed, and "Left Cmd" on a Mac.
5. Choice A: put something on a Command combination, go to Windows, remove it. It is clear that Command is still on and how to leave it.

**Middle mouse button**

6. On Windows, "Middle Mouse (M3)" is whole and readable on an empty key.
7. With something on M3, the cut label "Middle Mouse (" is acceptable, or the key should be wider (choice G).
8. The row with 14 or more buttons looks right on its own line.

Comment on the open issues whose steps change: #50 (Command isn't always there), #57 (one system's marks), #55 (M3's label; its own line from 14 buttons).
