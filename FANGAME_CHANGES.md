# Fan Game Change Log — Client (`pokemon-showdown-client`)

This file records **every** change this fork makes on top of Smogon's Pokémon Showdown client, so the project can be picked up again after any break.

- **Baseline:** Smogon `master` @ `ce010f8d` (2026-12-03). Everything not listed below is stock Showdown.
- **Companion log:** `pokemon-showdown/FANGAME_CHANGES.md` (server-side changes).
- **Earlier work (before 2026-12-05):** archived, not lost. See [Archive](#archive) at the bottom.

## How to add an entry

Add new entries at the **top** of the log, in the same commit as the change. One entry per logical change:

```markdown
### YYYY-MM-DD — Short title
**Why:** design intent (cite the master reference section if there is one).
**What changed:** what the user sees or does differently.
**Files:** `path/one.ts` (what in it), `path/two.js` (what in it).
**Both teambuilders?:** legacy `js/client-teambuilder.js` / Preact `src/battle-team-editor.tsx`: which were patched (or "n/a").
**Server counterpart:** link to the server entry, or "none".
**How to verify:** build command + in-browser steps.
**Notes / gotchas:** anything surprising, follow-ups, known gaps.
```

Keep the **Current state** section below up to date as well.

---

## Current state

- Fork is stock Smogon. No custom UI, data, or sprites yet.
- Local clone is a fresh clone (2026-12-05) with `core.autocrlf=false`. There are no custom local files: no Air/Cosmic type icons, no autologin pages, and the default client config.
- **Heads-up for the first data change:** stock `build-tools/build-indexes` (line ~17) clones **Smogon's** server (`github.com/smogon/pokemon-showdown`) into `caches/pokemon-showdown` to build teambuilder data, not our fork. That's fine while the fork equals Smogon. Once the server fork changes species, moves, or learnsets, point it at the fork (or the local server), and log that change.

- **Test page in use: `testclient-new.html`** (Smogon's new Preact client; the user picked it over `testclient-old.html`). There's no plain `testclient.html` anymore: Smogon split it into `-old`/`-new` in 2026-05.
- Auto-login for local testing: `autologin.html#<profile>` → `testclient-new.html` hook → credentials in the gitignored `config/testclient-key.js` (`SHOWDOWN_AUTO_LOGINS`, profiles `porygon`/`rotom`). Launch it with the Desktop bats (see the server log).

---

## Log

### 2026-12-05 — Local auto-login for tester accounts + fix new client's local-server connection
**Why:** one-click local testing as TesterPorygon / TesterRotom (single and two-window setups), rebuilt for the new client.
**What changed:**
1. **Auto-login hook** at the end of `testclient-new.html`. If `localStorage.showdownAutoLogin` names a profile in `SHOWDOWN_AUTO_LOGINS`, it waits for the server's challenge, then gives the client's own saved-session check 2.5s. If the page still isn't logged in as that account, it calls the client's own `PS.user.changeNameWithPassword`. It tries once, gives up after 60s, and does nothing if the profile or credentials file is missing.
2. **`autologin.html`** (new): a tiny redirect page. `autologin.html?~~localhost:8000#porygon` stores the profile from the `#hash` (clears it if there's no hash) and opens `testclient-new.html` with the same `?query`. No secrets in it.
3. **Bug fix in Smogon code**, `src/client-connection.ts` `directConnect()`: for plain-`http` servers it built `ws://localhost:undefined` because it read `server.httpport`, which `testclient-new.html?~~host:port` never sets. It now falls back to `server.port`, as `client-connection-worker.ts` already does.
**Files:** `play.pokemonshowdown.com/testclient-new.html` (hook script before `</body>`), `play.pokemonshowdown.com/autologin.html` (new), `play.pokemonshowdown.com/src/client-connection.ts` (line ~137). Local only, gitignored: `config/testclient-key.js` (restored from the archive, keeping only `SHOWDOWN_AUTO_LOGINS`; the stale `POKEMON_SHOWDOWN_TESTCLIENT_KEY` sid was dropped so both windows can't end up on the same account).
**Both teambuilders?:** n/a (login only, new client).
**Server counterpart:** server log, same date (launcher script + admin accounts).
**How to verify:** run Desktop `Showdown - TesterPorygon.bat`. The window should show "TesterPorygon" in the top-right within a few seconds. Tested without real passwords: the client connects to the local server and lists its rooms, the credentials file loads both profiles, and the hook (re-run with a dummy profile and a stubbed login call) fires exactly once after the challenge.
**Notes / gotchas:**
- Why the fallback fires at all: the new client loads its connection worker from the absolute path `/js/client-connection-worker.js`. We serve the client repo root (so `../config/testclient-key.js` resolves), which makes that path 404, so the worker fails and it falls back to `directConnect()`. That's harmless now.
- Brave/Chrome must allow the login request to `play.pokemonshowdown.com`. The old client's equivalent worked this way before.
- If a login fails (wrong password, account renamed), the normal login popup appears with the error.

### 2026-12-05 — Full local wipe: fresh re-clone from GitHub
**Why:** a true ground-up reset with no leftovers; see the server log entry of the same date.
**What changed:**
- The old local folder was deleted and replaced with a fresh `git clone` of the fork, plus an `upstream` remote (Smogon).
- The old gitignored files (type icons, autologin pages, client config, generated data) went to the archive first (`client-local/`).
- Set `core.autocrlf=false` locally. With CRLF line endings, `build-tools/translations.mts` throws "maps to missing region" errors during `node build full`.
- Rebuilt with `npm ci` + `node build full` (succeeds).
**Files:** none in the repo (local setup only); this log entry.
**Both teambuilders?:** n/a.
**Server counterpart:** server log, same date.
**How to verify:** `node build full` completes and shows `Updating cachebuster and URLs... DONE`. Running `git config core.autocrlf` should print `false`.
**Notes / gotchas:** on any future fresh clone on Windows, run `git config core.autocrlf false` and re-checkout before building.

### 2026-12-05 — Fresh start: reset fork to upstream Smogon
**Why:** starting over from a clean base after a long break; see the server log entry of the same date.
**What changed:** `master` was force-reset to Smogon `master` @ `ce010f8d`. All earlier custom client work was removed from this repo (archived; see below). The build cache `caches/pokemon-showdown` was deleted.
**Files:** entire repo (reset); added `FANGAME_CHANGES.md`.
**Both teambuilders?:** n/a.
**Server counterpart:** server log, 2026-12-05.
**How to verify:** `git rev-list --count upstream/master..origin/master` → `1` (just this changelog commit).
**Notes / gotchas:** the old custom `sprites/types/Air.png` and `Cosmic.png` icons are gitignored, so they're only in the local archive (`client-local/sprites-types/`).

---

## Archive

All work before 2026-12-05 (the dual-ability teambuilder UI, tooltip overhaul, Domain/status/weather chips, speed-tie animation, Tera Crystal picker, the Fling item picker, sprite redirects, build-indexes tier buckets, the Air/Cosmic type display, and more) is preserved in three places:

1. **GitHub:** `blueberrycherry0913-lab/pokemon-showdown-client-archive` (private).
2. **Local:** `C:\Users\primo\Documents\PokemonFanGame-Archive-2026-12-05\` (git bundle + gitignored files + README).
3. **Technical record:** `...Archive-2026-12-05\notes\CLAUDE.md`.

To reuse an old piece: `git fetch https://github.com/blueberrycherry0913-lab/pokemon-showdown-client-archive.git master:refs/remotes/archive/master`, then `git show archive/master:<path>`.
