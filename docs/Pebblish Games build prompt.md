# Pebblish Games build prompt

Dec 27, 2026 · @Shoaib

## Recommended stack

Build a static site with Astro, keep each game as its own HTML folder, and host it on Vercel. It needs no server or database at launch.

| Part | Choice | Why |
| --- | --- | --- |
| Site | [Astro 7](https://astro.build/blog) with TypeScript | Fast static pages; the game list is built from files |
| Styling | Plain CSS with design tokens | Easy for you to adjust as a designer |
| Games | Rebuilt in TypeScript: Phaser for 2D, Three.js for 3D, loaded in an iframe | One shared engine, with better animation and effects |
| Camera tracking | MediaPipe, files hosted on your site | No dependence on outside servers |
| Hosting | [Vercel](https://vercel.com/docs) static deployment | Owner deploys it; `vercel.json` in the repo sets headers and caching |
| Address | games.pebblish.me | The camera only works over HTTPS, which this provides |

## Decisions (Dec 27, 2026)

- **Scope of the first release (option A):** ship the full portal and port the six games onto
  one shared engine with every problem from the review fixed (see `docs/phase-1-review.md`).
  Keep the current gameplay. Rebuild the games in Phaser with new art one at a time in later
  releases.
- **Art:** the agent draws original placeholder art (thumbnails, sprites, gesture pictures).
  The owner replaces it later with final art at the same file paths and sizes.
- **Design first:** the agent builds the home and game page mock in code and waits for approval
  before building the games into the portal.
- **Design direction (approved Dec 27, 2026):** the layout follows common game-portal patterns,
  with CrazyGames as the owner's reference. That means: a sidebar that collapses to an icon rail,
  a large featured block, shortcut tiles for kinds of play, tag chips with counts, rows that
  scroll sideways with arrow buttons, the title over the tile on hover, a bar under the player,
  "Play next" beside the player, and a FAQ for grown-ups. The branding, art and text stay our own.
  "Recently played" is kept in the browser's localStorage only; the Privacy page must say so.
- **Git and hosting:** the agent does not push to git and does not deploy. The owner pushes the
  repo and deploys to Vercel at games.pebblish.me.

## Prompt for the agent

Copy the whole block below into your coding agent, with your game files in a folder named `source-games`.

```text
ROLE
You are a senior front-end engineer and product designer. Build "Pebblish Games", a free
browser game portal to be deployed at games.pebblish.me. I am a UI/UX designer; show me the
design before polishing it.

GOAL
A fast, playful portal in the style of popular game sites (dense thumbnail grid, categories,
search, one-click play), with its own brand and layout details. Do not copy any other site's
logo, artwork, text or exact design. Adding a new game must take one folder and no code
changes elsewhere.

STACK
- Astro (latest stable), TypeScript, static output only, no backend or database.
- Plain CSS with design tokens (colour, type, spacing, radius, motion). Minimal client JS.
- Games: TypeScript, each built to static files and shown in a same-origin iframe.
  Phaser (latest stable) for 2D: Bubble Pop, Animal Wake-Up, Fruit Basket, Apple Picking,
  Puddle Jumping. Three.js (latest stable) for 3D: Airplane Ride only, as a trial. If it runs slower or is
  harder for a child than the prototype, rebuild it in 2D with Phaser.
- 3D rules: low-poly, bright models in glTF, CC0 or original only; compressed, under 5 MB
  per game; a fixed or gently moving camera. Camera tracking shares the same machine, so
  hold 60 fps on an ordinary laptop with tracking on, and offer a low-quality setting.
- Hosting: Vercel, static output (`dist/`). The agent prepares `vercel.json` but never deploys;
  the owner deploys.

SOURCE GAMES (in ./source-games)
These are working PROTOTYPES, not production code. Play and read each one, then REBUILD it
from scratch. Keep the game idea, controls and recorded narrator audio. You may improve the
code, art, animation, effects and screens. Extract the base64 audio into files and reuse it.
Each is a single HTML file with inline JS, using MediaPipe Pose for camera control.
MVP: ONLY these six games (category: Kids Move and Learn, ages 2-5):
Bubble Pop, Animal Wake-Up, Fruit Basket, Airplane Ride, Apple Picking, Puddle Jumping.
Do not build or show any other game. The portal must still make it easy to add more later.
Before rebuilding a game, write a one-page spec of how it plays now, and suggest
improvements. Do not change the gesture or the rules without my approval.

WHAT PLAYTESTING TAUGHT US (must stay true in the rebuild)
- Gestures use big, easy arm or body movements. No thumb or finger gestures.
- Never more than one hand icon on screen, and it must not flicker or jump.
- Fruit Basket: the basket follows the child's body, not one hand.
- Magic Paint: praise only when the whole shape is covered.
- Kids games: English only, natural narrator voice, one sound at a time.
- Sounds are soft and short. Never read "Shhh" as letters.

ART AND FEEL
Replace emoji and flat shapes with one consistent set of original 2D artwork (SVG or
sprite sheets) in the 2D games, with idle, action and success animations. 60 fps on an
ordinary laptop.

GAME FORMAT
games/<slug>/
  game.json   title, slug, one-line description, category, tags, ages, controls
              [camera|mouse|touch|keyboard], orientation, status [live|hidden|soon],
              featured, dateAdded, credits
  index.html  plus its js, audio and images
  thumb.webp  4:3, at least 640x480
  preview.webm  optional, 3-5 s, muted, under 500 KB
Validate game.json with a schema; fail the build with a clear message if it is wrong.
Home, category, search, game pages and sitemap are generated from these files.
Build one shared engine in /games/_shared: camera setup, smoothed body and hand tracking,
gesture detection, audio queue, start and end screens, mouse and touch fallback.
Rebuild Bubble Pop first (2D), then Airplane Ride (3D). I will compare each with its
prototype before you do the rest.
Add "npm run new-game <slug>" to scaffold a folder from a template.

PAGES
1. Home: top bar with logo and search; category menu (sidebar on desktop, chips on mobile);
   one featured tile; rows for New, Popular and each category. Popular is a hand-set order
   at launch. Thumbnails lift on hover and play the preview.
2. Game page: large player, Play button, fullscreen, mute, restart, how to play with a
   simple gesture picture, camera tips, more games below.
3. Category pages, search results (client side), About, Privacy, Credits, friendly 404.

PLAYER AND CAMERA
- Load the game only after Play is pressed. Before asking for camera permission, explain
  in one sentence why it is needed and that video stays on the device.
- iframe: allow="camera; fullscreen; autoplay". Start audio from a user gesture.
- Handle: no camera, permission denied, unsupported browser, slow model download (show
  progress). Offer mouse or touch play where the game supports it.
- Self-host the MediaPipe wasm and model files and cache them, so they download once.
- Stop the camera when the player leaves the game.

DESIGN
Bright, rounded, friendly and readable for parents; thumbnails carry the colour. Light and
dark themes. Mobile first, then tablet, laptop and TV-sized screens. Visible focus states,
full keyboard navigation, WCAG 2.1 AA contrast, respect reduced motion.
Deliver a home page and game page mock in code first and wait for my approval.

PRIVACY AND SAFETY (children will use this)
- Camera frames are processed in the browser and never uploaded or stored.
- No accounts, ads, chat, external links inside games, or tracking cookies.
- Analytics, if any: cookieless page and play counts only.
- Write the Privacy page to match exactly what the code does.

CREDITS
Keep every sound attribution already shown in the games and list it on the Credits page.
State that narrator voices are AI-generated. Do not add any asset without a licence that
allows public and commercial use; record the source of each in game.json.

QUALITY
- Home page Lighthouse 90+ on mobile; lazy-load thumbnails; no layout shift.
- SEO: titles, descriptions, Open Graph images, sitemap, VideoGame structured data.
- Playwright smoke test for every live game with a fake camera and scripted poses:
  it loads, starts, can be finished and logs no errors.

DELIVERY, one phase at a time, stopping for my review after each
1. Read the games; report problems and give a short plan.
2. Design mock of home and game page.
3. Shared engine, rebuilt Bubble Pop and Airplane Ride, inside the portal.
4. The other launch games, one at a time, with tests.
5. Hand over a production build that the owner deploys to Vercel (preview, then games.pebblish.me).
Include a README covering local run, adding a game, deploy and rollback on Vercel. Never
deploy, push to git, change DNS or start a paid service; the owner does these. Say plainly
what you could not test.
```

## Before you start and before launch

The first release has only your six children’s games.

- [ ] Put the latest version of each game file in `source-games`
- [ ] Have your Vercel account and the pebblish.me DNS access ready
- [ ] Check that Google’s terms for your generated voice allow public use
- [ ] Play every game with a real camera on a laptop and a phone
- [ ] Try it on a slow connection, since the tracking files are a large first download
