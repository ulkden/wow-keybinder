# T-09c: the mouse button row

## 1. Goal, tier and split

Below the keyboard is a row with M1, M2 and so on, then wheel up and wheel down. They show what is assigned on the active layer, like keys. The player can add and remove buttons, from 1 to 20.

**Tier B:** UI. The link already holds the count (T-05), and nothing here changes the format.

**A complete draft came to about 430 changed lines without the ledger,** so this is two PRs. Each works on its own.

| PR | What | Lines, about |
|---|---|---|
| **T-09c1**, first | In core: the row's geometry, its names, one button more or less. On the page: "Change class" moves beside the heading, which makes the room. Three small leftovers from PR #52 | 160 |
| **T-09c2** | The row on the page | 315, of which about 25 only change their indentation |

T-09c1 uses the branch `feat/T-09c-mouse-buttons`, T-09c2 `feat/T-09c2-mouse-row`.

## 2. The room at 1280 × 720

Measured on the built page, the same in Chromium, Firefox and WebKit: the notice ends at 685 px, so 35 px are left. The row needs 60: 44 for itself and 16 above it. With less space above, it would cover part of the keyboard's scrollbar where scrollbars take up room.

| Option | Gain | |
|---|---|---|
| **a. "Change class" beside the heading "Mage"** | 40 px | **Chosen.** The notice then ends at 705 px with the row |
| b. The modifiers on the line of "Change class" | 52 px | They belong next to the keyboard, and the line gets crowded when the menu comes |
| c. The notice may be below the edge | – | It would weaken `class-page.spec.ts` and N7 |
| d. Smaller keys or less space between parts | varies | The labels only just fit now |
| e. The row beside the keyboard | 60 px | The menu goes there (T-10a) |

- **The menu (T-10a)** takes width, about 240 px on the left, not height. The right column keeps its 992 px, so the row is unaffected.
- **From 15 buttons on,** the row gets a line of its own and the page is 44 px higher. At 1280 × 720 the last 29 px of the footer are then below the edge, about half of it being its padding, until T-11a takes out the sentence below the keyboard (40 px). Then it fits again. Accepted.
- **It also closes a nit from T-08:** in a narrow window (tried at 640 px), a double click on "Change class" also pressed "Cancel".

## 3. T-09c1

| File | Change | Lines, about |
|---|---|---|
| `src/core/geometry.ts`, `geometry.test.ts` | `mouseRow`; the types also take mouse buttons | 45 |
| `src/core/key-names.ts`, `key-names.test.ts` | Names of the wheel; every `KeyId` has a name | 25 |
| `src/core/layout.ts`, `layout.test.ts` | `stepMouseButtons` | 25 |
| `src/ui/App.svelte` | "Change class" beside the heading | 24 |
| `src/ui/App.test.ts`, `e2e/layers.spec.ts`, `e2e/class-page.spec.ts` | Leftovers, and the double click | 15 |
| `docs/plans/T-09a3-assigned-keys.md` | One sentence | 2 |
| `docs/plans/README.md` | Section 8 | 25 |

### Core

```ts
export type MouseKey = Exclude<KeyId, KeyboardKey>;
// KeyBox<K extends KeyId = KeyboardKey>, Geometry<K …>, neighbour<K …>(geometry: Geometry<K>, from: K, …): K | undefined
/** M1 to M`count`, then the wheel. With 20 buttons it is as wide as the keyboard. */
export function mouseRow(count: number): Geometry<MouseKey>;
```

M`n` is at `x = n - 1`. After a gap of 0.5 come `WheelUp` and `WheelDown`. All are 1 × 1, and the width is the count + 2.5. With 20 buttons that is 22.5, exactly the width of `ANSI_104`.

**Names:** M1 to M20 are their own name and label. `WheelUp` is "Wheel Up" with the label "↑ Wheel", `WheelDown` is "Wheel Down" with "↓ Wheel". The sign comes first because an assigned key cuts its label off after one line, and "Wheel Up" and "Wheel Down" would then look the same.

```ts
/** One button more or less than the page shows. At the limits nothing changes, also not above 20. */
export function stepMouseButtons(layout: Layout, step: 1 | -1): Layout;
```

It counts from `Math.min(MAX_MOUSE_BUTTONS, layout.mouseButtons)` and calls `setMouseButtons`. **If the result would be above 20, it returns the same layout.** Calling `setMouseButtons` there would turn a link's 40 into 20, although the player's press shows no effect.

