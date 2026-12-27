# T-07a: theme tokens and contrast tests

## 1. Goal and tier

The page's colours, spacing and type become named values (tokens) in one CSS file. Tests prove the contrast of every pair of colours that may meet, and that no other file in `src/` brings its own colours. T-07b and all later components are built from them.

**Tier B:** theme. No link or data depends on it, and every value can change later.

## 2. Files and design

| File | Change | Lines, about |
|---|---|---|
| `src/theme/tokens.css` | New: every token, on `:root` | 60 |
| `src/theme/tokens.test.ts` | New: section 4 | 110 |
| `src/main.ts` | Imports `./theme/tokens.css` before `./app.css` | 1 |
| `src/app.css`, `src/ui/App.svelte` | Use the tokens | 20 |
| `e2e/page.spec.ts` | One test | 8 |
| `docs/ci.md` | The row of `check`: "Theme contrast joins as a test with T-07a" becomes a statement that the unit tests check the theme's contrast | 1 |
| `docs/plans/README.md` | Section 7 | 10 |

No new dependency, and no change to the build, lint or test setup: Vitest already covers `src/**/*.test.ts`, and Vite puts imported CSS in its own file, which the content security policy allows.

**CSS is the only source.** The tests read `tokens.css` as text (`readFileSync`, as `tools/data.test.ts` does). A TypeScript source would add JavaScript to the page, or a generated file. Tokens are named after their role, not their colour, so that a later theme only has to give other values.

### Colours

Colours are `#rrggbb` in lower case. Only `--color-backdrop` has an alpha.

| Token | Value | For |
|---|---|---|
| `--color-page` | `#14110c` | behind everything |
| `--color-panel` | `#211b13` | panels and dialogs |
| `--color-raised` | `#30271a` | a hovered or selected row; the face of a disabled button |
| `--color-well` | `#0a0806` | sunken: an empty slot, an input field, the backing of the focus ring |
| `--color-button` | `#5a120c` | a button's face, the dark red of the stock buttons |
| `--color-button-hover` | `#74190f` | the same, hovered or switched on |
| `--color-text` | `#f2e9d8` | text |
| `--color-text-muted` | `#b8ab92` | hints and secondary text |
| `--color-text-accent` | `#ffd100` | titles, button labels, and links, which are also underlined |
| `--color-text-disabled` | `#a0968a` | labels of disabled controls |
| `--color-text-warning` | `#ff9a5c` | warnings (T-09b, T-12a, T-12b), always with words or a sign |
| `--color-border` | `#867658` | the border of every control |
| `--color-border-hover` | `#c9b58a` | the same, hovered |
| `--color-selected` | `#ffd100` | border, mark and glow of what is selected |
| `--color-focus` | `#8fd3ff` | the focus ring |
| `--color-key-letter` | `#000000` | key letters |
| `--color-key-outline` | `#ffffff` | the outline around them |
| `--color-line` | `#4d4130` | decoration only: bevels and dividers |
| `--color-backdrop` | `#000000b3` | the dimmed page behind a dialog |

### Which colours may meet

This table is the contract with T-07b: a component uses only these combinations, and a new one is added here first, in the test. "Surfaces" are page, panel, raised and well.

| At least | Foreground | On |
|---|---|---|
| 4.5:1 | text | surfaces, button-hover |
| 4.5:1 | text-muted, text-disabled, text-warning | surfaces |
| 4.5:1 | text-accent | surfaces, button, button-hover |
| 4.5:1 | key-letter | key-outline |
| 4.5:1 | well, as a dark mark | selected |
| 3:1 | border | surfaces, button |
| 3:1 | border-hover | surfaces, button-hover |
| 3:1 | selected | surfaces, button, button-hover, border |
| 3:1 | focus | surfaces |

- With the values above, every pair passes. The closest are border on button (3.11), selected on border (3.03) and text-disabled on raised (5.05). If a value has to change, keep the thresholds and say so in the PR.
- **Large text gets no discount:** all text meets 4.5:1.
- **Disabled controls keep both thresholds.** WCAG exempts them, but N6 names no exception. They are told apart by the face without red and the grey label, not by a fainter border.
- **No threshold:** `--color-line`, because nothing may depend on it, and `--color-backdrop`, because nothing is drawn on it.

### How the states use them (T-07b builds this)

| State | Button | Slot | Row of the menu |
|---|---|---|---|
| Default | button, border, text-accent | well, border | panel, text |
| Hover | button-hover, border-hover, text | border-hover | raised |
| Selected | selected as border and glow, button-hover | selected as border and glow | raised, selected as border |
| Disabled | raised, border, text-disabled | well, border | panel, text-disabled |

- **Selected** also needs a second sign that isn't a colour (ADR 0005), such as a mark in well on selected. T-07b chooses it.
- **Focus** adds to any state and never replaces it. The ring is drawn outside the control, with well on both sides of it. That matters because focus on selected is only 1.11:1, so a ring lying directly on the gold glow, or on a neighbour's icon, could disappear.
- Gradients run only between two colours that are both allowed under the text on them.
- An icon can have any colour, so a line of well separates a slot's border from its icon.

### Spacing and type

| Tokens | Values |
|---|---|
| `--space-1` to `--space-6` | 0.25, 0.5, 0.75, 1, 1.5, 2 rem |
| `--font-body` | `system-ui, sans-serif` |
| `--font-heading` | `'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif` |
| `--font-size-xs`, `-sm`, `-md`, `-lg`, `-xl` | 0.75, 0.875, 1, 1.25, 1.75 rem |
| `--line-height-body`, `--line-height-heading` | 1.5, 1.2 |

Everything is in `rem`, so it follows the browser's text size. The heading fonts come with the operating system; where all are missing, its serif font is used. The game's own font isn't ours to ship (N7), and nothing is loaded from elsewhere (N4).

