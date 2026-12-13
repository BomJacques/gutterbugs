# Gutterbugs

A pixel-art bug platformer that runs in the browser. No build step, plain JavaScript on a 400x225 canvas.

Four heroes (Skitter, Boomer, Scythe, Whiff) take on Baron Squawk: the gutter, the backyard lawn, and the tiny worlds on a bird's nose.

## Play

Run the dev server and open http://localhost:8777

    python tools/server.py 8777

Or host the repo with GitHub Pages (Settings, Pages, deploy from `main` / root). The root `index.html` forwards to `game/`.

## Controls

| | Keyboard | Touch (iPad / phone) |
|---|---|---|
| Move | Arrows / WASD | D-pad, slide to change direction, diagonals work |
| Jump | Z / Space | JUMP |
| Attack | X / J | ATK |
| Climb a wall | hold Up into it | hold Up on the D-pad into it |
| Crawl | hold Down while moving | Down + direction |
| Drop through a thin ledge | Down + Jump | Down + JUMP |
| Pause | Enter | PAUSE |
| Slime shield (bacteria level) | X | SHIELD (the ATK button relabels itself) |
| Divide (bacteria level) | Z | DIVIDE |
| Pilus grapple (bacteria level) | V / Shift | PILUS (shows only in that level) | With 3+ cells and no strand in reach it is a colony dash. Slime shield wraps the colony into a ring.
| Cling (mite level) | hold X | hold CLING |

Touch controls appear automatically on touch devices. Force with `?touch=1`, hide with `?touch=0`. Tip for iPad: Share, Add to Home Screen, for a full-screen game.

Title screen: R new random seed, C classic layout, H hub / linear acts, N new game. On touch these are the buttons at the top of the title screen.

Design notes are in `DESIGN.md` and `design/`. Code layout and milestones: `design/ARCHITECTURE.md`.