`isVisible` takes `Pick<Layout, 'mouseButtons'>` now, so the page can ask it with the count alone (T-09c2).

### What happens to assignments on buttons that aren't shown

| Case | What happens |
|---|---|
| The count is lowered | The assignments stay in the layout and the link (brief, `docs/link-format.md`). Raising it shows them again |
| A link with 21 to 63 buttons | The page shows 20. The link's number stays until the player presses −, which gives 19. After that the larger number is gone; T-11a's undo brings it back |
| Assignments on buttons above M20, from a newer link | They are in `onUnknownKeys` and stay whatever the count is. T-12a tells the player |
| Reset | Clears hidden ones too (the brief: "every layer") |

The page says nothing when a lowered count hides an assignment. See section 9.

### "Change class"

In `App.svelte`, a `<div>` holds the `h2` and, in the editor of a known game, the button: `display: flex`, `flex-wrap: wrap`, `align-items: center`, `gap: var(--space-2) var(--space-4)`, `margin-bottom: var(--space-4)`. The `h2` gets `margin: 0` and no longer needs `width: fit-content`. It stays the same element, because `changeScreen` moves the focus to it. The order for Tab doesn't change. "Cancel" on the class page stays below the heading. No new token or colour pair.

### Leftovers from the reviews of PR #52

1. `e2e/layers.spec.ts`: after each click, compare `pressed` with the Gray code. The formula from the review, `step ^ (step >> 1)`, is wrong at step 16, where it gives 24 and not 0. Use:

   ```ts
   const code = (step % 16) ^ ((step % 16) >> 1);
   expect(await pressed(page), `step ${step}`).toEqual([1, 2, 4, 8].map((bit) => !!(code & bit)));
   ```
2. `src/ui/App.test.ts`, first table: the group "Modifiers" is there whenever the editor is, also in game 2.
3. In section 3 of the T-09a3 spec, under "The line below the keyboard": "count a move only if the position differs from the last one" also has to say that the first position is only remembered (since T-09b1).

### Acceptance criteria

1. (Unit) `mouseRow(1)` is M1 at 0, Wheel Up at 1.5, Wheel Down at 2.5. In `mouseRow(20)`, M20 is at 19 and the wheel at 20.5 and 21.5, and the width is that of `ANSI_104`. Right of M5 in `mouseRow(5)` is Wheel Up; below it is nothing.
2. (Unit) All 126 keys have different names, every word of a label is in its name, and no name holds a sign.
3. (Unit) `stepMouseButtons`, from count and step: 5 + 1 is 6, 5 − 1 is 4, 21 − 1 is 19. 1 − 1, 20 + 1, 21 + 1 and 63 + 1 return the same object. Nothing else in the layout changes.
4. (Browser) "Change class" stands to the right of the heading. At 640 px a double click on it ends at "Choose your class".
5. (Browser) The existing tests of the class page, the keyboard and the layers pass. At 1280 × 720 the notice ends 40 px higher than before, at about 645 px. At 320 px nothing scrolls sideways.
6. The three leftovers are done.
7. Each of these makes a test fail, and the tester restores the file after each. In `npm test`: no gap before the wheel; `stepMouseButtons` without the `Math.min`; without its check above 20; the modifier buttons only shown for a known game. In `npm run e2e`, after a build: Shift toggles Command and the other way round (in the `onclick` of `Modifiers.svelte`); "Change class" back below the heading.
8. `components.css`, `tokens.css`, `Keyboard.svelte`, `Key.svelte`, everything about links, `package.json`, the lockfile and the configuration files are unchanged.
9. The ledger is as section 8 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

**Tests:** one unit test for each of criteria 1 to 3, in the existing files. No property: the existing one, "lowering the mouse count hides buttons, and raising it gives everything back", covers what is hidden. In `class-page.spec.ts` one test for the double click, at 640 px: at 1280 px the two buttons don't overlap today either, so it would prove nothing. Nothing for a person.

## 4. T-09c2: the row on the page

| File | Change | Lines, about |
|---|---|---|
| `src/ui/Keyboard.svelte` | A second toolbar, the control, the focus | 155 |
| `src/ui/Key.svelte` | `box: KeyBox<KeyId> & …` | 3 |
| `src/ui/App.svelte`, `App.test.ts` | Passes the count and the change on | 15 |
| `src/ui/Keyboard.test.ts` | The row | 25 |
| `e2e/mouse.spec.ts` | New | 105 |
| `docs/plans/README.md` | Section 8 | 15 |

### Structure

