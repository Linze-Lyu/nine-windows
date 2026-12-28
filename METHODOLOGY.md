# Methodology

**The problem.** People at a booth have about a minute, no patience for instructions, and a queue behind them. Reaction games are easy to start, but whoever has the fastest hands tends to win.

**The approach.** Nine Windows adds memory. Each round first shows which windows matter. A slower player who remembers them can score double before the fast part begins.

**Choices made for a booth**
- Every run has the same 56 rivals. Only places and order change, so scores can be compared fairly.
- The result shows reflex, memory and control, so players see what to improve.
- An abandoned game resets itself. The scoreboard is kept on the computer and needs no Wi-Fi.

**How it was checked.** Rule tests run in Node. A browser test plays 40 bot players in a row, including some who walk away. Bots are not people: testing with real players is still to do.
