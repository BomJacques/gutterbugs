# Zone 2: Backyard Lawn (layout map v0.1)

**Status:** this is a playable greybox. It's in `game/js/world/zone2.js` and you open it in dev mode with **Z2 Act 1 / 2 / 3**.
- It uses Zone 1 art, and the code marks every stand-in object with "PH:".
- The bot completes all 3 acts with all 4 heroes.
- You can edit any part of it live in the dev-mode **Level editor**. Map PNGs come from the "Map + markers" button.

## The idea

You come out of the gutter outlet into the front lawn, then work your way through the side yard to the back lawn and the Hills Hoist rotary clothesline. Baron Squawk's mynas feed here. Mynas really do forage on lawns, so this zone is their hunting ground.
- **Zone 1 is hard and flat:** concrete, litter, drains.
- **Zone 2 is soft, wet and vertical:** grass, clover, sprinklers, mud.

## Real scale (1 px = 1 mm)

| Thing | Real size | In game |
|---|---|---|
| Mown grass blade | 40-80 mm | foreground and background parallax only |
| Long grass along the fence | 120-200 mm | wall-climb layer (see roadmap) |
| Clover leaf on stem | 25 mm leaf, 40-120 mm stem | one-way pads at 40 / 80 / 120 |
| Worm cast mound | 30-50 mm high | rolling hills |
| Paving stepping stone | 400 x 400 x 40, set in lawn | 160-wide pad, 14 proud (shortened) |
| Garden hose | 18 mm OD | walkable rail 18 up |
| Pop-up sprinkler | 60 mm head, jet to 2 m | launcher that carries you up the jet |
| Dew drop | 2-6 mm (oversized for play) | bouncy pad |
| Garden gnome | 300 mm | climb: boot 40, belly 80, shoulders 124, hat brim 164 |
| Dog bowl | 200 dia x 70 | climb in via kibble steps |
| Snail shell | 30 mm | armoured slow enemy |
| Blue-tongue lizard | 450 mm | boss, fills the arena |

Maximum reach is about 77 px for Skitter, 66 for Scythe, 56 for Boomer and 51 for Whiff.
- Every step on the required route is 48 px or less.
- Higher shelves are optional routes for the strong jumpers, or reached with sprinklers.

## New mechanics (greybox stand-in in brackets)

1. **Clover canopy:** one-way leaf pads that bend under weight and spring back [leaf platform].
2. **Sprinkler jets:** they pop up on a timer. Standing on a head while it fires carries you up the column of water to the high route [spring].
3. **Sodden mud:** the gaps between pavers. Mud slows you and sinks you slowly; it doesn't kill instantly [pit].
4. **Dew drops:** squash-and-rebound pads over waterlogged dips, so you can chain bounces [plain pad].
5. **Hose rail and hose run:** walk the hose. Its nozzle is this zone's drain: a third-person walk through the hose interior, with ribbed green light and water surges you time your steps against [kerb drain, PVC style].
6. **Snail slime:** a fast, low-friction strip. It's great for speed but hard to stop on [chip-packet strip].
7. **Myna lawn:** one swoop pass per section, with clover cover halfway (eased, as you asked for Zone 1).

## Enemies (hypnotised by Baron Squawk)

| New enemy | Behaviour | Stand-in |
|---|---|---|
| Earwig | Pincers (forceps) are at its rear and it turns slowly, so meet it head-on or from above and stay clear of the back end | termite |
| Crane fly | Slow bob with dangling legs; easy pop, but drifts into your jump arcs | fly |
| Snail | Shell blocks frontal hits; stomp it or attack the head when it peeks out | roach |
| Slug | Sits on pavers; leaves a slick when it's hit | tick |
| Curl grub | Bursts from the lawn under you (dust telegraph), then burrows again | (new) |
| Wasp | Drinks at the dog bowl; reused from Zone 1 | wasp |

## Act maps

Lengths are in px (mm). Chunks run left to right. Bracketed text is what the player learns.

### Act 1: Front Lawn (about 6.4 m, difficulty 1)
`start - wormCasts - cloverCanopy - HOSE/DRAIN - checkpoint - sprinklerRow - wormCasts - dewDrops - checkpoint - cloverCanopy - hoseRun - end`
- **Worm casts:** rolling ground with ants and an earwig [momentum over hills].
- **Clover canopy:** a 40/80/120 climb to a ladybeetle [vertical play].
- **First drain:** a nozzle shortcut, which is optional.
- **Sprinkler row:** three jets lift you to a high clover route above wet ground [launchers and split route].
- **Dew-drop dip:** a waterlogged dip with pads [precise hops; falling in only slows you].
- **Hose run:** walk the hose to the end-of-act nozzle.

### Act 2: Side Yard Pavers (about 7.9 m, difficulty 2)
`start - sprinklerRow - stepStones x3 - mynaLawn - checkpoint - snailTrail - dewDrops - hoseRun - checkpoint - cloverCanopy - stepStones - gnomeClimb - end`
- Mud gaps between pavers, with a slug guarding one paver.
- First Myna swoop with a clover hide.
- Snail on a slime strip: a speed section with an armoured enemy.
- **Gnome climb:** boot, then belly, then shoulders, then hat brim, then a ladybeetle.

### Act 3: Back Lawn and Hills Hoist (about 6.4 m, difficulty 3, then boss)
`start - dogBowl - stepStones x3 - mynaLawn - checkpoint - gnomeClimb - sprinklerRow - wormCasts - checkpoint - BOSS ARENA`
- **Dog bowl:** climb the kibble pile, cross the rim and dodge the wasps.
- A harder paver crossing, the Myna, then a gnome and sprinklers back to back.

### Boss: "Big Blue" (hypnotised blue-tongue lizard)
The arena is about 1 m of lawn under the rotary clothesline. A pegged sheet throws a moving shadow across it.

**Phase 1:**
- **Tongue flick:** the blue tongue telegraphs, then lashes out along the ground. Jump it, then hit the tongue while it's out; the tongue is the weak point.
- **Body slam:** it lunges forward. Its shadow grows first, so get under the clothes-peg basket.

**Phase 2** (it sheds its hypnosis collar piece by piece):
- **Tail sweep:** the tail sweeps across the low ground. Jump onto the hoist pole and the clothes pegs.
- **Myna dive:** Baron Squawk himself makes two passes.

When Big Blue is freed, it carries you to Zone 3 (Veggie Patch and Compost).

## Art and audio notes
- **Parallax:**
  - sky;
  - roofline with the Hills Hoist silhouette;
  - colourbond fence;
  - mid shrubs;
  - near lawn;
  - ground (soil with root hairs, worm burrows in cutaway);
  - foreground grass blades swaying with the wind gusts already in atmospherics.
- **Atmospherics:** dandelion seeds (already done), sprinkler mist arcs, midges at dusk in Act 3.
- **Palette:** saturated greens with ochre soil, wet darks under the sprinklers, warm late-afternoon light by Act 3.
- **Music:** swung, bouncy lawn-day groove. The hose interior is a muffled underwater mix of the same track.

## Build checklist (when we pick this up)
- [ ] Lawn world renderer: no kerb, a soil cutaway, grass layers
- [ ] Clover pad (bend), sprinkler jet (timed column), mud (sink), dew drop (bounce), slime (low friction)
- [ ] Enemies: earwig, crane fly, snail, slug, curl grub
- [ ] Hose-interior third-person scene (reskin of the drain walk)
- [ ] Big Blue boss
- [ ] Swap the PH objects for final art, then re-run the bot and the dev-mode map export