`Keyboard.svelte` draws both, because the line below is about whichever key had the pointer or the focus last, from the keyboard or the mouse. Its markup for a toolbar becomes a snippet, `board(toolbar: 'Keyboard' | 'Mouse', geometry: Geometry<KeyId>)`, used twice: with `ANSI_104`, and with `mouseRow(count)`. `Key.svelte` is reused as it is.

- New props: `mouseButtons: number`, and `onstep?: (step: 1 | -1) => void`. `count` is `Math.min(MAX_MOUSE_BUTTONS, mouseButtons)`.
- `App` answers with `layout = stepMouseButtons(layout, step)`. T-11a puts that into the history.
- **For a layout of another game, `App` passes no `onstep`,** and the row shows no − and +. That fits the recommendation in the ledger that such layouts are only looked at. T-14a can use the same for the phone view.
- Names come from `withModifiers(layer, keyName(box.key).name)`: "M1", "Shift+M1", "Shift+M1, Fireball (Rank 4)".
- **Keep:** in `Key.svelte`, `scroll-margin-inline`, `scrollIntoView` only when `:focus-visible`, and `focus()` on a click; `tabindex="-1"` on each toolbar; positions through `style:`; no `Key` gets the layout or the map (N8).

### The control and the layout

Left of the row, in this order: `<span role="status">Mouse buttons: <span>5</span></span>`, a button "−" (U+2212) named "Remove a mouse button", a button "+" named "Add a mouse button". Both have the class `button`, with `padding-inline: var(--space-3)`.

- `role="status"` makes a screen reader say the new number after a press, while the focus stays on the button.
- **At 1 and at 20,** the button gets `aria-disabled="true"` and keeps the focus. It isn't `disabled`, or the focus would be lost on the last press. Core ignores the press.
- **The buttons don't move under the pointer:** they are left of the row, and the number is an `inline-block` with `min-width: 2ch` and `tabular-nums`, so 9 and 10 take the same width. Only when the row gets its own line, at 15, do they move, by 4 px upwards.
- Around both, a flex box with `flex-wrap: wrap`, `align-items: center`, `gap: var(--space-2) var(--space-4)`, `margin-top: var(--space-4)`. The toolbar in it needs `min-width: 0`, so that at 320 px it scrolls and the page doesn't.
- The line with the full name stays below both.
- **Tokens:** text on page, those of `.button` with its disabled state, those of `.slot`, and spacing. No new colour pair.

### Keyboard path

- **Two toolbars, each with one Tab stop.** Tab goes: Command, the keyboard, −, +, the row, and then out. The Tab stop of each is the last key that had the focus; at first Esc and M1.
- **Left and Right** move in the row, over the gap to the wheel. At the edge, and with Up and Down, nothing moves and the page doesn't scroll. With a modifier held, the key press is the browser's.
- **The arrows don't lead from the keyboard into the row:** Down on the space bar stays there.
- Enter and Space on − and + change the count.

### When a button goes

- **It had the focus:** the last button that stays gets it, so M4 after M5 is removed. With a mouse or the Tab key this can't happen, because the control has the focus then. T-11a's undo will do it. In an `$effect.pre`, so before the page changes; afterwards the browser has already dropped the focus, and not every browser sends a `blur`:

  ```ts
  $effect.pre(() => {
    if (lastButton && withFocus && !isShown(withFocus)) keys[lastButton]?.focus();
  });
  ```

  `isShown` is `isVisible({ mouseButtons }, key)`, and `lastButton` is `MOUSE_BUTTONS[count - 1]`.
- **It was the Tab stop:** the last button that stays is the Tab stop, or Tab would skip the row. When the removed one comes back, it is the Tab stop again.
- **The pointer rests on it:** no `pointerleave` can be relied on, so the line shows nothing for a button that isn't shown.

### Acceptance criteria

**(U)** unit, **(B)** browser test on the page as it ships, **(H)** the build of section 5.

