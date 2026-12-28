# T-11b: drag and drop

## 1. Goal, tier and split

With the mouse, the player drags an entry of the menu or of the search results onto a key or mouse button, and one key onto another to swap them. It is the third way of assigning, beside click and keyboard, and gives the same result.

**Tier B:** UI over functions that exist (`put` and `swapKeys` in `src/ui/App.svelte`). `src/core/`, `src/data/`, the link format, the tokens and the dependencies don't change. **No new ADR:** ADR 0002 already decides on pointer events in our own code.

**Two PRs,** because the whole comes to about 450 changed lines without documents:

| Row | What it brings | Needs | Lines, about |
|---|---|---|---|
| **T-11b1** Drag an entry onto a key | `Drag.svelte`, the label that moves with the mouse, the mark on the key, cancelling | T-11a4b | 320: 150 of code, 170 of tests |
| **T-11b2** Drag a key onto another | The swap by dragging | T-11b1 | 125: 35 of code, 90 of tests |

Checked against `main` at `1a9a938` on 2026-12-28, with a draft of both parts that was built, tried in Chromium and Firefox and thrown away. All existing tests passed with it unchanged. **WebKit was not run.**

> **Never run WebKit on this Mac** (owner, 2026-12-28): no `--project=webkit`, no plain `npm run e2e` or `npx playwright test`, no script that launches it. Locally: `npx playwright test --project=chromium --project=firefox`. CI covers WebKit. Look at `uptime` before trusting a timeout, give every wait loop a time limit, and leave nothing running in the background.

## 2. How dragging works (both parts)

| Question | Answer | Why |
|---|---|---|
| Pointer events or HTML5 drag and drop? | Pointer events, listened to on the window, without `setPointerCapture` | ADR 0002. HTML5 dragging draws its own picture and hides the pointer's moves. With capture, every event would name the element where the drag began, not the key under the mouse. A pressed mouse button keeps sending moves without it |
| Mouse, touch, pen? | Only `pointerType === 'mouse'`, main button | A finger or a pen that moves on the menu scrolls it, and that must stay. Two taps assign. So no `touch-action` and no touch listener anywhere |
| When does a press become a drag? | After 5 px from where it began. Below that it is a click, as now | Room for a shaky click |
| The click that follows a drag | Presses nothing, whatever is under the mouse | Dropped where it began, a key or an entry would be selected otherwise |
| A key that has something on it | An entry replaces it, as a click does. A key swaps with it (T-11b2) | The brief |
| Dropped anywhere else | Nothing changes: menu, gap between keys, page, outside the window | "A cancelled drag changes nothing" |
| Escape | Ends the drag and only that: search text, selection and a waiting swap stay | One press, one step back |
| `pointercancel`, the window's `blur` | End the drag, nothing changes | |
| A release that the page didn't see | The next `pointermove` without the main button in `buttons` ends the drag | Replaces "lost capture": there is none. Also covers a context menu |
| Any edit or undo meanwhile (Ctrl+Z) | Ends the drag | What is dragged may be gone |
| Which layer? | The one that shows at the drop. The label follows a change at once | The layer can change by keyboard during a drag. `put` and `swapKeys` already use the shown layer |
| Undo | One step for each drop, none if nothing changed | `record` does it |
| Selection before a drag | Stays during the drag, and after a cancelled one, a waiting swap too | |
| Selection after a drop | Nothing is selected, a waiting swap ends | `finish` does it, as for a click |
| Selected text | A press of the main mouse button on a button of the editor clears it (T-11b2), except while the search field has the focus. The class page has no `Drag`, so nothing changes there | Otherwise WebKit tries a drag of the text and sends no click |
| Focus | Stays where the press put it. It never moves to the target | As in T-11a |
| The key isn't in view | The wheel or trackpad scrolls during the drag, and the key that comes under the mouse becomes the target. No scrolling at the edges | From 1280 px the whole keyboard is in view. Below that, the keyboard can be scrolled first, because the menu stays beside or above it |
| Screen readers | The message after a drop is the one of a click: "Fireball (Rank 12) is on Q." or "Swapped Q and W." Nothing is announced during the drag or when it is cancelled | A text for each key that is passed would be noise. Dragging needs a mouse; the other two ways don't |
| Motion | None: no transition or animation. The label is where the mouse is | N5 |
| Macro/Generic, food, water | They aren't in the menu yet, so nothing can be dragged. T-11c decides, see the ledger notes | |

**How the target shows (N5):** the key has a second, **dashed** outline in `--color-text`, a shape that neither the solid focus ring nor a selected key has, and the label says it in words: "Fireball (Rank 12) on Shift+Q". No glow.

