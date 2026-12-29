# Owner's decisions, 2026-12-27

The owner went through the choices made for them up to T-10b. This page says what changes and which task does it. Where it differs from an older spec, this page wins. A choice that isn't listed was confirmed as it stands.

**The yardstick:** the tool is for designing efficient keyboard layouts, above all for PvP. What players bind belongs in the menu. Leftovers from other versions of the game don't, and detail that doesn't help a layout isn't needed.

## Data

### T-06e1: out, and simple additions

Out, as leftovers from other versions of the game:

- Hunter: Aspect of the Falcon (469145), Aspect of the Viper (415423), Heart of the Lion (409580).
- Rogue: Atrophic Poison (217347), Numbing Poison (217346), Sebacious Poison (217345), Occult Poison I (226374) and II (234444).
- Elixir of Coalesced Regret (210708) and Mobile Alarm (10719).

In:

- World: the seven Jujus, the six Un'Goro crystals, the three Zanza potions, R.O.I.D.S. and its four companions, Frozen Rune, Razorlash Root, Crystal Basilisk Spine, Magic Dust.
- Consumables without a recipe that have one clear id: the battleground bandages, the Healing and Mana Draughts (17348, 17349, 17351, 17352), Combat Healing Potion (18839), Combat Mana Potion (18841).
- Gear: Carved Ogre Idol (23716), Perpetual Purple Firework (23714), Infernal Lasso (219345), Mirage Mirror (277844).
- Gadgets: Hearthstone (6948), and Holy Hand Grenade of Alterac (284868) beside Unsanctified Grenade.

### T-06e2: additions that need a group or a search for ids

- The Mage's own scrolls (Imbue, Familiar and others). Players use them.
- The Moose Mounts, black (1309377), white (1309379) and green (1309380). They drop from a raid boss, so they aren't the Druid's: every class sees them. The planner picks the group.

### T-06e3: items with several right ids under one name

Atiesh, the Talisman of Arathor, the Defiler's Talisman and the Faction Banner go in. The script needs a rule for this, which T-06e4 uses for the Insignias.

### T-06e4: waiting for ids

These go in once an id is confirmed in the game. Whatever is confirmed first can go first, in a PR of its own. The other candidates are in the ledger's notes and the T-06c spec.

- The Insignias of the Alliance and the Horde, which matter most, because of PvP. One id, with its class, shows which of their two sets is right.
- Paladin: Seal of Righteousness, Summon Warhorse, Divine Steed, Voice of Truth.
- Shaman: Lava Burst (408490, 1238299, 1238300 or 1326047). Priest: Binding Heal (401937, 1240770 to 1240774). The script refuses these ids as it is, so it needs a change too.
- Noggenfogger Elixir (8529 or 289081).

Growl (T-06b7b) and Cooking (T-06d3) wait as before.

### Stays out

- For good: Polymorph Turtle, Pig and Cow (the standard Polymorph is specific enough), Comprehend Scroll, Hydra Shot, Blackfathom Sharpening Stone, Conductive Shield Coating, Magnificent Trollshine, Pop-Up Shrub, Scroll of Spatial Mending, and the buttons that open a list of spells. Those buttons aren't in the game's interface, or belong to its controller interface, which the page doesn't support for now.
- Until a player confirms them: Reckless Swings, Haunt, Unstable Affliction, the "Endless" elixirs and scrolls, the Restored and Perishable potions, Potion of Poison Cleansing, Purification Potion, Benediction, Anathema, Lesser Arcane Elixir, Bright Campfire, 9-60 Battery Pack.

## The page

- **T-08b, class colours:** the names on the class page are in the game's class colours, such as pink for the Paladin and blue for the Shaman. They are tokens with contrast tests first (N6), so a shade may need adjusting. Colour alone never shows a selection (N5).
- **T-09d, Windows/Mac switch:** only the chosen system's "!" marks show. On Windows the Command button is hidden, unless the layout has something on Command. On Mac the "Win" keys say "Cmd". Nothing is stored (N2). Suggested start: the system that the browser reports.
- **T-09d, middle mouse button:** M3 says "Middle Mouse (M3)". That doesn't fit 40 px on one line, so its planner picks a wider key or two lines. The other labels stay.
- **T-10c, racials:** a class sees only the races that can be that class. Waits for the owner's list of combinations. Until then, all ten show.
- **T-11a:** a layout of an unknown game is only looked at. Undo, but no redo.
- **T-11c, macros:** the dialog takes at most 12 characters, perhaps fewer. The link format keeps its limit of 16 (N1), and a longer name from a link still opens. A macro's short text is the start of its name, not first letters: "Arena 2026" gives "Aren".
- **T-11c, food and water:** one basic "Food" entry and one basic "Water" entry, and no real items. The planner picks their section. Suggested: they assign the macro kind with that name, so the link format doesn't change. Its planner confirms this.
- **T-11d, faded assignments:** a key with nothing on the current layer shows, faded, what the plain key does. Its text still has 4.5:1 (N6), it differs by more than fading (N5), and its name tells a screen reader. The task doesn't wait for issue #51. If that shows that the game doesn't fall back to the plain key, ask the owner whether this stays.
- **T-11d, hidden assignments:** when a lowered mouse count hides assignments, the row says so, such as "2 assignments hidden".
- **T-14c, polish before the release:** the final choice of heading font (the system's serif until then); links to GitHub and Discord, and quick ways to report a problem on either; a privacy policy, which also covers what GitHub Pages logs; a more official non-affiliation notice, always reachable (N7). Plain links only, no embeds (N4). The owner gives the Discord address.

How assigned and selected keys look is judged again once T-11a is live.

# Owner's decisions, 2026-12-28

## Results of issue #37

The owner compared Game Functions and Raid Markers with the game's Key Bindings window ([issue #37](https://github.com/ulkden/wow-keybinder/issues/37)). Everything else in the two sections is there.

- **T-06d4, Action Bars 6 to 8:** they aren't in the owner's window, so they leave the menu. The game's files suggest that the window lists a bar only while it is switched on in the options. If the owner finds them there after switching them on, they come back under their old numbers, which nothing else ever gets.
- **T-06d4, Ping System:** its six bindings were missing and go in: Ping, Attack, Warning, On My Way, Assist, Toggle Ping Target.
- **T-06d4, Raid Markers:** the game calls them "Target Markers", from Skull down to Star, and then the one that clears.
- **T-11e, Mod Bind:** wherever the page offers macros, it also offers a "Mod Bind": a short name, at most 12 characters, for a binding of a particular mod.
- **T-13c, icons:** a Mod Bind lets the player choose an icon, the same as a macro would. The brief still lists the icon for a macro under "Later".
