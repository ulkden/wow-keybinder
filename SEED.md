# A Keybind Mapping Tool for WoW
A web tool (and later companion mod for import/export operations) that provides a keyboard diagram you can assign class abilities, macros, professions, items, raid marker icons, and bindable game functionality (i.e. movement keys) to specific keyboard keys.

# Desired UX
1. Select a class
    a. an opening page with a list of wow classes, with class icons on the left of each entry
    b. A message stating this is an independent project and in no way associated with Blizzard, Activision, or Microsoft
2. The default keyboard layout loads (QWERTY, standard keyboard)
3. A list of bindables is on the left, with the various categories in a list, each category foldable, and a search box at the very top of the list with fuzzy search
3.1 Example of the bindable elements menu as bulleted list:
    - Mage
        - Arcane
        - Fire
        - Frost
    - Racials
        - Human
        - Night Elf
        - Dwarf
        - Gnome
        - Undead
        - Orc
        - Troll
        - Tauren
        - Windwalker
    - Consumables
        - Health Restoration
        - Power Restoration
        - Elixirs
        - Potions
        - Flass
        - World
    - Gear
    - Macro/Generic
3.2 Definitions of non-obvious categories
    - Consumables -> Power Restoration includes items that restore rage, energy, and mana
    - Consumables -> World are usable world drop items (not gear) including, but not limited to: Demonic Rune, Dark Rune, Whipper Root Tuber
3.3 Class specific or created items (ex. health stones, mana gems) are included in a given category based on their effect
3.4 Gear only includes weapons, armor, or accessories with on use effects
4. A physical representation of the keyboard on the right
5. Drag & drop from the left menu to the right keyboard keys, or,
5.1 Select a key (which gets highlighted) then click an entry from the left menu, or,
5.2 Select an entry from the left menu (gets highlighted) then click a key on the right
6. Each representation of a key on the keyboard takes the in-game icon of the assigned entry, while still showing the key character assigned
6.1 The character font color should be black with a white border so the text always stands out from the icon
7. Macro/Generic has a plain icon and when selecting it from the menu a dialog pops up allowing the input of a short name

# Aesthetics
Q: Copyright implications reusing in-game/wowhead icons? How does wowhead reuse them?
- Use a WoW themed appearence where the squares representing keys on a keyboard look like the stock WoW action bar squares
- The bindable elements menu, popups, buttons, and any other UI elements should also follow a stock WoW UI aestethic
- Selectable UI elements should take a gold radiant glow while selected
- Darkmode is the default

# General Requirements
- Web accessibility compliance factored in from the beginning
- Runs entirely in the browser
- Sharable links to a given configuration that fit within Discord message/code snippet limits (without a Nitro subscription)

# Later Features
- Load common physical keyboard layout formats from ZMK, QMK, KLE, etc
- Macro/Generic will have an assortment of selectable icons in alignment with the available macro icons available in game
- Non-WoW theme (maybe this comes first?)

# Misc Info
- Git repo: git@github.com:ulkden/wow-keybinder.git
    - I have a Github pro subscription
- Basic CI/CD, github flow pattern
- Output requiring manual testing should be logged as a project issue with a short description outlining the expected behavior, a sequence of testing steps, and a checklist confirming the desired behavior
- Stack is undecided and needs addressed in the planning phase
    - Initial hosting is available with GitHub pages, if a more advanced hosting solution is required to support a more ideal stack then it can be discussed

# Rules for Claude
- Features branches should be small bite-sized pieces of work representing a single piece of functionality
- See the ../notif project for our approach to agent orchastration