**Colours:** text on page, panel and well, all in `tokens.test.ts`. The label is a `.panel` with its border. No new token or pair.

**Keyboard path and names:** unchanged. No new Tab stop. The label is `aria-hidden="true"`, and no key gets another name or role.

## 3. T-11b1: drag an entry onto a key

| File | Change |
|---|---|
| `src/ui/Drag.svelte` (new) | The whole drag: state, window handlers, label |
| `src/ui/App.svelte` | `grabEntry`; `drag?.cancel()` in `edit` and `undoEdit`; `<Drag>` |
| `src/ui/Bindables.svelte` | `ongrab` |
| `src/ui/Keyboard.svelte`, `src/ui/Key.svelte` | `dropKey`, `isTarget`, `data-key`, the dashed outline |
| `e2e/drag.spec.ts` (new) | See "Tests" |

### `Drag.svelte`

```ts
/** What is dragged. The functions are asked again on each key, so a new layer counts at once. */
export interface Load {
  /** What letting go here would do, or without a key only what is dragged */
  text: (key: KeyId | undefined) => string;
  drop: (key: KeyId) => void;
}
export function grab(event: PointerEvent, load: Load): void; // for `onpointerdown`
export function cancel(): void;
export const target = () => over; // the key under the mouse, during a drag
```

- **State:** `held` (the load and where the button went down; not reactive), `load` and `at` (`$state.raw`, set once it is a drag), `over`, and `hasDragged` (not reactive). `cancel` empties the first, second and fourth, not `hasDragged`.
- **`moved`**, on the window's `pointermove` **and `pointerover`**. The second comes when the wheel scrolls another key under a mouse that rests. In this order: nothing held, return; on `pointermove` only, main button not in `buttons`, `cancel()` (WebKit can send 0 on `pointerover` after a scroll); not yet a drag and less than 5 px (`Math.hypot`), return; otherwise set `load`, `hasDragged`, `at` and `over`.
- **The key** is `event.target.closest('[data-key]')?.dataset.key`, if the target is an `Element`. Outside the window the target is the document, so there is none.
- **`pointerup`:** read the key from this event, `cancel()`, then `drop(key)` if there was a drag and a key.
- **`onpointerdowncapture`:** `cancel()` and `hasDragged = false`, for every pointer. It runs before the `onpointerdown` of an entry, which calls `grab`.
- **`onclickcapture`:** `stopPropagation()` if `hasDragged` and `event.detail > 0`. With `detail` 0 it is Enter or Space, which must work after a drag even without a new press. `ignoreStrayClick` in `App.svelte` stays as it is and runs too, because both are on the window.
- **`onkeydowncapture`:** Escape during a drag: `preventDefault()`, `stopPropagation()`, `cancel()`. The second is for the search field, which would clear its text. In WebKit it can still have the focus.
- **`onpointercancel` and `onblur`:** `cancel`.

**The label:** `<div class="panel" aria-hidden="true">` with `load.text(over)` as text (N3), only during a drag.

- `position: fixed`, `z-index: 2` (a focused key has 1), `pointer-events: none` (or it would be the target itself), `width: max-content`, `max-width: min(20rem, 50vw - var(--space-3))`, padding `--space-1` and `--space-2`.
- `style:left` and `style:top` at the mouse. `style:translate` puts it towards the middle of the window, so that it is never cut off: `-100%` in the right or lower half, otherwise `var(--space-3)`, so that the arrow doesn't cover the text. Use `style:` directives, because the content security policy blocks a `style` attribute.

### `App.svelte`

```ts
function grabEntry(event: PointerEvent, entry: EntryRef) {
  const name = () => describe(entry, data?.names).name;
  drag?.grab(event, {
    text: (key) => (key ? `${name()} on ${nameOf(key)}` : name()),
    drop: (key) => put(key, entry),
  });
}
```

- `let drag = $state<Drag>()`. In the editor's branch, inside `<main>` after `.columns`: `{#if gameKnown}<Drag bind:this={drag} />{/if}`. `Keyboard` gets `dropKey={drag?.target()}`.
- `drag?.cancel()` first in `edit`, and in `undoEdit` before `edits` changes.
- `put` stays the only caller of `assign`.

### `Bindables.svelte`, `Keyboard.svelte`, `Key.svelte`

