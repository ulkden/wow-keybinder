# T-09a3: assigned keys

## 1. Goal, tier and split

A key says what is assigned to it: in its name for screen readers, in a short text on the key, and in full on a line below the keyboard. Whatever the page doesn't know shows a placeholder and stays in the layout.

**Tier B:** UI. No link or data depends on it, and all of it can change later.

This builds on section 4 of [the T-09a spec](T-09a-keyboard.md). Section 8 lists where it departs from it.

**A complete draft came to about 480 changed lines without the ledger,** so this is two PRs. Each works on its own.

| PR | What | Lines, about |
|---|---|---|
| **T-09a3a** | In core: what an assignment is called, and its short text. The page doesn't change | 200 |
| **T-09a3b** | The page: `Key.svelte`, the line below the keyboard, loading the data | 325, of which about 90 are the button moving from one file to another |

T-09a3a uses the branch `feat/T-09a3-assigned-keys`. T-11a needs T-09a3b.

## 2. T-09a3a: what an assignment is called

| File | Change | Lines, about |
|---|---|---|
| `src/core/describe.ts` | New | 75 |
| `src/core/describe.test.ts` | New | 100 |
| `docs/plans/README.md` | Section 7 | 25 |

### Interface

```ts
/** Every entry of the data files, by kind and id. */
export type Names = ReadonlyMap<string, EntryId & { readonly name: string }>;
export const NO_NAMES: Names; // empty: for a layout of another game
export function namesOf(files: readonly SectionData[]): Names;

export interface Description {
  readonly name: string;
  readonly short: string;
  readonly rank?: number | undefined;
}
/** `names` is `undefined` as long as they aren't loaded. */
export function describe(bindable: Bindable, names: Names | undefined): Description;
/** "Q", or "Q, Fireball (Rank 4)" */
export function fullName(key: string, bindable: Bindable | undefined, names: Names | undefined): string;
export function shortText(name: string, most?: number): string; // 4 by default
```

- **`namesOf` takes every entry whatever its `class`,** because changing the class keeps assignments. Its key is `${kind}:${id}`. An id listed twice has the same name, icon and rank, so the last one may win.
- **The game isn't a parameter.** For another game the caller passes `NO_NAMES`, and every id is then unknown.
- `icon` comes along for T-13a. Nothing reads it yet.

### What `describe` gives

| Assignment | `name` | `short` | `rank` |
|---|---|---|---|
| a known id without a rank | Action Button 1 | AB1 | – |
| a known id with a rank | Fireball (Rank 4) | Fir | 4 |
| a macro, in any game, loaded or not | macro Burst | Burs | – |
| a macro whose name has nothing visible | macro without a name | macr | – |
| an id that `names` lacks | unknown assignment | ? | – |
| kind `unknown`, loaded or not | unknown assignment | ? | – |
| any other kind while `names` is `undefined` | name not loaded | … | – |

"Nothing visible": only characters of the Unicode groups Z (spaces) and C (control, format), those with the property `Default_Ignorable_Code_Point` (such as U+FE0F in many emoji, and U+3164), and U+2800, the blank braille. A link can hold such a name, or an empty one.

### The short text

1. **Split the name into words:** runs of numbers (`\p{N}`), and a letter with the letters, marks and apostrophes after it (`\p{L}[\p{L}\p{M}'’]*`). First take out the characters with `Default_Ignorable_Code_Point`: some are letters or marks. So `Trinket1` is two words, and "Hunter's" is one.
2. **No word** (a macro called `!!!` or an emoji): the name without its invisible characters, cut.
3. **One word:** its start. Fireball is "Fire".
4. **Several words:** the first letter of each, as it is written, and numbers whole. Mark of the Wild is "MotW".
5. **With two numbers or more,** begin at the first number: Action Bar 2 Button 12 is "2B12".
6. **Too long:** drop the second part until it fits. Special Action Button 10 is "SB10". The first part says the most, and the last is often the number.
7. **At most four characters, or three when a rank stands beside it.** Count code points, so that no character is cut in half.

**Why these limits.** A 40 px key has 34 px inside its border. Measured at 12 px in Chromium, Firefox and WebKit on macOS, over all 2,389 ids:

| Limit | Without a rank: too wide | With a rank: too wide |
|---|---|---|
| 3 | none | about 100, by up to 8 px |
| **4** | 18, by up to 5 px | about 430, by up to 13 px |
| 5 | 55, by up to 10 px | about 530, by up to 19 px |

So it is 4 without a rank and 3 with one. What is still too wide gets cut off at the edge (section 3).

