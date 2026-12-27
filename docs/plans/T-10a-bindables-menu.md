# T-10a: bindables menu and lower-ranks toggle

## 1. Goal and tier

The editor gets the menu on the left of the keyboard: foldable sections and groups with everything that can be bound, only what the layout's class can use, and a button that shows the lower ranks too. If the data doesn't load, the page says so and offers another try.

**Tier B:** UI over data that exists. No link, id or data file changes.

**Two PRs,** because a complete draft came to about 500 changed lines without documents:

| Part | Branch | What the live page gains | Code and tests, about |
|---|---|---|---|
| **T-10a1** Data for the menu, and a message when it doesn't load | `feat/T-10a1-menu-data` | The message and "Try again". Until now a failure was silent | 200 lines |
| **T-10a2** Bindables menu with folding and lower ranks | `feat/T-10a2-bindables-menu` | The menu | 310 lines |

T-10a2 is a little over the limit. A third part for the ranks button alone would save about 40 lines and isn't worth another round.

**The boundary.** The menu is for reading until T-11a:

- **Entries are text, not buttons.** A button that does nothing would mislead. T-11a turns each into a `.row` button.
- Every control that T-10a adds works: fold a section, fold a group, show lower ranks, try again.
- The sentence below the keyboard says that nothing can be put on a key yet. T-11a removes it.
- No search box (T-10b), no icons and no gap for them (T-13a), no Macro/Generic section (T-11c), no dragging (T-11b).

## 2. T-10a1: data for the menu, and a message

| File | Change | Lines, about |
|---|---|---|
| `src/core/catalog.ts` | `sectionsFor`, `rowsFor` | 20 |
| `src/core/catalog.test.ts` | Their tests | 45 |
| `src/ui/load-names.ts` → `src/ui/load-data.ts` | Renamed with `git mv`; also gives the sections | 25 |
| `src/ui/load-data.test.ts` | New: the real data | 23 |
| `src/ui/App.svelte` | Loading, the message | 35 |
| `src/ui/Keyboard.test.ts` | `loadData` in place of `loadNames` | 4 |
| `e2e/names.spec.ts` | The message, and trying again | 35 |
| `docs/plans/README.md` | Section 5 | 20 |

### Core

```ts
/** What this class sees, its own section first. An unknown class sees what all classes have. */
export function sectionsFor(menu: Menu, classId: number): Section[];

/** One line of the menu: an entry, or one of its ranks. */
export interface MenuRow extends EntryId, Pick<Entry, 'kind' | 'name'> {}

/** The highest rank of each entry, or all of them from the highest down. Ids are unique in a group. */
export function rowsFor(group: Group, classId: number, lowerRanks: boolean): MenuRow[];
```

- One rule for sections and entries: shown if `class` is missing or equals `classId`. The order is that of `menu.json`, which already has the class sections first.
- The highest rank is the last of `ids`. An entry with a single id shows its `rank` too if it has one (Prayer of Spirit, Wrack).
- Nothing on the page uses these two functions before T-10a2.

### Loading

```ts
export interface GameData {
  readonly names: Names;
  /** By section id */
  readonly sections: ReadonlyMap<string, SectionData>;
}
export async function loadData(): Promise<GameData>;
```

- The same `import.meta.glob` as today, without `eager` and without `menu.json`. The section id is the file's name without folder and `.json`. Still all or nothing. The keys and the menu need the same 15 files, so they are loaded once.
- `App.svelte` holds `data` (`$state.raw`) and `failed` (`$state`). `load()` sets `failed = false` and calls `loadData()`; a rejection sets `failed = true`.
- `const inEditor = $derived(gameKnown && !choosing)`. The `$effect` loads when `inEditor && !data`. So a layout of another game loads nothing, and opening the editor again after a failure still tries once more. **The effect must not read `failed`,** or that second try is lost.
- `Keyboard` gets `gameKnown ? data?.names : NO_NAMES`.

### The message

