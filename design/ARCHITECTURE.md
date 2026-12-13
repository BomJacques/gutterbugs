# Architecture

Plain JavaScript, no build step. Every file is a classic script sharing the global scope, loaded in dependency order by `game/index.html`. Changing the order or adding a file means editing that list. Bump the `?v=N` on every script tag when a file changes (browser cache).

| Folder | Holds |
|---|---|
| `js/core/` | canvas fit, `Input`, `CFG`, RNG, pixel primitives, `bake()` shading |
| `js/audio/` | music and sound effects |
| `js/render/` | sprite baking, atmosphere (gnats, haze), `lighting.js` (per-zone light spec and the one lighting pass), lawn renderer and lawn objects |
| `js/player/` | hero animation clips, player physics and abilities |
| `js/world/` | level builder, act definitions, zone 2 chunks, procedural generator, level edits |
| `js/enemies/` | enemies and AI hooks, Ratticus, Big Blue |
| `js/scenes/` | level scene, drains, hub, mite, zoom transition, bacteria |
| `js/ui/` | touch controls, dev panel, level editor |
| `js/main.js` | title, story and hero select scenes, boot, main loop |

## Milestones

0. Restructure into folders (done, no behaviour change).
a. Terrain, sky and lighting (done): `LIGHT` spec per zone (key direction, ambient grade, sun shafts, dithered edge and floor falloff, shadow colour). Every scene calls `Light.post()` after its world and before its HUD.
b. Vegetation and wind (done): `ATM.windAt(wx, t)` is the one wind (swell plus gust waves that roll across the world). It drives grass, flowers, clover stems, sprinkler jets, gutter weeds and tufts, and light `FX` particles. Grass blades are cached, shaded, tapered sprites (`BLADE_CACHE`, capped at 2600 entries) in five styles (hair, lawn blade, broad, seed stalk, dry straw), grown in tufts (`clump()`) over three depth rows. A lawn frame went from about 24ms to about 9ms.
c. Character and camera (camera done): vertical deadzone so short hops don't bob the view, drop-ahead while falling fast, hard catch-up near the frame edge, small dip on a hard landing. Heroes already had transition poses and landing dust. Left for later: per-hero polish, a zoom that doesn't break the pixel grid.
d. Water, clouds, day/night (done except hose water): `render/sky.js` runs a six-phase day (dawn, morning, noon, afternoon, golden hour, dusk) across the acts, and the hub's day advances as acts are cleared. Each phase sets the sky gradient, sun, three cloud layers, stars at dusk, and the light grade. Puddles reflect the sky and have rings, glints and a lit rim. Perf: blade sprites live in shared atlas pages, the three back lawn rows are cached strips, and `grassPush` is continuous.
e. Post-processing and art polish (done): `render/post.js` has a cheap bloom (quarter-res, thresholded, additive), stepped atmospheric haze over the far backgrounds in the sky's horizon colour, and a red hurt pulse. `Post.q` is 2/1/0, drops by itself after about 2 seconds of slow frames, and Q cycles it by hand.
f. Gameplay and audio (done): two new songs (`bacteria`, slow and watery; `neutro`, fast and galloping, for the Neutrophil). Bacteria colony moves: with the slime shield up the colony wraps into a spinning ring around the leader; with 3+ cells, Pilus with no strand in reach is a COLONY DASH (brief invulnerability, 100 frame cooldown, double damage against the dazed Neutrophil). Zone-clear text updated.

After each milestone: run it, take 3 screenshots per level, critique them against the art direction, fix, then review.

## Bosses (post-milestone)
- Damage: every attack counts. `bossCheckAttack` in `enemies/boss.js`: hits on the body are chip damage (0.12), the weak spot takes 0.5 while the boss is open (`isOpen()`: dazed, or tongue out), stomps are still a full 1. Against an invulnerable spam bot, fights take roughly 22-63s normal, 25-35s with high strikes.
- Boss moves: while a boss fight is live, UP + ATTACK is a high strike per hero (Skitter lobs a web, Boomer a tall spray jet, Scythe a leaping uppercut, Whiff a lobbed stink cloud). A BOSS BATTLE banner says so when the arena locks.
- Art: `enemies/bossart.js` bakes Ratticus and Big Blue parts (heads with open and closed mouths, bodies, paws, helmet, collar) once with `bake()`; the weak spot glows gold while it is hittable.
- Grass sprites are built from pixel buffers (`bladeSprite`), packed into atlas pages, and the lawn pre-builds them during the title card (`warmGrass`).

## Game feel pass (2026-12-13)
- `FEEL` in `player/player.js`: coyote 5 frames, jump buffer 6 frames (a press is also kept through hit-stop). `PH.ACC` 0.045 to 0.08 (top speed in about 43 frames, was 77).
- Hit-stop: 7 frames when hurt, 8 on death, 5 on non-chip boss hits (3 on enemy hits, unchanged). Shake is a decaying sine offset, not random per frame.
- Hero squash and stretch about the feet (`this.sq`, 6 frames): stretch on jump, squash on landing scaled by fall speed.
- Loop: still a fixed 60 Hz step. When the screen refreshes faster than about 75 Hz (`rafEma < 13.5`), `drawBlended` draws the hero, enemies and camera part-way between their last two simulated positions.