**What it can't do:** 30 of the 266 functions still share their text with another, such as Set View 1 and Save View 1 (both "SV1"). With first letters cut to four it was 118. The line below the keyboard tells them apart.

### Acceptance criteria

1. `namesOf`, over the 15 section files, finds each of their ids with its name, icon and rank, those with a `class` too.
2. `describe` gives every row of the table above, each with loaded names, without, and with `NO_NAMES`. An item id isn't found as a spell.
3. `fullName` gives "Q" for an empty key and "Q, Fireball (Rank 4)" for spell 3140.
4. `shortText` gives, for a limit of 4 and of 3:

   | Name | 4 | 3 |
   |---|---|---|
   | Fireball | Fire | Fir |
   | Mark of the Wild | MotW | MtW |
   | Hunter's Mark | HM | HM |
   | Re-Whisper | RW | RW |
   | Trinket1 | T1 | T1 |
   | Special Action Button 10 | SB10 | S10 |
   | Action Bar 2 Button 1 | 2B1 | 2B1 |
   | Action Bar 2 Button 12 | 2B12 | 212 |
   | Voice Chat: Toggle Mute Self | VTMS | VMS |
   | 12345 | 1234 | 123 |
   | !!!!! | !!!! | !!! |
   | five 🔥 | four 🔥 | three 🔥 |

5. At most 30 functions share their short text with another.
6. The short text of any macro name has one to four code points, and at least one of them is visible.
7. Each of these makes `npm test` fail, and the tester restores the file after each: entries with a `class` left out; the last part dropped in place of the second; a macro name with nothing visible treated like any other.
8. The page and the initial JavaScript don't change, because nothing imports the new code yet.
9. The ledger is as section 7 says. `./scripts/gate.sh` passes.

### Tests

- **Unit:** one for each of criteria 1 to 5, with the real data. Load it with `import.meta.glob(['../data/*.json', '!../data/menu.json'], { import: 'default', eager: true })`, and check that there are 15 files.
- **Property:** criterion 6, over strings of up to 16 characters, any of them, with some that draw nothing mixed in. Await `fc.assert`. Test it through `describe`, not `shortText`: a name of a single space has no short text of its own.
- **Browser, person:** nothing.

## 3. T-09a3b: on the page

| File | Change | Lines, about |
|---|---|---|
| `src/ui/Key.svelte` | New: the button, moved out of `Keyboard.svelte`, and what is on it | 105 |
| `src/ui/Keyboard.svelte` | Uses it; the line below | 75 |
| `src/ui/load-names.ts` | New: loads the data | 12 |
| `src/ui/App.svelte` | Starts the loading, passes assignments and names on | 15 |
| `src/ui/App.test.ts`, `src/ui/Keyboard.test.ts` | One more test; new | 50 |
| `e2e/names.spec.ts` | New | 45 |
| `scripts/budget.ts` | A comment | 3 |
| `docs/plans/README.md` | Section 7 | 20 |

### Loading

`load-names.ts` stays out of `src/data/`, because `tools/data.test.ts` reads every file there as JSON.

- `import.meta.glob<SectionData>(['../data/*.json', '!../data/menu.json'], { import: 'default' })`, then `namesOf(await Promise.all(…))`. `menu.json` is already in the page's own script.
- **All or nothing:** if one file fails, no name is shown. An id that is missing from half of the data can't be told from an unknown one.
- `App.svelte` holds `names` in `$state.raw` and loads in an `$effect`, as soon as the editor is open and there are no names yet. So opening the editor again after a failure is a second try, and after a success nothing is loaded twice.
- **Handle the rejection,** or it is an uncaught error. T-10a adds the message and a button.
- `App` passes `gameKnown ? names : NO_NAMES`.
- `scripts/budget.ts`: the comment that dynamic imports aren't counted also says why that is right: the class page works without them. With the data it is about 51 KB together today, and T-14b measures again.

### `Key.svelte` and N8

`Keyboard` gets `bindings` (of the layout) and `names`. It gives each `Key` its name and place, `names`, whether it is the Tab stop, and `bindable={bindings.get(slotOf(0, key))}`: **its own assignment, never the layout**. Layer 0 is the base layer; T-09b replaces it.

These survive the move:

- `scroll-margin-inline`, and the other styles of `.slot`
- `scrollIntoView` on focus, only when `:focus-visible`
- `focus()` on a click. No test fails without it, so check it by reading. Correct its comment: only **older** Safari doesn't focus a button on a click.
- one Tab stop, which `Keyboard` holds

`Key` exports `focus()`, and `Keyboard` keeps the instances with `bind:this`, for the arrow keys.

