# T-09b: modifier buttons and layers

## 1. Goal, tier and split

The player turns Shift, Ctrl, Alt and Command on and off with buttons, and the drawn keyboard shows that combination's layer, 16 in all. T-09c and T-11a read the same layer.

**Tier B:** UI. No link or data depends on it, and all of it can change later.

**Marking the combinations that a system takes is a task of its own, T-09b2.** The brief asks for it, and the ledger and `docs/data-sources.md` give it to T-09b, so it stays under this number. But a draft of the buttons and layers alone comes to about 250 changed lines. The marks need a list of over 40 combinations, Apple's page read through, and a design for the sign.

| PR | What | Lines, about |
|---|---|---|
| **T-09b1** | The buttons, the layer on the keyboard, and a fix for the line below it. Sections 2 to 7 | 250 |
| **T-09b2** | Marks on the combinations that a system takes. Section 8 says what is known; its planner writes the spec | 250 |

T-09b2 comes after T-09c, because Ctrl+M1 is one of the combinations. T-09b1 uses the branch `feat/T-09b-modifier-layers`.

## 2. Files

| File | Change | Lines, about |
|---|---|---|
| `src/core/layers.ts` | `MODIFIER_NAMES`, `withModifiers` | 15 |
| `src/core/keys.test.ts` | A test for it, beside those of the layers | 15 |
| `src/ui/Modifiers.svelte` | New: the four buttons | 40 |
| `src/ui/App.svelte` | Holds the layer | 8 |
| `src/ui/Keyboard.svelte` | Reads that layer; the fix for the pointer | 15 |
| `src/ui/Key.svelte` | Gets its name from outside | 9 |
| `src/ui/Keyboard.test.ts` | Layers | 25 |
| `e2e/layers.spec.ts` | New | 60 |
| `e2e/keyboard.spec.ts` | What the new buttons change, and an open nit | 35 |
| `docs/plans/README.md` | Section 7 | 25 |

## 3. Design

### Core

```ts
export const MODIFIER_NAMES: Readonly<Record<Modifier, string>>; // Shift, Ctrl, Alt, Command
/** "Shift+Ctrl+Q", or "Q" on the base layer. Always in the order of `MODIFIERS`. */
export function withModifiers(layer: Layer, key: string): string;
```

It takes the key's name, not its id, so T-09c can use it for "Shift+M1".

### Where the layer lives

`App.svelte` holds `let layer = $state<Layer>(0)` and passes it to `Modifiers` and `Keyboard`. T-09c gives it to the mouse row in the same way.

- **It isn't part of the layout,** so not of the link and not of undo. A refresh starts on the base layer.
- It stays when the class changes, because the assignments do too.

### The buttons

`Modifiers.svelte` gets `layer` and `ontoggle: (modifier: Modifier) => void`. `App` answers with `toggleModifier`. It stands between "Change class" and the keyboard, also for an unknown class and for another game.

- A `<div role="group" aria-label="Modifiers">` with four `<button class="button" aria-pressed={hasModifier(layer, modifier)}>`, in the order of `MODIFIERS`.
- **Text and accessible name:** "Shift", "Ctrl", "Alt", "Command (Mac only)". The note is part of the button's text, so everyone sees and hears it.
- **Pressed** is what the theme already has: gold border, glow and tick, and `aria-pressed` for screen readers. The glow flares once, and not with reduced motion.
- **Layout:** `display: flex`, `flex-wrap: wrap`, `gap: var(--space-2)` (room for the ring), `margin-bottom: var(--space-4)`. At 320 px Command wraps onto a second line.
- **Tokens:** those of `.button` only. No new colour pair. `components.css` doesn't change.

### Keyboard path

Each modifier is a Tab stop of its own: Change class, Shift, Ctrl, Alt, Command, then the keyboard's one Tab stop. Enter or Space toggles it, and the focus stays on it. Toggling doesn't change which key Tab reaches.

Holding a real Shift key doesn't switch the layer, and neither does pressing the drawn Left Shift. That one is a key like any other.

### The keyboard

- `Keyboard.svelte` gets `layer: Layer`, required. **Both** places that read `slotOf(0, …)` use it: `bindable` for each key, and the line.
- **Name:** `Keyboard` passes `name={withModifiers(layer, box.name)}`, and `Key` uses that in `fullName(name, …)`. So a key is "Shift+Q" or "Shift+Q, Fireball (Rank 4)". The base layer isn't said. In `Key`, `box` is now `KeyBox & Pick<KeyName, 'label'>`.
- The line says the same name: "Shift+Q, macro Burst".
- **The label on the key stays "Q".** "Shift+Q" contains it as a word, so WCAG 2.5.3 holds; axe treats the plus as a space.
- **N8:** a `Key` still gets only its own assignment and strings, never the layout or the map. Toggling changes all 104 names, which can't be avoided; a drag doesn't toggle. Nothing else changes on a key whose assignment is the same.
- **Keep in `Key.svelte`:** `scroll-margin-inline`; `scrollIntoView` on focus only when `:focus-visible`; `focus()` on a click; one Tab stop.

