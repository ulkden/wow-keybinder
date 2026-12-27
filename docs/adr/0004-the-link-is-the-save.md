# 0004. The link is the save

Date: 2026-12-26 · Status: Accepted; T-05 specifies the format

## Context

Layouts must be shareable in a Discord message, which holds 2,000 characters without Nitro. The owner wants tabs isolated from each other, and saving to mean keeping the link.

## Decision

1. The whole layout lives after the `#` in the address, and is updated after each edit. A tab reads it once at load, and again if the user changes it.
2. Nothing is stored in the browser: no `localStorage`, `sessionStorage`, IndexedDB or cookies.
3. **Format:** base64url over packed bits, starting with a format version and the game. No compression library, so that a Lua addon can read and write it.
4. **Contents:** ids only (spell, item, game function, marker), the exact rank, the mouse button count and macro names. Icons and names come from the data files.
5. Keys are stored by physical position, not by the character on them, so other keyboard layouts don't change old links.
6. **Released versions decode forever.** Each has fixtures that are never edited. An unknown id decodes to a placeholder and survives being encoded again.
7. The limit is 1,900 characters for the full address. Above it the page warns and recommends a link shortener, and still works.

## Consequences

- Estimated length before the site address, with four modifiers (16 layers): 120 binds and 18 named macros take about 1,110 characters, and 250 with 18 about 1,870. The site address adds 40, so **the 250-bind case is about 1,910 in full, over the 1,900 limit**. The limit is unchanged: such a layout gets the warning. T-05 replaces these estimates with real lengths.
- Closing a tab without keeping its link loses the work, apart from what the browser's history holds. The page says so beside "Copy link".
- Servers never see the part after `#`, so Discord shows the same preview for every layout.
- A link is untrusted input. The decoder checks every length and never throws to the user.