### What a key shows

An empty key is as it is now: its label as plain text. An assigned key has two lines:

- **Top left:** the label, on one line. "Scroll Lock", "Page Up", "Page Down" and "Num Lock" are cut off there, because a 40 px key has no room for a third line. "Delete" loses 3 px.
- **Bottom left:** the short text. **Bottom right:** the rank. If both don't fit, the short text is cut off, never the rank.

```svelte
<span class="label">{keyName.label}</span>
<span class="assigned" data-short={shown.short} data-rank={shown.rank}></span>
```

`.assigned` is a flex box at `inset: auto 1px 1px`, with `justify-content: space-between` and `gap: 2px`. Its `::before` has `content: attr(data-short)`, its `::after` has `content: attr(data-rank)`. The label and the `::before` have `overflow: hidden` and `white-space: nowrap`.

**Why CSS draws the short text.** axe reports `label-content-name-mismatch` (WCAG 2.5.3) on assigned keys if "Fir" is text in the button, also with `aria-hidden`. The criterion is for people who speak what they see, and it is about a control's label. **We take the character as the label,** and it comes first in the name, so "click Q" works. The short text says what is on the key and stands in for the icon until T-13a. As generated content, like the tick, it isn't in the button's text. This is a reading of the criterion and not something axe confirms: axe just doesn't see the text any more. Say so in a comment, and see section 8.

**Tokens:** text on well, `--font-size-xs`, `--line-height-heading`. No new colour pair.

**N3:** a macro's name reaches the page only as an attribute value and as text. No `{@html}`.

### Names

`aria-label` is `fullName(…)`: "Q", "Q, Action Button 1", "Q, Fireball (Rank 4)", "Q, macro Burst", "Q, unknown assignment", "Q, name not loaded". There is no `title`.

### The line below the keyboard

A `<p>` after the toolbar, before the sentence.

- It shows `fullName(…)` of the key with the pointer or the focus, **whichever came last**. When the pointer leaves, it goes back to the focused key. So the arrow keys work while the mouse rests on the keyboard, and after a click the text stays while the pointer moves down to it.
- For a key with nothing on it, and with neither pointer nor focus, it is empty. So nothing on today's page changes but an empty line.
- `min-height: calc(1em * var(--line-height-body))`, so that nothing below it moves. `overflow-wrap: anywhere`.
- It isn't a live region: the button's name already says it.
- Use `pointermove` and `pointerleave` on the key, and count a move only if the position differs from the last one (corrected after review). The first position is only remembered (since T-09b1). Not `pointerenter`: it also fires when the arrow keys scroll a key under a resting mouse, and WebKit then sends a `pointermove` with the old position too. So after a scroll the key under the mouse isn't named until the mouse moves. The handlers change only state that the line reads, so no key is redrawn.

### Acceptance criteria

Nothing can be assigned on the page before T-11a. **(U)** is a unit test. **(H)** needs the tester's build of section 4. **(B)** is a browser test on the page as it ships.

1. (U) With the names loaded, Q has the names and short texts "Q, Action Button 1" and AB1; "Q, Fireball (Rank 4)", Fir and 4; "Q, macro Burst" and Burs; "Q, unknown assignment" and "?". Without them it is "Q, name not loaded" and "…".
2. (U) A macro called `<b>&"` comes out escaped in the markup, and no `<b>` element appears.
3. (U) In game 2, spell 3140 is "unknown assignment". In game 1 without loaded names it is "name not loaded".
4. (B) The class page loads only the page's own script. Opening the editor loads 15 more, each once, none of them `menu`. Changing the class and coming back loads nothing. There is no error, no failed response and no request to another site.
5. (B) If one of the 15 fails, the keyboard is there, the arrow keys work, and there is no uncaught error.
6. (H) The first link of section 4 shows the names listed there, in all three browsers. The second shows "unknown assignment" on all keys but the two macros.
7. (H) Putting something on one key changes only elements of that key, both on an empty key and on one that has something.
8. (H) The line shows the full name of a key under the pointer. With the focus on E and the pointer on W it shows W; when the pointer leaves, E; after Right with the pointer still on E, the key to its right. For an empty key it is empty, and the height of `<main>` never changes.
9. (H) At 1280 px no short text, rank or label reaches beyond its key's border, and no rank is cut off. At 320 px the page doesn't scroll sideways while the line shows a macro called `WWWWWWWWWWWWWWWW`.
10. (H) axe finds nothing with assigned keys.
11. (H) After a failed file, "Change class" and then "Cancel" loads the names if the file is there again.
12. By reading: `scroll-margin-inline`, `scrollIntoView` only when `:focus-visible`, and `focus()` on a click are in `Key.svelte`, with the corrected comment. No `Key` gets the layout or the map of assignments.
13. Each of these makes a test fail, and the tester restores the file after each. In `npm test`: `names` passed on for another game; `!../data/menu.json` removed; `data-short` removed. In `npm run e2e`, after a build: the rejection not handled; the data loaded on the class page too; `eager: true`.
14. The initial JavaScript is under 25 KB gzipped.
15. `e2e/keyboard.spec.ts`, `e2e/class-page.spec.ts`, `e2e/components.spec.ts`, `components.css`, `tokens.css`, `package.json`, the lockfile and the configuration files are unchanged.
16. The ledger is as section 7 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

