# T-10b: fuzzy search

## 1. Goal and tier

A search field on top of the menu. It finds everything the class can use by name, with typing mistakes, by abbreviation ("motw"), by rank ("fireball 4"), and by tag or group ("mana" also finds Dark Rune). The results take the place of the sections, the best first. Clearing the field brings the menu back as it was.

**Tier B:** search and UI over data that exists. No link, id or data file changes, and no new dependency.

**Two PRs,** because a complete draft came to about 500 changed lines without documents:

| Part | Branch | What it brings | Code and tests, about |
|---|---|---|---|
| **T-10b1** Search in core | `feat/T-10b1-search-core` | The matching, tested on the real data. Nothing on the page yet, as with T-09a1 and T-09c1 | 270 lines |
| **T-10b2** Search field in the menu | `feat/T-10b2-search-field` | The field, the results, and the time limit's test | 220 lines |

Entries stay text until T-11a, in the results too.

## 2. T-10b1: search in core

| File | Change | Lines, about |
|---|---|---|
| `src/core/search.ts` | New | 155 |
| `src/core/catalog.ts` | `entriesFor` and `rowsOf`, taken out of `rowsFor` and exported | 13 |
| `src/core/search.test.ts` | New | 100 |
| `docs/plans/README.md` | Section 5 | 10 |

### Interface

```ts
/** An entry prepared for a class, so that a key press only compares. */
export interface Searchable {
  /** From the highest rank down */
  readonly rows: readonly MenuRow[];
  readonly words: readonly string[];
  /** The words of its groups and tags */
  readonly about: string[];
}
/** Everything that a class sees, once each, in the menu's order. */
export function searchables(menu: Menu, data: ReadonlyMap<string, SectionData>, classId: number): Searchable[];
/** Lower case, without accents and apostrophes: "Hunter's Mark" gives "hunters" and "mark". */
export function wordsOf(text: string): string[];
/** The best first, and in the menu's order where they are equally good. */
export function search(entries: readonly Searchable[], query: string, lowerRanks: boolean): MenuRow[];
```

- **Another class's entries** are left out by `sectionsFor` and `entriesFor`, the rule the menu uses.
- **Once each:** by `kind` and first id. A second home adds its group's words to `about`, so Walk on Air is found under both Skyborne groups.
- **`wordsOf`:** NFKD, then without marks and without `'` and `’`, lower case, split into runs of letters and runs of digits. "PW:S" gives "pw" and "s"; "r4" gives "r" and "4".

### Matching

Every word typed must match the entry, in any order. An entry is as good as its worst word:

| Level | Meaning | Example |
|---|---|---|
| 1 | The whole name | "blink" |
| 2 | The name's start | "mana p": Mana Potion |
| 3 | Each word starts a word of the name | "mark wild": Mark of the Wild |
| 4 | Everything typed, without spaces, is the starts of the name's words in turn, from the first. *a, and, in, of, the, to* can be left out | "motw", "mow", "fnova", "iceblock" |
| 5 | A word is inside a word of the name (3 letters or more) | "shield": Greater Stoneshield Potion |
| 6 | A word starts a word of the entry's tags or group (3 letters or more) | "mana": Dark Rune; "movement": Jump |
| 7 | 2 or 3 letters are in one word in this order, and it starts with the first | "fb": Fireball |
| 8 | A mistake (4 letters or more): letters left out as in level 7, or 1 letter wrong, missing, too many or swapped with the next; 2 from 8 letters on | "frstblt", "firbal", "socrch" |

- **Level 8 counts only if nothing matches better.** Otherwise "kick" also finds Pick Lock.
- For mistakes, compare with the start of the word that fits best (the smallest value in the last row of the distance table), because the user may still be typing. Skip words too short to fit, and stop at a typed word that matches nothing: both only save time.
- **A typed word with a digit** matches only the start of a word (level 3), never by levels 5 to 8.
- Section names aren't searched: "mag" would find the whole Mage section.

