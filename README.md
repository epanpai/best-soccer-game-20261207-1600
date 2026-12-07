# Harbor Lights Derby

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/epanpai/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/epanpai/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 2D soccer game for the [make.fun bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): **Make the best soccer game** ($100, 50 paid places).

## The game

Under the harbor lights, the **Ember Foxes** meet the **Harbor Seals** in a two-minute derby. Five-a-side, with goalkeepers, on a striped night pitch with a roaring crowd.

- A full match: kickoff, a running clock, a scoreboard, goals with a celebration, and a full-time whistle — the match can end
- You control the Foxes: the gold ring marks your player and switches to the Fox nearest the ball
- Real gameplay: dribble, shoot, pass, and chase; teammates hold formation and make runs, opponents press, and keepers guard their line and dive
- Synthesized WebAudio sound (whistle, kicks, goal cheer) — no audio files, no network, no libraries

## Play

Serve `game/` with any static server and open `index.html` in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

**WASD / Arrow keys** — move · **SPACE** — shoot · **X** — pass · **Click** — shoot toward the mouse · **ENTER** — kick off · **R** — restart after full time · **M** — mute.

## Entry

Built for make.fun `best-soccer-game-20261207-1600` (program/v1). `main.ts` copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