Slot size, border widths, corner radius, shadows and motion belong to T-07b, which knows the shapes.

### The page

- `app.css`: `body` uses page, text, font-body and line-height-body; `h1` uses text-accent, font-heading, font-size-xl and line-height-heading. The comment about the placeholder goes.
- `App.svelte`: the padding uses `--space-6` and `--space-4`. `40rem` stays: it is a layout width.
- The page has nothing to focus yet, so there is no keyboard path, and the names that screen readers get don't change.

## 3. Acceptance criteria

1. `tokens.css` holds exactly the tokens of section 2, with those values or changed ones that the PR explains. Each is declared once.
2. Every pair of "Which colours may meet" is in the test with its threshold, and passes. Ratios are compared unrounded.
3. Every colour token is in a pair, or in the test's list of exceptions with its reason. The exceptions are `--color-line` and `--color-backdrop`.
4. Outside `tokens.css`, no CSS file and no `<style>` block in `src/` holds a raw colour, declares a token, or uses a token that doesn't exist.
5. Each of these makes `npm test` fail; the tester tries them one by one and restores the files:
   - `--color-border` set to `#4d4130`
   - a new colour token without a pair
   - a pair's token removed from `tokens.css`
   - `var(--color-pannel)` in `app.css`
   - `#fff`, `gold` or `rgb(0 0 0)` as a colour in the `<style>` of `App.svelte`
   - `--color-text` declared in `app.css`
6. The built page shows the heading in gold and serif on the dark page, in all three browsers, and axe finds nothing. At 200% zoom nothing is cut off.
7. The page requests no font and nothing from another address. The initial JavaScript hasn't grown.
8. `package.json`, the lockfile and the configuration files are unchanged.
9. The ledger is as section 7 says, and `docs/ci.md` as section 2 says.
10. `./scripts/gate.sh` passes.

## 4. Tests

**Unit** (`src/theme/tokens.test.ts`). The contrast function is WCAG's formula for relative luminance, about ten lines, and lives in the test file because the page never needs it.

- The function itself: black on white is 21, `#767676` on white is just above 4.5 and `#777777` just below, and the order of the two colours doesn't matter.
- One row for each pair, named after both tokens, so that a failure says which. The table is written with lists of backgrounds, as in section 2.
- Every colour in a pair is an opaque `#rrggbb`. A missing or differently written one fails, and isn't skipped.
- Criterion 3, in both directions, and that no token is declared twice.
- Criterion 4, over every `.css` file and every `<style>` block in `src/`, without comments. Raw colours are hex values, colour functions, and the 16 basic colour names with `grey`, `orange` and `gold`, looked for in values only. `white-space` and `var(--color-…)` must not count. The names `--color-*`, `--space-*`, `--font-*` and `--line-height-*` are reserved for tokens; a component may declare others.
- The scan finds `app.css` and `App.svelte`, so that a wrong path can't pass as "nothing found".

Known gaps, which reviews cover: rarer colour names, and colours in attributes such as `style` or `fill`. A stylesheet linter would close them, but isn't worth a dependency yet.

**Property:** none. The pairs are a fixed list, and all are checked.

**Browser** (`e2e/page.spec.ts`): the background of `body` and the colour of the `h1` are the values of `--color-page` and `--color-text-accent` (`toHaveCSS`, which reports `rgb(20, 17, 12)` and `rgb(255, 209, 0)`). Without the token file the page would fall back to the browser's dark colours, and axe would still pass. The existing axe test covers the page's own contrast.

## 5. Out of scope

- Styles of slots, buttons, panels and dialogs, the focus ring, the glow, its animation and reduced motion (T-07b).
- Key labels, their outline's width and the size of keys (T-07b, T-09a).
- A second theme or a light mode, and a switch for them.
- A bundled font.
- Every open nit in the ledger, and any change to `utility.ts` or the T-06d spec: section 7 only records them.

## 6. What only a person can check

Nothing yet, so there is no `manual-test` issue: only a heading and two paragraphs show the colours. Whether the look reads as stock WoW, and key letters on real icons, can be judged from T-07b and T-09a on.

## 7. Ledger

In `docs/plans/README.md`:

1. T-06d2: `merged`. T-07a: `in review`, with its PR link. "Resume here" names T-07b; the two tasks that wait for the owner stay as they are.
2. New nit, from T-06d2: the header at `tools/curation/utility.ts:18-20` doesn't say that items are matched to recipes by name, so the seven "Its recipe is" comments are hard to understand.
3. New line "From T-06d2, for the owner", beside those of T-06c1 and T-06c2, pointing to issue #39:
   - left out: the spell Bright Campfire (7359), the five probable leftovers (Blackfathom Sharpening Stone, Conductive Shield Coating, Magnificent Trollshine, Pop-Up Shrub, Scroll of Spatial Mending), and 9-60 Battery Pack (274048), which has no name in the tables and isn't in the issue
   - in, but doubtful: Unsanctified Grenade (284869), whose use blesses it and doesn't throw it, so Holy Hand Grenade of Alterac (284868) may be the right one; and Mobile Alarm (10719), whose use spell is Explosive Sheep
4. The nit "For T-13a: the icons to export…" holds for T-06d3 as well as T-06b7b: T-13a needs neither, and if either lands after it, its icons must be exported again.
5. New line for T-06d3: Engineering has a ninth learned id, 1235244. Section 4 of the T-06d spec lacks it, and the script asks for it. It has no rank and no description in the tables.
6. New nit, from T-06d2: section 3 of the T-06d spec groups Skinning with Herbalism and Mining, but its four ranks (8613, 8617, 8618, 10768) aren't hidden. Issue #39 asks whether it can be pressed.