- `Bindables`: `ongrab: (event: PointerEvent, entry: EntryRef) => void`, called with `{ kind, id }` in the `onpointerdown` of an entry. The snippet `rows` serves groups and results alike. Fold buttons aren't dragged.
- `Keyboard`: `dropKey?: KeyId | undefined`, passed on as `isTarget={dropKey === box.key}`. **No `Key` gets the layout, the map or the dragged entry (N8).**
- `Key`: `isTarget: boolean` gives the class `target`. `data-key={box.key}` goes **after** `aria-label`: `Keyboard.test.ts` expects `aria-label` right behind `class`.
- The style, in `Key.svelte`: `.slot.target { z-index: 1; outline: var(--size-ring) dashed var(--color-text); outline-offset: 1px; }`. It wins over the focus ring while the key is the target.
- **Keep in `Key.svelte`:** `scroll-margin-inline`, `scrollIntoView` on focus only when `:focus-visible`, `focus()` on a click, one Tab stop, the check of `event.detail`.
- **Don't touch** `ignoreStrayClick`, `firstPressed`, `keepFocus`, `pointerMoved` and `pointerAt`. During a drag the line below the keyboard goes on naming what is on the key under the mouse, so it shows what would be replaced.

### Acceptance criteria

1. Fireball dragged from its group onto Q gives the same as a click on Q and then on Fireball: name, short text and rank on the key, "Fireball (Rank 12) is on Q.", nothing selected. The same from the search results, with a lower rank, on a mouse button, and on a layer with Shift. On a key with something else it replaces that. Each is one step to undo.
2. During the drag the label says "Fireball (Rank 12)", and over a key "Fireball (Rank 12) on Q". Exactly the key under the mouse has the dashed outline; over a gap or outside the keyboard no key has it. After the drop, label and outline are gone.
3. If "Shift" is turned on by keyboard or script during the drag, the label says "on Shift+Q", and the entry goes there.
4. These change nothing in the layout, the selection, the message or the steps to undo: Escape, `pointercancel`, `blur` of the window, a move without the main button, a drop outside the keyboard, a drop on the entry itself. Neither moving on nor the release that follows does anything. The next Enter on a key works.
5. Escape during a drag leaves the text of the search field, with the focus in it too, and a selected key.
6. Ctrl+Z during a drag takes back a step and ends the drag.
7. A press that moves 3 px is a click. Touch and pen never start a drag. By reading: there is no `touch-action` and no touch listener.
8. **N8:** while the mouse goes over keys, only the label, the line below the keyboard and the `class` of the key that is left and the key that is reached change. The drop changes only what a click would, and removes the label.
9. At 1024 px, the wheel scrolls the keyboard during a drag. The key that comes under the resting mouse is the target and takes the drop.
10. The label is wholly in the window over Esc, Num Pad Minus, Num Pad Enter and M1, with "EZ and SAF Field Transporter: Mt. Hyjal" and all four modifiers. The size of `<main>` doesn't change during a drag. axe finds nothing during one.
11. Dragging works after Ctrl+A or Command+A, and no text is selected by a drag.
12. By reading: `put` is the only caller of `assign`; the points under "Keep" and "Don't touch"; no animation; nothing is stored (N2); another game has no `Drag`.
13. Each of these makes a test fail, after a build: the click after a drag isn't stopped; `event.detail` isn't asked there; the threshold is 0; `buttons` isn't asked; no `onblur`; no `onpointercancel`; no `stopPropagation` for Escape; no `onpointerover`; the pointer type isn't asked; `undoEdit` doesn't cancel; every key is a target during a drag.
14. All existing tests pass unchanged. The initial JavaScript is under 31 KB gzipped (the draft with both parts: 29.8). `./scripts/gate.sh` passes, in a quiet session with `env -u KEYBINDER_ORCH_QUIET`, and in CI `e2e` in three browsers.

### Tests

- **Unit and property:** none new. Core doesn't change, and rendering on the server has no pointer.
- **Browser** (`e2e/drag.spec.ts`), with `page.mouse` and helpers of its own:
  - A helper that moves: `scrollIntoViewIfNeeded()` first (Scorch is below the visible part of the list at 720 px, and without it the press misses), then to the middle in some steps.
  - Criterion 4: a loop over the endings, with a key selected before. Send `pointercancel`, `blur` and the move with `buttons: 0` as events on the window. Don't move the real mouse outside: Playwright's Firefox then reports `buttons` 0.
  - Criterion 5: `field.focus()` in the middle of the drag.
  - Criterion 7: the 3 px on an entry **and** on a key; the types with `dispatchEvent` on an entry (`pointerdown`, then `pointermove` with `buttons: 1`), and `mouse` as the counter-check.
  - **Criterion 8, how N8 is measured:** `watchChanges` from `checks.ts` during a drag over Q, W and E. The changes that end in " class" are exactly Q, W, W, E. All others belong to the label or the line. Then the drop: the changed names are the target key, the message, "Reset", the line, and `<main>`, which loses the label and which `watchChanges` names by its whole text.
  - Criterion 9: at 1024 × 720 stop on T, `page.mouse.wheel(300, 0)`, and compare the target with `.slot:hover`.
  - Pictures for the design review at 1280 px: over Q, over Num Pad Enter, over M1.
