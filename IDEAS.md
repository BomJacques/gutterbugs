# IDEAS (parked: outside the locked scope)

From the 2026-12-13 tech and game-feel audit. Locked scope here means the user's locked decisions: vanilla JS
canvas at 400x225 with pixel art drawn in code, 12 zones, the ROADMAP.md locked decisions, and no Sonic-style
menus or HUD. Nothing below is planned. Each item needs a decision before it is touched.

## Tech / stack
- **Engine switch (Phaser, Godot web export, Kaplay).** Not blocking anything: the game runs a 60 Hz fixed step in
  about 4 ms per frame. It would also reverse the locked "no Phaser" decision, so it stays parked.
- **WebGL / WebGPU renderer.** Would allow real CRT, bloom and palette shaders and cheaper full-screen effects. The 2D
  canvas post pass (bloom, haze) is already good enough at 400x225.
- **TypeScript + a bundler (Vite).** Would catch the global-scope script-order bugs. It breaks the no-build-step
  workflow, so only worth it if the codebase passes roughly 15k lines.
- **Self-host the Press Start 2P font.** The page loads it from Google Fonts for the hint bar; the game's own text is
  drawn in code and works offline.

## Rendering
- **Change internal resolution to 480x270 or 384x216.** 480x270 scales to exactly 1080p at 4x; 384x216 does 1080p at
  5x and 4K at 10x. This changes every layout, so it is a v2 decision.
- **Sub-pixel camera with a smoothing shader.** Needs WebGL. The integer camera plus 1px foreground steps is the
  correct choice for the canvas renderer.
- **CRT / scanline / palette-swap options menu.**

## Levels
- **LDtk or Tiled.** Not a fit: the ground is a per-pixel height array built by the `LB` chunk builder and the
  seeded generator, with an in-game editor (`ui/editor.js`). A tile grid would throw away slopes, seeds and the
  hub. Revisit only if the user wants hand-authored levels in an outside tool.
- **Export and share seeds as a URL.**

## Feel / input
- **Gamepad rumble, analogue-stick walk speed, remappable keys.**
- **Replay and ghost recording** (cheap because the update is a fixed step and the run is seeded).
- **Dynamic difficulty assist** (more coyote and invulnerability after repeated deaths).

## Audio
- **Sample-based SFX and layered adaptive music.** The synth is consistent with the code-drawn look; keep it unless
  the user wants a different sound.
- **Positional audio** (pan and volume by distance for enemies and water).

## Performance
- **OffscreenCanvas + worker for the bloom pass and for atlas baking.**
- **Object pooling for FX particles and attack hitboxes**, only if a real GC profile shows spikes.