### The first move of the pointer

From the review of PR #49: if the page never saw the pointer move, WebKit's own `pointermove` still takes the line from the focused key, once. In `pointerMoved`:

```ts
const { clientX: x, clientY: y } = event;
if (!pointerAt || (x === pointerAt.x && y === pointerAt.y)) return;
```

**Do it.** Tried in all three browsers with the build of section 5: the page's script held back, the mouse moved over the keyboard meanwhile, then only arrow keys at 640 px. In WebKit the line was wrong once without the fix, in three runs of three, and never with it.

**The cost:** the first real move that the page sees is ignored if nothing came before it; the second one counts. A hand on a mouse sends many, so nobody notices. Usually the way to the class button was already seen. It matters to browser tests that open a link: Playwright's `hover()` sends a single move, so they must move the mouse twice. That goes in the ledger for T-11a and T-12a.

Extend the comment above the function: the first position is only remembered, because it may be WebKit's own.

**Still open, by reasoning:** a zoom or a moved window changes the position without a move, so the line can be wrong once until the focus or the pointer moves. It goes in the ledger as a nit.

### Changes to `e2e/keyboard.spec.ts`

1. "is one Tab stop": `before` is the Command button now.
2. "a move changes two keys…": count `[aria-pressed]` inside the keyboard only.
3. "has its size…": Firefox reports the board as 285.99997 px high, because the board no longer starts at a whole pixel. Round position and size to 0.01 px. Don't move the page to suit the test.
4. The open nit: say that `RING = 6` is three times `--size-ring`, and use `room(…) >= RING` in the loop from F5 to F8 in place of `toBeInViewport`.

## 4. Acceptance criteria

**(U)** is a unit test, **(B)** a browser test on the page as it ships. **(H)** needs the build of section 5, because nothing can be assigned before T-11a.

1. (U) `withModifiers` gives "Q", "Shift+Q", "Ctrl+Alt+Page Up" and "Shift+Ctrl+Alt+Command+M1" for layers 0, 1, 6 and 15, and 16 different names for the 16 layers.
2. (B) In the editor, a group named "Modifiers" holds four buttons: "Shift", "Ctrl", "Alt", "Command (Mac only)". At first none is pressed.
3. (B) Each of the 16 combinations of pressed buttons gives the keys the matching names. With all off again, Esc is "Esc".
4. (B) Enter and Space toggle a button, the focus stays on it, and the keyboard's Tab stop doesn't move.
5. (B) In Chromium and Firefox, Tab goes from Command to the keyboard and Shift+Tab goes back, at 1280 and 320 px.
6. (B) The layer stays when the class changes. After a reload it is the base layer.
7. (U) With assignments on three layers, `Keyboard` shows only those of the layer it is given, in names and short texts.
8. (H) On layer 1, the line says "Shift+Q, macro Shifted" for Q under the pointer, and also with the focus on it. After Ctrl is toggled too, by `click()` in a script so that the focus stays on Q, the line is empty; after Ctrl is off again, it is back.
9. (H) One press of a modifier changes `aria-pressed` on one button, the names of the 104 keys, what stands on keys whose assignment differs, and the line. Nothing else.
10. (H) The case of "The first move of the pointer" is right in WebKit, and the second real move of the mouse takes the line over in all three browsers.
11. (B) axe finds nothing with all four modifiers on. At 1280 × 720 the notice is still wholly visible, and at 320 px the page doesn't scroll sideways.
12. By reading: the points under "Keep in `Key.svelte`"; no `Key` gets the layout or the map; no `slotOf(0` is left in `src/ui/` outside the tests; nothing is stored (N2).
13. Each of these makes a test fail, and the tester restores the file after each. In `npm test`: the keys read layer 0; the names lack the modifiers; the order of the modifiers reversed. In `npm run e2e`, after a build: no `aria-pressed`; the layer set to 0 when a class is chosen; no `role="group"`.
14. The initial JavaScript is under 25 KB gzipped.
15. `components.css`, `tokens.css`, `components.spec.ts`, `class-page.spec.ts`, `names.spec.ts`, `src/core/layout.ts`, everything about links, `package.json`, the lockfile and the configuration files are unchanged.
16. The ledger is as section 7 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

