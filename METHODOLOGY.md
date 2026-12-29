# Methodology

**The problem.** People at a booth have about a minute, no patience for instructions, and a queue behind them. Reaction games are easy to start, but whoever has the fastest hands tends to win.

**The approach.** Nine Windows adds memory. Each round first shows which windows matter. A slower player who remembers them can score double before the fast part begins.

**Choices made for a booth**
- Before cards, every run has the same 42 rivals. Only places and order change.
- Cards make each run different. Their worth was compared with simulated players of five skill levels. Most add 12% to 25% on average. Protective cards help newcomers more, and attacking cards help sharp players more.
- Luck is kept in view. Round 4 points are shown apart from the score and do not count for places, and runs with a golden window carry a mark on the scoreboard.
- The result shows reflex, memory and control, so players see what to improve.
- An abandoned game resets itself. The scoreboard is kept on the computer and needs no Wi-Fi.

**How it was checked.** Rule tests run in Node. A browser test can play 40 bot players in a row, including some who walk away. Bots are not people: testing with real players is still to do.
