# T-07b2: styles of the panel, dialog, menu row, input field and h2

## 1. Goal and tier

Panels, dialogs, menu rows, input fields and second headings look like the buttons and slots of T-07b1, so that T-08, T-10a and T-11c only set classes on native elements. Two gaps of T-07b1 close as well: controls with `aria-disabled` in forced colours, and four mistakes that the browser tests don't notice.

**Tier B:** theme. No link or data depends on it, and every value can change later.

**One PR,** about 250 changed lines without this spec.

## 2. Files and design

| File | Change | Lines, about |
|---|---|---|
| `src/theme/components.css` | `.row`, `.field`, `.panel`, the dialog; `:is()` for the shared selectors; forced colours | 110 |
| `src/theme/tokens.css` | `--size-icon: 1.5rem`, under "Shapes" | 1 |
| `src/app.css` | `h2` | 9 |
| `e2e/components.spec.ts` | Section 4 | 115 |
| `docs/plans/README.md` | Section 7 | 12 |

The rules of [the T-07b spec](T-07b-component-styles.md) hold here too: classes on native elements, the state comes from the element and never from a class, no transitions, no demo page, no JavaScript. The colours are the table of [the T-07a spec](T-07a-theme-tokens.md) and need **no new pair and no new colour token**.

### The states

| State | Row: face, border, text | Field: face, border, text |
|---|---|---|
| Default | panel, none, text | well, border, text |
| Hover | raised, none, text | well, border-hover, text |
| Selected | raised, selected, text; glow, tick and flare as on a button | – |
| Disabled | panel, none, text-disabled | well, border, text-disabled |
| Focus | adds the ring | adds the ring |

"None" is a border of `--size-border` in `transparent`, so that nothing moves when it turns gold. A row is recognised by its text and icon, so it needs no visible border at rest.

### Shared rules

- `.row` and `.field` join `.button` and `.slot` in the base rule and the focus rule. `.row` also joins the tick, the glow and the flare. Write the shared selectors with `:is(…)`, because pairs would become lists of four. This is the optional nit of T-07b1. Keep the order hover, selected, disabled, focus, and equal specificity.
- The dark rim becomes a local property, `--rim: inset 0 0 0 1px var(--color-well)`, beside `--ring` and `--glow`, and the keyframe uses it too. `.row` sets it to `0 0 transparent`: without a visible border the rim would be a stray dark frame.
- The base rule gets `scroll-margin: var(--space-2)`. When a control in a scrolling panel gets the focus by Tab, some browsers scroll only until its edge is visible, and the ring would be cut off.

### Row

A `<button class="row">`: `display: flex`, `align-items: center`, `gap: var(--space-2)`, `width: 100%`, `text-align: start`. Its padding is `--space-1` above and below, `--space-2` on the left, and `--space-5` on the right, where the tick sits in the top right corner as on a button. An `<img>` directly in it is `--size-icon` square. That gives a height of 36 px.

Rows that can be selected need `--space-1` between them, as slots do, or the next row covers the glow. The container sets that distance (T-10a).

### Field

An `<input class="field">`, for `type="text"` and `type="search"`: `appearance: none`, because Safari gives search fields their own shape; `width: 100%`; padding `--space-1` and `--space-2`. `::placeholder` is text-muted with `opacity: 1`, because Firefox makes it paler.

### Panel and dialog

- `.panel`: panel, text, a border of `--size-border` in border, `--size-radius`, the rim, `box-sizing: border-box`, padding `--space-4`. The padding is wider than the ring (6 px), so a panel may scroll.
- **It never sets `display`.** That would show a closed `<dialog>`. A task that needs flex or grid puts it on an element inside.
- A dialog is `<dialog class="panel">`, opened with `showModal()`. `.panel` replaces the browser's colours. `dialog.panel` adds only `width: 28rem`, which the browser's own `max-width` caps on narrow screens, and `dialog.panel::backdrop` uses `--color-backdrop`. It appears at once.

### h2

`h2` shares colour, font and line height with `h1` in `app.css`, with `--font-size-lg` and `margin: 0 0 var(--space-3)`. No top margin, because it mostly opens a panel.

### Forced colours

In `@media (forced-colors: active)`, after the disabled rules, all four controls get `color` and `border-color: GrayText` for `:disabled` and `[aria-disabled='true']`. `GrayText` is the user's own system colour, not a colour of the theme, and the token scan accepts it.

