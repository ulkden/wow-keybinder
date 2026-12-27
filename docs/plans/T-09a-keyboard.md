# T-09a: the keyboard

## 1. Goal, tier and split

The editor shows the full 104-key US keyboard, numpad included (decided by the owner, 2026-12-26). Each key is a named button, the arrow keys move between keys, and a key can show what is assigned to it.

**Tier B:** UI. No link or data depends on it, and all of it can change later.

**A draft of only the drawing and the arrow keys came to about 430 changed lines,** so this is three PRs. Each works on its own.

| PR | What | Lines, about |
|---|---|---|
| **T-09a1** | In core: what each key is called, and which key is next in a direction. The page doesn't change | 210 |
| **T-09a2** | The keyboard on the page, with arrow keys, and the shared helper for the browser tests | 260 |
| **T-09a3** | What an assigned key shows: its name, a placeholder for what the page doesn't know, and loading the names | 250 |

Sections 2 and 3 are the full specs of T-09a1 and T-09a2. Section 4 settles the decisions of T-09a3; its planner adds the criteria, in a spec of its own. T-09a1 uses the branch `feat/T-09a-keyboard`.

T-09b needs T-09a2. T-11a also needs T-09a3.

## 2. T-09a1: key names and neighbours

| File | Change | Lines, about |
|---|---|---|
| `src/core/key-names.ts` | New: `keyName(key)` gives `{ name, label }` | 75 |
| `src/core/key-names.test.ts` | New | 30 |
| `src/core/geometry.ts` | `Direction` and `neighbour(geometry, from, direction)` | 35 |
| `src/core/geometry.test.ts` | Tests for it | 50 |
| `docs/plans/README.md` | Section 8 | 20 |

### Names

`name` is what a screen reader says, `label` is what stands on the key. The words are the game's own (`KEY_PAGEUP` is "Page Up", `KEY_NUMPAD1` is "Num Pad 1"), with words in place of signs.

- Letters, digits and F1 to F12: name and label are the character, or `F1`.
- Digits on the numpad: name "Num Pad 1", label "1".
- The other 46 keys, as name (label, where it differs):

