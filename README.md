# Teeli Games (a Pebblish product)

Small free browser games for **games.pebblish.me**: action, driving and flying, missions, arcade,
puzzles, games you play with your hand in front of a webcam, and move-and-learn camera games for
ages 2–5. A static Astro site with no server, database or accounts. Every game, font and tracking
model is served from the site itself.

## Run it locally

Needs Node 22 or later.

```sh
npm install
npm run dev        # builds the games, then http://localhost:4321 (or the next free port)
npm run dev:games  # in a second terminal: rebuild games on every save
npm run build      # production build into dist/ (games + site)
npm run preview    # serve dist/ locally
npm test           # Playwright smoke tests (run `npm run build` first)
npm run new-game magic-paint   # scaffold a new game folder
```

Open a game on its own at `/play/<slug>/`, for example `/play/bubble-pop/?mode=pointer`.
Add `&quality=low` to Airplane Ride to try its low-quality mode.

## Project layout

```
games/<slug>/          one folder per game (see "Add a game")
  game.json            title, description, category, ages, controls, credits …
  index.html, main.ts  the game itself (Vite entry), once rebuilt
  thumb.webp           4:3 thumbnail, at least 640x480
  art/*.svg            placeholder art (thumbnail + in-game art)
  audio/*.mp3          narrator clips extracted from the prototype
  preview.webm         optional 3–5 s muted hover clip, under 500 KB
games/_shared/         the shared game engine (see below)
games/_template/       starting point for `npm run new-game`
vendor/mediapipe/      the pose model, self-hosted (copied into the build)
tests/                 Playwright smoke tests
src/
  content.config.ts    the game.json schema; a wrong file fails the build
  data/categories.json categories shown in the menu
  data/popular.json    hand-set order of the Popular row
  styles/tokens.css    design tokens: colour (light + dark), type, space, radius, motion
  components/          Player, GameTile, GameRow, GestureArt, Icon, Logo
  pages/               home, games/[slug], category/[slug], search
scripts/               MediaPipe copy, standalone-game copy, art and thumbnails, new-game
docs/                  build brief, phase 1 review and game specs
```

## The shared game engine (`games/_shared/`)

Every game calls `runGame({...})` from `shell.ts` and gets:

- **Camera and tracking** (`tracking.ts`). MediaPipe Pose runs from our own files
  (`/mediapipe/<version>/`), with download progress shown, so it is never fetched from Google.
  The mirroring, smoothing and the single hand icon are ported from the play-tested prototypes.
- **Clear camera errors**: not supported, permission denied, no camera, camera busy, download
  failed. Each one offers "Play with mouse or touch".
- **One audio queue** (`audio.ts`). One sound at a time: effects never overlap the narrator, and
  speech can replace what is queued or wait its turn. Mute from the portal works.
- **Input** (`input.ts`). Mouse, touch, and arrow keys or a TV remote. While the camera is on, the
  mouse takes over only on a press.
- **Screens**: loading, errors, tap-to-start (if the browser blocks sound), captions, the 5-minute
  limit, and the "All done" end screen.
- **Portal link**: the game page passes `?mode=camera|pointer`. Esc in the game stops it, and
  closing the game or leaving the page stops the camera.
- **Test hooks**: `?test=1` skips the model and accepts scripted poses, and `&rate=8` speeds up
  the narrator. The smoke tests use these with Chromium's fake camera.

2D games use Phaser via `phaser.ts`. Airplane Ride uses Three.js directly.

## Replace the placeholder art

All art is placeholder. To replace a thumbnail, save a 4:3 `thumb.webp` (960x720 is ideal) in the
game's folder, then delete `art/thumb.svg` so `npm run thumbs` doesn't overwrite your file.
Alternatively, edit the SVG and run `npm run thumbs`.

In-game art lives in `games/<slug>/art/`. Replace any SVG with your own at the same file name and
proportions, and the game picks it up on the next build. The hand cursor is
`games/_shared/art/hand.svg`. Airplane Ride's plane, clouds and stars are low-poly shapes built in
`games/airplane-ride/main.ts`; they can be swapped for a glTF model later. The scripts in
`scripts/art/` drew the placeholders; don't re-run them after you have replaced files.

The logo is in `src/components/Logo.astro` and `public/favicon.svg`. The gesture pictures are in
`src/components/GestureArt.astro`.

## Add a game

Most new games arrive as one self-contained HTML file:

1. Save it as `games/<slug>/game.html` (lowercase letters, numbers and dashes).
2. Add `games/<slug>/game.json`. Copy one from a similar game and change: `title`, `slug`,
   `description` (under 160 characters), `category` (the shelf: action, driving, missions, arcade,
   puzzle, camera or kids), `no` (the next free number), `line` (one short line for the box), `how`
   (a few sentences), `keys` (the controls table), `art` (the drawn box label:
   `[motif, backdrop, colour]` from `src/lib/art.ts`), `phone` (false if it needs a keyboard and
   mouse), `ages`, `controls`, `howToPlay` and `credits`.
3. Run `npm run build`. If `game.json` is wrong, the build stops and says which field to fix.
   `scripts/static-games.mjs` copies the game to `/play/<slug>/`, points its MediaPipe and three.js
   links at this site's own copies, and stops the build if the game still loads anything from
   another server.
4. `npx playwright test tests/standalone.spec.ts` checks that it loads with no errors.
5. `npm run capture-thumbs <slug>` screenshots it into `games/<slug>/thumb.webp` (960x720) for its box.
   Check the picture; if it shows a menu or an empty screen, add steps for that game in the script's
   `plan` and run it again. Without a thumbnail the box shows its drawn `art` label instead.

Games built on the shared code (`games/<slug>/index.html` + `main.ts`, the shell or the kit) are
scaffolded with `npm run new-game <slug>`. Home, shelves, game pages, credits and the sitemap are
all generated from the `game.json` files.

## Deploy (Vercel; the owner does this)

The repo is ready for Vercel. `vercel.json` sets the build command, the output folder, camera
permission headers and long caching for hashed files.

1. Push the repo to GitHub, then import it in Vercel. The framework is detected as Astro.
2. Each push to a branch gets a preview URL. Merging to `main` deploys to production.
3. Add the domain `games.pebblish.me` under Project → Settings → Domains, and create the CNAME
   record that Vercel shows at your DNS provider. The camera works only over HTTPS, which Vercel
   provides.

## Roll back

In Vercel, open Deployments, pick the last good deployment, and choose **Promote to Production**
(or run `vercel rollback`). This takes effect at once and needs no rebuild.