Between the heading and the rest of the editor, when `inEditor && failed && !data`. `!data` covers two loads that overlap, of which one fails.

- A `.panel` with `role="alert"`: **"The abilities could not be loaded. If trying again does not help, reload the page."** and a `.button` **"Try again"**. Reloading matters: after a deploy, an open page asks for files that no longer exist, and trying again can't help then.
- "Try again" runs `changeScreen(load)`: the button goes away, so the focus moves to the `h2`, as after a change of class. If it fails again, the alert is inserted again, and so announced again.
- Tokens: those of `.panel` and `.button`. Layout: the flex box that the heading has now, as a class `bar` instead of the bare `div` rule.

### Acceptance criteria

1. Class 8 sees Mage, Racials, Consumables, Gear, Craftables/Utility, Game Functions, Raid Markers, in this order; class 11 has Druid in place of Mage; class 63 sees the last six.
2. `rowsFor` gives the highest rank only, or every rank from the highest down. An entry with a `class` appears for that class only, and not for class 63.
3. For all nine classes and for class 63, every group of the real data has at least one row, no two rows of a group share kind and id, and every row is in `names`.
4. If one of the 15 files fails, the message appears in the editor, axe finds nothing, and the keyboard still works. There is no uncaught error.
5. The message isn't on the class page. "Change class" and then "Cancel" asks for the missing file again.
6. "Try again" moves the focus to the `h2` and asks for the file again. If that fails, the message is back; if it works, it is gone for good.
7. By reading: for a layout of another game, nothing is loaded and no message appears. No test can show it before links open (T-12a).
8. The editor still loads 15 files once, and the class page none. Without a failure the page looks and reads as before.
9. Each of these makes a test fail; the tester restores the file after each. In `npm test`: the class filter in `rowsFor` removed; the order of ranks turned round. In `npm run e2e`, after a build: `load` in place of `changeScreen(load)`; the rejection ignored; `&& !failed` added to the effect.
10. `Key.svelte`, `Keyboard.svelte`, `components.css`, `tokens.css`, `package.json`, the lockfile and the configuration files are unchanged.
11. The ledger is as section 5 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

### Tests

- **Unit:** criteria 1 and 2 with a small group made by hand (a spell with three ranks, an item, one name with an id for each of two classes); criterion 3 with `loadData()`, which Vitest can run.
- **Property:** none. Criterion 3 goes through all the real data.
- **Browser** (`e2e/names.spec.ts`): criteria 4 to 6, with `route.abort()` for `**/druid-*.js` that can be switched off. **Wait with `waitForRequest`, not `waitForResponse`:** in Firefox no response event came for a failed file, and the test ran into its time limit.

## 3. T-10a2: the menu

| File | Change | Lines, about |
|---|---|---|
| `src/ui/Bindables.svelte` | New: the menu | 135 |
| `src/ui/App.svelte` | Two columns, the sentence | 45 |
| `src/ui/App.test.ts` | No menu for another game; an unknown class | 10 |
| `e2e/menu.spec.ts` | New | 120 |
| `docs/brief.md` | The "General" group | 1 |
| `docs/plans/README.md` | Section 5 | 20 |

### Structure

`Bindables` gets `classId`, `data` (the sections, or `undefined`) and `failed`. **Never the layout or its assignments,** so an edit doesn't redraw the menu (N8). `App` shows it only if `gameKnown`: in another game our ids would be wrong.

```
section.panel  aria-label="Abilities, items and functions"
├─ div          "Show lower ranks": .button, aria-pressed
└─ div.list     tabindex="-1", scrolls
   ├─ h3 > button.row  aria-expanded   section
   ├─ h4 > button.row  aria-expanded   group
   └─ ul role="list" > li              "Fireball", then a span "Rank 12"
```

