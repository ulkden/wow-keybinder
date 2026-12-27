# T-07b: styles of slots, buttons, panels and dialogs

## 0. Split

All of T-07b would be about 360 changed lines, so it becomes two PRs. This spec covers the first in full.

| ID | What | Lines, about |
|---|---|---|
| **T-07b1** | The two gaps in the token scan, then buttons and slots with all their states | 235 |
| **T-07b2** | Panel, dialog with its backdrop, menu row, input field, `h2` | 130 |

T-07b2 gets its own spec. What is already known for it is in section 8.

## 1. Goal and tier

Buttons and slots (the squares for keys and mouse buttons) look like the stock WoW interface and show five states: default, hover, focus, selected and disabled. Later tasks use them by setting a class on a native element. Before that, the token scan learns to see names outside the reserved prefixes.

**Tier B:** theme. No link or data depends on it, and every value can change later.

## 2. Files and design

| File | Change | Lines, about |
|---|---|---|
| `src/theme/tokens.test.ts` | Closes the gaps; first commit | 25 |
| `src/theme/tokens.css` | Four size tokens | 6 |
| `src/theme/components.css` | New: `.button` and `.slot` | 95 |
| `src/main.ts` | Imports it after `app.css` | 1 |
| `e2e/components.spec.ts` | New: section 4 | 95 |
| `docs/plans/README.md` | Section 7 | 12 |

No dependency, no JavaScript for the page, and no change to `App.svelte` or the configuration.

### The scan, first

Today `--glow: #123456` in `tokens.css` and `var(--colour-page)` in a component both pass. In `tokens.test.ts`:

- `RESERVED` also has `size`. **Every name in `tokens.css` must match it**, so every token is protected against being declared elsewhere, and `--glow` fails.
- **Only a `--color-*` token may hold a raw colour.** Otherwise `--size-x: #123456` would escape the pairs.
- **Every `var(--x)` must be a token or a custom property declared in the scanned CSS**, in any file, whatever its prefix. A fallback doesn't excuse it. In `tokens.css` itself only tokens count.
- `problems(css)` takes the known names as a second parameter. For the example rows it defaults to what that example declares; for the files it is what all of them declare together. The existing examples keep their results.

A property that a component sets from Svelte (`style:--x`) therefore needs a default in its CSS. That is wanted: a missing value then has a defined result.

### Classes on native elements, not Svelte components

`components.css` is global, like `app.css`. A Svelte component would only pass attributes through to a `<button>`, and would add JavaScript. Tasks that need behaviour (T-09a, T-11c) write a component that uses these classes.

**The state comes from the element**, never from a class, so nothing can look selected or disabled without a screen reader hearing it:

| State | Selector |
|---|---|
| Hover | `:hover` |
| Selected | `[aria-pressed='true']` |
| Disabled | `:disabled`, or `[aria-disabled='true']` for a control that must keep the focus, such as Undo after its last step |
| Focus | `:focus-visible` |

A task that needs another attribute, such as `aria-selected`, adds it to the selector. The rules come in the order of the table and with equal specificity, so that a later one wins: a selected or disabled control doesn't change its border on hover. Selected and disabled at once isn't used.

### Tokens

New, under a "Shapes" comment:

| Token | Value | For |
|---|---|---|
| `--size-slot` | `2.75rem` | a slot's width and height |
| `--size-border` | `2px` | the border of every control |
| `--size-radius` | `0.25rem` | corners |
| `--size-ring` | `2px` | the focus ring, and the well on each side of it |

44 px makes the full keyboard (22.5 keys) 990 px wide, which leaves room for the menu on a 1280 px screen. T-09a can change it.

### Both controls

- Border `--size-border` in border, corners `--size-radius`, `box-sizing: border-box`, `position: relative`, `font: inherit`.
- One `box-shadow` with three parts: the ring's backing, the glow, and `inset 0 0 0 1px` in well as the dark rim inside the border. The first two are local properties, `--ring` and `--glow`, which are `0 0 transparent` until a state sets them.
- **Button:** padding `--space-1` and `--space-5`; the wide sides leave room for the mark.
- **Slot:** `--size-slot` square, background well, 1 px padding. An icon fills the area inside the padding, so well always separates it from the border. T-09a sets the size of wide keys.

### The states

The colours are the table of [the T-07a spec](T-07a-theme-tokens.md), and need no new pair:

| State | Button: face, border, label | Slot: face, border, text |
|---|---|---|
| Default | button, border, text-accent | well, border, text |
| Hover | button-hover, border-hover, text | well, border-hover, text |
| Selected | button-hover, selected, text-accent (text while hovered) | well, selected, text |
| Disabled | raised, border, text-disabled | well, border, text-disabled |