- **Time:** the draft's 21 tests for both parts and two browsers took 11 seconds.

### Ledger, in this PR

1. The row T-11b becomes the two of section 1, tier B: T-11b1 `in review` with its link, T-11b2 `todo`. T-11a4b is `merged` ([#73](https://github.com/ulkden/wow-keybinder/pull/73)). "Resume here" names **T-11b2**. "Done when" for T-11a1–c stays.
2. New, for T-11c: dropping the Macro entry on a key (`grabEntry` in `src/ui/App.svelte`) must open the dialog for that key, as pressing the entry with the key selected does. Until the dialog is confirmed, nothing changes. A "Food" or "Water" entry goes on the key at once. The drag must also end or not start while the dialog is open.
3. New, for T-13a: an icon in a row or on a key needs `draggable="false"`, or the browser drags the picture and sends `pointercancel`. Test a drag that starts on the icon.

### What only a person can check

One `manual-test` issue, with this PR. It doesn't hold up the merge. T-11b2 adds its points in a comment.

*Expected:* dragging feels as in the game. *Steps:* on the live page, choose a class and drag about ten entries onto keys and mouse buttons, some from the search results, in Chrome, Firefox and Safari, on Windows too if you can.

- [ ] It is clear which key takes the entry, and the label doesn't hide what you look for
- [ ] No click turns into a drag by accident, and a drag starts soon enough
- [ ] Each browser: hold the button, leave the window and come back. The drag goes on, or it ends and nothing has changed
- [ ] Each browser: let go outside the window. Nothing changes, and the next click works
- [ ] With a window narrower than 1280 px: scroll with the wheel or trackpad during a drag
- [ ] In Safari in full screen, Escape ends the drag and not the full screen
- [ ] On a touch screen (tablet or laptop) and with a pen: the menu scrolls as before, and two taps assign
- [ ] It is right that dropping beside the keyboard changes nothing
- [ ] Windows, high contrast on: the dashed outline shows

## 4. T-11b2: drag a key onto another

| File | Change |
|---|---|
| `src/ui/Drag.svelte` | `fits` in `Load` |
| `src/ui/App.svelte` | `grabKey`; `fits` in `grabEntry` |
| `src/ui/Keyboard.svelte`, `src/ui/Key.svelte` | `ongrab`, called by the key's `onpointerdown` |
| `e2e/drag.spec.ts` | See "Tests" |

```ts
/** False for the place that it comes from */
fits: (key: KeyId) => boolean; // in Load; always true for an entry

/** A key with something on it. It is taken from the layer that shows now. */
function grabKey(event: PointerEvent, from: KeyId) {
  const on = layer;
  const bindable = layout.bindings.get(slotOf(on, from));
  if (!bindable) return;
  drag?.grab(event, {
    text: (key) =>
      key ? `Swap ${nameOf(from, on)} and ${nameOf(key)}` : describe(bindable, data?.names).name,
    fits: (key) => key !== from || layer !== on,
    drop: (key) => swapKeys(from, on, key),
  });
}
```

- **An empty key can't be dragged.** A press on it that moves stays a press: released on the same key, it selects it, as today.
- **Dropped on an empty key,** the assignment moves there. Label and message still say "Swap" and "Swapped", as the "Swap" button does.
- **The place it comes from** is the key **and** its layer. On that place there is no target, and a drop changes nothing. The same key on another layer is another place: Q can be swapped with Shift+Q.
- In `Drag.svelte`, the target is a `$derived` that asks `fits`, so that it follows a change of layer while the mouse rests; `target()` and the label use it. The release asks `fits` again.
- `Keyboard` gets `ongrab?: ((event: PointerEvent, key: KeyId) => void) | undefined`. `App` passes it only when `gameKnown`, as `onpress`.
- `swapKeys` stays the only caller of `swap`. It works for every kind, also `macro` and `unknown`.

### Acceptance criteria

1. Q (Fireball) dragged onto M4 (Scorch) gives the same as the "Swap" button: "Swapped Q and M4.", both exchanged, nothing selected, one step to undo. The label says "Swap Q and M4". On an empty key, the assignment moves there.
2. With "Shift" turned on during the drag, E can go on Shift+W and on Shift+E.
3. Dropped where it began, after passing other keys, nothing changes and the key isn't selected. On that place there is no outline, and the label says only what is dragged. The other ways of cancelling in criterion 4 of section 3 hold for a key too.
4. A press on an empty key that moves shows no label. Released on the same key, it selects it.
5. Ctrl+Z during a drag that takes away what is dragged ends the drag, and the release changes nothing.
6. **N8:** dragged from Tab over Q and W to E, only the `class` of the passed keys, the label and the line change. The drop changes only Tab and E, the message, the line and the label.
7. By reading: `swapKeys` is the only caller of `swap`; section 3's "Keep" and "Don't touch"; another game passes no `ongrab`.
8. Each of these makes a test fail, after a build: `swapKeys` gets the shown layer for the first key; `fits` isn't asked at the release.
9. Existing tests pass unchanged, except in `drag.spec.ts`: tests may gain cases, and the two that send events for the mouse give them its `pointerId`, because a drag now ignores the moves and releases of other pointers. Gate and CI as in section 3.

### Tests

Browser only, in `e2e/drag.spec.ts`: criteria 1 to 6. For criterion 2, press "Shift" with `element.click()` in a script. For criterion 3, the loop of T-11b1 gets a second source. A picture at 1280 px of a drag from Num Pad Enter to W.

### Ledger, in this PR

1. T-11b1 is `merged`, T-11b2 `in review` with its link. "Resume here" names **T-11c**.
2. Remove the note "For T-11b: `put` in `src/ui/App.svelte`…".

### What only a person can check

A comment on the issue of T-11b1:

- [ ] Swapping by dragging works as you expect from the action bars, also onto an empty key
- [ ] "Swap Q and E" is right as a text when E is empty
- [ ] It isn't missed that dragging a key off the keyboard doesn't clear it, as it does in the game

## 5. Out of scope

Dragging by touch or pen, scrolling at the edges, clearing a key by dragging it away, copying with a modifier held, dropping on a modifier button to change the layer, dragging in a layout of another game, icons in the label (T-13a), macros, food and water (T-11c), hiding the editing on a phone (T-14a).

## 6. Choices made for the owner

None is on the "Always the owner's" list: the brief asks for dragging and leaves these open, and each can be undone.

| # | Question | Options | Choice and reason | To undo |
|---|---|---|---|---|
| 1 | Can a finger or a pen drag? | no, two taps assign; yes, after a long press | No: the menu keeps scrolling, two taps are quicker, and only a person with a device could test it. It can be added later | a task of its own |
| 2 | A key dragged off the keyboard? | nothing changes; the key is cleared, as in the game | Nothing: a slip would lose an assignment, and "Clear key" and Delete exist | one branch in `Drag.svelte` |
| 3 | Does the page scroll at its edges during a drag? | no, the wheel does it; yes | No: from 1280 px everything is in view | about 100 lines with tests |
| 4 | How does the target show? | dashed outline and words; also a sign on the key | Outline and words: a sign would cover label or rank | one rule in `Key.svelte` |
| 5 | Does the message at the start mention dragging? | no; yes | No: players try it anyway, and it wouldn't be true on a touch screen | one sentence, and two tests |
| 6 | One PR or two? | one of about 450 lines; two | Two | – |

## 7. Confirmed and not

**Confirmed with the draft,** in Chromium and Firefox on macOS: the criteria that a browser can show, except those listed below; each change in the lists of what makes a test fail; a list that scrolls by touch (Chromium). Types, lint, unit tests, build and budget were run one by one, not the gate as a whole.

**Unconfirmed:**

- **Three cases that were tried with a dragged key only,** not with an entry: a layer that changes during the drag (section 3, criterion 3), and what a drop changes (criterion 8: with an entry, "Reset" is enabled by the first assignment). The code is the same. The third is section 4's criterion 4, tried only with small moves and not as a drag back to the same empty key. The tests settle all three.

- **WebKit.** Four things to watch in CI: `pointerover` after the wheel scrolls under a resting mouse; the click after a drag; no focus on a pressed key, so expect none in a test; dragging after Command+A. If `pointerover` doesn't come, let the test move the mouse by 1 px in WebKit only, and say so in the PR: the release reads the key from its own event anyway. If selected text starts the browser's own drag, prevent `dragstart` on the window. The draft had that, and no test in Chromium or Firefox needed it.
- **A real mouse that leaves the window,** above all in Firefox. The issue settles it. In the worst case the drag ends and nothing changes.
- **T-11b1 without T-11b2:** the draft had both parts at once. The line counts of the two are estimates.