- **Two levels fold.** The class's own section starts open and its groups folded, so at 1280 × 720 the whole structure is in view, or nearly. Everything else starts folded. Only what is open is in the page.
- **Fold state:** one `$state<Record<string, boolean>>({})` by section id or `section/group`, holding only what the user changed. Open is `folds[id] ?? section.class !== undefined` for a section, `!!folds[id]` for a group. So no start value has to follow the class.
- "Change class" closes the menu, so folds and lower ranks start afresh, also after "Cancel".
- **Keys of the `{#each}` for entries:** `kind:id`, in a group. Walk on Air is in two groups, so never key over a whole section.
- **Without data,** an open section says "Loading…", or "Not loaded" when `failed`. The message of T-10a1 is above.
- `{@const}` is deprecated in the installed Svelte (5.63.0), and the gate counts the warning as an error. `{const isOpen = $derived(…)}` works; svelte-check, ESLint and Prettier accept it.
- `ul` needs `role="list"`, as in `ClassPage.svelte`.

### Look and tokens

- **Section names** text-accent, **group names** text, both bold from the heading; **entries** text; **ranks** text-muted. All on panel, and on raised under the pointer. No new colour pair.
- **Arrow:** `.row::before`, a `--space-2` square with two borders of `--size-border` in the text colour, turned by `rotate: -45deg`, and `45deg` when `aria-expanded='true'`. It isn't text, so it isn't in the name, and forced colours keep it. No transition.
- **Indent:** groups `--space-3`; entries `calc(var(--space-6) + var(--space-2))`, below the group's name. `overflow-wrap: anywhere`; the rank doesn't break inside.
- `--space-1` between rows.

### Size and place

- In `App.svelte`, `.editor` becomes `max-width: 83rem`: 20rem for the menu at most, 1rem between, 62rem for the keyboard. The footer has the class too and stays aligned.
- **From `64rem` (1024 px) up:** a grid with `minmax(14rem, 1fr) minmax(0, 62rem)` and `--space-4` between. At 1280 px the menu is 240 px wide and the keyboard keeps its 992 px. Below 1264 px the keyboard scrolls sideways in its column, as it already does in a narrow window.
- **There the menu is exactly as high as the column beside it:** `contain: size` and `max-height: none`. Without `contain`, an open section would push the notice out of view.
- **Below `64rem`:** one column, the menu above the keyboard, at most `20rem` high. T-14a decides what a phone shows.
- `.list` scrolls, and the box above it doesn't. T-10b puts the search field into that box, so a focused row can never lie behind it.
- `.list` has `min-height: 5rem` and `--space-2` of padding, and so has the box above it: room for ring and glow.
- Without a menu (another game) the grid has one column.

### Keyboard and screen readers

- **Tab order is reading order:** "Change class", "Show lower ranks", each section and open group from top to bottom, then "Shift" and the keyboard.
- **Enter and Space** fold, natively. The focus stays on the row.
- **`tabindex="-1"` on `.list`** keeps Firefox from making it a Tab stop.
- **Entries aren't Tab stops yet.** Page Down, or an arrow key, scrolls the list from any focused row, so all of them can be read by keyboard.
- **Names:** the region "Abilities, items and functions"; "Mage, expanded" as a button in a heading of level 3; "Fire, collapsed" in one of level 4; a list with its number of items; "Fireball Rank 12"; "Show lower ranks, pressed". The name of the toggle never changes.

### The sentence

"This page is still being built, so nothing can be put on a key yet." The old one says that the list is still being built.

### Acceptance criteria

