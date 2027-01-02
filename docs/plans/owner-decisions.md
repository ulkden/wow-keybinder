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
- Scroll of Cryoblast goes in, and the search test that it breaks types "socrc" instead of "socr" (2026-12-29; option A in [the spec](T-06e2-scrolls-moose-mounts.md), section 4).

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

- **T-06d4, Action Bars 6 to 8:** they stay in the menu. The game lists them once they are switched on in its options.
- **T-06d4, Ping System:** its six bindings were missing and go in: Ping, Attack, Warning, On My Way, Assist, Toggle Ping Target.
- **T-06d4, Raid Markers:** the game calls them "Target Markers", from Skull down to Star, and then the one that clears.

## After the first release

- **T-11e, Mod Bind:** wherever the page offers macros, it also offers a "Mod Bind": a short name, at most 12 characters, for a binding of a particular mod.
- **T-13c, icons:** the player can choose an icon for a macro and for a Mod Bind.

# Owner's decisions, 2026-12-30 to 2027-01-02

The owner's answers in the manual-test issues on 2026-12-30, and in a session on 2027-01-02. A ticked box in such an issue means "this is correct", and words in a comment win over a tick. Where they differ from the sections above, they win. No data has changed yet: the tasks do that.

## T-06d3: professions ([#39](https://github.com/ulkden/wow-keybinder/issues/39))

- **Cooking** is 2550, 3102, 3413 and 18260, ranks 1 to 4. That is the first set in section 4 of [the T-06d spec](T-06d-craftables-functions.md). The owner was asked only about Cooking, not about the other eight.
- **Skinning** stays out: it isn't in the spellbook and can't be pressed.
- **Find Herbs** can't reach rank 2. The menu has a rank 2 (8387), so it goes.

## T-06e4: everything else

**In:**

- Warrior ([#25](https://github.com/ulkden/wow-keybinder/issues/25)): Reckless Swings (1329555). It can go on an action bar.
- Paladin ([#27](https://github.com/ulkden/wow-keybinder/issues/27)): Summon Warhorse, 1279399 for the Undead and 13819 for the Alliance. Seal of Righteousness, rank 1 = 20154 and rank 2 = 21084. The owner trusts these ids and can't check them again, so they stand, although the game's tables call both rank 1 and give rank 2 as 20287. T-06e4's planner says what follows for the other ranks.
- Consumables ([#33](https://github.com/ulkden/wow-keybinder/issues/33)): Lesser Arcane Elixir (250342).
- Gear ([#35](https://github.com/ulkden/wow-keybinder/issues/35)): Benediction (18608) and Anathema (18609). Diamond Flask (20130), Burst of Knowledge (11832), Second Wind (11819) and Sang'thraze (11086) exist too, but the exported tables have no name for them, so the script can't take them yet.

**Out, because Forever doesn't have them.** The first four were to go in, by the decision of 2026-12-27:

- Divine Steed, Voice of Truth and Lava Burst ("not in Forever (anymore)") (#27), Binding Heal ([#29](https://github.com/ulkden/wow-keybinder/issues/29)).
- Haunt, Unstable Affliction and Hydra Shot ([#31](https://github.com/ulkden/wow-keybinder/issues/31)), Shadowstrike (17074) for now (#35), Elixir of Coalesced Regret (#33).
- The buttons that open a list: Seals and Totems (#27), Druid Forms (#29), Aspects, Curses, Banes, Stances and Mana Gems (#31).

**Out of the menu, because they can't be learned (#27):** Hammer of the Righteous, Call of the Ancestors, Call of the Elements, Call of the Spirits, Totemic Call and Totemic Recall.

**Nothing to add: the Insignias (#35).** The plain ones, one for each class, are gone from Forever. Only 274444 (Horde) and 274445 (Alliance) exist. They are the Greater Insignias, which are in the menu.

**Out as before:** Aspect of the Falcon, Aspect of the Viper and Heart of the Lion (#31); more Polymorph books, which don't matter for this tool ([#20](https://github.com/ulkden/wow-keybinder/issues/20)); Mobile Alarm, which "appears leftover" (#39).

**Right as it is:**

- #27 and #29: Light's Vigil, Oath of Light, Swift Judgement, Templar's Bulwark, Fire Nova, Rage of the Farseer and Riptide can be learned. No Priest learns another race's spell. One Feral Charge button works for bear and cat. Tiger's Fury is gone, and one Faerie Fire works with and without a form.
- #33: Elixir of Sages and Elixir of the Whale both exist, with the same effect. Elixir of the Sages is another one.
- #35: Gnomish Death Ray (10645), Gnomish Battle Chicken (10725), Goblin Dragon Gun (10727) and Shawarmageddon exist. Everlook Pathcarver "appears to be in the game". Infernal Lasso is 219345, and 220216 is a quest item. Mirage Mirror is 277844, and 278744 starts the quest for it.
- [#23](https://github.com/ulkden/wow-keybinder/issues/23), for T-10c: a Gnome can only be a Warrior, Rogue, Priest, Mage or Warlock.

**Open:** can Atrophic Poison (217347), Numbing Poison (217346), Sebacious Poison (217345), Occult Poison I (226374) and II (234444) be learned? #35 asks that, and the box is ticked without words, but the decision of 2026-12-27 has them out as leftovers. They stay out until the owner answers.

**Not asked yet:** the id of Noggenfogger Elixir (8529 or 289081). #33 and [#81](https://github.com/ulkden/wow-keybinder/issues/81) only name it among what is left out.

**Couldn't be checked:** the healthstones of a Warlock with the talent (#33).

## T-09d: the Windows/Mac switch and the mouse (2027-01-02)

- On Windows, the Command button and its layer stay until the player turns Command off, even when its last assignment goes.
- M3 is two units wide.

## T-17: use less of the weekly allotment (2027-01-02)

Right after T-09d3, before the rest of the table. What changes is in [the ledger](README.md).
