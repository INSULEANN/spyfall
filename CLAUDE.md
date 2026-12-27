# Board game T baan — notes for Claude

Thai party board-game website (formerly "Spyfall Thai"). Many online multiplayer games in shared rooms, with a voice room. The UI is entirely in Thai.

## Working with this user
- **Reply in Thai.** Keep reports short. Test only what changed (the user cares about usage quota).
- **Commit and push only when the user says so** (usually "Commit แล้ว push"). Commit directly on `main`. End every commit message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Leave `.claude/` untracked.
- New games must be **original games in a genre** (own Thai name, theme and art). Never a renamed copy of a specific commercial game.
- **Art:** hand-drawn SVG is preferred. Generated images were rejected as off-theme, except the checkpoint game's `cp_*` cards (keep those). Card art lives in `src/cardart.jsx` (boom / dig) and in `CARD_ART` inside `src/deal.jsx`.

## Stack and deploy
- Vite + React 18 + Firebase Realtime Database (project `spyfall-3a10a`), with plain CSS (mobile-first). Icons come from `lucide-react`.
- `npm run dev` / `npm run build`. A push to `main` is auto-deployed to Firebase Hosting by GitHub Actions (`.github/workflows/`).
- Live URL: https://boardgametbaan.web.app (hosting site `boardgametbaan`). `firebase.json` `hosting` is an array of 2 sites; the old site `spyfall-3a10a` only 301-redirects to the new URL (path and query kept).
- `firebase.json` sets cache headers (`/assets/**` immutable, `/cards/**` 30 days). Firebase is on the free Spark plan: keep assets small (WebP, SVG) and avoid video.
- **`APP_VERSION` in `src/main.jsx` must be bumped on every change that affects play.** Rooms block players whose version differs from the version in the room.

## Code map
- `src/main.jsx`: the app shell, plus:
  - the `GAMES` registry and `COPY`
  - rooms, lobby and `startGame`
  - render blocks for each game type
  - `APP_VERSION`
- Loading and safety (v2.50):
  - Each game is its own chunk. `LOADERS` in `src/main.jsx` (keyed by `G.type || G.id`) imports the module and assigns the module-level `let` names; `loadGame(key)` loads it when a game page or room opens. **Never use a game's names in `main.jsx` before `ready`** (home page, `GAMES`), and never import a game module statically there.
  - `src/limits.js`: every `X_MIN/X_MAX`, needed before a game is loaded. Game modules re-export them.
  - `src/guard.jsx`: `Guard` (error boundary round the game panel and the whole app: back to the room / host ends the round / leave) and `GameLoading` (spinner, retry).
  - `src/styles.js`: all CSS imports in cascade order, one bundle. Add new CSS here, not in the game module. `src/fit.css` is last (ปิดดีล and ด่านตรวจ sizing).