1. In the editor the menu has the sections of criterion 1 in section 2. The class's section is open and shows its groups; everything else is folded.
2. Sections and groups fold and unfold by click, Enter and Space, and `aria-expanded` follows.
3. Entries are list items with name and rank, and there is no button that does nothing.
4. For a Mage, "Fire" lists "Fireball Rank 12" once. With "Show lower ranks" on, it lists ranks 12 to 1 in this order; off again, only 12. The button shows its state with the tick and `aria-pressed`.
5. Racials, Gnome lists "Escape Artist" and one "Eureka!" for a Mage.
6. After a change to Druid, the first section is Druid, open. Class 63 gets the six common sections, all folded. A layout of game 2 gets no menu.
7. With everything open, at 1280 × 720, 1023 × 720 and 320 × 640: the size of the menu is the same as before, neither the page nor the list scrolls sideways, and axe finds nothing. At 1280 px the menu is on the left of the keyboard and the notice is fully in view; at the other two the menu is above the keyboard.
8. Tab reaches every row in order, forwards and backwards, with at least 6 px around it inside the list. The list itself is no Tab stop, in Firefox too. The next stop after the last row is "Shift".
9. With the focus on a row, Page Down scrolls the list.
10. If a file fails, the open section says "Not loaded"; after "Try again" it shows its groups.
11. With forced colours, arrows and the tick are visible.
12. Each of these makes a test fail; the tester restores the file after each. In `npm test`: the menu shown for another game too. In `npm run e2e`, after a build: `contain: size` removed; the list's `tabindex` removed (Firefox); the padding removed.
13. All other browser tests pass unchanged. `Key.svelte`, `Keyboard.svelte`, `components.css`, `tokens.css`, `package.json`, the lockfile and the configuration files are unchanged.
14. The initial JavaScript is under 27 KB gzipped.
15. `docs/brief.md` and the ledger are as section 5 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

### Tests

- **Unit** (`App.test.ts`): the parts of criterion 6 about class 63 and game 2.
- **Property:** none.
- **Browser** (`e2e/menu.spec.ts`): criteria 1, 2, 4, 5, 6 (Druid), 7, 8, 9. Criteria 8 and 9 skip WebKit, which doesn't tab to buttons on macOS. Press Page Down, not Down: Playwright's WebKit doesn't scroll on arrow keys, not even the page.
- **Tester, by hand:** criteria 3, 10 and 11, and Page Down in WebKit.

**One existing test has little slack.** "at 320 px a click on a key that is partly in view does not scroll" (`e2e/keyboard.spec.ts`) clicks at a fixed place that must be inside a window 640 px high. With the menu above, about 45 px are left on macOS. If it fails in CI because fonts are wider there, scroll the page down first in that test; don't change the menu.

## 4. The ledger's and earlier specs' points

| From | Point | Handled |
|---|---|---|
| Ledger 46, 82 | The task; folds and ranks | T-10a2. Search is T-10b |
| 75 | The pets and nine professions may be missing | They appear by themselves once the data has them |
| 93 | Unknown ids; another game | No menu and no loading there. The nit stays for T-11a |
| 95 | Can a layout of an unknown game be edited? | Still T-11a's question; without a menu nothing is decided |
| 106 | Load by dynamic import; message and button | T-10a1 |
| 123 | `--space-1`; Firefox's Tab stop | T-10a2, with a test. A selected row's glow comes with T-11a |
| 124 | A wrapped row partly outside; `5rem` | `5rem`: T-10a2. All its rows are one line high, so the `scrollIntoView` goes to T-11a with the entries as buttons |
| 125 | Focused row behind a sticky search box | Solved by structure: the box isn't in the scrolling part |
| 126 | Icon squeezed in a wrapped row | To T-13a, which brings the icons |
| 161 | "General" missing in the brief | T-10a2 |
| 162 | Entries with a `class`; Walk on Air | T-10a1 (filter), T-10a2 (key per group) |
| 163 | T-10b: other classes, doubles | Stays. `sectionsFor` and `rowsFor` do the first half |
| 175 | Widen `.editor` | T-10a2 |
| 182 | No data for another game | T-10a1 |
| 190, 191 | Double click on "Cancel" | Measured again, section 5 |
| T-05, line 504 | What no class and an unknown one see | No class: the class page. Unknown: the common sections |
| T-06b3 | `class` on entries | As 162 |
| T-07b2, 77 to 80 | Which style for what | Followed. Search is T-10b's; `aria-pressed` on entries is T-11a's |
| T-07b2, 144 | Do rows and panels look like stock WoW? | Section 7 |
| T-08 | An unknown class or game | As 93 |
| T-09a3, 142, 253, 295 to 302 | Message, button, all or nothing | T-10a1. All or nothing stays |
| T-09a3, 319 | Does a second try work after a real failure? | Yes, section 8 |
| T-09c, 30 | Width, not height | T-10a2: `contain: size` |