1. (B) After choosing a class, a toolbar "Mouse" holds M1 to M5, Wheel Up and Wheel Down, and the status says "Mouse buttons: 5". With Shift on, the names are "Shift+M1" and so on.
2. (B) Four presses of − lead to 1, nineteen of + to 20. Each time the row and the number are right and the control's `x` hasn't changed. At the limit the button has `aria-disabled="true"`, and Enter on it changes nothing and leaves the focus.
3. (B) The count stays when the class changes.
4. (B) From M4, the keys Right, Right, Up, Right, Right, Left, Left lead to M5, Wheel Up, Wheel Up, Wheel Down, Wheel Down, Wheel Up, M5.
5. (B) In Chromium and Firefox, Tab goes from Esc to −, +, M1 and out of the row.
6. (B) If M5 is removed while it has the focus, M4 has it. If M5 was the Tab stop, M4 is.
7. (B) axe finds nothing, with 20 buttons and − enabled and + disabled. At 1280 × 720 with 5 buttons the notice is wholly visible (the existing tests). At 320 px the page doesn't scroll sideways, and Wheel Down, reached by arrow keys, is wholly in view.
8. (U) With a macro on M2 and M3 on layer 1, a layout with 2 buttons shows "Shift+M2, macro Burst" and not M3. A layout with 40 shows 20.
9. (U) For game 2 the row is there, without − and +.
10. (H) With the link `#BBIoA` (Mage, 40 buttons) the status says 20. + leaves `layout().mouseButtons` at 40; − gives 19. A macro on M20 is still in `layout().bindings` then, and + shows it again.
11. (H) The line says "M20, macro Twenty" for M20 under the pointer. If M20 is removed by keyboard while the pointer rests there, the line is empty.
12. (H) Putting something on M3 changes only elements of M3. Removing a button changes only that button, the places of the two wheel keys, the row's width, the number, `aria-disabled`, and a `tabindex` if it was the Tab stop.
13. By reading: the points under "Keep"; nothing is stored (N2).
14. Each of these makes a test fail, and the tester restores the file after each. In `npm test`: the keys read layer 0; `onstep` passed for every game. In `npm run e2e`, after a build: no `$effect.pre`; no fallback for the Tab stop; `disabled` in place of `aria-disabled`; no `min-width` on the number; no `tabindex="-1"` on the toolbars (Firefox).
15. The initial JavaScript is under 25 KB gzipped by `npm run budget`.
16. `components.css`, `tokens.css`, `src/core/`, `keyboard.spec.ts`, `layers.spec.ts`, `class-page.spec.ts`, `package.json`, the lockfile and the configuration files are unchanged.
17. The ledger is as section 8 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

### Tests

- **Unit:** criterion 8 in `Keyboard.test.ts`, whose other cases pass `mouseButtons: 5`; criterion 9 in the first table of `App.test.ts`.
- **Property:** none; core has it.
- **Browser** (`e2e/mouse.spec.ts`): criteria 1 to 7. For criterion 6, press the control by `element.click()` in a script, which leaves the focus alone. For the limit in criterion 2, use the Enter key: Playwright's `click()` waits for an `aria-disabled` button for ever, and WebKit on macOS doesn't focus a button on a click. Save a picture with 5 and one with 20 buttons for the design review.

## 5. The tester's build

As in section 5 of [the T-09b spec](T-09b-modifier-layers.md), with one more line in `App.svelte`:

```ts
(window as any).layout = () => layout;
```

Build into a folder outside the repo, restore both files at once, and never commit them. The mouse must move twice before the line follows it.

## 6. Out of scope

Assigning, clearing, undo and reset (T-11a), dragging (T-11b), marks on combinations such as Ctrl+M1 (T-09b2), a message about hidden or unknown buttons (T-12a), the phone view (T-14a), a picture of a mouse, and pressing a real mouse button to find it in the row.

## 7. What only a person can check

One `manual-test` issue, with T-09c2. It doesn't hold up the merge.

- **Expected:** it is clear that the row is the mouse, which button M1 to M5 are, and how to change their number.
- **Steps:** open the live page and choose a class. Press − and + with the mouse, down to 1 and up to 20. Do the same with Tab and Space, and walk through the row with the arrow keys. Make the window narrow. Then use VoiceOver in Safari and, if there is a Windows PC, NVDA.
- **Checklist:** M3 is understood as the middle button, or needs a hint; "↑ Wheel" and "↓ Wheel" are readable, also on Windows; the row on a line of its own from 15 buttons on looks right; the screen reader says "Mouse", each button's name, and the new number after − and +; "Change class" beside the heading looks right.

## 8. Ledger

**In T-09c1's PR**

