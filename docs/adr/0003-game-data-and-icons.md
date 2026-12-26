# 0003. Game data and icons

Date: 2026-12-26 · Status: Accepted; T-03 decided the sources ([report](../data-sources.md)), its trial is pending

## Context

The page needs names, ids, ranks and icons from the game.

- Blizzard's legal FAQ allows limited "home, noncommercial and personal use" of its material, revocable at any time. It isn't a clear licence for fan sites. We found nothing on what permission Wowhead has.
- Blizzard's API terms cap data retention at 30 days, which doesn't suit files committed to a repo.
- wago.tools publishes Forever's tables, but its terms weren't read (the site refuses automated page reads), so it isn't used.

## Decision

1. **Use the game's icons, non-commercially.** No ads, fees or paid features. The notice that we aren't associated with Blizzard, Activision or Microsoft is always reachable.
2. **Draw the interface ourselves.** Frames, panels and buttons are our own CSS, not extracted art.
3. **Keep a neutral icon set** that covers every entry, behind one build switch, so that Blizzard's icons can be removed in one change.
4. **Don't use Blizzard's API.**
5. **Generate data locally.** The tables and icons are exported from the installed client with wow.export. A script in `tools/` reads the tables, applies the curation files and writes small JSON files stamped with the build. Raw tables are never committed, and neither CI nor the page downloads game data.
6. **The MIT licence covers our code only.** `LICENSE` says so.

## Consequences

- A game patch needs someone to run the script and review the diff.
- The raw tables need curation. They hold test items, unused spells and leftovers from earlier versions.
- wow.export is run by hand after each patch, with its cache upload turned off (it is on by default).
