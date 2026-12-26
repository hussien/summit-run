# Contributing

Thank you for helping with Summit Run. Read the [developer guide](docs/DEVELOPERS.md) first. It explains the code and has a recipe for each kind of addition.

## Steps

1. Make a branch from `main`, named after what you do, for example `add-bear` or `fix-raft-dive`.
2. `npm install`, then `npx playwright install chromium` for the tests.
3. Make one change at a time and play it, on a level where it shows.
4. Run the tests that belong to it (see the table in the developer guide), and `npm test` before you ask for a review. All tests take about 20 minutes.
5. Open a pull request. Say what the player will notice and how you checked it. Add a screenshot if something looks different.

## Rules

- **No build step and no new libraries.** The game is what is in the `game` folder. If a library seems necessary, open an issue first.
- **Rules and drawing stay apart.** `race.js`, `powers.js`, `course.js` and `levels.js` never import Three.js. This lets the tests play whole races without a screen.
- **Chance comes from the seed.** Use `race.rand()` or the `r` you are given in rules, never `Math.random()`. The same seed must give the same race.
- **It must stay fair.** An obstacle is seen in time, and there is always a way past it. A jump over one thing never lands you on the next one (`tests/jumps.mjs` checks this).
- **It must run on small computers.** At most 300,000 triangles in a picture, on a computer with 1 GB of memory for the browser.
- **Every action works in three ways:** key, mouse and touch. Texts name the key through `{jump}`, `{slide}` and so on, because players change their keys.
- **Texts are short and plain.** On a phone every message is one short line, so `say()` takes a second, shorter text.
- **Every text exists in three languages.** Use `T` or `L` and add the French and the Egyptian Arabic, see the recipe in the developer guide. `node tests/texts.mjs` finds what is missing.
- **Text from a player** (the rider's name) goes on the page with `textContent`, never `innerHTML`.
- **Photos stay in the browser.** Nothing in the game sends anything anywhere.

## Reporting a problem

Say what you did, what you expected and what happened. Add the animal, level and difficulty, your browser, and a screenshot (key C).