| Block | Keys |
|---|---|
| Top | Esc · Print Screen (Print) · Scroll Lock · Pause |
| Main | Grave (`` ` ``) · Minus (`-`) · Equals (`=`) · Backspace · Tab · Left Bracket (`[`) · Right Bracket (`]`) · Backslash (`\`) · Caps Lock · Semicolon (`;`) · Apostrophe (`'`) · Enter · Left Shift, Right Shift (Shift) · Comma (`,`) · Period (`.`) · Slash (`/`) |
| Bottom | Left Ctrl, Right Ctrl (Ctrl) · Left Win, Right Win (Win) · Left Alt, Right Alt (Alt) · Spacebar · Menu |
| Control pad | Insert · Home · Page Up · Delete · End · Page Down · Up, Left, Down, Right Arrow (`↑ ← ↓ →`) |
| Numpad | Num Lock · Num Pad Divide (`/`) · Num Pad Multiply (`*`) · Num Pad Minus (`-`) · Num Pad Plus (`+`) · Num Pad Enter (Enter) · Num Pad Period (`.`) |

**Every word of the label must be a word of the name** (WCAG 2.5.3, for people who speak what they see). axe tests this, and it refused "Esc" for "Escape" and "Space" for "Spacebar" in the draft. So the name is "Esc", the label is "Spacebar", and Delete isn't shortened. Signs don't count.

Type the table as `Record<Exclude<KeyboardKey, Regular>, …>`, with `Regular` a union of template literals (`Key${string}`, `Digit${number}`, `F${number}`, `Numpad${number}`). A missing key is then a type error.

### Neighbours

`neighbour` returns the nearest key in a direction, or `undefined` at the edge. It never wraps round.

1. Only keys that lie wholly beyond the present one count.
2. **Left and right:** only keys that share some height with it. A key that merely touches the row doesn't count, or Right from Enter would go to Delete.
3. **Up and down:** also keys whose column only touches. Otherwise nothing is above the 1.
4. The smallest gap wins, then the nearest centre.
5. Of two equally near keys, **the right one going down and the left one going up**. So the arrows follow the fingers' columns both ways, such as 2, W, S, X. Going sideways, the upper one.

It takes any `Geometry`, so an imported keyboard works later.

### Acceptance criteria

1. `keyName` gives the names and labels above, and all 104 names differ.
2. Every word of a label is in its name, and no name holds a sign.
3. Leaving a key out of the table is a type error.
4. `neighbour` on `ANSI_104` gives:

   | From | left | right | up | down |
   |---|---|---|---|---|
   | `KeyS` | `KeyA` | `KeyD` | `KeyW` | `KeyX` |
   | `Escape` | – | `F1` | – | `Backquote` |
   | `Digit1` | `Backquote` | `Digit2` | `Escape` | `KeyQ` |
   | `Enter` | `Quote` | `Numpad4` | `Backslash` | `ShiftRight` |
   | `Space` | `AltLeft` | `AltRight` | `KeyB` | – |
   | `Delete` | `Backslash` | `End` | `Insert` | `ArrowUp` |
   | `ArrowUp` | `ShiftRight` | `Numpad1` | `End` | `ArrowDown` |
   | `NumpadAdd` | `Numpad9` | – | `NumpadSubtract` | `NumpadEnter` |
   | `NumpadEnter` | `Numpad3` | – | `NumpadAdd` | – |

5. Down and up follow the columns 1QAZ, 2WSX, 3EDC, 4RFV, 5TGB, 6YHN and 7UJM, both ways.
6. From every key, the arrows can reach all 104.
7. Each of these makes `npm test` fail, and the tester restores the file after each: a sideways move that accepts a touching key; an up or down move that doesn't; ties decided the same way in both directions; "Escape" as the name of "Esc".
8. The page and the initial JavaScript don't change, because nothing imports the new code yet.
9. The ledger is as section 8 says. `./scripts/gate.sh` passes.

**Tests:** unit only, one for each of criteria 1, 2, 4, 5 and 6. No property: the tests already go through every key. Nothing for the browser or a person.

## 3. T-09a2: the keyboard on the page

| File | Change | Lines, about |
|---|---|---|
| `src/ui/Keyboard.svelte` | New | 75 |
| `src/ui/App.svelte` | The keyboard replaces the sentence; the editor gets wider | 10 |
| `e2e/checks.ts` | New: the shared helper | 30 |
| `e2e/page.spec.ts`, `e2e/class-page.spec.ts` | Use the helper | 50, mostly removed |
| `e2e/keyboard.spec.ts` | New | 75 |
| `docs/plans/README.md` | Section 8 | 15 |

### What a key does and shows now

- **Shows:** its label, on the empty slot of the theme. Its accessible name is `keyName(key).name`.
- **Does:** a click, or Enter or Space, leaves the focus on the key, and **nothing else happens**. The key isn't selected and gets no `aria-pressed`: selecting is half of assigning, so it comes with T-11a.
- The editor says so in place of the old sentence, below the keyboard: "The list of abilities is still being built, so nothing can be put on a key yet." T-11a removes it.

### Drawing

`Keyboard.svelte` draws `ANSI_104`: two nested `<div>`s and a `<button class="slot">` for each key, in the geometry's order.

- One unit is `--size-slot` (44 px), **with the gap inside it**: a key is its size in units × `--size-slot`, less `--space-1`. A letter key is 40 × 40 px and the board 990 × 286 px. At 1280 px that leaves about 240 px for the menu.
- **Positions through `style:` directives** (`style:left="calc({box.x} * var(--size-slot))"`, and top, width and height). The content security policy blocks a `style` attribute in the markup, but not these.
- The inner `<div>` is the board: `position: relative`, with its size through `style:` too. The keys are `position: absolute`.
- The outer `<div>` scrolls sideways when the window is too narrow (`overflow-x: auto`), so that the page itself never does. It has `padding: var(--space-2)` for the focus ring, and the same as a negative margin.
- Label: top left (`display: flex`, `text-align: start`), `--font-size-xs`, `--line-height-heading`. Two words wrap onto two lines.
- Tokens: text on well, border on page, and the states that `.slot` already has. **No new colour pair.**
- Don't use `{@const}` or `class:`. Svelte 5.63 deprecates both, and warnings are errors. Work the names out once in the script, and write `class={{ editor: !choosing }}`.

In `App.svelte`, `main` and `footer` get `max-width: 62rem` in the editor and keep 40rem on the class page. `h1`, the `h2` with its focus, "Change class" and the footer stay as they are. `<main>` keeps the only `h1` and the footer has no control, so `e2e/components.spec.ts` passes unchanged.

### Keyboard and screen reader

- The outer `<div>` has `role="toolbar"`, `aria-label="Keyboard"` and `tabindex="-1"`. Without that `tabindex`, Firefox makes it a Tab stop of its own when it scrolls.
- **One Tab stop:** the last key that had the focus has `tabindex="0"`, at first Esc; the others have `-1`.
- **Arrow keys** move the focus with `neighbour`. At the edge nothing moves, and the page doesn't scroll either. With Shift, Ctrl, Alt or Command held, the key press is left to the browser: Alt+Left goes back.
- A click calls `focus()` on the key, because Safari doesn't focus a button on a click, and the arrows would then do nothing.
- Home, End and typing a letter to jump to its key are left out.

### Places for the next tasks

- **N8:** `Keyboard.svelte` holds only which key Tab reaches, so a move changes two keys. T-09a3 moves the button into `Key.svelte`, which gets its own assignment and never the layout. An edit then redraws one key: core keeps the identity of the others. Tried in a draft: after one `assign`, one of the 104 names was worked out again, and one element changed.
- **T-09b:** the modifier buttons go between "Change class" and the keyboard. With a modifier on, a key's name starts with it, as in "Shift+Q". The base layer isn't said.
- **T-09c:** the mouse row goes below the keyboard, and reuses `Key.svelte`.
- **T-10a:** the menu goes to the left of the keyboard, so it widens `.editor`.

### The shared helper for browser tests

`e2e/checks.ts`:

- `watchForProblems(page, baseURL)`, called before `goto`, returns a list that collects console errors, page errors, failed responses and requests to other sites.
- `expectNothingStored(page)` checks storage, databases, caches and cookies.

The first two tests of `page.spec.ts` and the last one of `class-page.spec.ts` use both or either in place of their own copies. The last one then also covers errors that appear only in the editor, which the keyboard needs: a `style` attribute that the policy blocks is a console error.

Don't use `watchForProblems` in a test that takes a picture: in WebKit, `page.screenshot` itself reports a blocked stylesheet. axe doesn't.

### Acceptance criteria

1. After choosing a class, a toolbar named "Keyboard" holds 104 buttons with the names of section 2. It is also there for an unknown class and for another game.
2. At 1280 × 720 the board is 990 × 286 px, Q is 40 × 40 px, and the keyboard scrolls in neither direction. The notice is still wholly visible.
3. Keys sit where `ANSI_104` has them. Checked for Esc, Q, Spacebar and Num Pad Plus.
4. On macOS no label reaches beyond its key's border, in all three browsers.
5. Clicking Q and then pressing Right, Down, Left, Up, Up, Up, Up moves through W, S, A, Q, 1, Esc, Esc. Shift+Right doesn't move.
6. After a click a key shows no ring; after an arrow key it shows the ring of the theme, uncut, also on Esc and Num Pad Enter.
7. In Chromium and Firefox the keyboard is one Tab stop, also at 320 px. Tab comes back to the key that had the focus last.
8. A move from Q to W changes only the `tabindex` of these two keys, and nothing else in the keyboard.
9. Pressing a key by click, Enter or Space selects nothing and changes nothing else.
10. At 320 px the page doesn't scroll sideways; the keyboard does, and a key that gets the focus by arrow scrolls into view.
11. axe finds nothing in the editor.
12. `page.spec.ts` and `class-page.spec.ts` use the helper and lose no check.
13. Each of these makes `npm run e2e` fail after a build, and the tester restores the file after each:
    - a `style` attribute in the markup of `Keyboard.svelte`, in all three browsers
    - no `tabindex="-1"` on the toolbar, in Firefox
    - `tabindex="0"` on every key
    - no `preventDefault` at the edge, if the test for it scrolls (section 7)
14. The initial JavaScript is under 25 KB gzipped, and no data file but `menu.json` is in the build.
15. `components.spec.ts`, `components.css`, `tokens.css`, `package.json`, the lockfile and the configuration files are unchanged.
16. The ledger is as section 8 says. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

### Tests

- **Unit:** none new. `App.test.ts` still passes, and gets one more check in each row that shows the editor: the toolbar is there.
- **Property:** none.
- **Browser** (`e2e/keyboard.spec.ts`): criteria 1 to 3; 5 and 6; 7, skipped in WebKit, which doesn't tab to buttons on macOS; 8, with a `MutationObserver` that collects in its callback. The present tests of the class page cover 10 (the page) and 11, and save a picture of the editor for the design review.

## 4. T-09a3: assigned keys, decisions

Nothing can be assigned before T-11a, so this can be seen only in tests until then. It comes now because T-09b, T-09c and T-11a build on it.

**Looking up**

- In core, one index over all data files, by kind and id, gives the name, icon and rank. It takes every entry **whatever its `class`**, because changing the class keeps assignments. The 2,389 ids of today's data have no conflicts, so an id listed twice needs no rule.
- If `layout.game` isn't `menu.game`, nothing is looked up.

**The name of a key**

| On the key | Name |
|---|---|
| nothing | Q |
| a known id | Q, Action Button 1 |
| one rank of several | Q, Fireball (Rank 4) |
| a macro | Q, macro Burst |
| an id that the data lacks, an assignment of kind `unknown`, any spell, item or function of another game | Q, unknown assignment |
| a known kind while the names aren't loaded | Q, name not loaded |

A macro has its own name in the link, so it keeps it in another game too. Raid markers follow the same rule as spells.

**What it shows until the icons come (T-13a):** a short text under the label, "?" for an unknown assignment, and the number of the rank. For functions and macros the text stays beside the icon later, because all functions of a group share one icon.

The short text can't always tell two functions apart: with first letters and numbers, cut to four characters, 118 of the 266 functions share theirs with another, such as "Action Bar 2 Button 1" and "Action Bar 2 Button 2". So **a line under the keyboard shows the full name** of the key that has the pointer or the focus. It isn't a live region, because the button's own name already says it. The planner of T-09a3 sets the rule for the short text and measures it at 40 px.

**Loading:** `import.meta.glob` over `src/data/`, without `menu.json`, gives one chunk per section. All 15 load when the editor first opens, since an id doesn't say which section it's in. T-10a uses the same files. If one fails, the keys say "name not loaded", the assignments stay (N1), and T-10a adds the message and a retry.

**The budget** (nit from T-01): the chunks aren't part of the initial JavaScript, because the class page works without them. Today they add 28 KB gzipped to 21 KB, so even together they are under 60 KB. `scripts/budget.ts` gets a comment that says so, and T-14b measures again.

**Tests:** the lookup in core, and names through `render` from `svelte/server`, for each row of the table. A macro name such as `<b>` must come out as text (N3). In the browser, only that the chunks load without a problem in the editor, and not on the class page. That one edit redraws one key can be tested on the page only from T-11a on.

## 5. The nits "For T-09a"

| Nit | Settled |
|---|---|
| Unknown ids, and layouts of another game | T-09a3, section 4 |
| Assignments of kind `unknown` | T-09a3 for the look and the name. Clearing, replacing and swapping one is T-11a |
| Names among all entries, whatever their class | T-09a3 |
| Functions of a group share an icon | T-09a3: short text, and the line with the full name |
| Policy and `style` attributes | T-09a2: `style:` directives, tested on the built page |
| The sentence in `App.svelte` | T-09a2 |
| A disabled slot with an icon looks like a default one | **Waits** for the first task that disables a slot, T-11a or T-14a. Nothing here does, and T-09b marks refused combinations without disabling them |
| `.slot > img` distorts an icon on a wide key | **Waits** for T-13a, the first with an image on a key |
| From T-08: `class-page.spec.ts` lacks the error checks | T-09a2: the shared helper |
| From T-08: a double click on "Change class" also presses "Cancel" | **Stays open** in the ledger. No work is lost |

## 6. Out of scope, and what only a person can check

**Out of scope:** selecting and assigning (T-11a), dragging (T-11b), modifiers and layers (T-09b), the mouse row (T-09c), the menu (T-10a), icons and the black letters with a white outline (T-13a), the phone view (T-14a), other geometries, and pressing a real key to find it on the picture.

**For a person:** T-09a1 nothing. T-09a2 gets one `manual-test` issue, which doesn't hold up the merge:

- **Expected:** the picture reads as a keyboard at a glance, and a screen reader user can walk through it with the arrow keys.
- **Steps:** open the live page and choose a class. Click a key and use the arrow keys. In Safari, do the same without having pressed Tab before. Then use VoiceOver in Safari and, if there is a Windows PC, NVDA.
- **Checklist:** labels are readable, also on Windows; the size is right; in Safari the arrows work after a click; VoiceOver says "Keyboard, toolbar" and each key's name; it says "Esc" in an understandable way; NVDA passes the arrow keys on to the page.

## 7. Confirmed and not

**Confirmed** with a draft of T-09a1 and T-09a2 outside the repo (Svelte 5.63.0, axe 4.14.1, three browsers, macOS):

- Types, lint and unit tests are clean, and all 93 browser tests pass; 3 are skipped in WebKit. Initial JavaScript: about 21 KB gzipped.
- `style:` directives cause no violation of the policy on the built page. A `style` attribute does, and the helper's test then fails in all three browsers.
- Without `tabindex="-1"` on the toolbar, the Tab test fails in Firefox.
- Widths: the only label that clearly left its key was "Print Screen", so it shows "Print". "Delete" fills its key, up to the border.
- The dynamic imports of section 4 build into 15 chunks.

**Unconfirmed**

- **The click in Safari.** Playwright's WebKit focuses a button on a click, so no test fails without the `focus()` call. The manual test settles it. Keep the call.
- **Label widths on Windows and Linux.** CI's fonts can be wider. So don't test widths of text in the browser tests; the manual test covers Windows.
- **Criterion 13, `preventDefault`:** the draft had no test for it. Set a window of 1280 × 300 px, press Up on Esc after scrolling down a little, and compare `scrollY`. If a browser scrolls when the focus moves, compare only at the edge, where it doesn't move.
- **What screen readers say,** and whether NVDA passes on the arrow keys in a toolbar. If it doesn't, the fix is another role, not another design.
- **Dynamic imports under the policy,** in a browser. T-09a3's test shows it.

## 8. Ledger

**In T-09a1's PR**

1. T-08: `merged`. The row T-09a becomes three, all tier B:
   - **T-09a1** "Key names, and the next key in a direction", needs T-04b, `in review` with the PR link
   - **T-09a2** "Keyboard on the page", needs T-09a1 and T-07b1, `todo`
   - **T-09a3** "Assigned keys: names, placeholder, loading the data", needs T-09a2 and T-06d2, `todo`
2. T-09b needs T-03 and T-09a2. T-11a needs T-09a3, T-09c and T-10a.
3. "Resume here" names **T-09a2**; the two tasks that wait for the owner stay.
4. "Done when", new: "**T-09a3:** a key's name says what is assigned to it. Whatever the page doesn't know shows a placeholder and stays in the layout."
5. Nits "For T-09a…": say T-09a2 or T-09a3 instead, as in section 5. The one about slots becomes two: "For the first task that disables a slot (T-11a or T-14a)" and "For T-13a".
6. New, from T-08: "Change class" (`App.svelte:49`) and "Cancel" (`ClassPage.svelte:17`) sit in the same place, so a double click presses both and ends where it began. No work is lost.
7. New, for T-09a2: `e2e/class-page.spec.ts:102` lacks the error checks of `e2e/page.spec.ts`; section 3 of this spec has the helper.

**In T-09a2's PR**

1. T-09a1: `merged`. T-09a2: `in review`, with its link. "Resume here" names T-09a3, then T-09b.
2. Remove the nits that it solves: the policy, the sentence in `App.svelte`, and the helper.
3. New, for T-09b: a key's name starts with the modifiers, as in "Shift+Q"; the base layer isn't said.
4. New, for T-10a: at 1280 px the menu has about 240 px beside the keyboard. Widen `.editor` in `App.svelte`.
5. New, for T-11a: remove the sentence below the keyboard. The tick of a selected key covers the end of a long label, such as Delete. Keep `focus()` on a click, for Safari. Test that one edit changes one key.

**In T-09a3's PR:** its own spec says it. "Resume here" then names T-09b, and the nit from T-01 about dynamic imports goes.

## 9. Decisions taken without the owner

None is hard to reverse. They are in the owner's review list too.

| Question | Options | Choice and reason |
|---|---|---|
| One PR or several? | one of about 430 lines, without assigned keys; two; three | Three: the limit is about 300 lines |
| How big is a key? | 40 px with the gap inside the 44 px, board 990 px; 44 px with gaps added, board 1080 px | 40 px: with 1080 px, only about 150 px would be left for the menu at 1280 px |
| What does pressing a key do before T-11a? | nothing, and a sentence says so; it is already selected | Nothing: a selected key with nothing to put on it misleads |
| What do the system keys say, "Win" or "Cmd"? | Win; Cmd; both | Win: it is a US PC keyboard. Command is one of the modifier buttons (T-09b) |
| Where is the character on the key, and how big? | top left, 12 px; centred; larger letters | Top left, 12 px: leaves room for the icon, and all labels but one fit |
| What does an empty key say to a screen reader? | only its name; "Q, empty" | Only its name: shorter, 104 times over |
| How wide is the page? | the editor as wide as the keyboard, the class page as now; both wide | The class page as now: a short list looks lost in a wide page |
| What shows an assigned key before the icons, and tells functions with one icon apart? | short text on the key, and a line with the full name below; only the line; wait for T-13a | Text and line: keys can be assigned from T-11a on, before the icons, and the text alone isn't always clear |
| What is an assignment called that the page doesn't know? | "unknown assignment"; its kind and number | "unknown assignment": a number helps nobody at the keyboard. T-12a explains it |
