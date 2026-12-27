# T-08: the class page and the non-affiliation notice

## 1. Goal and tier

The page opens with the nine classes. Choosing one, by click or keyboard, leads to the editor, which is only a heading and a sentence until T-09a and T-10a. From there the class can be changed. The notice that the project is independent is on every screen.

**Tier B:** UI. No link or data depends on it, and all of it can change later.

**One PR,** about 260 changed lines without this spec.

## 2. Files and design

| File | Change | Lines, about |
|---|---|---|
| `src/ui/App.svelte` | Holds the layout, switches between the screens, moves the focus, shows the notice | 70 |
| `src/ui/ClassPage.svelte` | New: the list of classes, and "Cancel" | 40 |
| `src/core/catalog.ts` | `classesOf`, `classNameOf` | 15 |
| `src/core/catalog.test.ts`, `src/ui/App.test.ts` | New, section 4 | 45 |
| `e2e/class-page.spec.ts` | New, section 4 | 80 |
| `docs/plans/README.md` | Section 7 | 15 |

`e2e/components.spec.ts`, `e2e/page.spec.ts`, `components.css`, `tokens.css`, `app.css` and `main.ts` don't change.

### The screens

| Screen | When | Shows, in this order |
|---|---|---|
| Class page, first visit | the game is known and the class number is 0 | `h1`; `h2` "Choose your class"; the sentence that is on the live page today ("Plan your World of Warcraft: Forever keybinds and share them as a link. This page is being built."); the classes |
| Class page, changing | "Change class" was pressed | `h1`; the same `h2`; the button "Cancel"; the classes, the current one selected |
| Editor | otherwise | `h1`; `h2` with the class name; the button "Change class"; "The keyboard and the list of abilities are still being built." |

- **Choosing** calls `setClass` from core, so assignments stay, and shows the editor. Choosing the current class again changes nothing and also leads back.
- **"Cancel"** leads back without a change. It is needed for a class that the page doesn't know: that one isn't in the list, so nobody could choose it again (N1).
- **Until T-12a** the choice isn't in the address: a refresh starts again at the class page, and the browser's Back leaves the site. That is expected.
- **No icons yet.** The brief wants each class's icon on the left. The sheets come with T-13a (section 7), and `.row` already has a place for an `<img>`.

### The notice

It keeps today's words, and moves from `<main>` to a `<footer>` beside it. The footer stays when the screen changes, so N7 holds on every later screen too.

**`<main>` must keep the only `h1`, and the footer may hold no control.** `e2e/components.spec.ts` replaces the content of `<main>` and then looks for `h1`, `.button` and others on the whole page. With this arrangement those tests pass unchanged.

### State

`App.svelte` holds the layout in `$state.raw`, and whether the class is being changed in `$state`. Everything else is derived. There is no history yet, because nothing shows undo before T-11a.

`App` takes an optional property `start: Layout`, by default `EMPTY_LAYOUT`. T-12a passes the layout from the address, and the tests pass layouts that nothing can produce yet. It is read once, so write `$state.raw(untrack(() => start))`: without `untrack`, Svelte warns with `state_referenced_locally`, and warnings are errors.

`src/data/menu.json` (0.8 KB) is imported statically. No other data file is.

### What a link can hold: how much now

In `src/core/catalog.ts`, both pure:

- `classesOf(menu)`: number and name of each section that has a `class`, in the menu's order.
- `classNameOf(menu, layout)`: the name of the layout's class; `undefined` for none, for one that the menu doesn't have, and **whenever `layout.game` isn't `menu.game`**.

| Layout | Heading | "Change class" |
|---|---|---|
| Forever, no class | the class page | – |
| Forever, class 8 | Mage | yes |
| Forever, class 63 | Unknown class | yes |
| Another game, whatever the class | Unknown class | **no**: our class numbers would be wrong in it |

This task delivers and tests that table, with layouts handed to `start`. **T-12a** gets the rest: real links, the message that explains the placeholder, and a browser test. **T-09a, T-10a and T-11a** get the same rule for spells, items and functions (section 7).

### Keyboard, focus and names

