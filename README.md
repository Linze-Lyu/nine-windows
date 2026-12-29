# Nine Windows

Remember the windows. Catch the rivals. Spare your teammates.

**[Play it now](https://linze-lyu.github.io/nine-windows/)**. Nothing to install.

A booth mini game made for Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, Category 3 (Event Mini Game). It is a fan project, not an official Cloud9 or JetBrains product.

## Play
1. Some windows light up. Remember them: three in round 1, four in round 2, five in round 3.
2. Those rivals appear first. Tag them for double points.
3. Then anyone can appear. Tag rivals, leave teammates alone.
4. After rounds 1 and 2, pick one of three cards. There are twelve, for memory, reflex or control. The first lasts to the end, the second is for the last round.
5. Some runs have a golden window. Tap it for a random prize when the round ends. In round 3 it opens a fourth round: ten seconds of rivals only.

The result card gives a title for what stood out most: Caller for memory, Entry for reflex, Anchor for control. Catch fewer than a quarter of the rivals and you are a Rookie.

Three rounds and two picks, about 70 seconds. A golden window can add up to 20. Use a mouse, touch, the number pad or the number row.

## Run it
Open `index.html` in a browser. There is nothing to install and it works offline.

Add `#board` to the address for a scoreboard on a second screen, in the same browser on the same computer.

## Test it
`npm test` checks the rules (Node.js needed). `python3 test/soak.py` plays 40 bot players in a row (Playwright and Chrome needed). `node test/balance.js` compares how much each card is worth to simulated players.

## How it was made
See [METHODOLOGY.md](METHODOLOGY.md) and [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Licence
Code: MIT, see [LICENSE](LICENSE). Fonts: Bungee and Archivo, under the SIL Open Font License, with licences in `fonts/`.
