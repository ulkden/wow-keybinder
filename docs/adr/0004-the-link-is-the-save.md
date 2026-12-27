# 0004. The link is the save

Date: 2026-12-26 · Status: Accepted; `docs/link-format.md` describes the format. Amended 2026-12-26: the class, and what a page doesn't know.

## Context

Layouts must be shareable in a Discord message, which holds 2,000 characters without Nitro. The owner wants tabs isolated from each other, and saving to mean keeping the link.

## Decision

1. The whole layout lives after the `#` in the address, and is updated after each edit. A tab reads it once at load, and again if the user changes it.
2. Nothing is stored in the browser: no `localStorage`, `sessionStorage`, IndexedDB or cookies.
3. **Format:** base64url over packed bits, starting with a format version and the game. No compression library, so that a Lua addon can read and write it.
4. **Contents:** the class, the mouse button count, ids (spell, item, game function, marker) and macro names. Each spell rank has its own id, so the id gives the exact rank. Icons and names come from the data files.
5. Keys are stored by physical position, not by the character on them, so other keyboard layouts don't change old links.
6. **Released versions decode forever.** Each has fixtures that are never edited. Only a link with an unknown version is refused, because its fields can't be read. Anything else that a page doesn't know doesn't stop the link from opening: an id, class, game, key or kind of assignment, or more mouse buttons than it can show. The page marks it, and it survives being encoded again unless the user changes or clears it.
7. The limit is 1,900 characters for the full address. Above it the page warns and recommends a link shortener, and still works.

## Consequences

- Measured, with the site address (26 characters with `https://` and `#`), every id as large as today's largest spell id (1,337,374), and 18 macros with 16-letter names, spread evenly over all keys and layers: **120 binds take 1,085 characters and 250 take 1,791.** The most that fit in 1,900 are 269. Beyond that the layout gets the warning.
- Closing a tab without keeping its link loses the work, apart from what the browser's history holds. The page says so beside "Copy link".
- Servers never see the part after `#`, so Discord shows the same preview for every layout.
- A link is untrusted input. The decoder checks every length and never throws to the user.
