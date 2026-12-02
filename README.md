# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/wl0502749-code/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/wl0502749-code/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**LUMEN DRIFT** — an original arcade game. Pilot your light-ship through a dark nebula: collect golden embers, chain them into a combo up to x8, and dodge the violet void shards. Bright embers drift close to the shards on purpose — the best points sit nearest the danger. Waves escalate with faster shards and every fifth wave brings a shard storm with a single gap to thread. Three lives, an extra life every 1500 points (max 5), shield / magnet / slow-time power-ups, synthesised sound, instant restart.

## Run it

Play it in a desktop browser (keyboard + mouse, no network needed):

```sh
node serve.ts --port 18422
# open http://localhost:18422
```

- **WASD / arrow keys** to fly, or **hold the mouse** to steer toward the pointer
- **P** pause, **M** mute, **R** instant restart after game over
- **Space / click** to start

Package the entry (writes `game/`, `screenshots/` and `dossier.json` to the output directory):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are deterministic renders of the game's own code: `shots.json` maps each file in `screenshots/` to its `?shot=…&seed=…` scene (`start`, `play`, `end`).

<sub>Entered on [make.fun](https://make.fun/?ref=4rzbqkgp&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
