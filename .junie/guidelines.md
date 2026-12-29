# Nine Windows: project guidelines

A booth mini game for one player. Watch the windows that light up, remember them, then tag rivals and spare teammates. Three rounds with a card pick after rounds 1 and 2, about 70 seconds. A golden window sometimes gives a prize, or opens round 4.

## Layout
- `core.js`: the rules. No DOM, clock or storage here, so every rule can be tested in Node.
- `game.js`: screens, input, sound, timing. One requestAnimationFrame clock.
- `text.js`: every visible string, in English and Chinese. Change both together.
- `style.css`, `index.html`, `fonts/`: look and page.
- `test/core.test.js`: rule tests. `test/balance.js`: how much each card is worth. `test/soak.py`: many players in a row in a real browser.

## Rules for changes
- Plain HTML, CSS and JavaScript. No build step, packages or network calls. It must run from a folder with no Wi-Fi.
- Before cards, keep the number of rivals the same in every run, so scores stay comparable. Check a changed card with `node test/balance.js`.
- Change one rule at a time. Write or update its test first, then run `npm test`.
- Original names, art and sound only. Nothing taken from Riot Games, Cloud9 or other games.
- Mouse, touch, number pad and number row must all keep working.
- Respect reduced motion. Do not signal rival or teammate by colour alone.