**Ranks.** An entry gives the rows that the menu would give: the highest rank, or all from the highest down with `lowerRanks`. If the query ends in a number after at least one other word, with "r" or "rank" before it or not, there is a second search without the number, and it gives only the rows of that rank, whatever `lowerRanks` is. Its rows come after those that have the number in their name ("bar 2": Action Bar 2 Button 1 first, Ice Barrier Rank 2 and then Blizzard Rank 2 last). Level 8 is decided once for both: only if neither search gives a row without mistakes, both run again with them. **Put both through a `Set`:** the same row twice would stop the page, because it is a key of an `{#each}`.

### Acceptance criteria

1. The table in "Tests" holds on the real data.
2. For a Mage, "mana" gives Mana Shield first and also Dark Rune; "gnome" gives only Escape Artist and one Eureka!; "fb" gives Fire Blast before Fireball and Frostbolt. "windshaper" and "high order" both find Walk on Air, once.
3. With `lowerRanks`, "fireball" gives ranks 12 to 1 in this order, and "fireball 4" still only rank 4.
4. A class never gets another's entries: "fireball" finds nothing for a Druid and for class 63.
5. Nothing is found for an empty text, spaces, "...", an emoji, "qqq" and "fireball 99".
6. For any text, `search` doesn't throw, gives no row twice, gives only rows of the class, and with `lowerRanks` gives at least the rows it gives without.
7. `rowsFor` behaves as before; its tests are unchanged.
8. Each of these makes `npm test` fail; the tester restores the file after each: swapped letters not recognised; level 8 always added; the small words removed; the check of the rank removed; the second home not adding its words.
9. The page looks and works as before, and the initial JavaScript grows by less than 0.5 KB. `src/ui/`, `e2e/`, `package.json`, the lockfile and the configuration files are unchanged.
10. The ledger is as section 5 says. `./scripts/gate.sh` passes.

### Tests

- **Unit,** on the real data, read with `import.meta.glob(…, { eager: true })` as in `describe.test.ts` (ESLint keeps `src/ui/` out of core, tests too). The complete result for each:

| Class | Query | Result |
|---|---|---|
| Mage | fireball, FIREBALL, firbal, fireballl, riceball | Fireball 12 |
| Mage | fireball 4, fireball r4, Fireball (Rank 4), firbal 4 | Fireball 4 |
| Mage | frstblt; socrch; fnova; iceblock | Frostbolt 11; Scorch 7; Frost Nova 4; Ice Block |
| Mage | arcane missles; walk on air | Arcane Missiles 8; Walk on Air |
| Druid | motw, mow | Mark of the Wild 7 |
| Priest | pws | Power Word: Shield 10 |
| Paladin | gbok | Greater Blessing of Kings |
| Shaman | wind fury | Windfury Totem 3, Windfury Weapon 4 |
| Rogue | kick | Kick 4 |

  Then criteria 2 to 5, and `wordsOf` with a straight and a curly apostrophe and an accent. A patch of the game can change such a row: correct the test then.
- **Unit:** every entry of the Mage's own section comes first when its name is typed. Not all entries of all classes: at about 2 ms each that would run into Vitest's time limit in CI.
- **Property:** criterion 6, with texts of any characters and texts made of the data's words and small numbers. `import * as fc`, and no time measured here.
- **Browser:** the existing tests, unchanged.

## 3. T-10b2: the field

| File | Change | Lines, about |
|---|---|---|
| `src/ui/Bindables.svelte` | Field, "Clear", status, results | 85 |
| `e2e/search.spec.ts` | New | 120 |
| `e2e/menu.spec.ts`, `e2e/mouse.spec.ts` | One place each, see "Existing tests" | 5 |
| `docs/plans/README.md` | Section 5 | 15 |

### Structure

```
section.panel  aria-label="Abilities, items and functions"
├─ div.tools    input.field  type="search"
│               "Clear": .button, only if something is typed
│               "Show lower ranks": .button, as now
├─ p            role="status", always in the page
└─ div.list     the sections, or  ul role="list" > li  with the results
```

