# The link format

WoW Keybinder keeps a whole keybinding layout in the link itself, after the `#`:

```text
https://www.bindon.click/#BBIFFOEBQ
```

This page describes that text, version 1, for anyone who wants to read or write it, for example in a World of Warcraft addon. It needs no compression library. The same layout always gives the same text, and two different texts never mean the same thing.

A layout holds the game, the class, the number of mouse buttons, and assignments. An **assignment** puts a spell, an item, a game function, a target marker or a named macro on one key of one layer. A **layer** is a set of held modifier keys, so Q and Shift-Q are two places.

Version 1 never changes in a way that breaks a released link. [What can be added later](#what-can-be-added-later) says what may still come.

## Text and bits

- The text is what follows the `#`, without the `#`.
- Each character is 6 bits, highest first: `A`–`Z` are 0–25, `a`–`z` 26–51, `0`–`9` 52–61, `-` 62, `_` 63. This is base64url without `=`.
- All characters together are one row of bits. Fields follow each other without gaps and don't line up with characters or bytes. Each has its highest bit first.

**num(p)** is a whole number of varying length. First, `p` bits hold its length `n`, the number of its binary digits. Then come its lowest `n − 1` digits; the top one is always 1 and is left out. 0 is `n = 0` and nothing more.

| Value | num(4) |
|---|---|
| 0 | `0000` |
| 1 | `0001` |
| 5 (`101`) | `0011 01` |
| 15 (`1111`) | `0100 111` |

The largest are 127 for num(3), 32,767 for num(4) and 2,147,483,647 for num(5). Every number has exactly one form.

## Fields

| Field | Bits | Meaning |
|---|---|---|
| version | 6 | 1. Every later version also starts with these 6 bits |
| game | 6 | 1 = World of Warcraft: Forever. Never 0 |
| class | 6 | 0 = none chosen, otherwise the [class number](#games-classes-and-ids) |
| mouse buttons | 6 | how many the user's mouse has, 1 to 63. The page shows at most 20 |
| count | num(4) | how many entries follow |
| entries | | one for each assignment, in rising order of slot number |
| end | 2 or more | two 0 bits, then 0 bits up to a whole character. Nothing follows |

The first four fields are one character each. So the text for Forever with no class, five mouse buttons and no assignments is `BBAFA`.

The end is as short as it can be: two 0 bits, and then at most five more to fill the last character. The two extra bits keep `-` and `_` out of the last place. GitHub's Markdown leaves a `_` at the end out of a link ([GFM, 6.9](https://github.github.com/gfm/#autolinks-extension-)), and other programs may do the same.

**An entry:**

| Field | Bits | Meaning |
|---|---|---|
| gap | num(4) | how many slot numbers were skipped since the entry before. For the first entry, its slot number |
| kind | 3 | decides what follows |
| id | num(5) | kinds 0 to 3 only: 0 to 2,147,483,647 |
| length, bytes | num(3), then 8 each | kinds 4 to 7 only: how many bytes, at most 127, then the bytes. For a macro they are its name in UTF-8 |

So every entry after the first has the slot number `previous + gap + 1`. A slot can't occur twice. A reader can step over a kind that it doesn't know, and keep its bytes.

**Slot number** = layer × 256 + key number, 0 to 4,095.

**Layer** is the sum of the held modifiers, 0 to 15: Shift 1, Ctrl 2, Alt 4, Command 8. Command is the one on a Mac keyboard. With none held, the layer is 0.

The modifier keys themselves, such as `ShiftLeft`, are keys like any other. They can hold an assignment on every layer, also on the layer of their own modifier.

Assignments on mouse buttons above the mouse button count are allowed. The page hides them and keeps them.

## Fixed numbers

A number is never changed or used again. New ones go at the end.

### Keys

Keys are named by their place on a US keyboard, with the standard [`KeyboardEvent.code`](https://www.w3.org/TR/uievents-code/) names. So `KeyQ` is the same place on every keyboard, whatever is printed on it. The names of the wheel and the mouse buttons are our own. M1 to M20 are numbered as in the game: M1 is left, M2 right, M3 middle, and the rest are extra buttons.

| From | Keys, counting up |
|---|---|
| 0 | Backquote, Digit1 to Digit9, Digit0, Minus, Equal, Backspace |
| 14 | Tab, KeyQ, KeyW, KeyE, KeyR, KeyT, KeyY, KeyU, KeyI, KeyO, KeyP, BracketLeft, BracketRight, Backslash |
| 28 | CapsLock, KeyA, KeyS, KeyD, KeyF, KeyG, KeyH, KeyJ, KeyK, KeyL, Semicolon, Quote, Enter |
| 41 | ShiftLeft, KeyZ, KeyX, KeyC, KeyV, KeyB, KeyN, KeyM, Comma, Period, Slash, ShiftRight |
| 53 | ControlLeft, MetaLeft, AltLeft, Space, AltRight, MetaRight, ContextMenu, ControlRight |
| 61 | Escape, F1 to F12 |
| 74 | PrintScreen, ScrollLock, Pause |
| 77 | Insert, Home, PageUp, Delete, End, PageDown |
| 83 | ArrowUp, ArrowLeft, ArrowDown, ArrowRight |
| 87 | NumLock, NumpadDivide, NumpadMultiply, NumpadSubtract, NumpadAdd, NumpadEnter, NumpadDecimal, Numpad0 to Numpad9 |
| 104 | WheelUp, WheelDown |
| 106 | M1 to M20 |

126 to 255 are free.

### Kinds

| Number | Kind | What follows |
|---|---|---|
| 0 | `spell` | id |
| 1 | `item` | id |
| 2 | `function` | id |
| 3 | `marker` | id |
| 4 | `macro` | length and bytes: its name |
| 5 to 7 | free | length and bytes, always |

### Games, classes and ids

- **Games:** 1 is World of Warcraft: Forever. The fields and the numbers of keys, modifiers, kinds and markers are the same for every game. What a class, spell, item or function number means depends on the game.
- **Classes**, the game's own numbers: Warrior 1, Paladin 2, Hunter 3, Rogue 4, Priest 5, Shaman 7, Mage 8, Warlock 9, Druid 11. 6, 10, 12 and 13 are classes that Forever doesn't have.
- **Spells and items** have the game's id. Each spell rank is its own spell, so the id gives the exact rank. Some items share a name, one for each class, level or side, and so do some spells, such as Summon Warhorse with an id for each side. The page writes one of them, so a reader that looks for the item or spell in the game should also look for its name.
- **Markers** are 1 to 8 as the game numbers them (Star, Circle, Diamond, Triangle, Moon, Square, Cross, Skull), and 0 is "clear the marker". The game's commands for them are `RAIDTARGET1` to `RAIDTARGET8`, with the same numbers, and `RAIDTARGETNONE` for 0.
- **Functions** are the game's built-in bindings, such as jumping or opening the map. Their numbers are our own, and [Functions](#functions) lists them.

A reader accepts every id from 0 to 2,147,483,647 for each of these kinds, whether or not it knows the id.

### Functions

Functions are named by the game's own **binding command**, which addons use too (`SetBinding`), because it is the same in every language. These are the bindings that the game's Key Bindings window shows. The target markers have a kind of their own, so they aren't here.

| From | Functions, counting up |
|---|---|
| 1 | MOVEANDSTEER, MOVEFORWARD, MOVEBACKWARD, TURNLEFT, TURNRIGHT, STRAFELEFT, STRAFERIGHT, JUMP, SITORSTAND, TOGGLESHEATH, TOGGLEAUTORUN, STARTAUTORUN, STOPAUTORUN, PITCHUP, PITCHDOWN, TOGGLERUN, FOLLOWTARGET |
| 18 | OPENCHAT, OPENCHATSLASH, CHATPAGEUP, CHATPAGEDOWN, CHATBOTTOM, REPLY, REPLY2 |
| 25 | COMBATLOGPAGEUP, COMBATLOGPAGEDOWN, COMBATLOGBOTTOM, TOGGLE_VOICE_SELF_MUTE, TOGGLE_VOICE_SELF_DEAFEN, TOGGLE_VOICE_PUSH_TO_TALK, TEXT_TO_SPEECH_STOP |
| 32 | ACTIONBUTTON1 to ACTIONBUTTON12 |
| 44 | SHAPESHIFTBUTTON1 to SHAPESHIFTBUTTON10 |
| 54 | BONUSACTIONBUTTON1 to BONUSACTIONBUTTON10 |
| 64 | ACTIONPAGE1 to ACTIONPAGE6, PREVIOUSACTIONPAGE, NEXTACTIONPAGE, TOGGLEACTIONBARLOCK, TOGGLEAUTOSELFCAST |
| 74 | MULTIACTIONBAR1BUTTON1 to MULTIACTIONBAR1BUTTON12 |
| 86 | MULTIACTIONBAR2BUTTON1 to MULTIACTIONBAR2BUTTON12 |
| 98 | MULTIACTIONBAR3BUTTON1 to MULTIACTIONBAR3BUTTON12 |
| 110 | MULTIACTIONBAR4BUTTON1 to MULTIACTIONBAR4BUTTON12 |
| 122 | MULTIACTIONBAR5BUTTON1 to MULTIACTIONBAR5BUTTON12 |
| 134 | MULTIACTIONBAR6BUTTON1 to MULTIACTIONBAR6BUTTON12 |
| 146 | MULTIACTIONBAR7BUTTON1 to MULTIACTIONBAR7BUTTON12 |
| 158 | TARGETNEARESTENEMY, TARGETPREVIOUSENEMY, TARGETSCANENEMY, TARGETNEARESTFRIEND, TARGETPREVIOUSFRIEND, TARGETNEARESTENEMYPLAYER, TARGETPREVIOUSENEMYPLAYER, TARGETNEARESTFRIENDPLAYER, TARGETPREVIOUSFRIENDPLAYER |
| 167 | TARGETSELF, TARGETPARTYMEMBER1 to TARGETPARTYMEMBER4, TARGETPET, TARGETPARTYPET1 to TARGETPARTYPET4, TARGETLASTHOSTILE, TARGETLASTTARGET |
| 179 | NAMEPLATES, FRIENDNAMEPLATES, ALLNAMEPLATES, INTERACTMOUSEOVER, INTERACTTARGET, ASSISTTARGET, ATTACKTARGET, STARTATTACK, PETATTACK, FOCUSTARGET, TARGETFOCUS, TARGETMOUSEOVER, TARGETTALKER |
| 192 | TOGGLEGAMEMENU, TOGGLEBACKPACK, TOGGLEREAGENTBAG1, TOGGLEBAG1 to TOGGLEBAG4, OPENALLBAGS |
| 200 | TOGGLECHARACTER0, TOGGLECHARACTER2, TOGGLECURRENCY, TOGGLECHARACTER4, TOGGLESPELLBOOK, TOGGLEPROFESSIONBOOK, TOGGLELEGACYSYSTEM, TOGGLEPETBOOK, TOGGLETALENTS, TOGGLECOOLDOWNVIEWERSETTINGS, TOGGLEQUESTLOG, TOGGLEWORLDMAP, TOGGLEWORLDMAPSIZE, TOGGLEMINIMAP, TOGGLEBATTLEFIELDMINIMAP, TOGGLEWORLDSTATESCORES |
| 216 | TOGGLEGUILDTAB, TOGGLESOCIAL, TOGGLEFRIENDSTAB, TOGGLEWHOTAB, TOGGLECHATTAB, TOGGLERAIDTAB, TOGGLETEXTTOSPEECH, TOGGLECOLLECTIONS, TOGGLECOLLECTIONSMOUNTJOURNAL, TOGGLECOLLECTIONSPETJOURNAL, TOGGLECOLLECTIONSTOYBOX, TOGGLECOLLECTIONSWARDROBE |
| 228 | STOPCASTING, STOPATTACK, DISMOUNT, MINIMAPZOOMIN, MINIMAPZOOMOUT, TOGGLEMUSIC, TOGGLESOUND, MASTERVOLUMEUP, MASTERVOLUMEDOWN, TOGGLEUI, TOGGLEFPS, SCREENSHOT, ITEMCOMPARISONCYCLING, TOGGLEGRAPHICSSETTINGS, TOGGLESELFHIGHLIGHT, TOGGLEWINDOWED |
| 244 | NEXTVIEW, PREVVIEW, CAMERAZOOMIN, CAMERAZOOMOUT, SETVIEW1 to SETVIEW5, SAVEVIEW1 to SAVEVIEW5, RESETVIEW1 to RESETVIEW5, FLIPCAMERAYAW, CENTERCAMERA |
| 265 | VEHICLEEXIT, TOGGLEGROUPFINDER |
| 267 | TOGGLEPINGLISTENER, PINGATTACK, PINGWARNING, PINGONMYWAY, PINGASSIST, TOGGLEPINGTARGET |

0 is never used, and from 273 on, numbers are free. A new binding gets the next free number, whatever it is for, and if the game drops one, its number stays taken. The numbers are final, because links hold them.

## Macro names

At most 16 characters, counted as Unicode code points, so at most 64 bytes. The game's interface has the same limit ([wiki](https://warcraft.wiki.gg/wiki/API:EditMacro)). Any other text is allowed, including an empty name, markup and right-to-left text. So show a name as plain text, and never run it or treat it as markup.

The bytes must be valid UTF-8. Lua and other simple readers have to check that themselves, by this table (bytes in hexadecimal):

| First byte | Second byte | Bytes after that, each 80–BF |
|---|---|---|
| 00–7F | none | none |
| C2–DF | 80–BF | none |
| E0 | A0–BF | 1 |
| E1–EC, EE, EF | 80–BF | 1 |
| ED | 80–9F | 1 |
| F0 | 90–BF | 2 |
| F1–F3 | 80–BF | 2 |
| F4 | 80–8F | 2 |

Anything else makes the link `damaged` (see below). The table leaves out longer forms than needed (`/` as C0 AF), U+D800 to U+DFFF (halves of surrogate pairs), everything above U+10FFFF, and characters that are cut short. U+FEFF at the start is a character like any other and is kept.

These rules hold for every entry of kind 4, also on an unknown key or in an unknown game. The bytes of kinds 5 to 7 can be anything.

## What a reader does with things it doesn't know

A reader either opens a link or refuses it whole, as `newer` or as `damaged`. A link that holds something unknown still opens, and nothing in it is dropped. The numbers that this format gives out, such as those of keys, kinds and functions, stay in the tables on this page for good. So normally only an out-of-date page or addon meets one that it doesn't know. The ids of spells and items are different: one can also leave the page's data, for example because players can't learn the spell, while older links still hold it. So an unknown id doesn't prove that the reader is out of date. Show it as unknown, and keep it. A link with a wrong character can hold unknown numbers and ids too.

| Found | Result | After encoding again |
|---|---|---|
| An id that the reader's data doesn't have | opens; the page shows a placeholder | unchanged |
| A class number that the reader doesn't have | opens | unchanged |
| Assignments on hidden mouse buttons | opens; they stay hidden | unchanged |
| A game other than 1 | opens; ids and class can't be looked up | unchanged |
| More than 20 mouse buttons | opens; the page shows 20 of them | unchanged, until the user sets a count or resets the layout |
| A key number from 126 to 255 | the rest opens; the page says how many assignments it can't show | unchanged, until the user resets the layout |
| A kind from 5 to 7 | opens; the key shows a placeholder | unchanged, until the user clears or replaces it, or resets the layout |
| Version 2 to 63 | refused as `newer` | – |
| Anything that breaks a rule on this page | refused as `damaged` | – |

- **The first character alone decides `newer`:** what follows it can't be read. Everything else that is refused is `damaged`, so the order of the other checks doesn't matter.
- An empty text is `damaged`, and so is 0 as the version, game or mouse button count.
- **Readers are strict:** a slot number above 4,095 (beyond layer 15, whatever its key number), bytes in a macro name that aren't valid UTF-8, a name over 16 characters, an end that isn't all 0 bits, missing or extra characters, and characters outside the alphabet are all `damaged`. That is why every text that opens gives exactly the same text when encoded again.
- **A link that was cut short is always refused.** There is no checksum, though: a wrong character can give another valid link, or one with unknown parts.

## What can be added later

| Change | How | On an older page |
|---|---|---|
| A key, kind, function, class, game, or more mouse buttons, up to 63 | the next free number | opens, with that part marked |
| Longer macro names, a macro with its own icon | a new kind. Kind 4 never changes | opens, with that part marked |
| **A fifth modifier.** Slots from 4,096 on are `damaged` in version 1 | new version | refused as `newer` |
| A key number above 255, a ninth kind, an id above 2,147,483,647, more than 127 bytes in one assignment (such as a macro's full text), any new or changed field | new version | refused as `newer` |

A new kind has to have exactly one form for each content, like everything else here.

## Bounds

A link can come from anyone, so a reader must not trust it. Every field has a largest size. Slot numbers only rise and stop at 4,095, so a reader handles at most 4,096 entries of at most 127 bytes, whatever the count says. It reads from the left and stops at the first problem, so the length of a hostile text doesn't matter.

No separate limit on the text is needed: the longest valid one has 704,519 characters. The page warns when the full address is over 1,900 characters, because it no longer fits in a Discord message, but a longer link still opens.

## Worked example

Mage, five mouse buttons, Fireball rank 1 (spell 133) on Q: `BBIFFOEBQ`.

| Bits | Meaning |
|---|---|
| `000001` `000001` `001000` `000101` | version 1, game 1, class 8, 5 buttons |
| `0001` | count 1 |
| `0100 111` | gap 15: layer 0, key 15, KeyQ |
| `000` | spell |
| `01000 0000101` | 8 digits, `1` and `0000101`: 133 |
| `0000` | the end |

More texts with their layouts are in [`src/core/fixtures/link-v1.json`](../src/core/fixtures/link-v1.json). They are never edited, so a reader can be tested against them. The ids in them are only examples.

- **`links`** is a list. Each entry has a `name`, the `text`, and the `layout` that it gives.
- **`layout`** has the `game`, the class number as `classId`, the number of mouse buttons as `mouseButtons`, and the assignments as `bindings`.
- **`bindings`** goes from a place, written `layer:key`, to its assignment. So `1:KeyE` is Shift-E. An assignment has its `kind`, by name, and an `id`, or for a macro its `name`.
- **`everyKey`** is one more text, without its layout: game 1, class 0, 20 mouse buttons, and an assignment on each of the 126 keys. Key number `i` is on layer `i mod 16` with id `i`, and its kind is `spell`, `item`, `function` or `marker` for `i mod 4` = 0 to 3.

The plan for this format has two tables with more texts to test a reader: links that [open with something unknown](plans/T-05-link-format.md#t-05b-and-t-05c-opens-with-something-unknown) and links that are [refused](plans/T-05-link-format.md#t-05b-and-t-05c-refused). The first table can go out of date: when a new number comes into use, it's no longer unknown.
