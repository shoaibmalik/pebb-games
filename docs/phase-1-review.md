# Phase 1: review of the six prototypes

Dec 27, 2026. Source files are in `source-games/`.

## How the prototypes are built

Each game is a single HTML file. It holds a `GAME` object (30 to 60 lines) and a copy of a shared kit. The kit covers the
camera, MediaPipe Pose tracking, the narrator audio queue, sound effects, drawing helpers, and
the start and end screens. The narrator clips are embedded as base64 MP3. They make up about 95%
of each file's size.

The loose `Generated Audio … .wav` files (24 kHz mono, 44–67 s each) are the uncut narrator
recordings the clips were cut from. They are kept as masters and are not deployed.

The shared kit at a glance:

- Camera: 640×480 front camera. MediaPipe `pose_landmarker_lite` in VIDEO mode, one pose,
  GPU with a CPU fallback.
- Mapping: mirrored. X is stretched 1.35× and Y 1.3× so short arms reach the edges.
- Hand icon: follows one hand, the point between the wrist and the index finger. It switches to
  the other hand only when that hand is 15% of screen height higher for 400 ms. One-off jumps are
  ignored, and short dropouts keep the icon still.
- Audio: Web Audio. `play([...clips])` stops what is playing and queues the new clips.
  `busy()` blocks game events until the narrator finishes.
- Session: hard stop after 300 s, then "All done! Time to rest your eyes."
- Fallback: mouse, touch, or a TV remote (arrow keys move a pointer).

## Problems and approved fixes

All of these fixes are approved. The owner chose "fix all problems in the rebuild".

| # | Problem | Fix in the rebuild |
| --- | --- | --- |
| 1 | The kit is copied six times. Animal Wake-Up has an older copy: a 600 s limit and louder sound effects. | One shared engine in `games/_shared`. Every game uses the same limit and sound levels. |
| 2 | Apple Picking shows whichever wrist is higher in each frame, so the hand icon can jump between hands. | Apple Picking uses the shared one-hand tracker. Once an apple is held, the icon stays on the hand holding it. |
| 3 | Pop and "wrong fruit" tones play over the narrator. | One audio queue for everything. A sound effect never overlaps speech: it waits, or it is dropped if it is stale. |
| 4 | In Bubble Pop, touching a bubble while the narrator talks does nothing. | **Revised by the owner (Dec 27, 2026):** keep the prototype's rule of one bubble at a time; no bubble can pop while the narrator talks. To show it is "wait" time, the bubbles go soft and slow, and a touch makes a bubble wobble instead of popping. *(The first fix, popping every touched bubble and queueing the numbers, let speech pile up behind the pops.)* |
| 5 | Any mouse movement takes over from the camera for 2.5 s. | While the camera is on, the mouse and touch take control only on a press. A plain mouse move is ignored. |
| 6 | Esc does not stop the camera. All camera errors show one message. | Leaving or closing the game stops every camera track. There are separate messages for: no camera, permission denied, unsupported browser, and model download, with progress shown. |
| 7 | Animal Wake-Up has 12 pages (24 animals), which is long for ages 2–5. | One round is 4 pages (8 animals), picked at random from the 12 pairs. "Play again" picks new animals. |
| 8 | The "Magic Paint" rule in the brief is about a game outside the six. | The rule is kept for later. It does not apply to this release. |

Kept as is: the prototype skips the hen's recorded sound on purpose. The code does not say why.
**Owner to confirm** whether to keep skipping it.

Also fixed in the engine:

- MediaPipe and the pose model are self-hosted and cached, so they download once.
- Fullscreen is handled by the game page, not by each game.
- The camera preview corner is sized consistently across games.

## Game specs (current behaviour, kept in the rebuild)

### Bubble Pop

- **Goal:** pop 10 bubbles and count them out loud. *(Owner change, Dec 27, 2026: was 20 in two
  groups of 10. At 10 the game praises, stops the bubbles, and shows "Time to rest your eyes" with
  Play again.)*
