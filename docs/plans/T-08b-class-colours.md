# T-08b: Class names in class colours

## 1. Goal and tier

Each name on the class page has the game's colour for that class ([owner's decision](owner-decisions.md), "The page").

**Tier B:** theme and UI. The layout, the link and the data don't change. One PR, about 100 lines. No ADR: a revert undoes it.

## 2. The colours

A name sits on two backgrounds only: `panel` at rest, and `raised` when hovered or selected. Focus adds a ring and leaves both alone. There is no gradient and no pressed-down state. Each pair needs 4.5:1, because the names are 16 px text.

| Token | Value | on `panel` | on `raised` | |
|---|---|---|---|---|
| `--color-class-warrior` | `#c69b6d` | 6.75 | 5.81 | the game's |
| `--color-class-paladin` | `#f48cba` | 7.56 | 6.51 | the game's |
| `--color-class-hunter` | `#aad372` | 9.97 | 8.58 | the game's |
| `--color-class-rogue` | `#fff468` | 14.94 | 12.85 | the game's |
| `--color-class-priest` | `#ffffff` | 17.06 | 14.68 | the game's |
| `--color-class-shaman` | `#1e90ff` | 5.27 | 4.54 | **lighter**: the game's `#0070dd` has 3.54 and 3.05 |
| `--color-class-mage` | `#3fc7eb` | 8.60 | 7.40 | the game's |
| `--color-class-warlock` | `#8788ee` | 5.51 | 4.74 | the game's |
| `--color-class-druid` | `#ff7c0a` | 6.61 | 5.69 | the game's |

**Source:** the class colours in the game's own table of classes, build 1.60.1.71619 (the owner's export, checked on 2027-01-02). The [Warcraft Wiki](https://warcraft.wiki.gg/wiki/Class_colors) lists the same nine. The implementer has nothing to look up.

**The Shaman's shade** keeps the game's hue and full saturation, and is only as light as `raised` needs. A darker background can't rescue `#0070dd`: even on black it has less than 4.5.

## 3. Files and design

### `src/theme/tokens.css`

A group "Class names" after "Text", with the nine tokens in the order above. Its comment says that they are the game's class colours, for the class page, and that the Shaman's is lighter than the game's `#0070dd`, for contrast.

### `src/theme/tokens.test.ts`

Add to `PAIRS`, built from `Object.keys(CLASS_IDS)` of `src/core/link-numbers.ts`: at least 4.5 for `class-<name>` on `panel` and `raised`. So a class that gets a number also needs a token. The mapped rows need a type annotation, or TypeScript widens the tuple.

### `src/ui/ClassPage.svelte`

- The button gets `data-class={id}`, the class's fixed number.
- The `<style>` gets one rule for each class, such as `[data-class='2'] { color: var(--color-class-paladin); }`. Svelte 5.63.1 keeps and scopes such a rule without a warning (compiled to check).
- Not an inline style with a token name built from the class name: the scan in `tokens.test.ts` reads only `<style>`, and would miss a wrong name.
- `components.css` doesn't change, so rows in the menu keep their colour.

**JavaScript:** one attribute. The initial scripts are 35.3 KB of 60 KB now.

### What stays as it is

- **Signs of state (N5):** hover changes the background. Focus has the ring. Selected has the gold border, the glow, the tick and `aria-pressed`. The name's colour is the same in every state, so it never means anything. The Rogue's yellow is close to the gold of a selection, and the tick and border still tell them apart.
- **Keyboard and screen readers:** Tab goes through the classes in order, and Enter or Space chooses. A button's name is the class name, and no name mentions a colour.
- **Contrast themes:** the browser replaces the class colours with the user's own button text. Don't add `forced-color-adjust`. The tick and `aria-pressed` still show the selection.
- **A class without a rule**, such as a future one: its name has the row's normal `--color-text`. An unknown class from a link isn't on the class page.

### Ledger, `docs/plans/README.md`

1. T-06e4a: `merged` (#109). T-08b: `in review`, with its PR.
2. "Resume here": class names have their colours (T-08b), and what is next in the table's order.
3. Three open nits from T-06e4a (#109):
   - `alsoIds` can hide a learned rank that the table numbers (`tools/catalog.ts:271`). A sentence in the field's comment is enough.
   - `rankByPlace` passes for ids without a rank in the table (`tools/learned.ts:105`).
   - No test refuses an id in `rankByPlace` that is only in `alsoIds` (`tools/catalog.test.ts:514`).

## 4. Acceptance criteria

1. `tokens.css` has the nine tokens with the values of section 2.
2. The contrast tests cover each of them on `panel` and on `raised`, with at least 4.5. With `#0070dd` for the Shaman, they fail.
3. On the class page each name has the colour of its token, at rest, hovered, focused and selected.
4. The selected class still has the gold border, the tick and `aria-pressed="true"`, and no other class has them.
5. With forced colours, all nine names have the same colour, and the selected one has its tick.
6. The heading of the editor, the class's section in the menu and "Cancel" look as before.
7. axe finds nothing on the class page, on the first visit and when changing the class.
8. No raw colour outside `tokens.css`, no new dependency, and the initial JavaScript grows by less than 0.2 KB.
9. The ledger has the edits of section 3.

## 5. Tests

- **Unit** (`tokens.test.ts`): the new pairs. The existing tests then cover names, duplicates and unused colours.
- **Property:** none, because no logic changes.
- **Browser** (`e2e/class-page.spec.ts`), two tests. Move `colour()` from `components.spec.ts` to `checks.ts` and use it in both files.
  1. *Each name has its class's colour:* choose Mage, then "Change class". For each of `CLASSES`, compare `color` with `class-<name in lower case>` at rest, hovered and focused. Mage is the selected one. Exactly one button is pressed.
  2. *Forced colours replace the class colours:* after `emulateMedia({ forcedColors: 'active' })`, the nine computed colours are one and the same, and the pressed row's `::after` has the tick.
- axe already runs on both states of the class page, in `check()`.

**Unconfirmed:** which browsers really replace colours under `emulateMedia`, and don't only match the media query. WebKit probably only matches it, so test 2 skips WebKit, with that reason. The implementer checks Chromium and Firefox. If Firefox doesn't replace them either, skip it in the same way and say so in the PR.

**Never start WebKit on this Mac:** use `npm run e2e -- --project=chromium --project=firefox`. CI runs WebKit.

## 6. Out of scope

- Class colours anywhere else. Two other places show a class name: the editor's heading, and the title of the class's section in the menu. The owner named the class page only.
- Class icons (T-13a, T-13b).
- Other changes to the class page, and fixing the three nits.

## 7. What only a person can check

One `manual-test` issue. It doesn't hold up the merge.

**Title:** Manual test: class names in class colours (T-08b)

**Expected:** the nine names have the colours that the game uses. Only the Shaman's blue is lighter, so that it can be read on the dark panel.

**Steps:** open the page and look at the class names. Choose one, then "Change class".

**Checklist:**

- [ ] The colours look like the game's.
- [ ] The Shaman's lighter blue still looks like the Shaman's.
- [ ] It is clear which class is selected, also beside the Rogue's yellow.
