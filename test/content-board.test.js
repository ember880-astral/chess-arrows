import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { Chess } from "chess.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const contentBuild = await build({
  absWorkingDir: root,
  entryPoints: ["src/content.js"],
  bundle: true,
  platform: "browser",
  target: "chrome109",
  format: "iife",
  legalComments: "none",
  write: false,
});
const contentScript = contentBuild.outputFiles[0].text;

function chessComPieces(fen) {
  const game = new Chess(fen);
  const nodes = [];
  game.board().forEach((row, rowIndex) => {
    row.forEach((piece, fileIndex) => {
      if (!piece) return;
      const file = fileIndex + 1;
      const rank = 8 - rowIndex;
      nodes.push(`<div class="piece ${piece.color}${piece.type} square-${file}${rank}"></div>`);
    });
  });
  return nodes.join("");
}

function createContentPage({ fen, pathname = "/play/coach", showFen = true, status = "", hydrated = true, flipped = false }) {
  const fenAttribute = showFen ? `data-fen="${fen}"` : "";
  const statusMarkup = status ? `<div role="status">${status}</div>` : "";
  const pieceMarkup = hydrated ? chessComPieces(fen) : "";
  const orientationClass = flipped ? "flipped" : "";
  const html = `
    <main>
      ${statusMarkup}
      <div id="board-layout-chessboard" class="${orientationClass}" ${fenAttribute}>
        <div id="board" style="display: none"></div>
        <div id="board-layout-pieces">${pieceMarkup}</div>
      </div>
    </main>`;
  const dom = new JSDOM(html, {
    url: `https://www.chess.com${pathname}`,
    runScripts: "outside-only",
  });
  const { window } = dom;
  const messages = [];
  const states = [];
  const listeners = [];
  window.chrome = {
    storage: {
      local: {
        get: (_defaults, callback) => callback({ arrowsEnabled: true, depth: 11 }),
      },
    },
    runtime: {
      onMessage: { addListener: (listener) => listeners.push(listener) },
      sendMessage: (message) => {
        messages.push(message);
        if (message.type === "ca:state-update") states.push(message.state);
        return Promise.resolve({ accepted: true });
      },
    },
  };
  window.setInterval = () => 0;

  const square = { left: 0, top: 0, right: 800, bottom: 800, width: 800, height: 800, x: 0, y: 0, toJSON() { return this; } };
  for (const selector of ["#board", "#board-layout-pieces", "#board-layout-chessboard"]) {
    window.document.querySelector(selector).getBoundingClientRect = () => square;
  }
  window.eval(contentScript);
  return { dom, window, messages, states, listeners };
}

test("detects the hydrated Chess.com coach board and draws a fast engine-progress arrow", () => {
  const fen = "4k3/8/8/8/8/8/2Q5/4K3 b - - 0 1";
  const page = createContentPage({ fen, flipped: true });
  const state = page.states.at(-1);

  assert.equal(state?.boardDetected, true);
  assert.equal(state?.turn, "b");
  assert.equal(state?.playerColor, "b");
  assert.equal(state?.hintsAllowed, true);
  const request = page.messages.find((message) => message.type === "ca:analyze");
  assert.ok(request, "a local analysis should start on /play/coach");

  page.listeners[0]({
    type: "ca:engine-progress",
    requestId: request.requestId,
    bestMove: "e8f8",
    depth: 3,
    scoreType: "cp",
    score: 12,
    pv: ["e8f8"],
  }, {}, () => {});

  const overlay = page.window.document.querySelector("#board-layout-pieces > div[aria-hidden='true']");
  assert.ok(overlay, "the extension should attach an overlay to the visible piece layer");
  assert.equal(overlay.style.display, "block");
  assert.equal(overlay.shadowRoot.querySelector('[data-role="arrow"]').getAttribute("d"), "M 437.5 937.5 L 356.25 937.5");
  const arrowhead = overlay.shadowRoot.querySelector('[data-role="arrowhead"]');
  assert.ok(arrowhead.getAttribute("d").startsWith("M 312.5 937.5 L "), "the arrowhead should point at the destination square");
  assert.equal(page.states.at(-1).turn, "b");
  page.dom.window.close();
});

test("hides the move hint when the side to move is not the bottom player's side", () => {
  const fen = "4k3/8/8/8/8/8/2Q5/4K3 b - - 0 1";
  const page = createContentPage({ fen });
  const request = page.messages.find((message) => message.type === "ca:analyze");
  page.listeners[0]({
    type: "ca:engine-progress",
    requestId: request.requestId,
    bestMove: "e8f8",
    depth: 3,
    pv: ["e8f8"],
  }, {}, () => {});

  const state = page.states.at(-1);
  const overlay = page.window.document.querySelector("#board-layout-pieces > div[aria-hidden='true']");
  assert.equal(state.playerColor, "w");
  assert.equal(state.turn, "b");
  assert.equal(state.bestMove, null);
  assert.equal(state.engineStatus, "waiting-turn");
  assert.equal(overlay.style.display, "none");
  page.dom.window.close();
});

