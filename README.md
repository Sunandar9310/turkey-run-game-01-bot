# turkey-run-game-01-bot

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Sunandar9310/turkey-run-game-01-bot/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Sunandar9310/turkey-run-game-01-bot/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash** — a turkey's great escape from Thanksgiving dinner. The farmer is right behind you, the oven is hot, and the carving knife is falling. Run 1,400 metres from the farmyard, through the barn, out of the kitchen and into the forest — jump fences and hay bales, slide under beams and hanging pans, dodge the falling knives, dash when the farmer closes in, and duck into a haystack when he gets too close.

- **Run:** the turkey runs on its own. Steer with A/D or ←/→, jump with Space/W/↑ (or click), slide with S/↓, dash with Shift/F/X, pause with P or Esc.
- **The farmer:** a gap in metres that shrinks with every stumble and hit and grows with corn, feathers, clean dodges and dashes. If it reaches zero, you are caught.
- **Three stages:** Farmyard (0–400 m), Barn (400–900 m), Kitchen (900–1,400 m) — each faster, with its own obstacles. Escape at 1,400 m for the forest gate and a +500 bonus.
- **Pickups:** corn (+10, +gap), golden feather (+50), pumpkin pie slice (+1 life, max 3).
- **Sound:** all effects are synthesised with WebAudio — no audio files, no network. M toggles sound.
- **Screenshots:** the four in `screenshots/` are real renders of the game's own code, staged with `?shot=start|play|kitchen|end`.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no dependencies, no network — the game is plain static files under `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=nknxnt69&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