## 5. Ledger and brief

Line numbers are those of `docs/plans/README.md` at `b8867db`; the first PR moves them.

**In T-10a1's PR**

1. T-09b2: `merged`. The row T-10a becomes two, both tier B:
   - **T-10a1** "Data for the menu, and a message when it doesn't load", needs T-06d2, `in review` with its link
   - **T-10a2** "Bindables menu with folding and lower ranks", needs T-10a1 and T-07b2, `todo`
2. T-10b and T-11a need T-10a2 in place of T-10a. "Done when": the line of T-10a–b is for **T-10a1–b**.
3. "Resume here" names **T-10a2**; the two tasks that wait for the owner stay.
4. Remove the nits about loading only `menu.json` at the start (line 106) and about the 15 files for another game (line 182).
5. The nit about an id that the data doesn't have (line 93) is "For T-11a" only.
6. The two nits From T-09b2 about the reading rules and about Num Pad 5 and Period (lines 199 and 200) begin with "To correct soon, with the next change to `docs/data-sources.md`:".
7. New, from review 2 of PR #56:
   - From T-09b2: the left padding of the "!" (`Key.svelte:123`) shaves the "t" of "Print". `padding: 0 3px 0 1px` leaves "Print" and "Num" whole, but cuts "Delete" in the middle of its "t".
   - From T-09b2: the comment at `Key.svelte:117`, "so the sign needs no text there", is unclear. It means that `aria-label` replaces the content, so the "!" needs no empty alternative text as the tick does.
   - For the task that draws another keyboard layout: the rows in `system-shortcuts.ts` go by physical key, but macOS goes by the character for letters. Command with Q, W, H or M would mark the wrong keys there.

**In T-10a2's PR**

1. T-10a1: `merged`. T-10a2: `in review`, with its link. "Resume here" names **T-10b**.
2. Remove the nits of lines 123, 125, 161, 162 and 175.
3. Line 124 becomes: "For T-11a: when an entry of the menu is a button, its name can wrap. In Firefox, Tab can then leave it partly outside the list. When it gets the focus and matches `:focus-visible`, call `scrollIntoView({ block: 'nearest' })`. Not on every focus: a mouse click would then move the row under the pointer. Test it with Tab in Firefox."
4. Line 126 is "For T-13a", and says that the rows of the menu are in `src/ui/Bindables.svelte`.
5. Line 190 becomes: "After 'Change class', a double click on 'Cancel' also turns a modifier on (Ctrl at 1280 px, Shift at 1100 px). Harmless." Line 191 stays.
6. New, for T-11a: the entries in `Bindables.svelte` become `.row` buttons. A group can have more than 100 (Accessories: 129), so decide whether each is a Tab stop. A selected entry can be folded away or be a rank that is hidden again: say what happens to the selection. If undo changes the class, the menu stays open and must show the new class's section.
7. New, for T-11a: a double click on a class also hits what appears in its place: a key from 1024 px up, a row of the menu below. Harmless as long as a click on a key does nothing. Once it selects, look at it again.
8. New, for T-10b: the search field goes into the box above `.list`, which doesn't scroll. If results replace the list, the folds must survive.
9. New, for T-14a: below 1024 px the menu is above the keyboard. A desktop window of 1280 px at 200% zoom counts as 640 px, so hiding the menu by width alone takes it away from people who zoom (WCAG 1.4.4).

**`docs/brief.md`,** the row "The class": "One group per talent tab, "General" for what fits none of them, and pet abilities for Hunter and Warlock".

## 6. Out of scope

Choosing an entry and assigning it (T-11a), search (T-10b), dragging (T-11b), Macro/Generic (T-11c), icons (T-13a, T-13b), the phone view and its note (T-14a), a filter for the player's race, remembering folds, folding everything at once, and the nits of PR #56 themselves.