### Keyboard and names

- **Row:** a native button: Tab, Enter and Space. Its name is its content or `aria-label`, "pressed" and "unavailable" come from the attributes, and the tick isn't read. The icon has `alt=""`.
- **Field:** its name comes from a `<label>` or `aria-label`. The placeholder is never the only name.
- **Dialog:** its name comes from `aria-labelledby`, pointing to its `h2`. The browser keeps the focus inside, closes on Escape and gives the focus back.

### Do they cover what comes next?

| Task | Need in the brief | Covered by |
|---|---|---|
| T-08 | Nine classes, each with its icon on the left | `.row` with an `<img>`; T-08 may make it larger |
| T-08 | The notice | text, or a `.panel` |
| T-10a | Search box | `.field` with `type="search"` |
| T-10a | Foldable categories | `.row` with `aria-expanded`; the arrow is T-10a's |
| T-10a | Entries with icon, name and rank; choosing one | `.row`, the rank in text-muted, `aria-pressed` |
| T-10a | "Show lower ranks" | `.button` with `aria-pressed` |
| T-11c | Dialog with a short name | `dialog.panel`, `h2`, `<label>`, `.field`, `.button` |

**One gap: links.** T-07a gives them text-accent and an underline, but no rule does that yet, so a link would have the browser's blue. No page has one. The first task that adds a link adds the rule (section 7).

## 3. Acceptance criteria

1. `.row` and `.field` show the states of section 2 with those colours in all three browsers. `.button` and `.slot` look as before.
2. A selected row has the gold border, the glow and the tick. Its accessible name doesn't contain the tick, and it is exposed as pressed. The flare runs once, and not with reduced motion.
3. Focus on a row and on a field draws the same ring as on a button, with well on both sides, and leaves border and tick as they are.
4. A row scrolled to the edge of a panel keeps at least 6 px free for its ring.
5. The placeholder is text-muted at full opacity, and a search field has the same face, border and corners as a text field.
6. A closed `<dialog class="panel">` isn't visible. An open one has the theme's face, border and text, its backdrop is `--color-backdrop`, it is 448 px wide on a wide screen, and it fits in 320 px without sideways scrolling.
7. `h2` is gold, 20 px, and in the font of `h1`.
8. With forced colours, a control with `aria-disabled="true"` has the colour `GrayText`, for all of `.button`, `.slot` and `.row`.
9. Each of these changes in `components.css` makes `npm run e2e` fail after a build. The tester tries them one by one, in Chromium alone, and restores the file:
   - the tick's `background` set to `--color-border`
   - the tick's `right: 0` changed to `left: 0`
   - `--rim` set to `0 0 transparent` in the base rule
   - the slot's `width` set to `3rem`
   - the forced-colours block removed
   - `display: block` added to `.panel`
10. axe finds nothing on the page with every state, nor with the dialog open.
11. `tokens.css` has the one new token, and no colour has changed. `components.css` uses only pairs of the T-07a table, and has no `transition`.
12. The live page looks and reads as before. The initial JavaScript hasn't grown.
13. `package.json`, the lockfile, the configuration files, `App.svelte` and `tokens.test.ts` are unchanged.
14. The ledger is as section 7 says.
15. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

## 4. Tests

**Unit:** nothing new. The scan in `tokens.test.ts` already covers both CSS files.

**Property:** none. The states are a fixed list, and all are checked.

**Browser** (`e2e/components.spec.ts`), extending what is there:

- **The table of states** gets the rows for `row` (as for `slot`) and `field` (default, hover, `disabled`, `disabled` hovered). A field is an `<input>` with an `aria-label`. "None" is `rgba(0, 0, 0, 0)`.
- In the same loop, **the rim:** the shadow holds `<well> 0px 0px 0px 1px inset` for button, slot and field, and not for the row.
- **Size:** a slot is 44 px wide and high.
- **The tick,** in the test of the selected state, which now also runs for `row`: `::after` has the background selected, the colour well, `position: absolute`, `top: 0px` and `right: 0px`.
- **Focus** also runs for `row` and `field`; the field has no selected state. **The flare** also runs for `row`.
- **Forced colours:** `emulateMedia({ forcedColors: 'active' })`. For button, slot and row, the colour of the `aria-disabled` one is that of a probe with `color: GrayText`, and the colour of the enabled one isn't.
- **Scrolling:** a `.panel` of fixed height with `overflow: auto` and ten rows. After `scrollIntoView({ block: 'nearest' })` on a hidden row, its lower edge is at least 8 px above the panel's (2 px border and 6 px ring). `focus()` can't show this, because it centres the row.
- **Field:** the placeholder's colour and opacity, and a search field compared with a text field.
- **Dialog and h2:** criteria 6 and 7, then axe with the dialog open, and a picture `dialog.png` (`testInfo.outputPath`).
- **The axe test and `states.png`** also show a panel with an `h2`, a field with a placeholder, and rows with an icon in every state, 4 px apart.

