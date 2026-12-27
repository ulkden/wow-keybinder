# T-03: data source, icon source, modifier limits, longest link

## 1. Goal and tier

A short report, `docs/data-sources.md`, that answers four questions:

1. Where do the game tables come from: wago.tools or the installed client?
2. How do we turn icon file ids into images?
3. Which modifier combinations do WoW, macOS and Windows block?
4. Does a 1,900-character link stay clickable in Discord, on desktop and phone?

**Tier C:** documentation only, no change to the app. It is a **guardrail PR**, because it edits ADR 0003, so the owner approves it before the merge.

## 2. Files and design

| File | Change |
|---|---|
| `docs/data-sources.md` | New: the report, about 120 lines at most |
| `docs/adr/0003-game-data-and-icons.md` | Status line, the wago.tools bullet, decision 5 and the T-03 consequence say what was decided |
| `docs/adr/0004-the-link-is-the-save.md` | The length estimate, for the fourth modifier. The limit changes only if the Discord test fails and the owner has decided on it |
| `docs/plans/README.md` | The T-03 row, and "Resume here" moves to T-04 |

No code, script, dependency or game data is added.

### Decided by the owner, 2026-12-26

- **D1: S2.** The tables come from the installed client, through wow.export. wago.tools' terms were not read, and it isn't used.
- **D2: I1.** wow.export 0.2.21, portable macOS arm64 build, outside the repo, auto-update off.
- **D3:** the merge waits for M1 (macOS, issue #4) and M2 (desktop and phone, issue #5).

- **Command joins the scope** (issue #4): it works as a modifier in the game on macOS, so the page supports it as a fourth modifier, which makes 16 layers. This PR updates the brief, ADR 0004's length estimate and the ledger, because T-04 and T-05 build on them.

### Hard limits

- **wago.tools:** no automated reads of its pages, and no way around the refusal. The owner reads the terms and pastes them. Until the owner has chosen a source, download nothing more from it, and commit nothing made from tables already downloaded: no counts, ids or names either.
- **Tools:** install or download no extraction tool before the owner agrees (D2).
- **Client folders** are read-only. Don't open `WTF/`, which holds account data.
- **Public repo:** no account, character or realm names, home paths, raw tables or game art, in the report, the issues or the PR.

### Decision D1: where the tables come from

| | Option | For | Against |
|---|---|---|---|
| S1 | wago.tools CSV | One `curl` per table and build; nothing to install; easy to repeat after a patch | Depends on terms not yet read, and on a third party staying up |
| S2 | Installed client, exported to CSV with wow.export | The owner's own copy, so no third-party site's terms on the tables | Needs D2; no command-line export found, so probably clicks for each table after each patch |
| S3 | Installed client, read with TACTTool | Has a command line, so it can be scripted | Needs D2; gives raw `.db2` files, so we would write or add a parser |

**Recommendation:** S1 if the terms clearly allow downloading tables by script and publishing small files derived from them. Otherwise S2. If there are no terms, or they don't mention this, choose S2: silence isn't permission.

**What would change it:** a rate limit or an attribution line keeps S1, and the report records it. A ban on bulk download or redistribution means S2. If S2's exports prove too slow or can't be repeated, S3.

T-06a's script should read CSV files from a local folder in either case, so the source can change later. wow.export takes its definitions from the community project WoWDBDefs, but writes each array as one column (see the report), so another source's columns may differ.

### Decision D2: where the icon images come from

| | Option | For | Against |
|---|---|---|---|
| I1 | wow.export on the installed client | Exports PNG; MIT; has a macOS arm64 build; lists Forever as a product | An install. It fetches file names, table definitions and keys from GitHub and kruithne.net, and may fetch missing files from Blizzard's servers |
| I2 | The client's own `ExportInterfaceFiles art` command | Nothing to install | Run by hand in the game's console. Gives BLP files by name, so it needs a BLP decoder and a list from file id to name. Reports disagree on whether it works |
| I3 | Icon files from wago.tools or another site | Easy to script | Someone else's hosting, and terms again |
| I4 | Neutral icons only | No Blizzard art at all | Goes against ADR 0003, decision 1, and players know the real icons |

**Recommendation:** I1, version 0.2.21 (2026-11-06), the portable macOS arm64 build, kept outside the repo and started with `--disable-auto-update`. One approval covers S2 and I1.

**What would change it:** if I1 can't open this client or lacks icons, try I2. If the owner doesn't want a tool installed, I2 first.

**ADR 0003's basis is unchanged:** neither route is a licence from Blizzard. Icons stay non-commercial and removable.

### What the client shows without a tool

Checked read-only on 2026-12-26:

- `.build.info` names product `wowf`, version 1.60.1.71619. This is enough to stamp the data with its build.
- Game files are packed in the shared `Data/data` archives (47 GB, used by every installed version). There are no loose `.db2` or `.blp` files in the Forever folder, so neither tables nor icons can be read without a tool or a parser of our own.
- The client's program contains the text `ExportInterfaceFiles` and `BlizzardInterfaceArt`. So I2 may exist in Forever; it hasn't been run.

Writing our own archive reader is out: far more code than this project should own.

### The trial, after D2

1. Open the local client in the chosen tool and confirm that it shows build 1.60.1.71619, or the build then installed.
2. Export ten icons **by file id**: four spells, four items, one racial and one raid marker. Take the ids from the tool's own table view, not from the wago.tools downloads, unless D1 has settled on S1.
3. Look at each image, and compare two or three with the game.
4. If D1 is S2, also export `SpellName` and `SpellMisc` to CSV, twice, and compare the two runs' checksums.
5. Keep all output outside the repo or in `tools/raw/`. Record in the report the tool, version, settings, image size, and whether it had to download game files.

Raid markers may be one shared texture and not separate icons. If so, say so for T-06d and T-13a.

### Modifier limits: what the documentation gives

The report joins these to the owner's results. A system shortcut being documented doesn't prove that it wins over WoW, so each row is marked **tested** or **documented only**.

- **WoW:** the wiki's binding examples include `ALT-CTRL-F`, `ALT-CTRL-SHIFT-Q` and `BUTTON4`. No list of refused keys was found.
- **macOS** ([Apple](https://support.apple.com/en-us/102650)): Ctrl+Up, Ctrl+Down, Ctrl+Space, Ctrl+Option+Space and Ctrl+F2 to F8. Users can change or turn off many of these.
- **Windows** ([Microsoft](https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec)): Ctrl+Alt+Del, Alt+Tab, Ctrl+Alt+Tab, Alt+Esc, Ctrl+Esc, Ctrl+Shift+Esc, Alt+F4, Alt+Space. Pressing Shift five times offers Sticky Keys.

The report ends this part with a table for T-09b: combination, WoW, macOS, Windows, evidence, and a verdict with its platform. It separates a whole layer being blocked from a single key on it. The page marks a combination that the game refuses or a system takes, names the system, and still lets the player assign it.

### Manual-test issues

Two issues from the `manual-test` template, opened when the spec is committed.

**M1. Modifier combinations in WoW: Forever**

In the game's own key bindings screen, note the current bindings, pick a function that isn't in use, bind it and then press the combination to see that it fires. Put the old bindings back afterwards. Turn off addons that change bindings.

- [ ] F with Shift, Ctrl, Alt, Shift+Ctrl, Shift+Alt, Ctrl+Alt and Shift+Ctrl+Alt
- [ ] Mouse button 4 and wheel up, each with Shift and with Shift+Ctrl+Alt
- [ ] M1 and M2: does the screen accept them alone, with Shift and with Ctrl? On a Mac, does Ctrl+M1 act as a right click?
- [ ] Ctrl+Up, Ctrl+Space, Ctrl+F2 and Ctrl+Tab: does WoW or macOS get them?
- [ ] Anything the game refuses, and the macOS version
- [ ] Windows, if a machine is at hand: the first line, plus Alt+F4 and Ctrl+Shift+Esc

**M2. A 1,900-character link in Discord**

Without Nitro if possible, since the message limit is higher with it. The issue contains the link in a code block. It opens the placeholder page and ends in `END`. This makes it:

```sh
node -e '
const { createHash } = require("node:crypto");
const base = "https://ulkden.github.io/wow-keybinder/#";
let s = "";
for (let i = 0; s.length < 1900; i++) s += createHash("sha512").update(`T-03 ${i}`).digest("base64url");
process.stdout.write(base + s.slice(0, 1900 - base.length - 3) + "END");
'
```

- [ ] It sends as an ordinary message, not as a text file
- [ ] Desktop: the whole link is clickable, and the address that opens ends in `END`
- [ ] Phone: the same, noting iOS or Android

**Do they hold up the merge?** The ledger wants the report to answer both questions, so:

| Test | Holds up the merge? |
|---|---|
| M1 on macOS | **Yes** |
| M1 on Windows | No. The report uses Microsoft's documentation and marks it "documented only" |
| M2 on desktop and phone | **Yes** |

If the owner would rather not wait (D3), the report says "not tested yet", the issues stay open, and the ledger notes that M1 blocks T-09b and M2 blocks T-12b.

If M2 fails, stop and ask: a lower limit changes ADR 0004 and the brief. Find the longest length that works by halving.

## 3. Acceptance criteria

1. `docs/data-sources.md` exists, is at most about 120 lines, and opens with a one-line answer to each of the four questions.
2. It names the chosen table source and the reason. It says that wago.tools isn't used and that its terms were not read.
3. It names the chosen icon route with the tool, version, licence, settings and steps, so that someone else can repeat it for T-13a.
4. It records the trial: ten icons asked for, how many came out as readable images, their size, and any that failed. With S2, it also says whether two CSV exports were identical.
5. It says what the client gives without a tool, and which build was used.
6. It has the modifier table for WoW, macOS and Windows. Every row is marked "tested" or "documented only", with a link to the issue or the source.
7. It gives the Discord result for desktop and phone, with a link to the issue, and says whether 1,900 stands.
8. M1 and M2 exist as issues labelled `manual-test`, with expected behaviour, steps and a checklist. M2's link is exactly 1,900 characters and ends in `END`.
9. The owner's results are recorded in M1 (macOS) and M2 before the merge, unless the owner chose D3's other option.
10. ADR 0003 no longer says that the sources are open. Its status, context, decision 5 and consequences agree with the report, and its other decisions are unchanged.
11. The ledger's T-03 row has the status and PR link, and "Resume here" names T-04.
12. The diff touches only `docs/`. It holds no raw tables, game art, personal details or home paths. If wago.tools isn't the chosen source, nothing in it comes from its tables.
13. `./scripts/gate.sh` passes.
14. The owner has approved the PR.

## 4. Tests

- **Unit, property, browser:** none. No code changes; the existing tests run through the gate and CI.
- **By the tester:** criteria 1 to 13, with `git diff --stat main...HEAD` and a search of the diff for home paths, and by opening every link in the report. The length and ending of M2's link are checked from the issue's text.

## 5. Out of scope

- The data script, its curation and its validation (T-06a), and icon sheets (T-13a).
- Any bulk export beyond the trial.
- Marking combinations in the interface (T-09b), and the length warning (T-12b).
- Asking Blizzard or wago.tools for permission. The owner can, if they wish.

## 6. What only a person can check

- wago.tools' terms: the owner reads and pastes them. No issue is needed.
- M1 and M2 above, as `manual-test` issues.
- Comparing the trial icons with the game, if the implementer can't.

## Unconfirmed, and how to settle it

| Point | Settle by |
|---|---|
| wago.tools' terms | The owner |
| wow.export 0.2.21 opens this client. Its source lists `wowf`; it hasn't been run | Trial, step 1 |
| All icons are stored locally, and none has to be fetched from Blizzard's servers | Trial, step 5 |
| wow.export has no command-line export | Check its help and settings in the trial |
| S1 and S2 give the same column names | Not for arrays: wow.export writes one column for each (see the report) |
| `ExportInterfaceFiles art` works in Forever on macOS | Only if I2 is needed: the owner runs it at the login screen |
| Discord keeps a 1,900-character link clickable. No documented limit was found | M2 |
| Which system shortcuts win over WoW | M1 |
