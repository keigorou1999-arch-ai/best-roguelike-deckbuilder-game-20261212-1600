# best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/keigorou1999-arch-ai/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/keigorou1999-arch-ai/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**FOLDWORK** is a roguelike deckbuilder about an origami crane climbing eleven floors of an old archive to put out the Archivist's Candle. Its one rule: every card has two sides, and playing a card flips it. Peck deals 6 for 1 energy, then comes back as a 0-cost Peck that deals 3. Mountain Fold hits for 9 and applies 2 Torn, then returns as a cheaper, weaker fold. So each hand is also a preview of the next, and you plan around which side each card will show when you draw it again.

- 24 cards (21 with two sides, 3 powers), 7 keepsakes, 5 pests, 2 elites and a boss, each showing its intent before it acts
- A branching map with 11 floors and a boss: fights, elites, the Bindery (shop), Reading Nooks (rest), events and a treasure shelf
- Mouse: drag a card onto an enemy, or click the card and then the enemy. Keys: 1–0 to pick a card, ←/→ to choose a target, Enter to play, E to end the turn, D to see your deck, M to mute
- All art is inline SVG and all sound is Web Audio synthesis written for this game. No libraries, no network.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 in desktop Chrome
```

`?seed=1234` fixes the run's seed. To build the hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