- Game modules, one file each:
  - pure logic functions plus a React screen and an optional `...Lobby`
  - `quiz.jsx` (type `qz`, ศึกควิซไวไฟ): question banks live in `src/quiz/<cat>.js` (300 each, lazy-loaded; first choice = correct answer); validate with `node scripts/checkquiz.mjs`
  - `src/ai/` (shared): `llm.js` = `chat(role, system, user)` to the Cloudflare Worker in `../rpg-gm-worker` (`VITE_RPG_API`, localhost:8787 in dev; role `gm` = Gemini, `helper` = Groq). `comfy.js` = images from the host's local ComfyUI (127.0.0.1:8188, `C:\AI\start_comfy_rpg.bat`; in dev it goes through the `/comfy` proxy in `vite.config.js`), stored in RTDB `aipic/{room}/{key}`. `genFromSketch` = FLUX.2 Klein with the sketch as a ReferenceLatent (keeps the outline; prompt = style only).
  - `draw.jsx` (type `dr`, วาดตามสั่ง): everyone draws their own word (`src/draw/words.js`, 10 categories x 50), the host's browser sends each sketch to ComfyUI, then players guess each picture from choices (answer + decoys, half from the same category). Drawing pad: `src/draw/pad.jsx`.
  - `taak.jsx` (type `tk`, ตากผ้าเรียงใจ): cooperative, genre of "ito". Secret numbers 1-100, one player picks 1 of 2 topics (`src/taak/topics.js`, 64 pairs, `'topic|low end|high end'`), everyone hangs their cloth face down and reorders the shared line. Phases `pick -> play -> reveal`, several rounds per game. `tkMove` places a card relative to its neighbours, so simultaneous moves merge. Cloth patterns and backdrop: `src/taak/cloth.jsx`. `rooms/{code}/tkMem` remembers the next chooser and used topics.
  - `niti.jsx` (type `nt`, id `niti`, นิติว่าไงนักสืบว่างั้น, 4-12 players): hidden-role deduction. Phases `pick -> [clue -> talk] x rounds -> vote -> [hunt] -> done` (`hunt`: a caught murderer gets one guess at the witness; a hit steals the win). Roles `sci/killer/wit/aid/inv` (`hasWit`, `aidCount` set the numbers). The deadline is `round.until`. Everything secret a player may see goes through `ntSecret(r, me)`. Cards, clue boards and drawn icons: `src/niti/cards.jsx`; scenes: `src/niti/scene.jsx`; styles: `src/niti.css`.
  - `sirai.jsx` (type `hu`, id `sirai`, สีไรวะ, 3-10 players): colour-guessing on a 24x12 board. Phases `pick -> clue1 -> place1 -> clue2 -> place2 -> reveal`, next clue giver, until someone reaches `goal` after a reveal. Colours, coordinates and OKLab distance: `src/sirai/colors.js`. `whyNot` is the single rule for a legal placement (used inside the transaction and by the UI). Modes `fast` (everyone at once) and `turn` (queue `round.q`, reversed for the second piece). Before the reveal, `round.target` may only be shown to the giver. `rooms/{code}/huMem` remembers the next giver. Styles: `src/sirai.css`. Optional duels (`settings.duel` -> `round.duelOn`, default off): pressing an occupied cell starts a 5 s minigame (`rps`/`odd`/`tug`; UI in `src/sirai/duel.jsx`). `whyDare` is the single rule for a legal challenge; state is in `round.duels` (keyed `'c'+cell`), `dared` (one per person per card), `locked`, `evict` (loser has 10 s to move). A placing phase may only end when `settled(r)`. Every tie goes to the cell's owner.
  - games: `werewolf.jsx`, `explore.jsx`, `cake.jsx`, `boom.jsx`, `tam.jsx`, `deal.jsx`, `checkpoint.jsx`, `clue.jsx`, `undercover.jsx` (SPY, type `uc`), `insider.jsx` (type `ins`), `dig.jsx`, `snake.jsx`, and `pics.jsx` (type `pic`; disabled with `soon:true` because it has no art yet)
  - `dealfx.jsx` (ปิดดีล): 3D dice and "who did what" animations. Every action in `deal.jsx` calls `did(r, kind, by, extra)`, which writes `round.did`; each client plays it once when `did.n` goes up.
- `src/ui.jsx`: shared UI pieces:
  - `Avatar`, `Figure`, `PlayerGrid`, `WhoDone`, `Phase`, `Outcome`, `Leaderboard`
  - `HostBar` (host skip/kick), `TimerRing`
  - **`ActionSheet`**: center-screen pop-up for any required action, with a timer
- `src/char.jsx`: the egg-shaped character system and editor. The outfit is saved in localStorage and in `players/{id}/look`.
- `src/cards.jsx`: `CardFace` (card frame), plus `CARD_SETS` / `CardImg` (image with SVG fallback, preloaded per game).
- Other files:
  - `src/sfx.js`: synthesized Web Audio sound effects, per-theme sounds and `FILMS`
  - `src/music.js`: background music
  - `src/intro.jsx`: SVG intro/ending scenes (no video)
