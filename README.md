# Cheese

A browser chess trainer with seven bot levels, timed or unlimited games, hints, takebacks and replayable game reviews.

![Cheese bot](bot.svg)

## Play locally

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open [localhost:8000](http://localhost:8000). Use an HTTP server so the browser can load JavaScript modules, the engine worker and WebAssembly. No package installation, API key or build step is required.

For GitHub Pages, select **Deploy from a branch**, **main** and **/ (root)**. The site uses relative paths.

## Train

1. Select a difficulty, color and clock. Click **Start Game**, then drag a piece or tap its origin and destination.
2. After the game, select a move or click the evaluation graph. Positive scores favor White. **Highlights** collects tactical moments and moves that lost winning chances.
3. Select one of your moves and choose **Retry move** to play again from the preceding position. The original game stays in History.
4. Open **Report** after analysis finishes to compare accuracy by phase, average centipawn loss and time per move. Use **Export PGN** to keep a portable record.

Bot ratings are estimates. Move grades and accuracy are Cheese's own depth-10 estimates. Opening detection covers a short list of common lines. If the engine fails to load, Cheese flags the simpler material evaluation.

Game history (up to 100 finished games), the active game and settings stay in the browser on the current origin. Export any games you want to keep before clearing site data or switching hosts.

## Development

Run `node --test tests/*.mjs` with Node.js 24 to check the bundled engine and rules. The main UI and analysis logic live in `app.js`, piece artwork in `pieces.js` and layout in `style.css`.

## Dependencies

See [third-party licenses](licenses.txt). The engine is the unmodified single-threaded Lite build of [Stockfish.js 17.1](https://github.com/nmrugg/stockfish.js/tree/v17.1.0), distributed under GPLv3. Keep the worker and its matching WebAssembly file together. The game also includes chess.js, Lucide and Nunito Sans.