**No committed test catches the line reading layer 0,** because no key has an assignment on the page as it ships. Criterion 8 checks it now, and T-11a makes it a browser test (section 7).

### Tests

- **Unit:** criterion 1 in `keys.test.ts`; criterion 7 in `Keyboard.test.ts`, for layers 0, 1 and 11, with macros on Q on layers 0 and 1 and on W on layer 11. The present cases pass `layer: 0`.
- **Property:** none. The existing tests of `toggleModifier` go through all 16 layers, and so does criterion 1.
- **Browser** (`e2e/layers.spec.ts`): criteria 2 to 4, 6 and 11. For criterion 3, press one button at a time in the order of a Gray code (step `n` presses the button at the lowest set bit of `n`, at most the fourth), and compare three keys each time, such as Esc, Page Up and Num Pad Period. Sixteen steps meet every combination once and end with all off. Save a picture with all four on for the design review. Criterion 5 is in `keyboard.spec.ts`.

## 5. The tester's build

As in section 4 of [the T-09a3 spec](T-09a3-assigned-keys.md), with one difference: `put` assigns to the layer that is on.

```ts
// in src/ui/App.svelte, below `let layer = …`; import assign and slotOf too
(window as any).put = (key: any, it: any, on: any = layer) =>
  (layout = assign(layout, slotOf(on, key), it));
```

Build into a folder outside the repo, restore both files at once, and never commit them. For criterion 8, press Shift and run `put('KeyQ', { kind: 'macro', name: 'Shifted' })`.

For criterion 10, in Playwright at 640 px: hold the request for `index-*.js` back with `page.route`, open the link, move the mouse to where D will be, wait, and let the request go. Leave the mouse there and put a macro on every key of the row. Focus A by script and press Right until the keyboard has scrolled. The line must always name the focused key; without the fix, it named F while the focus was on Enter. Check that the mouse really was over a key.

## 6. Out of scope, and what only a person can check

**Out of scope:** marks (T-09b2), the mouse row (T-09c), assigning, clearing and reset (T-11a), switching the layer with real keys, showing how many assignments each layer has, the layer in the link, and the phone view (T-14a).

**Two `manual-test` issues.** Neither holds up the merge.

1. **The page.** *Expected:* it is clear which layer is shown, and that Command is only for the Mac. *Steps:* open the live page, choose a class, press the modifiers in several combinations, by mouse and with Tab and Space. Then with VoiceOver in Safari and, if there is a Windows PC, NVDA. *Checklist:* a pressed button is easy to tell from one that isn't; the screen reader says "Modifiers", the button and whether it is pressed; "Shift+Q" and "Shift+Ctrl+Alt+Command+Q" are understandable; at a narrow width the buttons wrap well.
2. **The game** (open since T-03, in `docs/data-sources.md`). *Expected:* unknown. *Steps:* bind a function to a free key and nothing to Shift, Ctrl and Shift+Ctrl with it, then press all three. Then bind another function to Shift with it and press Shift+Ctrl. Put the old bindings back. *Checklist:* does a combination with nothing on it do what the plain key does? Does Shift+Ctrl do what Shift does? On macOS or Windows?

## 7. Ledger, in T-09b1's PR