- **Classes:** a `<ul class="panel" role="list">` with a native `<button class="row">` in each `<li>`. `role="list"` is there because Safari drops the list with `list-style: none`. Nine Tab stops, in the order of the menu; Enter and Space choose. The name is the class name alone.
- **The current class** has `aria-pressed="true"`, which also draws border, glow and tick; the others have `"false"`.
- **After every change of screen the focus moves to the `h2`** (`tabindex="-1"`, so it isn't a Tab stop). The pressed button is gone by then, and the focus would fall back to the start of the page. A screen reader then reads "Mage" or "Choose your class", and the next Tab reaches the first control. Call `flushSync()` after changing the state, then `focus()`.
- **At load nothing takes the focus.**
- The heading shows a ring only for `:focus-visible`, so after a key press and not after a click.

### Look

Only tokens that exist, in pairs that `tokens.test.ts` already covers:

- `main` and `footer`: at most 40rem wide, centred, padding `--space-4`. T-09a widens `main` for the keyboard.
- Notice: text-muted on page. The other text: text on page.
- List: `.panel`, a grid of one column, at most 20rem wide, `--space-1` between rows so that the glow has room, `list-style: none`. "Cancel" and "Change class": `.button`.
- `h2` in `App.svelte`: `width: fit-content`, and for `:focus-visible` an outline of `--size-ring` in `--color-focus` with an `outline-offset` of `--size-ring`.
- No `style` attributes: the content security policy blocks them.

**No link is added,** so the missing link style stays a nit for the first task that has one.

## 3. Acceptance criteria

1. The page opens with "Choose your class" and nine buttons: Warrior, Paladin, Hunter, Rogue, Priest, Shaman, Mage, Warlock, Druid. Nothing has the focus.
2. A click, Enter and Space each choose a class. The `h2` then has its name, and the list is gone.
3. In Chromium and Firefox, Tab goes through the nine classes in that order, starting from the top of the page.
4. "Change class" leads back to the list. The current class is the only one exposed as pressed, and it has the tick.
5. "Cancel", and choosing the current class again, both lead back to the same class. Choosing another one shows that one.
6. After each change of screen the `h2` has the focus. After a key press it shows the ring in `--color-focus`; after a click it shows none.
7. The notice is in a `contentinfo` landmark on all three screens of section 2, and wholly visible at 1280 × 720 without scrolling.
8. The four rows of the table under "What a link can hold" are true, and "Unknown class" also stands there for another game without a class.
9. Each of these changes makes `npm test` fail. The tester restores the file after each:
   - `classNameOf` no longer compares the game
   - "Unknown class" removed
   - the class page also shown for another game without a class
   - "Change class" also shown for another game
10. Removing the `focus()` call, or removing `aria-pressed`, makes `npm run e2e` fail after a build.
11. axe finds nothing on the three screens.
12. At 320 px wide, no screen scrolls sideways.
13. After a class is chosen, no browser storage and no cookie is used, and the page has loaded only its own files.
14. The initial JavaScript is under 25 KB gzipped, and `menu.json` is the only data file in the build.
15. `e2e/components.spec.ts`, `e2e/page.spec.ts`, `package.json`, the lockfile and the configuration files are unchanged.
16. The ledger is as section 7 says.
17. `./scripts/gate.sh` passes, and `npm run e2e` in three browsers.

## 4. Tests

**Unit**

- `src/core/catalog.test.ts`, with the real `menu.json`: `classesOf` gives exactly the names and numbers of `CLASS_IDS`; `classNameOf` for all class numbers from 0 to 63 names nine in game 1, with 8 as Mage, and none in game 2.
- `src/ui/App.test.ts`: `render` from `svelte/server` with `start`, for game and class 1/0, 1/8, 1/63, 2/8 and 2/0. Each checks the text of the `h2`, whether "Change class" is there, and that the notice is. This needs no DOM and no new dependency, but it can't click.

**Property:** none. The unit test goes through every class number.

**Browser** (`e2e/class-page.spec.ts`)

- Criteria 1, 2 and 4 to 7 as one path, run three times: by click, by Enter, by Space. For the keys, use `focus()` and then `press`, because WebKit on macOS doesn't tab to buttons. axe runs on each screen of the path.
- Criterion 3, skipped in WebKit for the same reason.
- Criterion 12 on each screen.
- Criterion 13: as in `page.spec.ts`, but after choosing a class.

Save a picture of each screen with `testInfo.outputPath` for the design review.

That changing the class keeps assignments is covered in core (`edits.test.ts`, `layout.test.ts`). The page has no assignments yet, so the browser test for it goes to T-11a.

## 5. Out of scope

- The keyboard, the menu, undo, and anything in the address.
- Class icons (T-13a, T-13b), class colours, and the class in the page title.
- Explaining an unknown class or game to the user (T-12a), and whether such a layout can be edited (T-11a, the owner decides).
- What a phone shows (T-14a). The class page works there until then.
- A link of any kind, and its style.

## 6. What only a person can check

One `manual-test` issue, which doesn't hold up the merge:

- **Expected:** the class page reads as part of the stock WoW interface, and a screen reader user always knows which screen is open.
- **Steps:** open the live page; choose a class; change it; cancel. Then the same with VoiceOver in Safari, using the keyboard only.
- **Checklist:** panel, rows and buttons look right together; the selected class is easy to see; the notice is readable but doesn't compete with the list; VoiceOver announces a list of nine, the new heading after each step, and the current class as selected or pressed.

## 7. Ledger

In `docs/plans/README.md`:

1. T-07b2: `merged`. T-08: `in review`, with its PR link. "Resume here" names T-09a; the two tasks that wait for the owner stay as they are.
2. Replace the nit "For T-08 and T-10a: a link can hold a class…" with: "For T-09a, T-10a and T-11a: an id that the data doesn't have gets a placeholder. If `layout.game` isn't `menu.game`, don't look up any spell, item or function: the numbers mean something else in another game. `classNameOf` already does this for the class."
3. The nit about links starts with "For the first task with a link", without T-08.
4. New, for T-09a: the editor is a sentence in `App.svelte` until now. Replace it, widen `main`, and keep the `h2` with the focus, "Change class", and the notice in the footer. `<main>` keeps the only `h1` and the footer has no control, or `e2e/components.spec.ts` fails.
5. New, for T-11a: `App.svelte` holds a layout, not a history yet. Record the class change too, because undo covers every edit; undoing the first choice then shows the class page. Test in the browser that changing the class keeps assignments.
6. New, for T-12a: hand the decoded layout to `App` as `start`. It is read once, so an address changed later needs its own way in. Test with real links that class 63 (`BB_BIAAA_____-A`) and game 2 (`BCIFFOEBQ`) show "Unknown class", and that "Change class" and then "Cancel" keeps class 63. The message explains the placeholder.
7. New, for T-13a: the class page needs each class's icon on the left (the brief). The numbers are in `menu.json`; `classesOf` doesn't return them yet.
8. New, for T-14b: take out "This page is being built." on the class page.

## 8. Decisions taken without the owner

None is hard to reverse. They are in the owner's review list too.

| Question | Options | Choice and reason |
|---|---|---|
| What does the class page show before the icons exist? | names only; a letter or an empty square; wait for T-13a | Names only: a stand-in would be thrown away |
| How is the class changed later? | the class page again with "Cancel"; a drop-down in the editor; a dialog | The class page again: one component, and the icons fit |
| Is choosing one step or two? | choosing leads on at once; choose, then "Continue" | At once: it is easily undone with "Change class" |
| Where is the notice? | a footer on every screen; only on the class page, with an "About" button elsewhere | A footer on every screen: always visible, nothing to open |
| Class names in the game's class colours? | no; yes | No: nine new colours would need contrast tests, and the icons will tell the classes apart |
| Link to the source code or to a page for reporting errors? | no; yes, in the footer | No: the brief doesn't mention one |
| Can the class be changed in a layout of another game? | no; yes | No: it would write Forever's number into another game's layout. It fits the recommendation "view only" for T-11a |

## 9. Confirmed and not

**Confirmed** with a draft outside the repo (Svelte 5.63.0, Vitest 5.1.2, the three installed browsers):

- `render` from `svelte/server` works in Vitest with the present configuration, and gives the headings of section 2.
- `menu.json` matches the type `Menu` under `exactOptionalPropertyTypes`; `svelte-check` and ESLint are clean, also with `role="list"`.
- `flushSync()` and then `focus()` puts the focus on the `h2`. It matches `:focus-visible` after Enter and Space and not after a click, in all three browsers.
- All present browser tests pass unchanged with the draft.
- The notice is wholly visible at 1280 × 720 on the first visit and in the editor. In the picture of the changing screen it is too.
- axe finds nothing on the three screens; 320 px holds on the class page.
- The initial JavaScript is 17.5 KB gzipped.
- The four changes of criterion 9 each fail a unit test.

**Unconfirmed:**

- Criterion 10, and 320 px on the other two screens. The implementer's tests show it.
- What VoiceOver says, and that `role="list"` has its effect in Safari. The manual test settles it.
- The width of system fonts on CI's Linux: if a line wraps there, criterion 7 could fail at 720 px. At least 20 px were free on macOS. If it fails, make the paddings of `main` and `footer` smaller; don't change the test's window.
