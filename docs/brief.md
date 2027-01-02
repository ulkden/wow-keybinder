# Brief

What the first release does. It builds on `SEED.md`, settles its open points, and wins where the two differ. Agreed 2026-12-26.

## Scope

- **Game:** World of Warcraft: Forever only. Classic and Retail are possible later.
- **Where:** a static page at `www.bindon.click`, on GitHub Pages. The old address, `ulkden.github.io/wow-keybinder`, redirects there, and its links keep working.
- **Editing needs a large screen.** On a phone a layout is readable and its layers can be switched, but the menu and editing controls are hidden, with a note that says why.

## Flow

1. **Class page.** The nine classes, each with its icon on the left, and the notice that this is an independent project, not associated with Blizzard, Activision or Microsoft.
2. **Editor.** The bindables menu on the left; a standard QWERTY keyboard, the modifier buttons and the mouse row on the right.

### Assigning

- Drag an entry onto a key; or select a key and then an entry; or select an entry and then a key. All three also work from the keyboard.
- A key can be cleared or replaced. Dragging one key onto another swaps them. Undo covers every edit; there is no redo. Reset clears every layer and goes back to five mouse buttons, but keeps the class.
- An assigned key shows the entry's icon and keeps its own character, in black with a white outline.
- Selected things glow gold, and also show it in a second way that doesn't depend on colour.

### Modifiers

Shift, Ctrl, Alt and Command are toggle buttons, separate from the keyboard's own keys. None on shows the base layer, one shows that modifier's layer, and several show the combined layer: 16 layers in all. A key with nothing on the current layer shows, faded, what the plain key does.

A switch chooses Windows or Mac. The choice isn't stored. Command is labelled as Mac only, and hidden on Windows unless the layout uses it or it is still on. On Mac the "Win" keys say "Cmd". A combination that the game refuses or an operating system takes is marked, with the system's name, and can still be assigned, because many shortcuts can be turned off. Only the chosen system's marks show. `docs/data-sources.md` lists them.

### Mouse

A separate row: M1, M2 and so on, five by default, with a control to add or remove buttons, then wheel up and wheel down. They take assignments like keys, on every layer. The count is part of the link. Lowering it hides assignments and doesn't delete them, and the row says how many are hidden. M3 is labelled as the middle mouse button.

## The menu

A search box with fuzzy search on top, then foldable categories:

| Section | Holds |
|---|---|
| The class | One group per talent tab, "General" for what fits none of them, and pet abilities for Hunter and Warlock |
| Racials | Human, Dwarf, Night Elf, Gnome, High Order Skyborne; Orc, Undead, Tauren, Troll, Windshaper Skyborne. Only the races that the class can be |
| Consumables | Health Restoration, Power Restoration (rage, energy, mana), Elixirs, Potions, Flasks, World |
| Gear | Weapons, armour and accessories with an on-use effect |
| Craftables/Utility | Usable crafted items such as engineering gadgets, and profession abilities. Splits in two if it gets too long to scan |
| Game Functions | Movement, targeting, action bars, interface panels and other built-in bindings |
| Target Markers | Skull, Cross, Square, Moon, Triangle, Diamond, Circle and Star, each with its name and in-game symbol, and one to clear the marker |
| Macro/Generic | A plain icon. Choosing it opens a dialog for a short name, at most 12 characters. |

"World" means usable world drops that aren't gear, such as Demonic Rune, Dark Rune and Whipper Root Tuber, and things like the Jujus and the Zanza potions.

Food and water have one basic entry each, "Food" and "Water", instead of the real items.

**One home for each item**, with search tags so it can also be found under the others:

1. Consumables wins over every other section.
2. Within Consumables, the more specific group wins.
3. Healing potions go in Health Restoration and mana potions in Power Restoration. Potions holds the rest.
4. Class items (healthstones, mana gems) go by their effect.
5. If it's still unclear, it goes on a list for the owner, and isn't guessed.

**Ranks:** the menu shows the highest rank by default. A "Show lower ranks" toggle shows the rest. Each rank is assigned separately, the key shows its number, and links keep the exact rank.

## Saving and sharing

- Each tab is its own session. The page address updates after each edit, so a refresh keeps the work, and copying or bookmarking the link saves it. Nothing is stored in the browser.
- A small reminder beside "Copy link" says that a bookmark holds the layout as it was then.
- Links should fit a Discord message. Over 1,900 characters, the page warns that the link is too long for one, recommends the user's preferred link shortener, and still lets them copy it.

## Look

Stock WoW: action bar squares for keys, and matching panels, buttons and dialogs, all drawn in our own CSS. Dark mode is the default. Contrast is designed in from the start (ADR 0005). The class page shows each class name in its class colour.

Before the release, a polish step adds links to GitHub and Discord, ways to report a problem, a privacy policy and a more official non-affiliation notice.

## Later

- Layout imports from ZMK, QMK and KLE. Key geometry is kept apart from key identity from the start.
- Mod Bind, a short name for a mod's binding, and choosing an icon for it or for a macro.
- A non-WoW theme.
- Editing on small screens.
- A companion addon for import and export.
- Classic and Retail.

## Ideas to explore

Not planned. Each needs a look before it becomes a task.

- Search results grouped by section.