- **State:** `query` only. `searching` is `wordsOf(query).length > 0`, so spaces or "..." leave the menu as it is. The prepared entries and the results are `$derived`: made at the first letter, and again only for other data or another class.
- **Folds survive** because they stay in the component's `folds`; only the markup goes. "Change class" closes the menu, so the query starts afresh with it, as the folds do.
- **One snippet for the entries,** `rows(MenuRow[])`, used by the groups and by the results. T-11a then turns text into buttons in one place.
- **Results start at the top:** set the list's `scrollTop` to 0 on every input and on clearing. After clearing, the menu is at its top, whatever was scrolled before.
- **Every result is in the page,** no limit: at most a few hundred rows, which section 3's measurements include.
- `maxlength="50"`, `autocomplete="off"`, `spellcheck="false"`. The longest text is bounded, so the time is too. The query is never put into the page, not even in "No results".
- No delay after a key press: the search is fast enough.

### Status

`<p role="status">` is empty while nothing is searched. It must be in the page before its text changes, or screen readers don't announce it. Otherwise: "22 results", "1 result", "No results", or, without data, "Loading…" or "Not loaded" as in an open section. When the data arrives, the results of what was typed appear by themselves.

### Look and tokens

- The field is `.field`, "Clear" is `.button`. `.tools` wraps, with `--space-2` between; the field has `flex: 1 0 45%`, so at 240 px "Clear" fits beside it and "Show lower ranks" goes below.
- Hide `::-webkit-search-cancel-button`: it can't be reached by Tab, and browsers differ (from general knowledge, not tried).
- Status and results in text, ranks in text-muted, all on panel. Results are indented by `--space-3` only. No new colour pair.
- The list as a Tab stop has `outline: var(--size-ring) solid var(--color-focus)` with an `outline-offset` of minus `--size-ring`, on panel, a pair that `tokens.test.ts` already checks.
- **The menu's size never depends on the results.** Below `64rem`, `max-height: 20rem` becomes `height: 20rem`; from `64rem` up, `height: auto` with `contain: size` as now. With `max-height` the draft's keyboard jumped up by 108 px at "zzz".
- The second line costs 44 px: at 1280 × 720 a Mage's folded menu now ends at "Game Functions", and "Raid Markers" needs scrolling.

### Keyboard and screen readers

- **Tab order:** "Change class", the field, "Clear" if it is there, "Show lower ranks", the results or the rows, then "Shift".
- **Escape in the field** clears it (`preventDefault`, or Safari may leave full screen). **"Clear"** does the same and gives the focus to the field, because the button goes away.
- **The results are a Tab stop while there are any:** `tabindex="0"`, `role="group"` and `aria-label="Results"` on `.list`. They hold no button yet, so nothing else could scroll them by keyboard, and axe reports it. Otherwise `tabindex="-1"`, no role and no label, as now. Svelte warns (`a11y_no_noninteractive_tabindex`), and warnings fail the gate: `svelte-ignore` with the reason. T-11a takes this out again.
- **Names:** the field is "Search abilities, items and functions", with the placeholder "Search"; "Clear"; "Results". Enter in the field does nothing until T-11a.
- **A row that wraps, in Firefox.** "High Order Skyborne" and "Windshaper Skyborne" already take two lines at 1280 px. With the list now shorter, Tab leaves the second one 5 px outside it, and `e2e/menu.spec.ts` fails, every time. So the fold buttons get an `onfocus` that calls `scrollIntoView({ block: 'nearest' })` if the button matches `:focus-visible`, as `Key.svelte` does. This is the ledger's note for T-11a, needed earlier.

### Within 50 ms (N8)

**What is measured:** from the `input` event to the finished layout with the results, in the built page, for a Mage with all data and lower ranks on. Measured so in the draft, slowest query of eight:

| | First try | Best of five |
|---|---|---|
| Chromium | 5 ms | 3 ms |
| Firefox | 10 ms | 4 ms |
| WebKit | 16 ms | 3 ms |
| Chromium, six times slower (CDP) | 17 ms | 17 ms |

