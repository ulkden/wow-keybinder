# T-11d: Faded assignments of the plain key, and a note on hidden ones

## 1. Goal and tier

On a layer such as Shift, a key with nothing of its own shows, faded, what the plain key does. When a lowered mouse count hides assignments, the mouse row says how many.

Both are [the owner's decisions](owner-decisions.md). The task doesn't wait for [#51](https://github.com/ulkden/wow-keybinder/issues/51).

**Tier B:** UI and three small pure functions. The link format, the address, the data, the tokens and the dependencies don't change. **No ADR:** all of it is easy to undo.

**Two PRs,** in this order, each mergeable alone. The spec expected one of about 340 changed lines without documents, but the finished work came to 468, over the limit of 400.

| | T-11d1 | T-11d2 |
|---|---|---|
| What | The faded assignments, the line's kept room, and the line in `App.svelte` | The hidden note: `countHidden`, `.numbers`, `.hidden` |
| Criteria | 1 to 8, 12, and 13 with faded keys | 9 to 11, and 13 with the note |
| Unit tests | `plainOf`, `fullName`, the changed one in `Keyboard.test.ts` | `countHidden` and its property, the live regions in `Keyboard.test.ts` |
| Browser tests | 1 to 3, 6, 7 and 9, and the changes to existing tests | 4, 5 and 8 |
| Section 6 | 1 to 3, and the comment on #51 | 4 and 5 |

Criteria 14 and 15 hold for both.

Checked against `main` at `059e92f` on 2026-12-28 with a draft in a scratch folder, run in Chromium and Firefox. "In the draft" below refers to it. **WebKit was not run.**

> **Never run WebKit on this Mac:** no `--project=webkit`, no plain `npm run e2e` or `npx playwright test`. Locally: `npx playwright test --project=chromium --project=firefox`. CI covers WebKit.

## 2. Files and design

### What a faded key is

A faded assignment **isn't an assignment of that layer**. Everything treats the key as empty:

| Action on Shift, with only plain Q bound | Result |
|---|---|
| Select Shift+Q | "Shift+Q is selected. Choose what goes on it." |
| "Clear key", "Swap" | Stay disabled |
| Delete, Backspace | Nothing |
| Drag from it | Nothing starts |
| Drop on it, or choose it as the second key of a swap | Works as on any empty key |
| Choose "Macro" for it | The dialog starts empty, not with the plain key's macro |
| Clear an own assignment of Shift+Q | "Shift+Q is empty." The plain key's one appears, faded |

`isFilled`, `grabKey` and `macroOn` already read only the layer's own slot, so none of this needs new code. It needs tests.

- **Only the plain key counts.** Shift+Ctrl+Q never shows what Shift+Q does.
- **"!"** stays for the combination's own system note. The plain key's note isn't shown.
- **"?"**: a plain assignment that the page doesn't know shows a faded "?". `unknownNote` already counts it, so it doesn't change.
- **While the names load,** the faded text is "…", as for an own assignment.

### `src/core/layout.ts`

```ts
/**
 * What the plain key does, for a combination with nothing on it. It isn't an assignment of that
 * layer: it can't be cleared, swapped or dragged there.
 */
export function plainOf(bindings: Layout['bindings'], layer: Layer, key: KeyId) {
  return layer === 0 || bindings.has(slotOf(layer, key)) ? undefined : bindings.get(slotOf(0, key));
}

/** How many assignments, of all layers, are on mouse buttons above the count. */
export function countHidden({ mouseButtons, bindings }: Pick<Layout, 'mouseButtons' | 'bindings'>) {
  const hidden = MOUSE_BUTTONS.slice(mouseButtons);
  return LAYERS.flatMap((on) => hidden.filter((key) => bindings.has(slotOf(on, key)))).length;
}
```

`countHidden` doesn't count `onUnknownKeys`: the note of T-12a2 has a sentence for those.

### `src/core/describe.ts`

`fullName` gets a last, optional parameter `plain?: Bindable`. It is used only when `bindable` is missing.

| Case | Name |
|---|---|
| Own assignment | `Shift+Q, Scorch (Rank 7)` (as now) |
| Faded | `Shift+Q, empty, plain key: Fireball (Rank 4)` |
| Faded, with a system note | The same, then `, macOS: …`. The note stays last |
| Faded, not known to the page | `Shift+Q, empty, plain key: unknown assignment` |
| Nothing on either | `Shift+Q` (as now) |

"plain key: …" is true whatever #51 shows: it says what the plain key does, not what the combination does.

### `src/ui/Key.svelte`

- New prop `plain: Bindable | undefined`, passed by `Keyboard.svelte` as `plainOf(bindings, layer, box.key)`. **Never pass the layout or the map** (N8).
- What it draws comes from `bindable ?? plain`.
- The slot gets the class `faded` when it shows the plain key's assignment. The text's `<span>` then has the class `plain` instead of `assigned`. `assigned` stays for own assignments only: the browser tests count on it.
- `.slot.faded { border-style: dotted }`. This is the second sign, beside the colour (N5). It also survives forced colours, and icons in T-13a. Dotted and not dashed, because a drop target has a dashed outline.
- `.plain { color: var(--color-text-muted) }`. **A colour, never `opacity`:** the token tests can't know the contrast behind an opacity.
- `.plain` shares the other rules of `.assigned`, `::before` and `::after` included. The key's own label keeps its full colour.

Keep as they are: `scroll-margin-inline`, `scrollIntoView` only when `:focus-visible`, `focus()` on a click, and one Tab stop per toolbar.

**Tokens:** `text-muted` on `well` is already in `PAIRS` at 4.5 (`src/theme/tokens.test.ts`), and `text` on `page` too. No new token or pair.

### `src/ui/Keyboard.svelte`: the hidden note

```svelte
<div class="numbers">
  <span role="status">Mouse buttons: <span class="number">{count}</span></span>
  <!-- Always there, or screen readers wouldn't announce its first text -->
  <span class="hidden" role="status">
    {hidden ? `${hidden} assignment${hidden === 1 ? '' : 's'} hidden` : ''}
  </span>
</div>
```

- It stands below "Mouse buttons: N", in small text (`--font-size-xs`, `--color-text`).
- Two live regions: in one, a screen reader would run the texts together as "42 assignments hidden". Each is announced only when it changes.
- `.numbers` is a grid with `line-height: var(--line-height-heading)`. Its two lines are 33.6 px high and the buttons 36 px, so nothing moves when the note comes.
- `.hidden` has `min-width: 20ch`. "304 assignments hidden" is the longest possible text (19 buttons on 16 layers): 139.4 px in a box of 151 px. Without the minimum, "−" and "+" move by up to 2 px.
- It also shows for a layout of an unknown game, which has no "−" and "+".

The label "Mouse buttons: N" moves up by about 7 px compared with now. It can't be pressed.

### `src/ui/Keyboard.svelte`: the line below the keyboard

The line names the plain key's assignment too, with the same text as the key's name. It is the only place where a sighted user can read the full name.

The text gets longer, so the line wraps more often. "Ctrl+Spacebar, empty, plain key: …" with a long macro or item takes two rows at 1024 px. If the page is scrolled to its end and the line then gets shorter, the page gets shorter and the keys move under a still mouse. So **the line keeps the most room that it has taken**:

```svelte
/** In px, the most that the line has taken. A shorter page, scrolled to its end, would move under the mouse. */
let lineRoom = $state(0);

<p class="line" style:min-height={lineRoom ? `${lineRoom}px` : undefined} bind:offsetHeight={lineRoom}>
  {line}
</p>
```

The CSS `min-height` stays for the first render. Don't put a `style` attribute beside `style:`.

`.line` has `box-sizing: border-box`. `offsetHeight` includes a padding and a border, so without the rule the line would grow without end as soon as someone gave it one.

### `src/ui/App.svelte`

Remove `if (!link) return;` from the `catch` in `copyLink`. It has no effect that anyone can observe (from the review of T-12b).

### Keyboard path

Nothing new gets the focus. Tab, arrows, Enter, Space, Delete and Escape work as before. On a faded key, Enter or Space selects it, and Delete does nothing.

### `docs/plans/README.md`

All of it in T-11d1's PR. T-11d2 then sets its own row and "Resume here".

1. T-12b: `merged`. The row T-11d becomes T-11d1, with its PR, and T-11d2, `todo`.
2. "Resume here": T-11d2 is next, then T-06e2.
3. The note "For T-11d: #51 shows…" becomes: "From T-11d: the faded assignments are in. If #51 shows that an empty combination doesn't do what the plain key does, ask the owner whether they stay."
4. The note of T-09b2 for T-14a on the wrapping line: add that since T-11d the line keeps the most room it has taken, and wraps more often.
5. New: "For T-13a, from T-11d: the icon of a faded key needs its own way to look faded. The dotted border stays."

## 3. Acceptance criteria

1. On every layer except the plain one, a key with nothing of its own and an assignment on the plain key shows that assignment's short text and rank.
2. That text has the colour `--color-text-muted`, and no element around it has an opacity below 1. The key's border is dotted.
3. Own assignments look as before, on every layer. The plain layer has no faded key.
4. With forced colours, a faded key's border is still dotted.
5. The names are those of the table in section 2. The line below the keyboard shows the same text for the key with the focus or the pointer.
6. Every row of the table "What a faded key is" holds.
7. The combination's own "!" shows on a faded key. An unknown plain assignment shows "?".
8. An edit on Shift changes only its own key in the page.
9. When buttons with assignments are hidden, the row says "1 assignment hidden" or "N assignments hidden", over all layers. Otherwise the note is empty. "+", Undo and Reset update it.
10. The note is a live region of its own, and is in the page from the start.
11. When the note comes, changes or goes, no key, "−", "+" or line moves, at 1280, 1024 and 320 px. "−" and "+" also stay put from 0 to 304 hidden assignments.
12. At the end of the page, a line that gets shorter moves nothing.
13. The page doesn't scroll sideways at 320 px, and axe finds nothing, with faded keys and with the note.
14. The encoded link of a layout is the same as before. No existing test is loosened: see the end of section 4.
15. Initial JavaScript stays under 60 KB gzipped (34.2 in the draft, 34.0 before).

## 4. Tests

### Unit and property (Vitest)

- `plainOf`: undefined on layer 0; undefined with an own assignment; the plain one otherwise; undefined with only Shift+Q bound on layer Shift+Ctrl.
- `countHidden`: none; one; several layers; `mouseButtons` over 20 gives 0; `onUnknownKeys` isn't counted.
- Property: for any layout, `countHidden` plus the bindings on visible keys (`isVisible`) equals `bindings.size`. Await `fc.assert`.
- `fullName`: each row of its table, and that `plain` is ignored beside `bindable`.
- `Keyboard.test.ts`: "1 assignment hidden" and the plural; the second live region is there when empty.

### Browser: new `e2e/faded.spec.ts`

Tests 1 to 6 were tried in the draft and pass in Chromium and Firefox.

1. **Look and names:** criteria 1 to 5, with the computed colour of `::before` and `::after` compared with the token, and axe. axe doesn't see text drawn by CSS, so this comparison is what covers its contrast, together with the token tests.
2. **Not on the key:** select, "Clear key", "Swap", Delete, the macro dialog and a drag (criterion 6). Undo stays disabled.
3. **Only its key changes:** assign, clear and undo on Shift, with `watchChanges`.
4. **Hidden note at 1280, 1024 and 320 px:** the page scrolled to its end, `page.mouse.click` at fixed points on "−" and "+", and the places of a key, M1, both buttons and the line compared after each step. Then axe and Reset.
5. **Width of the note:** 20 buttons, everything above M1 bound on all 16 layers, "−" pressed 19 times. Its `x` never changes. A shorter range doesn't prove anything: up to about 112, the label is wider than the note.
6. **The line keeps its room:** 1024 × 500, a 16-letter macro on Space, layer Ctrl, focus on Space (two rows), scrolled to the end, then Arrow Up. The key C keeps its place.
7. **"!" and "?"** on faded keys (criterion 7), and a drop on a faded key.
8. **Undo** after "−" updates the note; a layout of an unknown game shows it.
9. **The room doesn't grow by itself:** at 320 px, with a font size that gives fractions of a pixel, the focus goes over the same keys 10 times. The line's greatest height stays the same.

These breaks were made in the draft on purpose, and the tests noticed each one: `opacity` instead of the colour, a solid border, no `line-height` on `.numbers`, no `min-width` on `.hidden`, no kept room for the line.

### Existing tests that change

Their expected names change because of the owner's decision. Change nothing else in them.

| Test | Change |
|---|---|
| `src/ui/Keyboard.test.ts`, "shows what is on layer 11, and only that" | The new name of Q. Count `class="assigned`, not `data-short`. New title |
| `e2e/drag.spec.ts`, the targets on Shift | The new name of Shift+E |
| `e2e/edit.spec.ts`, the pressed keys on Shift | The new name of Shift+Q |
| `e2e/layers.spec.ts`, what a layer change touches | The new name of Shift+F1, the line's text instead of an empty one, and no `childList` change for that key: its text stays and only changes class |

In Firefox on this Mac, "fits at … with everything open" can take more than its 30 s in a full run. Run it alone with `--workers=1`.

## 5. Out of scope

- What another layer does, such as Shift+Q's assignment on Shift+Ctrl+Q.
- A switch that turns the faded assignments off.
- Which assignments are hidden, or a button that shows them.
- Icons and how they fade (T-13a), and the phone view (T-14a).
- The other notes from T-12b in the ledger.

## 6. What only a person can check

A new `manual-test` issue. It doesn't hold up the merge.

1. On Shift, own and faded assignments can be told apart at a glance, and the faded text is easy to read.
2. The dotted border shows on a normal screen and a high-density one, and in Windows High Contrast.
3. VoiceOver and NVDA read "Shift+Q, empty, plain key: Fireball (Rank 4)" so that it is understood.
4. After "−", VoiceOver and NVDA announce the new count and the hidden note, once each.
5. The hidden note is noticed without looking for it.

And a comment on #51: the faded assignments are live now and build on the answer "yes".

## 7. Unconfirmed

| What | How to settle it |
|---|---|
| Everything in WebKit, above all the places compared in tests 4 to 6 | CI on the draft PR |
| Browser tests 7 and 8. "!" and "?" were only seen in pictures of the draft | Write them |
| The note's width in the fonts of Windows. `20ch` leaves 8% to spare in the Mac's font | CI's Linux fonts are a second sample. If test 5 fails there, raise the number |
| Whether screen readers announce both live regions after one press | Section 6 |

## 8. Choices that the owner might have made differently

None of these needs an answer before the work starts.

| Question | Options | Choice | To undo |
|---|---|---|---|
| Second sign of a faded key | dotted border; italics; brackets; a sign such as "↓" | Dotted border: takes no room and works with icons | One CSS rule |
| Colour | the muted text token; a new token | The muted one: 4.5:1 is already tested | One line |
| Wording | "empty, plain key: …"; "same as Q: …" | The first: true whatever #51 shows | Text only |
| Does the line below the keyboard say it? | yes; no | Yes: the short text alone is hard to read | One line |
| Which layers fall back? | only the plain key; also fewer modifiers | Only the plain key, as decided | Small |
| Place of the hidden note | below "Mouse buttons: N"; right of the row; below the row | Below the label: nothing moves | Some CSS |
| What does the note count? | all layers; the current one | All layers: it is about what could be lost from sight | One line |
| Room of the line below the keyboard | keeps the most it has taken; shrinks again | Keeps it, so that nothing moves under the mouse | Two lines |
