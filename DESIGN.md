# GUTTERBUGS — Design Bible (v0.1)

Lead designer notes. Benchmark: Sonic 1/2 momentum and pacing, Mario level-teaching, Wonder Boy
charm and boss spectacle, Flashback animation weight. Original IP: no borrowed characters or art.

## Story
High on the power pole at the end of Gum Street lives **Baron Squawk**, an Indian Myna who has stolen
a broken TV antenna and wired it into a *Mind-Perch*. Its signal hypnotises insects (purple glowing
eyes). His plan is to turn the suburb's bugs into an army, then mutate rats, possums and toads into
generals, and drive the humans out of the street so the birds rule it.

Four bugs are immune because the signal can't reach them down in the gutter: **Skitter**, **Boomer**,
**Scythe** and **Whiff**. Every enemy you defeat is *freed*: the glow pops and the bug scurries
home (our version of Sonic's freed animals). Each zone ends with one of the Baron's mutants. The
final zone climbs the power pole to his nest.

## Heroes (choose 1 of 4)
| Hero | Bug | Attack | Traversal | Stats (Spd/Jmp/Pow) |
|---|---|---|---|---|
| SKITTER | Peacock jumping spider | Web shot (ranged, stuns) | Wall-cling and climb on litter faces | 3 / 4 / 2 |
| BOOMER | Bombardier beetle | Boiling spray cone (short, hits many) | Blast-jump: a mid-air spray gives a second jump and hurts what's below | 3 / 3 / 4 |
| SCYTHE | Praying mantis | Scythe slash; running slash = lunge dash | Highest jump | 4 / 5 / 3 |
| WHIFF | Stink bug | Stink cloud (lingering area damage) | Armoured roll (Down while running), glide (hold Jump) | 2 / 3 / 3 + roll speed |

## Core rules
- **Aphids** = Sonic rings. Getting hit scatters them (up to 32 recoverable). Getting hit with 0 aphids
  costs a life. Every 100 aphids gives +1 life.
- **Ladybeetles** (mainly inside drains) raise attack power, from level 0 up to 3. Each level is roughly
  +50% damage and a bigger, brighter attack. Getting hit drops one level.
- **Firefly lanterns** are checkpoints. Each act ends at a **lolly-stick signpost** with the Baron's
  face; spin it to reveal yours, followed by a score tally (time and aphid bonus).
- **Drains** are optional. Press Up at a drain mouth to enter a pseudo-3D pipe run (camera behind the
  bug, about 35 seconds) full of enemies, aphids and ladybeetles. You come out further along the level.
- 3 acts per zone. Act 3 is short and ends in the boss arena.

## Scale (1 cm ≈ 12 px)
Heroes are about 15–24 px (stylised to a similar size for fairness). Termite 10, tick 8, blowfly 13,
bull ant 22, cockroach 48, soda can 144×80, lolly stick 132×4, kerb about 145 tall. The rat boss
is about 300 px long, and only its front half fits on screen. The Myna is about 290 px and fills the
screen. A cat is so big that you fight on its paw and back.

## Enemies (hypnotised, freed on defeat)
Bull ant (patrols), termite soldier (snaps), blowfly (sine-flight, dive-bombs), cockroach (big charger),
tick (latches on and drains aphids until you shake it off), wasp (aerial, stinger dive), mosquito
swarm, earwig (pincer block), snail (slow tank, leaves a slime slick), maggots (Bin Alley swarm).
Hazards include the Myna swoop (a shadow, then a giant beak), gumnuts (rolling), glass shards, and the
giant human slipper (Kitchen).

## Zones (12)
| # | Zone | Signature mechanic | Drain entry | Boss (mutant) |
|---|---|---|---|---|
| 1 | Gutter Street | Litter platforming, storm-grate pits, puddles | Property drain outlets in the kerb | **Ratticus**, a sewer rat with a mind-helmet, sludge spit and paw slam |
| 2 | Backyard Lawn | Giant grass-blade forests, sprinklers, mower chase (auto-scroll act) | Garden hose nozzle | **Mole-Cricket Colossus**, which burrows and erupts |
| 3 | Canopy Branches | Branch runs between trees, gaps as falls, wind sway, sap traps | Tree hollow | **Brushtail Brute**, a possum with spinning claws |
| 4 | Veggie Patch & Compost | Tomato stakes, cabbage-leaf bounces, slime slicks | Worm tunnel | **General Pincer**, a mega earwig |
| 5 | Pond & Birdbath | Lily pads, surface tension running, mozzies | Pond-pump pipe | **Toadzilla**, a cane toad with a grapple tongue and poison mist |
| 6 | Garage & Shed | Oil slicks (ice physics), paint tins, mousetraps, cobwebs | Downpipe / conduit | **Mecha-Mouse**, in a mousetrap mech |
| 7 | Kitchen at Night | Crumb trails, fridge-light stealth, slipper stomps | Sink plughole | **The Roach King**, which flies, has a crown and summons minions |
| 8 | Bin Alley | Wheelie-bin vertical climbs, maggot swarms | Bottle neck | **Alley Cat**, fought on its paws and back |
| 9 | Stormwater Canal | Auto-scroll rapids, chip-packet rafts | Culvert | **Toe-Biter**, a giant water bug |
| 10 | Roof Gutter | Clogged leaves, tennis balls, wind gusts | Downpipe (in reverse) | **Huntsman Queen** |
| 11 | Playground & Sandpit | Slide speed-runs, ant-lion pits, melted ice-cream | Tube slide | **Ant-lion Titan** |
| 12 | Power Pole | Vertical climb, sparking lines, transformer | Transformer vent | **Baron Squawk**, in 3 phases: swoop, Mind-Perch mech, final dive |

## Parallax (every zone)
6+ layers: sky → far skyline/trees → mid (fences/houses at giant scale) → near back wall (kerb, grass
blades, tree bark…) → play plane → foreground (out-of-focus litter and leaves, faster than the camera).

## Vertical slice (build 1)
Title, story intro, hero select, Zone 1 Acts 1–3, drains, the Ratticus boss, HUD, lives, continues,
chiptune music and SFX. Controls: arrows/WASD to move, Z/Space to jump, X/J to attack, Up to enter a
drain, Down to crouch or roll, Enter to pause. Gamepads are supported.
