# How AI was used

**First version, December 2026.** Claude wrote the first playable version, its tests and these documents from the author's direction. This was done outside JetBrains tools.

**A bug the tests found.** The game froze in round 2. The screen kept counting past the last window to remember and asked for one that did not exist. The count is now capped, and the 40-player run finishes without errors.

**A title that was unfair.** In 1,500 simulated runs, only 87 players got Entry. A new test showed the problem. Each rating is now compared with a usual one, and every title goes to between 20% and 50% of simulated players. The browser test's 40 bots all got Entry, because they tap much faster than people do. Only real players can show whether the titles are fair. Claude wrote this change outside JetBrains tools.

**The first player's verdict: too easy.** The author played three runs, found them too easy, and designed a new shape with four rounds. Round 1 speeds up halfway. Round 2 adds false openings, teammates and rivals. Round 3 adds more false openings and teammates. Round 4 keeps that mix and adds more rivals. Claude turned the design into numbers and tests, outside JetBrains tools.

**The second verdict: right difficulty, dull stretches.** The author liked the difficulty but found parts with only one kind of figure boring. A count showed why: each round opened with up to 13 rivals in a row. Teammates and false openings now slip in from the start, and from halfway through round 2 all three kinds also open at the same moment. The number of rivals stayed the same, and their pace is close to the version the author approved. Claude wrote this outside JetBrains tools.

**The third verdict: a little kinder.** The author found the mix right for a practised player, but round 2 climbed too suddenly for a newcomer. All three kinds now open together once in round 2, three times in round 3 and four times in round 4. Rounds 2 to 4 are shorter because fewer figures appear, not because they move faster. Claude wrote this outside JetBrains tools.

**The game did not explain itself.** After many runs, the author asked what the lit windows at the start of a round were for. If its own author had to ask, a visitor would be lost. The sign now says that rivals come to those windows first, that part of the round is marked as double points, and each catch there shows a ×2. The author also set the number of windows to 3, 3, 4 and 5, and kept the double points of rounds 1 and 2 free of teammates and false openings. Claude wrote this outside JetBrains tools.

**A bar the author asked for.** The double-points sign is now a progress bar. Each remembered rival caught fills an equal share, and a full bar says "All caught!". It gives no extra points, so the difficulty stays the same. Claude wrote this outside JetBrains tools.

**JetBrains stage.** Started 27 December 2026 with WebStorm 2026.3.2 on Windows (30-day trial). The project was opened there and its 11 rule tests were run and passed. Junie has not been used yet. Record here only what really happened: the tool and version, the task, what it changed, and the commit.

**A code check in WebStorm, 28 December 2026.** In WebStorm, through JetBrains Air, Claude read the input, timing and double-points bar code in `core.js` and `game.js`, and ran `npm test` from the terminal. All 21 rule tests passed. It found two problems, both in `game.js`:

1. Two clocks did not agree. The round clock stopped while the tab was hidden and capped long frames at 100 ms, but each figure aged by the real clock. After a player came back to the tab, every rival still on screen timed out at once, and the streak was lost. Now the time the round clock skipped is added to each figure on screen, so the two clocks stay in step.
2. The double-points bar could get stuck. A figure can show up one frame late, so the last remembered rival could still be on screen just after the sign had changed to "Catch them". Catching it then brought the bar back for the rest of the round. Now the sign changes only when double points are over and no remembered rival is still on screen. "All caught!" still stays up for about 0.7 seconds.

Only `game.js` was changed. Play, difficulty, points and text are the same. The rule tests do not cover `game.js`, so both problems were then reproduced and both fixes checked in a real browser, outside WebStorm. Before the fixes, a two-second pause lost the rival on screen, and the bar got stuck in all 10 runs where a catch landed in the gap. After them, neither happened again.

**Beat the last player, 28 December 2026.** In WebStorm, through JetBrains Air, Claude added a score for the next person to chase, following `.junie/beat-the-last-player.md`. Each finished run, saved or not, becomes the last player's score. The home screen shows it under the Play button. The result screen says "You beat the last player!", or "Better than your last run!" after Play again, only when the new score is higher than the one from before the run. The score is kept under a new storage key, and "Clear all scores" clears it too. The cleaning and the "is it higher" check are in `core.js`. Three new rule tests were written first and failed, because the functions did not exist yet. After the change, all 24 rule tests passed with `npm test`.

The feature was then played in the IDE Browser, served from this folder on the local machine. Six runs checked the home line, the line after a reload, both result lines, a lower score with no line, switching language and saving with the line still in place, Clear all scores, and a run left early that did not count. The layout was measured at 375 by 600, 800 by 600 and 1280 by 600 pixels, with nothing overflowing or covered. These were not checked in a browser: the update in a second window of the same browser, bad data in real storage (only the rule tests cover it), and touch input.

Claude then tested it again in Chrome, outside WebStorm. The second window and six kinds of bad data worked. On a screen 600 px high, the new line pushed the "Next player" button below the edge, so the result screen was made more compact there. That small style change was made outside WebStorm. Touch input still needs a real touch screen.

**Any screen, 28 December 2026.** On the author's large monitor the tower grew over the words beside it, a size nobody had tested. The author asked for the page to fit any screen. Text, buttons and the tower now grow together, from a laptop to a 4K display. The same check showed that the second-screen scoreboard cut off after seven names, so it now always fits ten. Claude made these style changes outside WebStorm.

**Cards between rounds, 29 December 2026.** The author asked for a roguelike layer: three rounds, two picks, one of three cards each time. Claude proposed twelve cards, and the author approved them, set the 15-second first round and the 10-second picks, and asked for cards that can be read at a glance. The rule tests were written first and failed before the rules existed. Claude also wrote `test/balance.js`, which plays simulated people of five skill levels with each card. It showed that several cards were too weak, and those were made stronger. Claude did this outside JetBrains tools.