### Tests

- **Unit:** `Keyboard.test.ts` renders `Keyboard` with `svelte/server` and names from `loadNames()`, for criteria 1 and 2. Vitest runs `import.meta.glob`, so this tests the loading too. `App.test.ts` gets criterion 3.
- **Property:** none. T-09a3a has it.
- **Browser** (`e2e/names.spec.ts`): criteria 4 and 5. Collect requests for scripts by name, without the hash. For criterion 5, abort `**/druid-*.js` and collect `pageerror`; don't use `watchForProblems`, because the browser itself reports the failed file.
- Criteria 6 to 11 become browser tests with T-11a and T-12a, when the page can show an assigned key (section 7).

## 4. The tester's build

For the criteria marked (H). Make the two changes, build **into another folder**, and restore both files at once. Never commit them. The types don't matter: `vite build` doesn't check them.

In `src/main.ts`:

```ts
import { decodeLink } from './core/link.ts';
// and in place of the last line:
export default mount(App, {
  target,
  props: { start: (decodeLink(location.hash.slice(1)) as any).layout },
});
```

In `src/ui/App.svelte`, import `assign` and `slotOf` too, and below `let layout = …`:

```ts
(window as any).put = (key: any, it: any) => (layout = assign(layout, slotOf(0, key), it));
```

Then `npx vite build --outDir <folder outside the repo>`, and serve that folder with `vite preview --outDir`. Open it with one of these after the address:

- Game 1, Mage: `#BBIFRJwyIgB8W0COqDIAjUJ1cnN0CKeMR8A9uayf8MQEBUzkla6MA`
- The same in game 2: `#BCIFRJwyIgB8W0COqDIAjUJ1cnN0CKeMR8A9uayf8MQEBUzkla6MA`