1. T-09a3b: `merged` ([#49](https://github.com/ulkden/wow-keybinder/pull/49)).
2. The row T-09b becomes two, both tier B:
   - **T-09b1** "Modifier buttons and layers", needs T-03 and T-09a2, `in review` with the PR link
   - **T-09b2** "Marks on combinations that a system takes", needs T-09b1 and T-09c, `todo`, in the row after T-09c
3. T-09c needs T-09b1. "Resume here" names **T-09c, then T-09b2**; the two tasks that wait for the owner stay.
4. "Done when", new: "**T-09b2:** a combination that the game refuses or a system takes is marked with the system's name, and can still be assigned."
5. Remove three nits: the two "For T-09b" (the name with a modifier, and layer 0 in two places), and the one "For the next change to `e2e/keyboard.spec.ts`".
6. New, for T-09b2: `docs/data-sources.md` says "T-09b" for the marking rule, for reading Apple's page and for the unconfirmed plain binding. T-09b2 does the first two; the third is the second issue of section 6. Section 8 of this spec has what is known.
7. New, for T-09c: `App.svelte` holds the layer, and `withModifiers` names a button, as in "Shift+M1". At 1280 × 720 only about 35 px are left below the notice, and `class-page.spec.ts` wants it wholly visible, so the mouse row won't fit without a decision about that.
8. The nit for T-11a about criteria 6 to 11: add criteria 8 to 10 of this spec, the first of them because no test catches the line reading layer 0. Add that a browser test which opens a link must move the mouse twice before the line follows it, because the first move only sets the position.
9. New, for T-12a: the same about two moves. The layer isn't in the link, so a refresh shows the base layer.
10. New, for T-11a: if the second issue of section 6 shows that an empty combination does what the plain key does, the line could say so.
11. New, from T-09a3b: after a zoom or a moved window the line can be wrong once (`pointerMoved` in `Keyboard.svelte`). By reasoning, not tested.

## 8. T-09b2: what is known

Not a spec. For its planner:

- **The list** is the table under "Modifier limits" in `docs/data-sources.md`, and Apple's page has more Command shortcuts. It belongs in `src/core/`, by layer and key, with the system and what the system does with it. It is written by hand from documentation, so it doesn't go in `src/data/`.
- **Settled by the owner:** marked with the system's name, and still assignable. No whole layer is blocked.
- **To decide:** the sign on the key (the rank is at the bottom right, the tick at the top right), whether the name says it ("Ctrl+Up Arrow, taken by macOS"), what the line says for an empty marked key, and whether tested and only documented rows look the same. `--color-text-warning` is meant for this, always with words or a sign; the token test must have its pair with the well.
- **To check:** the drawn modifier keys themselves, such as "Shift+Left Shift", which T-04 left to this task; and Shift with the number pad on Windows, where Num Lock may turn "Shift+Num Pad 1" into End (unconfirmed).

## 9. Decisions taken without the owner

None is hard to reverse. They go in the owner's review list too.

| Question | Options | Choice and reason | Settled by |
|---|---|---|---|
| Do the marks come with the buttons? | both in one PR of about 500 lines; marks as T-09b2, after the mouse row; marks after T-11a | T-09b2, after the mouse row: the limit is about 300 lines, and Ctrl+M1 needs the row. T-11a doesn't wait for it, but it comes first in the ledger | the owner's word |
| How is Command labelled as Mac only? | "Command (Mac only)" on the button; a note beside it; the sign ⌘ | On the button: seen and heard by everyone, and it can't get separated when the row wraps | the eye, in the first issue |
| In which order are modifiers named? | Shift, Ctrl, Alt, Command; the game's Alt, Ctrl, Shift; Windows' Ctrl, Alt, Shift | Shift, Ctrl, Alt, Command: the order of the buttons and of the brief | the owner's word |
| Is each modifier a Tab stop? | yes; one stop for all four, with arrow keys | Yes: four plain buttons need no explanation. The arrow keys belong to the keyboard | a screen reader user, in the first issue |
| Does holding a real Shift key switch the layer? | no; yes | No: the brief asks for toggle buttons, browsers and screen readers use these keys themselves, and Command+Tab would leave a layer stuck | the owner's word |
| Is the layer shown anywhere but on the buttons? | no; a heading such as "Shift+Ctrl" over the keyboard; on each key | No: the buttons are right above the keyboard, and each key's name says it | the eye, in the first issue |
| Does the layer survive a change of class, and a refresh? | both; only a change of class; neither | Only a change of class. The link is the only save, and it holds the layout, not the view | the owner's word |
| What does a key with nothing on this layer show? | nothing; the base layer's assignment, faded | Nothing: we don't know yet whether the game falls back to it | the second issue |
| The first move of the pointer? | ignored, only its position is kept; counted, as now | Ignored: it fixes WebKit, and a real mouse sends more | tried, section 3 |

## 10. Confirmed and not

**Confirmed** with a complete draft outside the repo (Svelte 5.63.0, axe 4.14.1, Playwright 1.66.1, three browsers, macOS):

- Types, lint and unit tests are clean, and all 125 browser tests pass; 4 are skipped in WebKit. Initial JavaScript: 23.1 KB.
- Before the changes to `keyboard.spec.ts`, "has its size" failed in Firefox every time, by 0.00003 px. That's change 3 in section 3.
- The reload of criterion 6, though the draft's tests lack it: add it. Criteria 8 and 9, in all three browsers, and the WebKit case of criterion 10 with and without the fix.
- The changes named in criterion 13 each fail a test. The three for `npm run e2e` were tried in Chromium only. Reading layer 0 for the line fails none.

**Unconfirmed**

- **How screen readers say "Shift+Q".** The first issue settles it. If the plus is a problem, only `withModifiers` changes.
- **What the game does with an empty combination.** Forum posts about `[mod:shift]` macros suggest that the plain key fires. The second issue settles it.