**The committed test** takes the best of five for each query and expects less than 50 ms. A busy machine disturbs single tries, so the best one is steady, and a search that is really too slow is slow every time. In `page.evaluate`: set `value`, dispatch `input`, `await Promise.resolve()` (Svelte has then updated the page), read the number of `li` and `scrollHeight`, stop the clock; then empty the field in the same way. Queries: "a" (more than 200 rows), "ab", "fireball", "potion of heeling", and 50 characters of "misteak misteak…". Also expect rows for "a", so that the test can't measure nothing. If it ever fails in CI, find out why; don't raise the limit.

### Acceptance criteria

1. Typing replaces the sections by the results of `search`, as list items with name and rank. Clearing by "Clear", by Escape or by deleting the text brings the sections back, with the same ones open.
2. "Clear" is there only if something is typed. After it, and after Escape, the field is empty and has the focus.
3. The status says "1 result", "12 results", "No results", or nothing. "..." shows the menu.
4. "Show lower ranks" changes the results of the present search. "fireball 4" shows rank 4 with it on or off.
5. If a file failed, the status says "Not loaded"; after "Try again" the results of the typed text appear. "Change class" empties the search.
6. Tab goes through the stops above in this order. With the focus on the results, Page Down scrolls them. "No results" and the folded menu are no Tab stop themselves, in Firefox too.
7. Typing on after scrolling shows the new results from the top.
8. At 1280 × 720, 1024 × 720 and 320 × 640, with "a", "fire" and "zzz": the menu keeps its size, nothing scrolls sideways, and axe finds nothing. "Clear" is on the field's line.
9. Tab reaches every row of the menu with at least 6 px around it, in Firefox too.
10. Every query of the time test takes less than 50 ms. The tester also runs it once in Chromium at six times slower: every first try is below 50 ms.
11. Each of these makes `npm run e2e` fail after a build; the tester restores the file after each: `tabindex` always -1; `max-height` in place of `height`; `scrollTop` not set on input; `onfocus` removed (Firefox).
12. The initial JavaScript is under 28 KB gzipped. `src/core/`, `components.css`, `tokens.css`, `App.svelte`, `Key.svelte`, `Keyboard.svelte`, `package.json`, the lockfile and the configuration files are unchanged.
13. The ledger is as section 5 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

### Tests

- **Unit, property:** none new; section 2 has them.
- **Browser** (`e2e/search.spec.ts`): criteria 1 to 4, 5 (the failed file, as in `e2e/names.spec.ts`), 6, 7, 8 and 10. Criterion 6 skips WebKit, which doesn't tab to buttons on macOS. For criterion 7, set `scrollTop` from a script: after Page Down, Firefox goes on scrolling smoothly and moves the new results too.
- **Existing tests.** `e2e/menu.spec.ts`, "Tab reaches every row…": one more Tab, onto the field, before the loop. `e2e/mouse.spec.ts`, `expectRow`: there are two statuses now, so take the one with the text "Mouse". Nothing else changes.
- **Tester, by hand:** the picture at 1280 px with "fire"; forced colours; "Change class" with a text typed.

## 4. Out of scope

Choosing a result, Enter and arrow keys from the field into the results (T-11a); icons (T-13a); a key that jumps to the field; marking the matched letters; new tags for players' slang; remembering a search; searching the keyboard for what is assigned.

## 5. Ledger

Line numbers are those of `docs/plans/README.md` at `93746c4`.

**In T-10b1's PR**

1. T-10a2: `merged`. The row T-10b (line 48) becomes two, both tier B:
   - `| T-10b1 | Fuzzy search in core | B | T-10a2 | in review | (link) |`
   - `| T-10b2 | Search field in the menu | B | T-10b1 | todo | |`
2. "Resume here" names **T-10b2**; the two tasks that wait for the owner stay. "Done when", line 83: **T-10a1–b2**.
3. Remove the nit of line 159.
4. New: "From T-10b1: some slang isn't found, such as "snd" for Slice and Dice. A tag in `tools/curation/` would do it."

**In T-10b2's PR**