## 7. What only a person can check

One `manual-test` issue, with T-10a2. It doesn't hold up the merge.

*Expected:* the menu reads like a part of the game's interface, and things are where a player looks for them. *Steps:* open the live page, choose your main class, find ten things you have on your bars, with and without lower ranks. Then once with the keyboard alone, once with VoiceOver in Safari, and with NVDA if there is a Windows PC. *Checklist:*

- It looks like stock WoW beside the keyboard.
- Two clicks to an ability aren't annoying, and it is clear that rows fold.
- "Craftables/Utility" isn't too long to scan (the brief would split it).
- It is clear that entries can't be chosen yet.
- In Safari, arrow keys and Page Down scroll the list from a focused row.
- The screen reader says section, group, state and number of entries, and "Fireball Rank 12" sounds right.

## 8. Decisions taken without the owner

None is hard to reverse, at ADR level or against a non-negotiable.

| Question | Options | Choice and reason | Settled by |
|---|---|---|---|
| What are entries before T-11a? | text; buttons that do nothing; buttons that select but can't assign | Text: nothing on the live page misleads | T-11a |
| One PR or two? | one of about 500 lines; two; three | Two: each is useful alone | the owner's word |
| What folds? | sections and groups; sections only | Both: Game Functions has 267 entries, Accessories 129 | the eye, in the issue |
| What is open at first? | the class's section with its groups folded; its groups open too; nothing | The first: the whole structure is in view at 1280 × 720 | the eye, in the issue |
| Racials: all ten races for every class? | all; only those the class can be | All: the brief lists them, and the data doesn't say which race can be which class | the owner's word |
| Order of ranks? | highest first; lowest first | Highest first: the row that is always there keeps its place | the eye |
| Do folds and lower ranks survive "Change class"? | start afresh; stay | Afresh: simplest, and after a change the new class matters. After "Cancel" it costs a few clicks | the owner's word |
| How high is the menu? | as high as the keyboard's column; as high as the window | The column: the notice stays in view and nothing jumps. A large window leaves space unused | the eye |
| Where does the menu go in a narrow window? | above the keyboard, at most 320 px high; below it; hidden | Above, below 1024 px: reading order and Tab order agree, and nothing is lost at high zoom. On a phone the keyboard moves down until T-14a | T-14a |
| Where is the message about a failed load? | across the editor; in the menu | Across: it is about the names on the keys too | the eye |
| What is the menu called for screen readers? | "Abilities, items and functions"; "Bindables" | The first: "bindable" is our word, not the players' | a screen reader user |
| What does the unknown class see? | the common sections; no menu | The common sections: they are right for every class | the owner's word |

## 9. Confirmed and not

**Confirmed** with a complete draft of both parts outside the repo (Svelte 5.63.0, macOS):

- Types, lint, format and 628 unit tests pass. In the three browsers, 171 browser tests pass and 6 are skipped, all in WebKit.
- **Trying again works after real failures:** a small server that cut the connection, or answered 404 or 503, then recovered. In Chromium, Firefox and Playwright's WebKit, each try asked for the file again.
- `contain: size` gives the menu the height of its neighbour in all three. At 1280 × 720 the menu is 240 × 494 px and the footer ends at 705 px, as before.
- With everything open, more than 900 entries are in the page, and the menu keeps its size.
- The changes named in the two criteria about failing tests each fail a test.
- Initial JavaScript: 24.7 KB after T-10a1, 25.4 KB after T-10a2.

**Unconfirmed**

- **Real Safari:** trying again, and scrolling the list with arrow keys. The issue in section 7 covers the keys. If Safari remembers a failed file, the message already says to reload.
- **Widths on Linux and Windows.** Wider fonts or a scrollbar that takes up room make more names wrap. CI shows whether the tests hold; no test measures text.
- **Another game loads nothing** (criterion 7 in section 2): by reading only. T-12a can test it with a real link.