- Visual files:
  - **Read `กฎทำบอร์ดเกม.md` before adding a game or touching any art, button or animation** (sizes, character slots, light direction, pre-ship checks).
  - `src/themes.css`: per-game theme `[data-theme="<id>"]`
  - `src/scenery.jsx`: shared scene parts; build every cover and background from these first
  - `src/covers.jsx`: game covers, 400x260 (`src/art.jsx` serves them); `src/backdrops.jsx`: full-screen backgrounds, 1600x760; `src/stageback.jsx`: backs for the small in-game scenes
  - `src/beasts.jsx`: wolf, mouse, villagers and other cast; `src/outfits.jsx`: clothes for `char.jsx`; `src/play-art.jsx`: `<Art name>` role/result pictures
  - `src/stages.jsx`, `src/cakestage.jsx`, `src/wolffx.jsx`: in-game scenes and animations; `src/juice.jsx`: effects played along with `sfx.js` names
  - `src/toon.css`: every button style; `src/fit.css`: last in the cascade, screen-size fixes (also puts the lobby emoji bar in the page header from 960px up)
  - Demo pages (dev only): `/art-demo.html?v=cover|bg|ui`, `/fxdemo.html`, `/sound-test.html`
- `src/voice.jsx`: WebRTC voice room, using Firebase only for signaling.

## Adding a new typed game (checklist)
1. **Module.** Create `src/<game>.jsx`:
   - `make<Game>Round(ids, settings, number, t0, hist)`
   - action functions `(cur, me, ..., now)` that mutate `cur.round` and return `cur`, or return `undefined` to abort the transaction
   - `<game>Tick` for timeouts, plus a host force/kick
   - the screen component, wrapping every action in `runTransaction(ref(db, 'rooms/'+code), …)`
   - template: `src/insider.jsx`
2. **Wire it into `src/main.jsx`:**
   - put its min/max in `src/limits.js`, its CSS in `src/styles.js`, a `let` line for its names and a `LOADERS` entry (no static import)
   - add a `GAMES` entry (`id`, `type`, `min`, `max`, `blurb`, `lead`, `pills`, `how`) and a `COPY` entry
   - add a `startGame` branch with `badHist: nextHist([...bad ids])`; `pickBad` in `src/rand.js` lowers the chance of the same villain twice in a row
   - add a lobby block and a game block (copy the `G.type==='ins'` blocks)
   - add the type to **both** `[...].includes(G.type)` exclusion lists
3. **Visuals:** add a theme in `src/themes.css`, a cover in `src/covers.jsx` and a background in `src/backdrops.jsx`.
4. **Game flow:**
   - Required player actions go in an `ActionSheet` with a timer.
   - Timeouts must auto-advance so the game never stalls; every client calls the tick inside a transaction.
5. **Finish:** bump `APP_VERSION`.

## Testing (keep it quick)
- **Logic fuzz test.** Write a small `.mjs` that imports the module and plays random actions thousands of times, checking that games finish and invariants hold. Bundle it with:
  `npx esbuild test.mjs --bundle --platform=node --format=esm --alias:firebase/database=scripts/fbstub.js --loader:.css=empty --outfile=out.mjs && node out.mjs`
- **Browser test.**
  - Use the preview server `vite2` from `.claude/launch.json` (it can fall back to port 5174). Create a room in the UI.
  - To add bots, import the Firebase module URL found in `performance.getEntriesByType('resource')` (the name contains `firebase_database.js`). Then call `update(ref(getDatabase(),'rooms/CODE/players/b1'), {id:'b1', name:'บอท1', av:3, online:true, v:APP_VERSION})`.
  - Drive bots by importing `/src/<game>.jsx` and calling its action functions inside `runTransaction`.
  - Editing a `.jsx` file reloads the page; the room code is resumed from sessionStorage.
  - The browser pane is often hidden, so hover before every screenshot.
  - To check card art quickly, render a gallery of components into a fixed `div` instead of playing a whole game.
- When Python or Bash heredocs choke on JSX or Thai text, write the edit script to a file and run it with `python -I`.

## Other notes
- `NOTES.md` holds an older human-written project log (only up to v1.28).
- Higgsfield image generation is on the free plan with almost no credits left. Don't plan around it.