**All in was too good.** The author found the card that doubles the last round too strong, and suggested more teammates. The simulation showed that more teammates alone would punish newcomers and leave perfect players untouched. The author then suggested fewer rivals as well. The version the author chose has 16 rivals and 12 teammates in the usual 21 seconds. Claude did this outside JetBrains tools.

**The golden window.** This is the author's idea: a rare window that gives a random prize, and in round 3 opens a fourth round with nothing but rivals. The author chose its look from three pictures. Claude turned it into rules and tests, and suggested that round 4 points stay out of the ranking, so that a lucky run does not block the scoreboard. Claude did this outside JetBrains tools. The titles and the card balance still rest on simulated players.

**Chances and a title, 29 December 2026.** The author raised the chance of a golden window to 35%, 32% and 28% in rounds 1 to 3, still at most one a run. A check of the live page showed that a run with a single catch still earned the title Entry, so a run that catches fewer than a quarter of its rivals is now a Rookie. Claude did this outside JetBrains tools.

**A title nobody noticed.** The author had played many runs without noticing the titles. Claude drew three ways to show them, and the author chose the card: the shutters close, open again, and the building has become the player's card, with title, score and ratings in one place. Nearly every simulated player had also been an Anchor, because the usual rating for control was set too low. It went from 78 to 90. In 300 simulated games the titles then came out as 40% Anchor, 37% Caller, 19% Entry and 4% Rookie. These are still simulated players. Claude did this outside JetBrains tools.

**The way into round 4.** The author wanted the building to fill up with gold like a progress bar while the countdown runs, slowly and then fast, and full on one. The author also mixed two of Claude's ideas for the numbers: windows that open one after another, and round badges that slam into place, in black. Claude did this outside JetBrains tools.

**A review of the cards and the golden window, 29 December 2026.** In WebStorm, through JetBrains Air, Claude followed `.junie/review-cards.md`. The features themselves were made earlier, outside JetBrains tools, and were already committed and pushed when this review began. Claude read all of `core.js` and `game.js`, and the texts and styles they use. It found five small problems, reproduced each one, and fixed each with a one-line change:

1. A press on a card in the first 0.6 seconds of a pick is ignored, so that a leftover tap takes nothing. Letting go after that moment still took the card. Now only the press counts, and the keyboard still works.
2. With 100 better scores on the board, saving a low score showed "Place 0 here". It now keeps the real place.
3. The golden window's prize screen showed the last run's prize for one frame.
4. The way into round 4 showed the last run's gold level for one frame.
5. With reduced motion on, the card about to be taken when time runs out had no highlight. It now has a still one.

The first four are in `game.js`, the last in `style.css`. No bug was found in `core.js`, so no rule test was added. Balance, chances, points and texts are the same. All 63 rule tests passed before and after.

One full run was played in the IDE Browser by a script that read the page and pressed real number keys: both picks, a golden window, round 4 and the result. Fixes 2 to 4 were also checked there, on a temporary copy with a full board. The rest was checked in Microsoft Edge, outside WebStorm: fixes 1 and 5, leaving and hiding the page in seven phases, prizes and cards with pauses, damaged scores, simulated touch, double taps, and the 40-player run. Not checked: a real touch screen, a real number pad, a person playing, switching tabs by hand (hiding was simulated), and All rivals together with Cover in a browser (only read in the code).

**Figures that react, and a catch you can hear, 2 January 2027.** The author asked whether the tap sounds and the figures should change. Claude made a small page with four sound sets and three figure sets to play with, and the author chose the slap sound and the figures with expressions and three looks each. A caught rival now gets crossed eyes, a teammate tapped by mistake looks shocked, and the note of a catch climbs with the streak. The looks are random and carry no hint. The first version hid the new faces behind the score that pops up, so the pop-up moved higher. "Golden window!" was also wider than its window, and now it shrinks to fit. Claude did this outside JetBrains tools.

Checked by script: the same simulated taps in the old and the new version gave the same score in 24 of 24 runs, all 63 rule tests passed, and 40 simulated players in a row ran without errors. Not checked: how the sounds feel to players at a real booth.

**A review of the reacting figures, 2 January 2027.** In WebStorm, through JetBrains Air, Claude followed `.junie/review-reactions.md`. The figures, faces and sounds were made earlier, outside JetBrains tools, and were committed unchanged before the review. Claude read the whole change, `core.js`, and the parts of `game.js` and `style.css` it touches. It found two small problems. Both came with the change, because a window now stays open longer after a hit:

1. A rival caught in the last moments of slow motion could leave its yellow frame on a false opening that came next in the same window. The frame is now cleared.
2. A rival caught by the prize that catches by itself still closed after 200 ms, so its new face was cut short. It now stays for 340 ms, like any other catch.

Each fix is one word in `game.js`. Nothing was wrong in the scoring, the double-tap limit, the choice of face or the sound. Balance, points, texts, drawings and sounds are the same, and all 63 rule tests passed before and after.

Checked by script, with the real game code on a simulated page and clock: 964 runs with prizes, Shield, round 4, double taps, and sound on, off, missing and failing, and 2,800 runs aimed at the first problem. That problem showed up before the fix and not after it. One full run was then played in the IDE Browser by a script that pressed real number keys: 45 catches, one wrong tap, both card picks, a golden window and the result, with no console messages. Not checked: round 4, the prize that catches by itself and the first fix in a real browser, reduced motion (only read in the code), how the sounds are heard, a touch screen, and a person playing.
