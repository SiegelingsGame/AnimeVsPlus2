---
name: change-notes
description: Write easy-to-read commit messages and pull request descriptions that document what changed, why, and how to check it. Use when committing, opening or updating a PR, writing release/change notes, or when asked to "write up", "document" or "summarize" changes.
---

# Change Notes

Write commit messages and PR descriptions a teammate can skim in 30 seconds and still understand: what changed, why, how to try it, and what to watch out for — including how the change affects the planned Godot port (see `CLAUDE.md`).

## 1. Gather the facts first

Never write notes from memory. Look at the actual change:

```bash
bash .claude/skills/change-notes/scripts/changes.sh            # staged + unstaged vs HEAD
bash .claude/skills/change-notes/scripts/changes.sh main       # everything on this branch vs main (for PRs)
```

The script prints the commits, a per-area file summary and the diff stat. Then read the diff (`git diff --cached`, or `git diff main...HEAD` for a PR) for anything the stats don't explain. Note:

- **What** the user/player/developer will notice (features, fixes, behaviour changes).
- **Why** it was done (the request, bug, or problem).
- **How it was verified** (tests, sims, browser runs). Only claim checks that actually ran.
- **Risks**: save-format changes, balance changes, breaking changes, migrations, things not tested.

## 2. Commit message format

```
<Imperative summary, ≤ 72 chars, no trailing period>

<1–2 sentences: why this change exists / what problem it solves.>

- <Grouped, concrete bullet of what changed>
- <Another bullet; name files/systems only when it helps>
- <Behaviour or data changes that affect existing users/saves>

Godot impact: <one line, see below>

<Optional: "Not covered:" / "Follow-up:" line>
```

Rules:
- Summary line: imperative mood ("Add", "Fix", "Rework"), describes the outcome, not the activity. `Add enterable shop buildings to the overworld`, not `Updated world.js`.
- One logical change per commit. If the bullets cover unrelated things, split the commit.
- Wrap the body at ~72 chars. Plain text, no Markdown headings.
- Keep any attribution/trailer lines the environment requires at the very end.

## 3. PR description format

If the repo has a PR template (`.github/pull_request_template.md` or `.github/PULL_REQUEST_TEMPLATE/`), fill in its headings instead. Otherwise use:

```markdown
## Summary
One short paragraph: what this PR does and why, in plain language.

## What changed
### <Area 1, e.g. Overworld>
- Bullet per user-visible change, starting with a verb.
### <Area 2, e.g. Battle engine>
- ...

## How to test
1. Numbered steps someone else can follow (commands, where to click, what to expect).

## Screenshots
<Before/after or key screens, if the change is visual.>

## Godot impact
- Does the change follow the portability rules in `CLAUDE.md` (logic separate from presentation, data-driven, serializable state, events instead of reach-ins)?
- List any web-only work the Godot port will have to redo, and add it to `docs/GODOT_PORT.md`.

## Notes & risks
- Save/data migrations, balance changes, known gaps, anything not tested.
```

Rules:
- Lead with the reader's view (what they'll see), then the implementation detail.
- Group bullets by area or feature, never by file. 3–7 bullets per group; merge or cut the rest.
- Be specific: numbers, names and paths beat adjectives. "Areas are 55×55 tiles (was 33×33)" beats "maps are much bigger".
- Use **bold** only for the key term of a bullet, sparingly. No emoji walls.
- "How to test" must be runnable by someone new to the branch.
- Report verification honestly: what passed, what failed, what wasn't run.
- When updating an existing PR, rewrite the description to describe the *whole* PR as it now stands, not just the latest commit.

## 4. Plain-language checklist

Before finishing, re-read the notes and check:
- [ ] Could someone who didn't write the code explain the change after reading this?
- [ ] Every bullet says what changed in terms of behaviour, not "refactored X" alone.
- [ ] Jargon and internal names are explained or replaced.
- [ ] No claims of testing that didn't happen.
- [ ] Breaking changes and migrations are called out under risks.
- [ ] The **Godot impact** line is filled in, and `docs/GODOT_PORT.md` is updated if the port gained new work.
- [ ] Short sentences. One idea per bullet.

## Example

Commit:

```
Add enterable shop buildings to the overworld

Merchants on the adventure maps were stalls you could only talk to;
players expected to walk into shops like in towns.

- 🏪/🏯/🏥 cells now become General Store, Outfitter and Clinic
  buildings with a door and a keeper behind the counter
- Shop interiors reuse the town interior renderer
- Wizard and Black Market dealers stay outdoors as secret NPCs

Not covered: shop stock does not yet vary by region.
```

PR "What changed" group:

```markdown
### Shops
- **Overworld shops** are now buildings you walk into (General Store, Outfitter, Clinic).
- Keepers stand behind a counter; talk to them across it to buy.
- Secret merchants (Wizard, Black Market) are unchanged and still hidden outdoors.
```
