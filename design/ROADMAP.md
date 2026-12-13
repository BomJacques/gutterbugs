# GUTTERBUGS roadmap

## Done
- **Zone 1 (Gutter Street) vertical slice:**
  - 3 acts, the rat boss, drain third-person walks, 4 heroes;
  - Flashback-style animation;
  - researched gaits, jump and flight;
  - atmospherics.
- **Dev mode:**
  - every tunable value;
  - level editor;
  - export for code;
  - sprite sheets;
  - map PNG export.
- **Zone 2 (Backyard Lawn) layout greybox:** see `zone2-backyard-lawn.md`.

## Next
1. Zone 2 production: the lawn renderer, new mechanics, new enemies, the hose interior and the Big Blue boss.
2. Zones 3-12, in the order already agreed: Veggie/Compost, Pond, Garage, Kitchen, Bin Alley, Stormwater, Roof Gutter, Playground, Canopy Branches, Power Pole.

## Big idea (added 2026-12-10): Open world hub and size layers

**The user's brief, condensed:**
- **A. Procedural open world, still in 2D.** The bug can climb walls up into grass areas, and the view follows the bug.
  - Each level is a large vertical and horizontal slice.
  - Moving along a "Z" axis (sideways and up) brings in different, generated parts of the level.
  - It should feel like zooming in. It keeps the 2D side-on platformer view and style.
- **B. Nested size layers that run in parallel:**
  - **Insect layer:** the current game.
  - **Mite layer:** split off a mite riding on an insect and control it. The world turns into the mite-scale version of the same place.
  - **Bacteria layer:** split off a bacterium from the mite's back. The world changes again.
  - Each layer completes different parts of the level. For example, mite play could weaken the bird's attacks, and bacteria might "infect" something (still open).
  - Switching between species must be smooth, simple and part of normal play, not a menu task.

**Design direction (matches the decisions below):**
- **One world, three zoom levels.**
  - Each level is one seeded world, rendered at 1 px = 1 mm (insect), 0.1 mm (mite) or 0.01 mm (bacteria).
  - The same seed drives all three, so a crack in the concrete at insect scale is a canyon at mite scale, and a pore inside it is a cave at bacteria scale.
  - This keeps the three layers consistent and makes them cheap to generate.
- **Procedural but authored.**
  - Keep the current hand-made chunk library and let a generator pick and stitch chunks by seed, difficulty and rules (reach limits per hero, pacing).
  - Levels stay readable 2D platforming instead of noise terrain.
  - The level editor and the bot already provide the testing tools.
- **"Z" movement as depth lanes.**
  - Climbing a wall or walking into a gap moves you to the next depth lane: kerb, then lawn edge, then deep grass.
  - Each lane is its own generated strip, with a fast parallax slide and zoom between them.
  - The camera stays side-on throughout.
- **Swap in one button.**
  - Hold a "shrink" button near a host to zoom smoothly onto the mite, then the bacterium.
  - Release, or reach an exit, to zoom back out.
  - The bigger bodies keep living in the world: a mite rides your bug and a bacterium rides the mite.
- **Cross-layer goals (examples):**
  - Mites sabotage Myna feather mites, so swoops get slower and rarer for that act.
  - Mites open seed husks and locks the insect can't.
  - Bacteria rot a barrier (sticks, wrapper glue).
  - Bacteria "infect" a hypnotised enemy to free it without a fight.
  - Bacteria make a ladybeetle power-up last longer.

**Decisions locked by the user (2026-12-10):**
1. **Structure:** the procedural open world is a **hub between acts**. The hand-built acts stay. Each zone has a free-roam yard where you explore, find drains, mites and secrets, and choose the next act.
2. **Z axis:** **depth lanes**.
   - Each hub has stacked 2D lanes (road edge, kerb, lawn edge, deep grass).
   - Climbing a wall or entering a gap slides the view into the next lane.
   - Every hero can **crawl up the gutter wall and other vertical objects** (wall-climb for all four).
   - **Animate grass and anything else that can move** (sway, bend under the bug, wind gusts).
3. **Layers:**
   - **Access:** mites ride marked hosts (a glowing hint); hold one button to zoom onto the mite, then onto the bacterium.
   - **Different environments:** detaching takes you into a different type of side-scroll environment, not just a scaled-up version.
   - **Mites** can also cause infections, for example on the Myna.
   - **Bacteria scale** plays like moving through soup, fighting other bacteria (for example, ones that benefit the birds). Bacteria infect hypnotised enemies to free them and rot barriers.
   - Environment research is being done by a subagent; its results will be added to `design/micro-scales.md`.
4. **Time:** time scales with size. The smaller you are, the slower the bigger world runs (it keeps going, in slow motion). Lives and aphids are shared.
5. **Seeds:** each new game rolls a seed, so every playthrough's yard is different, but a world stays fixed within a save. You can type in a seed to share a world.
6. **Art:** same pixel style and outlines at every scale, with new palettes: warm macro-photo tones for mites, translucent microscope-stain colours for bacteria.
7. **Hub size:** medium, 3 lanes, each about 8 screens wide and 3 tall (5-10 minutes to explore).

**Feasibility notes:**
- The engine already generates acts from a seed plus a chunk sequence.
- A "zoom" scale mode would need its own chunk sets and renderers per scale.
- The drain scene already proves smooth hand-off between two scenes that share state.
- Main costs:
  - art for two new scales;
  - a camera and transition system for zooming;
  - a generator with reach and pacing rules.
- **Suggested proof of concept:** after Zone 2, one Zone 1 act gets a single mite layer at a few hosts, plus a seeded generator for one depth lane.
