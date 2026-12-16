# Chess Arrows

A Chrome 116+ extension for Chess.com study and practice. It detects a visible board, runs a bundled Stockfish Lite engine locally, and can draw a small green best-move arrow over analysis and practice boards. Online live and daily games automatically pause engine hints. The popup also includes a move-first review lab, a three-position stalemate / drawing-skills lab, and a brilliant-move radar for engine-approved quiet sacrifices.

## Build and install

1. Install Node.js 18+ and run `npm install`.
2. Run `npm run build`.
3. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select this repository's `extension/` directory.
4. Open a Chess.com board and select the Chess Arrows toolbar button. The extension should show **GAME DETECTED** or **BOARD CONNECTED** and begin analyzing the position.

The arrow toggle in the popup controls the overlay. The Stockfish Lite single-threaded engine is bundled, so analysis works without an external engine service or network request. Board detection is based on Chess.com's visible board DOM; Chess.com can change its markup over time.

## Features

- Supports Chess.com coach, study, analysis, and practice board layouts, including the hydrated `#board-layout-pieces` layer.
- Progressive best-move arrows appear from an early Stockfish line and refine as the selected-depth search completes; the in-popup depth slider defaults to 11.
- Turn detection uses the board FEN and Chess.com turn/status indicators; board arrows and move hints are shown only when the bottom-oriented side is to move. Hints remain paused on online live and daily game routes.
- Move Lab: choose a legal move first, then review its quality and the engine’s top alternative. It is available on study/practice boards, pauses on live and daily games, and never plays the move on the site.
- Three interactive stalemate puzzles to practice saving drawn positions.
- Brilliant Radar: tracks moves from the starting position, checks quiet material offers, and marks a candidate when the engine also chooses it as best. This is an educational heuristic, not Chess.com's official review label.
- No moves or positions are sent to a remote service.

**Fair-play note:** use move hints for post-game analysis, lessons, and practice games. Keep the arrow off during rated games.

## Local preview and tests

- `npm test` validates Draw Lab solutions and simulates Chess.com board hydration, turn detection, progressive arrows, and live-route gating.
- `npm run preview` serves the popup at port 4173 so the interface can be previewed in a browser. Outside Chrome, it uses a sample position and labels itself preview mode.

## Engine licensing

The bundled `extension/vendor/stockfish/stockfish-19-lite-single.js` and `.wasm` files come from `stockfish@19.0.2` / [Stockfish.js](https://github.com/nmrugg/stockfish.js) and are licensed under GPL-3.0. The license text is in `extension/vendor/stockfish/Copying.txt`. The Stockfish source project is available at the upstream repository linked above.
