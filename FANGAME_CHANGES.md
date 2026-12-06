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

- No custom game UI, data, or sprites yet. The only changes so far are local-testing tooling (auto-login, login relay, connection fix) and the data source below.
- Local clone is a fresh clone (2026-12-05) with `core.autocrlf=false`. The only custom local (gitignored) file is `config/testclient-key.js`.
- **Client data source = our server fork on GitHub** (`blueberrycherry0913-lab/pokemon-showdown`, `master`). `node build full` syncs `caches/pokemon-showdown` to it and builds the teambuilder/tooltip data from it, so **server data changes only show in the client after they're pushed**. This is the user's deliberate choice: it forces changes to be pushed and documented.

- **Test page in use: `testclient-new.html`** (Smogon's new Preact client; the user picked it over `testclient-old.html`). There's no plain `testclient.html` anymore: Smogon split it into `-old`/`-new` in 2026-05.
- Auto-login for local testing: `autologin.html#<profile>` → `testclient-new.html` hook → credentials in the gitignored `config/testclient-key.js` (`SHOWDOWN_AUTO_LOGINS`, profiles `porygon`/`rotom`). Launch it with the Desktop bats (see the server log). The client must be served by `build-tools/fangame-dev-server.js` (not `http-server`), because login goes through its relay.

---

## Log

### 2026-12-05 — Dark mode is the default theme
**Why:** the user prefers dark mode as the custom client's default look.
**What changed:** the new client's default theme is now `dark` instead of `light`. It applies to anyone who hasn't explicitly picked a theme. A choice made in Options → Theme (Light / Dark / System) is saved and still wins.
**Files:** `play.pokemonshowdown.com/src/client-main.ts` (`PSPrefs.theme` default, line ~98).
**Both teambuilders?:** n/a. This is the new client only; the old client (`testclient-old.html`) keeps its own default.
**Server counterpart:** none.
**How to verify:** open the client in a fresh browser profile (or one that never picked a theme). Panels are dark, and in the console `PS.prefs.theme === 'dark'` and `document.body.className === 'dark'`. Verified in-browser this way, with no `theme` key saved in `showdown_prefs`.
**Notes / gotchas:** a profile that explicitly chose "Light" keeps light. Pick "Dark" in Options, or remove `theme` from `localStorage.showdown_prefs`.

### 2026-12-05 — Fixed "harbor" background for the custom client
**Why:** an instantly recognizable look, so it's obvious at a glance that this is the custom client and not official Showdown.
**What changed:**
- The new client's default background is now always the harbor scene (Pikachu, Charmander, Totodile, Lapras on a sunny dock) instead of Smogon's random pick of horizon/ocean/shaymin/charizards.
- The image is the same one the pre-reset client used, restored from archived commit `e85d04d90`.
- It's served from this repo (`fx/client-bg-harbor.jpg`), not Smogon's CDN, which doesn't have it.
- Menu button colors are auto-matched to the image by the client's existing ColorThief extraction.
- A background explicitly chosen in Options → Background still applies, and "Random" now means harbor.
**Files:**
- `play.pokemonshowdown.com/fx/client-bg-harbor.jpg` (new, 1920×1440, 1.6 MB)
- `play.pokemonshowdown.com/src/client-core.ts` (`PSBackground.load`: default/random → `harbor`, local URL)
- `play.pokemonshowdown.com/style/client2.css` (initial CSS background before JS loads: charizards → harbor)
**Both teambuilders?:** n/a. This is the new client only (`client2.css` / `client-core.ts`); the old client (`testclient-old.html`, `client.css`) is untouched.
**Server counterpart:** none.
**How to verify:** run a launcher bat. The home screen shows the harbor scene behind the panels. Verified in-browser: `PSBackground.curId === 'harbor'`, body background `url("fx/client-bg-harbor.jpg") … cover`, menu colors extracted, and the image is served (200, image/jpeg).
**Notes / gotchas:**
- Artwork credit is unknown (fan art carried over from the pre-reset project). Add an `attrib` entry in `PSBackground.load` if the artist is identified.
- A browser profile that previously saved a different background choice keeps it. Pick "Random" (or clear `localStorage.showdown_bg`) to get harbor back.

### 2026-12-05 — Build client data from our server fork (GitHub), not Smogon
**Why:** the teambuilder, tooltips and dex data must reflect the fan game's server, not stock Smogon. The user chose the GitHub fork over the local server folder so that a change only reaches the client once it's pushed, which keeps everything pushed and documented. This matches the pre-reset setup.
**What changed:** `build-tools/build-indexes` now uses `SERVER_REPO = https://github.com/blueberrycherry0913-lab/pokemon-showdown.git`. On every `node build full` (unless `--no-update`), it points the cache's `origin` at the fork, then runs `git fetch origin master` + `git reset --hard origin/master`. Before, it ran a plain `git pull` from Smogon.
- **Fixes an existing cache automatically:** an old cache cloned from Smogon is repointed on its own, with no manual wipe needed.
- **Survives force-pushes**, which a plain `git pull` wouldn't, as happened in the reset.
- The cache is disposable: never edit `caches/pokemon-showdown` by hand.
**Files:** `build-tools/build-indexes` (top of file, ~lines 11–35).
**Both teambuilders?:** both read the same generated `data/*.js`, so both get it.
**Server counterpart:** server log, same date (launcher now warns about unpushed changes).
**How to verify:** run `node build full` and look for the line "Syncing data from https://github.com/blueberrycherry0913-lab/pokemon-showdown.git". Also, `git -C caches/pokemon-showdown log -1` should equal the fork's `origin/master` (verified: `1f8cd1295`, auto-repointed from the old Smogon cache).
**Notes / gotchas:** other build steps that read `caches/pokemon-showdown` (e.g. `build-commands`) now use fork data too.

### 2026-12-05 — Fix auto-login ("Wrong password"): local login relay
**Why:** the auto-login from the entry below always failed with "Wrong password" / "Error logging in", even with correct passwords.
**Root cause:** Smogon's login server (`play.pokemonshowdown.com/~~server/action.php`) sends **no CORS headers** to any outside origin (checked with curl, Origin `http://localhost:8080`). The browser blocks every login request from the locally served test client, the client gets `null` back, and it reports that as "Wrong password". The real site avoids this with a hidden helper frame hosted on play.pokemonshowdown.com, but the new client deliberately skips that frame in test-client mode (`PSStorage.init`: `if (Config.testclient) return;`). The README's `testclient-key.js` sid trick hits the same CORS wall.
**What changed:**
- **`build-tools/fangame-dev-server.js`** (new, no dependencies) replaces `npx http-server -c-1`.
  - It serves the client repo root with `Cache-Control: no-store`, so the `-c-1` equivalent is built in.
  - It relays `POST /~~<server>/action.php` to `https://play.pokemonshowdown.com/~~<server>/action.php` from Node, where CORS doesn't apply, and returns the answer.
  - It listens on 127.0.0.1 only, never logs request bodies, caps bodies at 64KB, and blocks path traversal.
- **`testclient-new.html`**: sets `Config.loginRelay = true` when the page is on `localhost`/`127.0.0.1`.
- **`src/client-connection.ts`** `PSLoginServer.rawQuery`: when `Config.loginRelay` is set, login requests go to `location.origin + '/~~<server>/action.php'` (the relay) instead of directly to play.pokemonshowdown.com.
**Files:** `build-tools/fangame-dev-server.js` (new), `play.pokemonshowdown.com/testclient-new.html` (Config line ~89), `play.pokemonshowdown.com/src/client-connection.ts` (`rawQuery`, line ~461).
**Both teambuilders?:** n/a.
**Server counterpart:** server log, same date (launcher now starts `fangame-dev-server.js`).
**How to verify:** run a launcher bat. The "Showdown Client" window prints `[relay] /~~localhost:8000/action.php -> 200` lines, and the tester accounts log in. Tested without passwords: an unregistered throwaway name got a signed assertion through the relay, and the local server accepted it (same path as password login, minus the password). Also confirmed the relay returns upkeep JSON, rejects GET, 404s path traversal, and is unreachable from the LAN IP.
**Notes / gotchas:**
- Passwords still go only to Smogon's real login server, as before. The relay just carries them from the browser to Smogon.
- Don't serve the client with plain `http-server` anymore: on localhost, login would 404 at `/~~.../action.php`.
- If Smogon ever adds CORS headers or changes the test-client login, this relay can be removed. Revert these three files and log it.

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