The first shows: "Page Up, Action Button 1"; "Q, Fireball (Rank 4)"; "W, Fireball (Rank 12)"; "E, Action Bar 2 Button 12"; "R, Skull"; "T, macro Burst"; "Y, macro \<b\>"; "U, unknown assignment" (an id that doesn't exist); "I, unknown assignment" (kind `unknown`); "O, Eureka!" (the Warrior's, in a Mage's layout).

For criterion 7, attach a `MutationObserver` to `body` (attributes, children, text) and run `put('KeyQ', { kind: 'spell', id: 133 })`, then the same with `'KeyH'`, which is empty.

## 5. Out of scope

Selecting, assigning and clearing (T-11a), layers (T-09b), the mouse row (T-09c), the message and the button for data that didn't load (T-10a), explaining an unknown assignment (T-12a), and icons and the outlined key letters (T-13a).

## 6. What only a person can check

**No issue now.** The owner can't see an assigned key before T-11a. That task's `manual-test` issue gets these (section 7): the short texts help rather than puzzle; they are readable on Windows; the line is noticed; VoiceOver and NVDA read "Q, Fireball (Rank 4)" well, and don't read the short text.

## 7. Ledger

**In T-09a3a's PR**

1. T-09a2: `merged`. The row T-09a3 becomes two, both tier B:
   - **T-09a3a** "What an assignment is called, and its short text", needs T-09a2 and T-06d2, `in review` with the PR link
   - **T-09a3b** "Assigned keys on the page, and loading the data", needs T-09a3a, `todo`
2. T-11a needs T-09a3b in place of T-09a3.
3. "Resume here" names **T-09a3b, then T-09b**; the two tasks that wait for the owner stay.
4. "Done when": the line of T-09a3 is for **T-09a3a–b**.
5. The nits "For T-09a3…" say T-09a3b, but the one about finding an id "among all entries, whatever their `class`" goes: `namesOf` does it.

**In T-09a3b's PR**

1. T-09a3a: `merged`. T-09a3b: `in review`, with its link. "Resume here" names **T-09b**.
2. Remove two nits: the one from T-01 about dynamic imports, and the one about the comment at `Keyboard.svelte:44`.
3. The nit about an id that the data doesn't have: "For T-10a and T-11a", and add "`App.svelte` passes `NO_NAMES` to the keyboard then".
4. The nit about the kind `unknown`: "For T-11a: an assignment of the kind `unknown` can be cleared, replaced and swapped like any other."
5. The nit about functions that share an icon: "For T-13a: all functions of a group share one icon, so their short text stays on the key, beside the icon. So does a macro's. Spells, items and markers lose it; the rank stays at the bottom right."
6. The nit about loading only `menu.json` at the start: add that `src/ui/load-names.ts` has the files. If one fails, the keys say "name not loaded", and opening the editor again tries once more. T-10a adds a message and a button.
7. New, for T-09b: `Keyboard.svelte` reads layer 0 in two places, for the keys and for the line. Both need the layer that is on, and the modifiers in front of the key's name.
8. New, for T-11a: move criteria 6 to 11 of section 3 of this spec into browser tests, and put the points of its section 6 into the `manual-test` issue.

## 8. Decisions taken without the owner

None is hard to reverse. They go in the owner's review list too.

| Question | Options | Choice and reason | Settled by |
|---|---|---|---|
| One PR or two? | one of about 480 lines; two | Two: the limit is about 300 | the owner's word |
| What is the short text? | the first letters of the words, and numbers; the start of the name ("Acti", "Mark") | First letters: players already write MotW and CoC, and only 30 functions share a text | the eye, in T-11a |
| Where is the rank, and what gives way? | bottom right, and the text has three letters; top right, over the end of the label | Bottom right: it stays there when the icons come, and the tick is at the top right | the eye, in T-11a |
| "Page Up" and three others need two lines. What when something is assigned? | cut off after one line; other labels ("PgUp") for all | Cut off: the place and the line below tell which key it is, and "PgUp" isn't in the name "Page Up" (WCAG 2.5.3) | the eye, in T-11a |
| Does the short text count as the key's label (WCAG 2.5.3)? | no, and CSS draws it; no, and the axe tests leave out that rule for assigned keys; yes, and it goes into the name ("Q, Fir, Fireball (Rank 4)"); no short text | No, drawn by CSS: the character is the label. The rule stays on for all other controls | the owner's word; T-14b looks at it again |
| What does the line show for a key with nothing on it? | nothing; the key's name | Nothing: the name is on the key | the eye, in T-11a |
| Pointer on one key and focus on another? | the last one that moved; always the pointer | The last one: the arrow keys work while the mouse rests on a key | the owner's word |
| One of the 15 files fails? | no names at all; the names of the other files | None: a missing name would look like an unknown assignment | T-10a, with its message |
| A macro whose name has nothing visible? | "macro without a name"; "unknown assignment" | "macro without a name": the page does know what it is | T-11c, which asks for the name |

**Departures from section 4 of the T-09a spec**

- **The short text** has first letters and numbers as planned, but drops the second part and not the end, begins at the first of two numbers, and has three characters beside a rank. That brings the functions that share a text from 118 to 30.
- **The rank stands beside the short text.** Section 4 didn't say where.
- **A second try exists already,** by opening the editor again. The message is still T-10a's.
- New: "macro without a name", and the rule for the pointer and the focus.

## 9. Confirmed and not

**Confirmed** with a complete draft outside the repo (Svelte 5.63.0, Vite 8.4.6, axe 4.14.1, three browsers, macOS):

- Types and lint are clean, and all unit tests pass. All 113 browser tests pass, and 4 are skipped in WebKit; `keyboard.spec.ts` is unchanged.
- Dynamic imports work under the content security policy. 15 chunks, about 28 KB gzipped together. Initial JavaScript: 22.6 KB.
- The changes named in criterion 7 of section 2 and criterion 13 of section 3 each fail a test.
- With the tester's build: criteria 6 to 11. Filling a key changes its `aria-label` and its children; replacing changes its `aria-label` and `data-` attributes; hovering changes one text, the line.
- axe reported the short text as real text, with and without `aria-hidden`, and reports nothing when CSS draws it.

**Unconfirmed**

- **Widths on Windows and Linux.** Other system fonts can cut off more. So no test measures text; T-11a's manual test covers Windows.
- **Whether a screen reader reads the generated text.** `aria-label` should win. T-11a's manual test settles it.
- **A second try after a real network failure.** It worked in all three browsers after a request that Playwright aborted. A browser could also remember a failed import. T-10a needs to know; T-09a3b doesn't depend on it.
