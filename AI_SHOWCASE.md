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