- **Gesture:** move a hand onto a bubble. The hand icon is shown.
- **Rules:** up to 3 bubbles rise at once, one new bubble every 1.4 s. Bubbles come in 6
  colours. Each pop says the number and the colour ("three, blue"). After 10 pops: praise, then
  the end screen.
- **Audio:** `pop_intro`, `n1`–`n10`, `col_*` (6 colours), `praise1`–`praise3`, `done`.
- **Ideas for later (not in this release):** bubbles drift a little slower for 2-year-olds;
  a gentle hint arrow if no bubble is popped for 10 s.

### Animal Wake-Up

- **Goal:** wake two sleeping animals on each page.
- **Gesture:** wave a hand back and forth over an animal. A ring fills as you wave. Tapping also
  works.
- **Rules:** waving adds up the sideways movement over the animal, and the total slowly drains.
  When it is full: "This is the cow" + the animal's sound + "the cow says moo". Tapping an animal
  that is awake replays its sound. The sky turns from night to day as the animals wake. Once both
  are awake, the next page starts after 2 s with "Two more friends!".
- **Audio:** `shush`, `intro`, `is_*`, `say_*` (24 animals), `snd_*` (9 recordings), `more`, `done`.
- **Credits:** freesound.org recordings via ESC-50 (see the Credits page).
- **Ideas for later:** the animal yawns and stretches when it wakes.

### Fruit Basket

- **Goal:** catch 5 of the named fruit, over 4 rounds.
- **Gesture:** step left and right. The basket follows the middle of the shoulders, not a hand.
  No hand icon is shown.
- **Rules:** a fruit falls every 2.4 s, and every other one is the fruit that was asked for.
  Catching it says the number. Catching a different fruit bounces it away and names it ("That's a
  banana"). After 5: "You got the apples!" There are 4 rounds, each with a different fruit picked
  at random from the 6.
- **Audio:** `catch_*`, `that_*`, `got_*` (6 fruits), `n1`–`n10`, `done`.

### Airplane Ride (3D trial)

- **Goal:** collect 10 stars.
- **Gesture:** arms out like wings, then lean or step left and right. Dipping one arm also turns
  the plane. Sparkles show when both arms are spread wide. No hand icon is shown.
- **Rules:** one star falls at a time. The catch area is generous (within about one plane-width).
  Each star says the number. After 10: "Great flying!"
- **Audio:** `plane_intro`, `n1`–`n10`, `plane_done`, `done`.

### Apple Picking

- **Goal:** pick 5 apples and put them in the basket.
- **Gesture:** reach up to the apple, then bring the hand down below two-thirds of the screen
  height. The apple then rolls into the basket. Either hand can pick.
- **Rules:** one apple hangs at a time, at 5 fixed spots in the tree. Grabbing it says "Down into
  the basket!" Dropping it in says the number, then "Pick another one!" After 5: "Five apples!"
- **Audio:** `apple_intro`, `apple_down`, `apple_again`, `n1`–`n10`, `apple_done`, `done`.

### Puddle Jumping

- **Goal:** make 8 splashes.
- **Gesture:** jump. A jump counts when the shoulders rise by 22% of shoulder width and then come
  back down. The resting height recalibrates slowly. An adult can press Space, and in no-camera
  play a tap or click counts as a jump. The frog rises with the child.
- **Rules:** the puddle changes colour after each splash, and the splash names the colour
  ("A red puddle!"). After 8: "What big jumps!"
- **Audio:** `puddle_intro`, `puddle_*` (6 colours), `puddle_done`, `done`.
- **Safety copy kept:** "Clear the floor around your child."

## Plan

1. **Design mock** (this step): the home and game pages in the real Astro project, with
   placeholder art. Wait for approval.
2. Shared engine plus Bubble Pop and Airplane Ride in the portal. Owner compares them with the
   prototypes.
3. The other four games, one at a time, each with a Playwright smoke test.
4. The remaining pages (category, search, About, Privacy, Credits, 404), SEO, and a Lighthouse
   pass.
5. Hand over a production build. The owner pushes it to git and deploys it to Vercel.