1. T-10b1: `merged`. T-10b2: `in review`, with its link. "Resume here" names **T-11a**.
2. Remove the nit of line 201. Line 123 becomes: "For T-11a: when an entry of the menu is a button, give it the `onfocus` of the fold buttons in `src/ui/Bindables.svelte`, or Firefox leaves a wrapped name partly outside the list. Test it with Tab in Firefox."
3. New, for T-11a: "when the results are buttons, `.list` is no Tab stop any more: remove `tabindex="0"`, `role`, `aria-label` and the `svelte-ignore` in `src/ui/Bindables.svelte`. Decide what Enter and the Down arrow do in the search field, and what happens to a selected entry that the search hides."
4. Line 203 (`classId`) gets: "While something is typed, the search's entries are prepared again too."

## 6. What only a person can check

One `manual-test` issue, with T-10b2. It doesn't hold up the merge.

*Expected:* you find an ability faster by typing than by unfolding. *Steps:* open the live page, choose your main class, and search for ten things on your bars as you would type them in chat, abbreviations and typing mistakes too. Then once with VoiceOver in Safari, and with NVDA if there is a Windows PC. *Checklist:*

- What you meant is among the first results. Note each query where it isn't.
- It isn't annoying that short texts such as "ss" also find items.
- It is clear where a result such as "Star" belongs, without its group beside it.
- "Clear" and Escape do what you expect, in Safari's full screen too.
- The screen reader says the number of results, and doesn't talk over your typing.
- Losing sight of "Raid Markers" at first is acceptable.

## 7. Decisions taken without the owner

None is hard to reverse, at ADR level or against a non-negotiable.

| Question | Options | Choice and reason | Settled by |
|---|---|---|---|
| One PR or two? | one of about 500 lines; two | Two: the limit is about 300 | the owner's word |
| How are results shown? | one list, the best first; the sections, filtered and open | One list: the best is on top, and T-11a can let Enter take it | the eye, in the issue |
| Does a result show its group? | no; in a second line; beside the name | No: names are unique for each class, the menu is 240 px wide, and icons follow in T-13a | the eye, in the issue |
| When do typing mistakes count? | only if nothing matches better; always, at the end | Only then: "kick" would also find Pick Lock | the issue's queries |
| Are two letters enough, such as "fb"? | yes, listed last; no | Yes: players write so. It makes some lists long | the eye, in the issue |
| Lower ranks in results? | as the button says, and a typed number shows that rank; always all | The first: same rule as the menu, and "fireball 4" is quick | the owner's word |
| Does the search look at groups and sections? | groups and tags; also sections; names only | Groups and tags: a section's name would find hundreds | the owner's word |
| How is the field cleared? | our "Clear" button and Escape; the browser's own cross | Ours: the cross can't be reached by Tab, and browsers differ | the eye |
| Is there a visible label? | placeholder "Search" and a name for screen readers; a line above | The first: a line of its own costs 24 px of the list | the eye |
| Is the number of results announced at each key press? | at once; after a pause in typing | At once: one text for everyone, no timer. If it talks too much, add a pause | a screen reader user |
| Where does the list stand after clearing? | at the top; where it was | At the top: simplest | the owner's word |

## 8. Confirmed and not

**Confirmed** with a complete draft of both parts outside the repo (Svelte 5.63.0, macOS):

- Types and lint pass, and so does the whole browser suite in three browsers with the last version of the draft: 195 pass, 9 are skipped.
- The results in the tables, the times, and the 27.1 KB of initial JavaScript (25.4 KB before).
- Preparing the entries takes about 0.6 ms and one search 0.1 to 5 ms, in Node.
- Each change of criterion 8 in section 2 fails a test. So do the first three of criterion 11 in section 3, in Chromium; without `onfocus`, Firefox failed six times out of six.

**Unconfirmed**

- **Widths on Linux and Windows.** At 240 px, "Clear" has about 20 px to spare on the field's line. If criterion 8 fails in CI, make the field's 45% smaller; don't drop the check.
- **Times in CI.** The slowest best-of-five was 17 ms at six times slower, so there should be room. The first CI run shows it.
- **Real Safari:** Escape in full screen, and whether the list scrolls by keys. In the issue.
- **What screen readers say** while the number changes at each key press. In the issue.
