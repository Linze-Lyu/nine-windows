# Feature: beat the last player

Follow `.junie/guidelines.md`. Do not change play, difficulty, points, timing or the scoreboard.

## What it does
1. When a run is finished, its total becomes "the last player's score", whether or not "Save score" was pressed. A run that was left early does not count.
2. On the home screen, under the Play button, show one line. It should be easy to notice but not compete with the button.
   - English: `The last player scored 33,630. Can you beat it?`
   - Chinese: `上一位拿了 33,630 分，你能超过吗？`
   - Use the real score, with thousands separators. Hide the whole line when there is no last score, or when it is not above 0.
3. On the result screen, near the total, show a line only when the new score is higher. Show nothing for a tie or a lower score.
   - Run started from the home screen: `You beat the last player!` / `你赢了上一位！`
   - Run started with "Play again" (the same person is playing): `Better than your last run!` / `比上一局更高！`
   - Compare with the score from before this run, not with the one just stored. Changing language or saving the score must not remove or change the line.
4. Keep the score on this computer, so it survives a page reload. Bad data in storage must not cause an error. Use a new key and leave `scores-4r` alone.
5. "Clear all scores" in Booth settings also clears the last score, and the home line disappears at once.
6. When the same browser has another window open, the home line there updates too.

## How to build it
- Put the data cleaning and the "is it higher" check in `core.js`, with no DOM. Write the tests in `test/core.test.js` first, see them fail, then write the feature.
- Put all wording in `text.js`, in English and Chinese. Use the existing colours and fonts. Nothing may overflow or cover anything at 375 px wide or 600 px high.
- Do not install anything. Do not commit to git.

## When it works
- Run `npm test`.
- In the JetBrains stage part of `AI_SHOWCASE.md`, add a short, honest paragraph in simple English: what was added in WebStorm with Claude through JetBrains Air, that the tests failed first and then passed, and what has not been checked in a browser.
- Tick the matching item in `JETBRAINS_TASKS.md`.
- Tell the author in Chinese which files changed, the test result, and anything not done.
