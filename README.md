# Nine Windows

Remember the windows. Catch the rivals. Spare your teammates.

**[Play it now](https://linze-lyu.github.io/nine-windows/)**. Nothing to install.

A booth mini game made for Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, Category 3 (Event Mini Game). It is a fan project, not an official Cloud9 or JetBrains product.

## Play
1. Some windows light up. Remember them: three in rounds 1 and 2, four in round 3, five in round 4.
2. Those rivals appear first. Tag them for double points.
3. Then anyone can appear. Tag rivals, leave teammates alone.

Four rounds, about 70 seconds. Use a mouse, touch, the number pad or the number row.

## Run it
Open `index.html` in a browser. There is nothing to install and it works offline.

Add `#board` to the address for a scoreboard on a second screen, in the same browser on the same computer.

## Test it
`npm test` checks the rules (Node.js needed). `python3 test/soak.py` plays 40 bot players in a row (Playwright and Chrome needed).

## How it was made
See [METHODOLOGY.md](METHODOLOGY.md) and [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Licence
Code: MIT, see [LICENSE](LICENSE). Fonts: Bungee and Archivo, under the SIL Open Font License, with licences in `fonts/`.
