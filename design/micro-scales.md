# Size layers: Mite and Bacteria scales (design v0.1)

This is based on subagent research done on 2026-12-10; sources are at the end. The locked decisions are in ROADMAP.md:
- hub between acts, with depth lanes;
- one-button zoom at marked hosts;
- time slows for the bigger world the smaller you are;
- same pixel style with new palettes.

## The three layers at a glance

| | Insect (now) | Mite | Bacteria |
|---|---|---|---|
| Scale | 1 px = 1 mm | 1 px ≈ 2-5 µm | 1 px ≈ 0.05-0.1 µm |
| Feel | Sonic-ish momentum and jumps | **Grippy clinging, no real jump**, burst sprints | **No momentum at all**, swimming through soup |
| Bigger world speed | 1× | 0.2-0.3× (a host step takes seconds, the bird's preen stroke about 10 s) | 0.05× (the bird looks frozen; only a neutrophil or a mite moves) |
| Palette | Gutter/lawn | Warm macro-photo: amber chitin, cream hairs, myna slate-blue/purple-green feather sheen | Microscope stain: magenta/violet cells on pale fluid, or phase-contrast grey-green with halos |
| Job | Main game | Weaken the Myna (sneezes, anaemia, broken feathers) | Infect: rot feathers, lower the bird's defences, free hypnotised bugs |

The key fact for the story: the myna really carries mites.
- **Starling mites** (*Ornithonyssus bursa*) come from myna nests in Australian roof spaces. Health departments and councils warn about them.
- **Feather mites** described from the common myna itself live on its flight feathers.
- **A nasal mite** (*Boydaia indica*) is recorded from its airways.
- **Feather-degrading bacteria** (*Bacillus licheniformis*) turn up most in ground-foraging birds like mynas.

So the micro levels attack Baron Squawk with real biology.

## Mite scale

**What the world looks like:**
- An insect's armour plates, with gaps between them that serve as hiding and healing slots.
- Bristles as tall as trees.
- Bendy joint skin.
- A feather as a structure of girders (barbs) and comb-fences (barbules) held together by **hooklet "zippers"** that re-close.
- The inside of the quill as a tube cave.
- Pollen boulders, dew drops several screens wide, and the bird's roof-space nest of plastic and twigs.

**Player movement:**
- Hold a button to cling to any wall or ceiling; this drains stamina on oily or smooth surfaces.
- Short, very fast sprints. A real 0.7 mm mite runs about 192 body lengths a second.
- Grab a passing creature to ride it.
- Press down to go flat and squeeze into gaps.
- 4-frame scuttle animation (alternating leg groups).

**Ground types:**
- armour plates;
- bristle forests (sway with the host);
- bouncy joint skin;
- barb ramps;
- barbule combs (squeeze through or hang under);
- hooklet zippers (open them, and they re-close on a timer);
- the oily feather shaft (slippery);
- the quill cave;
- pushable pollen;
- nest debris.

**Enemies and hazards:**

| Real thing | In the game |
|---|---|
| Predatory mite | Patrols, then dashes in a straight line. Lure it into water. |
| Pseudoscorpion | Hides in cracks and grabs with long pincers after a warning. |
| Springtail | Harmless giant. Its leap knocks you off, or you can ride the leap if you're clinging. |
| Dew drop or water film | A wall you can't pass; touching it traps you until you mash free. |
| Preening | The bill sweeps across the whole screen. Hide in a slot or get scraped off. |
| Preen oil | A rising slick that slows you. It attracts friendly feather mites. |
| Dust bath | Grains stick to you and weigh you down. Shake them off. |
| Moult | A whole feather tips and falls away. Run. |

**Missions:**
1. **Nose job.** Ride in on the bill during preening and irritate the nostril. In the next fight, the Myna sneezes and its attacks get interrupted.
2. **Night shift.** In the roof nest, rally starling mites to bite overnight. The Myna attacks more slowly next act.
3. **Quill breach.** Get into a growing flight feather and weaken it. The Myna's dives miss.
4. **Hitchhiker.** On a beetle host, defend its young from predatory mites, then leave on the beetle.
5. **Seed the plumage.** Carry feather-rotting bacteria to the flight feathers. This is the doorway to the bacteria scale.

Most feather mites are harmless cleaners, so they work best as **allies** you recruit.

## Bacteria scale

**Physics, which is the whole gimmick:**
- Water is like thick syrup at this size, so you stop the instant you stop pushing.
- Flapping back and forth gets you nowhere; only a spinning corkscrew motion moves you. This makes a great tutorial.
- Tiny random jitter that you keep correcting.

**Player movement:**
- **Run and tumble.** Hold to swim straight. Release to tumble to a new heading; your stick choice biases where you end up.
- **Smell trail.** Swims toward food or targets last longer.
- **Grapple.** On surfaces, shoot a hair-like pilus as a short grapple and reel in with jerky pulls.
- **Divide.** Split in two. This is a power-up that's plausible because real bacteria divide in tens of minutes, which is an instant in bird time.
- **Strength in numbers.** Build a colony until it reaches a threshold, which unlocks group moves: a swarm wave, a toxin volley, or a slime shield.

**Ground types:**
- feather keratin walls (dissolvable dig terrain);
- mucus gel;
- preen-oil drops (repel you);
- sticky slime mats (safe base);
- waving DNA strands (grapple points);
- bumpy skin cells (handholds);
- slow currents (conveyors);
- drifting debris.

**Enemies and hazards:**

| Real thing | In the game |
|---|---|
| Bird-friendly *Enterococcus* making anti-bacteria toxins (found in hoopoe preen glands) | Turrets that pulse expanding toxin rings. Your slime shield blocks them. |
| Rival bacteria | Race you to food. |
| Bacteriophage (virus) | Drifting mines. Contact starts a countdown; you shake it off by dividing, which costs half your health. |
| *Bdellovibrio* (bacteria hunter) | Fast; circles, then lunges. Stay in groups or inside slime. |
| Neutrophil (immune cell) | **Boss.** Follows your chemical trail and shoots sticky DNA nets. |
| Macrophage | Slow giant that swallows anything standing still. |
| Antimicrobial chemicals | Fizzing clouds that damage an area. |

**Missions:**
1. **Feather rot.** Colonise a feather, build up numbers, and dissolve the hooklet zippers. The Myna loses flight stability.
2. **Gland gate.** Sneak into the preen-oil supply to lower the bird's feather defences.
3. **Mite courier.** Guard your mite's back from hunter bacteria on the way to the target feather.
4. **Neutrophil escape.** Survive inside a nasal scratch and dig in. This gives a lasting debuff on the Myna.

## Switching between scales (one button, smooth)

1. **Dive in:**
   - The camera centres on the rider and a circular iris closes onto its silhouette.
   - The old layer drops to 4 colours and pixelates.
   - The new scale's tiles grow in from tiny.
   - World speed and audio pitch ease down over 1 second, so birdsong becomes a deep rumble.
2. **Detail hand-off.** A texture on the last frame of the big scale (a bristle dot, a barbule line) becomes the first ground tile of the small scale, so you never lose your bearings.
3. **Into the fluid** (bacteria only). A wobble and refraction ripple, then the palette shifts to the microscope look.
4. **Return.** The reverse iris and a focus pull, then a "time catch-up" smear as the big world snaps back to full speed. The debuff you earned pops onto the Myna's health bar.
5. **Marker.** A tiny glowing pip on the host at the big scale shows where the small player, or the infection, is.
6. **Clocks.** While you're small, a "host time" clock at the screen edge shows how little real time is passing.

## Proof of concept (suggested first build)

- One Zone 1 hub with 3 depth lanes.
- One marked host (a beetle carrying a mite) leading to a one-screen-wide mite level on the beetle's back, with a single "weaken the Myna" mission.
- The dive-in and return transitions plus time scaling.
- Bacteria scale comes after that.

## Caveats from the research
- No study of the myna's nose itself was found. *Boydaia* is the documented airway mite for this host.
- The idea that starlings lack preen-gland bacteria comes from one study on a related starling.
- Pollen sizes, dust behaviour and the time multipliers are design estimates, not measured values.

## Sources
- **Myna mites:**
  - feather mites: zenodo.org/records/5393412 ; acarina.utmn.ru (2006/14-1)
  - nasal mite *Boydaia indica*: treatment.plazi.org/GgServer/html/C27187EDFFCDBC57FF7F29B0FF36FAB5
- **Starling mite and myna nests:**
  - sahealth.sa.gov.au (Bird mites prevention and treatment)
  - bathurst.nsw.gov.au (myna fact sheet)
  - biodiversity.org.au/afd/taxa/Ornithonyssus_bursa
- **Feather mites as cleaners:** ncbi.nlm.nih.gov/pmc/articles/PMC6905397 ; ualberta.ca (2019 feather mites beneficial)
- **Nasal and quill mites:** pmc.ncbi.nlm.nih.gov/articles/PMC7060284
- **Red mite:** ask.ifas.ufl.edu/IN1070
- **Beetle mites (*Poecilochirus*):** ncbi.nlm.nih.gov/pmc/articles/PMC5743630 ; nature.com/articles/s41598-017-14201-6
- **Varroa:** ncbi.nlm.nih.gov/pmc/articles/PMC6358713
- **Fast mite:** Journal of Experimental Biology 219(5):676
- **Pseudoscorpions:** mdc.mo.gov (Tiny Hitchers)
- **Springtails:** en.wikipedia.org/wiki/Furcula_(springtail)
- **Feather structure:** eurekalert.org/multimedia/742647 ; phys.org (2018 bird feathers resist)
- **Low Reynolds number:** arxiv.org/pdf/1011.3051
- **E. coli swimming:** Berg 1988
- **Motility types:** nature.com/articles/s41579-021-00626-4
- **Quorum sensing and biofilms:** nature.com/articles/s41579-019-0186-5
- **Phage:** pmc.ncbi.nlm.nih.gov/articles/PMC4275845
- **Bdellovibrio:** pmc.ncbi.nlm.nih.gov/articles/PMC3133215
- **Neutrophils:** pmc.ncbi.nlm.nih.gov/articles/PMC4529131
- **Feather-degrading bacilli:** The Auk 133(4), AUK-16-39.1 ; Journal of Field Ornithology 76(3):264
- **Hoopoe bacteriocins:** Journal of Experimental Biology 212(22):3621 ; pmc.ncbi.nlm.nih.gov/articles/PMC2842625