1. T-09b1: `merged` ([#52](https://github.com/ulkden/wow-keybinder/pull/52)).
2. The row T-09c becomes two, both tier B:
   - **T-09c1** "Mouse row in core, and room for it", needs T-09b1, `in review` with the PR link
   - **T-09c2** "Mouse button row on the page", needs T-09c1, `todo`
3. T-09b2 needs T-09b1 and T-09c2. T-11a needs T-09a3b, T-09c2 and T-10a. "Resume here" names **T-09c2, then T-09b2**; the two tasks that wait for the owner stay.
4. Remove two nits: the one from T-08 about "Change class" and "Cancel", and the one for T-09c about `App.svelte` and the 35 px.
5. The nit for T-09c about 21 to 63 buttons is for T-09c2 now: use `stepMouseButtons`.

**In T-09c2's PR**

1. T-09c1: `merged`. T-09c2: `in review`, with its link. "Resume here" names T-09b2, then T-10a.
2. Remove the nit about 21 to 63 buttons.
3. New, for T-11a: record `stepMouseButtons` in the history. Test in the browser that undo removes a focused mouse button and the last one left gets the focus. Taking out the sentence below the keyboard brings the whole notice back at 1280 × 720 with 15 buttons or more: test it with 20.
4. New, for T-12a: test with the link `#BBIoA` (40 buttons) that the row shows 20, that + leaves the address as it is, and that − gives 19.
5. New, for T-14a: without `onstep`, `Keyboard` shows no − and +.

## 9. Choices made for the owner

None is hard to reverse. They are in the owner's review list too.

| Question | Options | Choice and reason | Settled by |
|---|---|---|---|
| One PR or two? | one of about 430 lines; two | Two: the limit is about 300 | the owner's word |
| How does the row fit at 1280 × 720? | a to e in section 2 | "Change class" beside the heading: enough room, nothing gets smaller, and the notice stays visible | the eye |
| What if the player has 15 buttons or more? | the row gets a line of its own; it scrolls sideways | A line of its own: every button is in view. Until T-11a the notice is then partly below the edge at 1280 × 720 | the eye |
| Where are − and +? | left of the row; between M5 and the wheel; right of the wheel; beside the modifiers | Left: they stay under the pointer while the row grows | the eye |
| How is the count changed? | − and +; a number field | − and +: one press each, and no wrong input | the owner's word |
| Do the arrow keys lead from the keyboard into the row? | no, the row is a Tab stop of its own; yes, both are one toolbar | No: the brief asks for a separate row, and from Esc, Tab is quicker than six presses of Down | a screen reader user |
| What are the buttons called? | M1 to M20; "Left Mouse Button" and so on, as in the game | M1 to M20, as in the brief. The issue in section 7 asks whether M3 needs a hint | the eye |
| What stands on the wheel's keys? | "↑ Wheel" and "↓ Wheel"; "Wheel Up" and "Wheel Down" | The sign first: with something assigned, only the first letters are visible | the eye |
| Does the page say so when a lowered count hides assignments? | no; "2 assignments hidden" beside the number | No: the brief says that they are hidden and kept, + shows them again, and undo comes with T-11a | the owner's word, in T-11a, when it can be seen |
| Can the count be changed in a layout of another game? | no; yes | No, like the class. It follows from the owner's answer on editing such layouts | that answer |
| A link has more than 20 buttons and the player presses −? | 19, and the link's number is gone; no change until 20 is reached | 19: the page shows 20, so one less is 19. Core was built for this | the owner's word |
| Who gets the focus when the focused button goes? | the last button that stays; the control | The last button: it is the nearest, and the player stays in the row | a screen reader user |

## 10. Confirmed and not

**Confirmed** with complete drafts of both PRs outside the repo (Svelte 5.63.0, axe 4.14.1, Playwright 1.66.1, three browsers, macOS):

- Types and lint are clean, and all unit and browser tests pass, for T-09c1 alone and with T-09c2. Initial JavaScript: 23.6 KB.
- The measurements of section 2, and criteria 10 to 12 in all three browsers.
- The changes of criteria 7 and 14 each fail a test. For the browser ones, Shift and Command were tried in Chromium only, "Change class" in all three browsers, and the rest in Chromium and Firefox. The missing `tabindex="-1"` fails in Firefox, in the keyboard's test at 320 px.
- Swapping the two bits in `layers.ts` fails no browser test, because everything on the page reads the same bits. Five unit tests catch it.
- "Wheel" fills its key. In Firefox it reaches 1 px into the space before the border.

**Unconfirmed**

- **What screen readers say** for the row, the status and an `aria-disabled` button. The issue settles it.
- **Scrollbars that take up room** (Windows, Linux). The 16 px above the row are by reasoning. The issue's narrow window shows it on Windows.
- **The width of "Wheel" and "Mouse buttons: 20" with the fonts of Windows and Linux.** If the text is wider, the row gets its own line one button earlier. So don't test at which count that happens.