The CSP blocks `style` attributes in the markup, so set heights and `overflow` from a script, as `show()` does. The dialog is opened with `showModal()` inside `evaluate`.

## 5. Out of scope

- Any use of the styles on the live page, and any behaviour: opening dialogs, folding, searching, selecting.
- The link rule (section 2, the gap), checkboxes, and the look of an invalid field.
- The menu's layout: width, scrolling, the sticky search box, indents, the rank's place, the arrow of a category.
- The disabled look of a slot with an icon, and `object-fit` (T-09a).
- The two gaps in the token scan that the ledger lists (an empty value, `VAR()` in capitals).

## 6. What only a person can check

Nothing yet, so there is no `manual-test` issue: the page shows none of it. Whether rows, panels and dialogs read as stock WoW joins the manual tests of T-08, T-10a and T-11c. A real Windows contrast theme belongs to the manual pass of T-14b.

## 7. Ledger

In `docs/plans/README.md`:

1. T-07b1: `merged`. T-07b2: `in review`, with its PR link. Its title becomes "Panel, dialog, menu row, input field and `h2` styles".
2. "Resume here" names T-08. The two tasks that wait for the owner stay as they are.
3. Remove three nits: the two "For T-07b2", and "From T-07b1, optional: `:is(.button, .slot)`…".
4. New nit for T-08, or the first task with a link: links have no rule yet. The T-07a spec gives them text-accent and an underline; the browser's blue isn't in the theme.
5. New nit for T-10a: put `--space-1` between rows, or the next one covers the glow of a selected row. Firefox also makes a scrolling list a Tab stop of its own, so the list needs a role and a name, or `tabindex="-1"`.

## 8. Decisions taken without the owner

None is hard to reverse.

| Question | Options | Choice and reason |
|---|---|---|
| One PR or two? | one of about 250 lines; two | One: it is under the limit |
| Do menu rows have a border at rest? | none; a thin line; a border as on buttons | None: hundreds of boxes are hard to scan, and text and icon show the row |
| Where is the tick on a row? | top right corner; a column on the left | The corner: the same sign in the same place as on keys and buttons |
| How ornate are panels and dialogs? | a plain border with a dark rim; bevels and a title bar | Plain: T-08 and T-10a can judge it in place first |
| Dialog width? | as wide as its content; fixed at 24, 28 or 32 rem | 28 rem, 448 px: a comfortable line length for the messages of T-12a too |
| Size of an icon in a row? | 1.25, 1.5 or 2 rem | 1.5 rem, 24 px: as high as the line of text, so rows stay compact |
| Style links now? | now; with the first link | With the first link: no page has one, and it isn't in this task |

## 9. Confirmed and not

**Confirmed** with a draft of this CSS in the three installed browsers (own markup, not the built page): the colours of every state of the row and the field, also hovered; the tick's position; the rim in `boxShadow` as section 4 writes it; the flare with `var(--rim)`; the placeholder and the search field; a closed dialog stays hidden; its colours, backdrop, width and fit at 320 px; `scroll-margin` with Tab and with `scrollIntoView`; `emulateMedia({ forcedColors })` and `GrayText`; no axe findings with the panel and with the dialog open. For T-11c: with `form-action 'none'`, a `<form method="dialog">` still closes its dialog. The Lightning CSS that Vite uses keeps `:is()`, `GrayText` and both `content` lines.

**Unconfirmed:**

- **How it looks.** The draft was only measured. The implementer looks at both pictures and may adjust paddings.
- WebKit only matches the media query of forced colours and doesn't replace the page's colours. The test holds there too, but says less. Chromium and Firefox do replace them.
- Whether the changes in criterion 9 each fail a test. The tests don't exist yet; the tester tries them.