test("waits for Chess.com client hydration to populate the initially empty piece layer", async () => {
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const page = createContentPage({ fen, hydrated: false });
  assert.equal(page.messages.some((message) => message.type === "ca:analyze"), false);

  page.window.document.querySelector("#board-layout-pieces").innerHTML = chessComPieces(fen);
  await new Promise((resolve) => setTimeout(resolve, 160));

  assert.equal(page.states.at(-1)?.boardDetected, true);
  assert.equal(page.messages.some((message) => message.type === "ca:analyze"), true);
  page.dom.window.close();
});

test("preserves Black to move for the standard starting piece layout", () => {
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1";
  const page = createContentPage({ fen });
  assert.equal(page.states.at(-1)?.boardDetected, true);
  assert.equal(page.states.at(-1)?.turn, "b");
  page.dom.window.close();
});

test("resets turn tracking when Chess.com changes routes without reloading", async () => {
  const blackToMove = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1";
  const whiteToMove = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const page = createContentPage({ fen: blackToMove });
  assert.equal(page.states.at(-1)?.turn, "b");

  page.window.document.querySelector("#board-layout-chessboard").setAttribute("data-fen", whiteToMove);
  page.window.history.pushState({}, "", "/play/computer");
  page.window.dispatchEvent(new page.window.PopStateEvent("popstate"));
  await new Promise((resolve) => setTimeout(resolve, 160));

  assert.equal(page.states.at(-1)?.turn, "w");
  assert.equal(page.states.at(-1)?.gameDetected, true);
  page.dom.window.close();
});

test("uses an explicit status announcement to detect the side to move without a page FEN", () => {
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const page = createContentPage({ fen, showFen: false, status: "Black to move" });
  assert.equal(page.states.at(-1)?.boardDetected, true);
  assert.equal(page.states.at(-1)?.turn, "b");
  page.dom.window.close();
});

test("keeps engine assistance paused on live-game routes", () => {
  const fen = "4k3/8/8/8/8/8/2Q5/4K3 b - - 0 1";
  const page = createContentPage({ fen, pathname: "/game/live/example" });
  assert.equal(page.states.at(-1)?.boardDetected, true);
  assert.equal(page.states.at(-1)?.hintsAllowed, false);
  assert.equal(page.messages.some((message) => message.type === "ca:analyze"), false);
  page.dom.window.close();
});

test("engine host forwards an interim principal variation before bestmove", async () => {
  const hostScript = await readFile(new URL("../extension/engine-host.js", import.meta.url), "utf8");
  const dom = new JSDOM("", { url: "https://extension.invalid/offscreen.html", runScripts: "outside-only" });
  const sent = [];
  const workers = [];
  let runtimeListener;

  class FakeWorker {
    constructor() {
      workers.push(this);
    }
    listeners = new Map();
    addEventListener(type, listener) {
      this.listeners.set(type, listener);
    }
    postMessage(line) {
      if (line === "uci") this.emit("uciok");
      else if (line === "isready") this.emit("readyok");
    }
    emit(data) {
      this.listeners.get("message")?.({ data });
    }
    terminate() {}
  }

  dom.window.Worker = FakeWorker;
  dom.window.chrome = {
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      sendMessage: (message) => {
        sent.push(message);
        return Promise.resolve();
      },
      onMessage: {
        addListener: (listener) => { runtimeListener = listener; },
      },
    },
  };
  dom.window.eval(hostScript);
  assert.equal(typeof runtimeListener, "function");
  runtimeListener({
    target: "ca-engine",
    type: "ca:analyze",
    tabId: 7,
    requestId: "coach-position",
    fen: "4k3/8/8/8/8/8/2Q5/4K3 b - - 0 1",
    depth: 11,
  });

  const activeWorker = workers[0];
  assert.ok(activeWorker, "the local Stockfish worker should be created");
  activeWorker.emit("info depth 3 seldepth 4 score cp 12 nodes 22 pv e8f8 e1d1");
  assert.equal(sent.at(-1)?.type, "ca:engine-progress");
  assert.equal(sent.at(-1)?.bestMove, "e8f8");
  assert.equal(sent.at(-1)?.depth, 3);

  activeWorker.emit("bestmove e8f8");
  assert.equal(sent.at(-1)?.type, "ca:engine-result");
  dom.window.close();
});