- **Colours change at once, without a transition,** as in the game. Face and border are then never out of step (border on button-hover is only 2.51:1).
- **Selected, the second sign:** a small gold tab with a dark tick in the top right corner. It is `::after` with `content: '✓' / ''`: the empty text after the slash keeps it out of the button's name. A plain `content: '✓'` comes before it for browsers that don't know the slash. Colours: well on selected, with a 1 px line of well on its left and lower edge, so that it stands out from any icon. Size `--font-size-xs`, line height 1.
- **Glow:** `0 0 3px 1px` in selected. It reaches 4 px, so it stays off a neighbour 4 px away.
- **Motion:** the glow flares up once for 0.4 s when something is selected, then stays still. It starts as a solid ring, `0 0 0 4px` in selected, which stays off the neighbour too, and softens into the glow. It is a `@keyframes` animation inside `@media (prefers-reduced-motion: no-preference)`; with reduced motion the glow is just there. A glow that pulses without end would need a way to pause it (WCAG 2.2.2). The keyframe repeats `var(--ring)` and the rim, so that neither fades.
- **Focus:** `outline` of `--size-ring` in focus, `outline-offset: var(--size-ring)`, and `--ring: 0 0 0 calc(3 * var(--size-ring)) var(--color-well)`. The outline is drawn on top of the shadow, which leaves well on both sides. `z-index: 1` keeps neighbours from covering it. Border, face and mark stay as they are.

The ring reaches 6 px beyond the control, so a container that clips needs at least `--space-2` of padding.

### Keyboard and names

Both are native buttons: Tab reaches them, Enter and Space press them. Arrow keys come with T-09a. The name is the button's content or its `aria-label`, "pressed" and "unavailable" come from the attributes, and the tick isn't read out.

### How the states are shown and tested

The live page doesn't change, and there is **no demo page**, not even an unlinked one. The browser tests load the built page and replace the content of `<main>` with a few buttons and slots. They so check the CSS that ships, under the real content security policy, in three browsers. The markup exists only in the test. The test also saves a picture of all states in `test-results/` (gitignored), for the tester and the design review.

The unused CSS (under 3 KB before compression) ships until T-08 and T-09a use it. It isn't JavaScript, so N8 isn't touched.

## 3. Acceptance criteria

1. Each of these makes `npm test` fail; the tester tries them one by one and restores the files:
   - `--glow: #123456` in `tokens.css`
   - `--size-glow: #123456` in `tokens.css`
   - `var(--colour-page)` in `app.css`
   - `var(--colour-page, var(--color-page))` in the `<style>` of `App.svelte`
   - `--size-slot` declared in `app.css`
2. A custom property declared in one scanned file and used in another passes.
3. `tokens.css` has the four new tokens, and no colour has changed. `components.css` uses only pairs of the T-07a table.
4. `.button` and `.slot` each show the five states with the colours of section 2, in all three browsers.
5. Face and border change together: no rule has a `transition`.
6. A selected control has the tick as well as the border and glow. Its accessible name doesn't contain the tick, and it is exposed as pressed.
7. Focus adds to every state: a focused selected slot keeps its gold border and its tick. The ring has well on both sides, and a neighbour 4 px away doesn't cover it.
8. The flare runs once. With reduced motion there is no animation, and border, glow and tick are still there.
9. Hovering a disabled control changes nothing.
10. axe finds nothing on a page with every state.
11. The live page looks and reads as before, has no buttons, and still makes no request to another address. The initial JavaScript hasn't grown.
12. `package.json`, the lockfile, the configuration files and `App.svelte` are unchanged.
13. The ledger is as section 7 says.
14. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

## 4. Tests

**Unit** (`src/theme/tokens.test.ts`)

- Every token's name is reserved; only `--color-*` holds a raw colour; `tokens.css` uses only tokens in `var()`.
- New rows that the scan reports: `a { color: var(--colour-page); }`, `a { color: var(--glow, var(--color-page)); }`, `a { --size-slot: 3rem; }`.
- A name declared in another file is accepted if it is among the known names.

The existing row that accepts `--slot-size` declared and used in the same CSS stays.

**Property:** none. The states are a fixed list, and all are checked.

**Browser** (`e2e/components.spec.ts`), with one helper that opens the page and fills `<main>`:

- One table: control, state, and the expected token for face, border and text. The expected colour is read from the page's own token, and a missing token fails. Both ways of disabling are in it.
- Focus on a default and on a selected slot: outline colour, width and offset; the shadow starts with well at 6 px; `z-index` is 1; border and tick are unchanged. Use `locator.focus()`, not Tab: WebKit on macOS doesn't tab to buttons.
- `getByRole('button', { name: 'Q', exact: true, pressed: true })` finds the selected slot, and its `::after` has content.
- Hover on default, selected and disabled.
- `emulateMedia({ reducedMotion: 'reduce' })`: no animation, and the glow is there. Without it: one animation that runs once. Check the glow under reduced motion, so that no test waits for the animation.
- axe on all states together, and the picture (`testInfo.outputPath`).

The ring over a neighbour is judged from the picture; `z-index` stands in for it in the test.

## 5. Out of scope

- Everything of T-07b2, and any use of the classes on the live page.
- The key's letter, its outline, the rank number, wide keys and spacing between slots (T-09a). The tick has the top right corner, so letter and rank go elsewhere.
- Behaviour: toggling, arrow keys, dragging, drop targets.
- A pressed-down look, and styles for touch.
- `CLAUDE.md`: its row for `src/theme/` doesn't mention component styles. That is a nit for its next change, because it needs the owner.

## 6. What only a person can check

Nothing yet, so there is no `manual-test` issue: the page shows none of it. Whether it reads as stock WoW joins the manual tests of T-08 and T-09a, where the owner can see it in place.

## 7. Ledger

In `docs/plans/README.md`:

1. T-07a: `merged`.
2. The row T-07b becomes two: **T-07b1** "Token scan gaps, and button and slot styles", needs T-07a, `in review` with the PR link; **T-07b2** "Panel, dialog, menu row and input field styles", needs T-07b1, `todo`. Both tier B.
3. "Needs": T-08 and T-10a name T-07b2 instead of T-07b, and T-09a names T-07b1.
4. "Resume here" names T-07b2. The two tasks that wait for the owner stay as they are.
5. "Done when", T-07a–b: "each component has" becomes "each control has", because a panel or dialog can't be hovered, selected or disabled.
6. New nit for the next change to `CLAUDE.md`: `src/theme/` also holds the component styles.
7. New nit for T-09a: the content security policy blocks `style` attributes in markup. Set positions with Svelte's `style:` directives, and test them on the built page.

## 8. For the planner of T-07b2

- The panel uses panel, border, a rim of well and `--size-radius`; `h2` looks like `h1` at `--font-size-lg`.
- The dialog is a native `<dialog>` opened with `showModal()`, which brings the focus trap, Escape and the return of the focus. The browser's own colours for it must be replaced. `var(--color-backdrop)` works in `::backdrop` in the three installed browsers.
- The row follows the T-07a table and shares the ring, the tick and the glow. The input field is well, border and text, with a placeholder in text-muted. T-10a and T-11c need it.
- Rows sit in a scrolling panel, so its padding must leave room for the ring.

## 9. Decisions taken without the owner

None is hard to reverse.

| Question | Options | Choice and reason |
|---|---|---|
| One PR or two? | one of about 360 lines; two | Two: the limit is about 300 |
| How are styles offered? | Svelte components; classes on native elements | Classes: no JavaScript, and the state always comes from the element |
| Where are the states shown? | a demo page; a page for development only; markup in the browser test | In the test: nothing extra ships, and the shipped CSS is what is tested |
| Second sign for selected? | tick; thicker border; dot | Tick in a gold tab: clear without colour and on any icon |
| Glow animation? | endless pulse; one flare; none | One flare: a pulse needs a pause control |
| Fade colours on hover? | yes; no | No: like the game, and face and border stay in step |
| Slot size? | 2.25, 2.75 or 3 rem | 2.75 rem: easy to hit, and the keyboard fits beside the menu |

## 10. Confirmed and not

**Confirmed** with a draft of this CSS in the three installed browsers (not on the built page): the names without the tick, the state colours, the shadow's parts, the single flare and none under reduced motion, `locator.focus()` showing the ring, and no axe findings. Vite's build keeps both `content` lines.

**Unconfirmed:**

- The draft had a wider glow (`0 0 0.75rem 2px`), which spilled onto the neighbour, and no dark line on the tick's tab. The values in section 2 correct that but weren't looked at. The implementer checks them in the picture, and may adjust the glow's size.
- Filling `<main>` on the built page, under its content security policy. The first browser test shows it; `page.evaluate` already works there in `page.spec.ts`.
- `[aria-disabled='true']` wasn't in the draft. The table in section 4 covers it.
- That the policy blocks `style` attributes in markup but not `style:` directives (nit 7 of section 7). Svelte sets the directives through `style.cssText`. T-09a settles it on the built page.
