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
b. Vegetation and wind: one shared wind value for grass, clover, dew, feathers and particles.
c. Character and camera: hero animation polish, camera lookahead and zoom, touch feel.
d. Water, clouds, day/night: gutter and hose water, parallax sky, a dawn / noon / dusk arc across the acts.
e. Post-processing and art polish: vignette, palette grading, bloom, dither.
f. Gameplay and audio: balance, per-level music, new sfx.

After each milestone: run it, take 3 screenshots per level, critique them against the art direction, fix, then review.
