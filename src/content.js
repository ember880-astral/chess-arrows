import { Chess } from "chess.js";

const DEFAULT_SETTINGS = { arrowsEnabled: true, depth: 11 };
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
const FILES = "abcdefgh";
const START_GAME = new Chess();
const START_SIGNATURE = chessSignature(START_GAME);

let settings = { ...DEFAULT_SETTINGS };
let boardElement = null;
let overlayHost = null;
let overlaySvg = null;
let trackedGame = new Chess();
let trackerKnown = false;
let currentRequestId = null;
let currentPracticeRequestId = null;
let pendingSacrificeCheck = null;
let practiceModeActive = false;
let observedPathname = location.pathname;
let state = {
  boardDetected: false,
  gameDetected: false,
  hintsAllowed: true,
  url: location.href,
  turn: "w",
  playerColor: "w",
  moveNumber: 1,
  phase: "Waiting for a board",
  fen: new Chess().fen(),
  pieces: {},
  bestMove: null,
  pv: [],
  scoreType: null,
  score: null,
  depth: 0,
  engineStatus: "idle",
  arrowsEnabled: DEFAULT_SETTINGS.arrowsEnabled,
  lastMove: null,
  brilliant: { status: "waiting" },
  practiceResult: null,
};

function chessSignature(game) {
  const pieces = {};
  const rows = game.board();
  rows.forEach((row, rowIndex) => {
    row.forEach((piece, fileIndex) => {
      if (!piece) return;
      const rank = 8 - rowIndex;
      const square = `${FILES[fileIndex]}${rank}`;
      pieces[square] = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
    });
  });
  return positionSignature(pieces);
}

function positionSignature(pieces) {
  return Object.entries(pieces)
    .sort(([a], [b]) => squareIndex(a) - squareIndex(b))
    .map(([square, piece]) => `${square}:${piece}`)
    .join("|");
}

function squareIndex(square) {
  if (!square || square.length !== 2) return 0;
  return (Number(square[1]) - 1) * 8 + FILES.indexOf(square[0]);
}

function parsePieceToken(node) {
  const dataPiece = node.getAttribute?.("data-piece") || "";
  const tokens = [dataPiece, ...(node.classList ? Array.from(node.classList) : [])];

  for (const raw of tokens) {
    const token = String(raw).toLowerCase().replace(/[^a-z]/g, "");
    const match = token.match(/([wb])([pnbrqk])$/);
    if (match) {
      return match[1] === "w" ? match[2].toUpperCase() : match[2];
    }
  }

  const allClasses = `${dataPiece} ${node.className?.baseVal || node.className || ""}`.toLowerCase();
  const color = /\bwhite\b|\bw-/.test(allClasses) ? "w" : /\bblack\b|\bb-/.test(allClasses) ? "b" : null;
  const type = Object.entries({ pawn: "p", knight: "n", bishop: "b", rook: "r", queen: "q", king: "k" })
    .find(([name]) => new RegExp(`\\b${name}\\b`).test(allClasses))?.[1];
  if (color && type) return color === "w" ? type.toUpperCase() : type;
  return null;
}

function deepQueryAll(root, selector) {
  if (!root?.querySelectorAll) return [];
  const found = new Set(root.querySelectorAll(selector));
  for (const element of root.querySelectorAll("*")) {
    if (element.shadowRoot) {
      for (const match of deepQueryAll(element.shadowRoot, selector)) found.add(match);
    }
  }
  return Array.from(found);
}

function composedParent(element) {
  return element?.parentElement || element?.getRootNode?.().host || null;
}

function chessboardLayout(element) {
  let current = element;
  while (current) {
    const layout = current.closest?.("#board-layout-chessboard, .board-layout-chessboard");
    if (layout) return layout;
    current = current.getRootNode?.().host || null;
  }
  return null;
}

function squareFromNode(node, board) {
  const classes = node.classList ? Array.from(node.classList) : [];
  const squareClass = classes.find((name) => /^square-[1-8][1-8]$/.test(name));
  if (squareClass) {
    const code = squareClass.slice(-2);
    return `${FILES[Number(code[0]) - 1]}${code[1]}`;
  }

  const dataSquare = node.getAttribute?.("data-square") || node.getAttribute?.("data-coord");
  if (/^[a-h][1-8]$/.test(dataSquare || "")) return dataSquare;

  const rect = node.getBoundingClientRect?.();
  const boardRect = board?.getBoundingClientRect?.();
  if (!rect || !boardRect || boardRect.width < 80 || boardRect.height < 80) return null;
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const fileIndex = Math.floor(((centerX - boardRect.left) / boardRect.width) * 8);
  const rowIndex = Math.floor(((centerY - boardRect.top) / boardRect.height) * 8);
  if (fileIndex < 0 || fileIndex > 7 || rowIndex < 0 || rowIndex > 7) return null;
  const flipped = isFlipped(board);
  const file = flipped ? 7 - fileIndex : fileIndex;
  const rank = flipped ? rowIndex + 1 : 8 - rowIndex;
  return `${FILES[file]}${rank}`;
}

const PIECE_SELECTOR = ".piece, [data-piece], [class*='piece']";
const BOARD_SELECTOR = "wc-chess-board, chess-board, cg-board, #board, #board-layout-pieces, #board-layout-chessboard, .board, [data-board], [class*='chessboard']";

function visibleSquare(element) {
  if (!element?.getBoundingClientRect) return false;
  const rect = element.getBoundingClientRect();
  if (rect.width < 100 || rect.height < 100) return false;
  for (let current = element; current; current = composedParent(current)) {
    const style = getComputedStyle(current);
    if (style.display === "none" || style.visibility === "hidden" || (style.opacity !== "" && Number(style.opacity) === 0)) return false;
  }
  return true;
}

function firstDeepMatch(root, selector) {
  return deepQueryAll(root, selector)[0] || null;
}

function boardSurfaceFor(element, layout) {
  const scope = layout || element;
  const board = element.id === "board" ? element : firstDeepMatch(scope, "#board");
  const pieceLayer = element.id === "board-layout-pieces" ? element : firstDeepMatch(scope, "#board-layout-pieces");
  const chessboard = element.matches?.("wc-chess-board, chess-board, cg-board")
    ? element
    : firstDeepMatch(scope, "wc-chess-board, chess-board, cg-board");
  const candidates = Array.from(new Set([board, chessboard, pieceLayer, element].filter(Boolean)));
  const scored = candidates.map((candidate) => {
    const rect = candidate.getBoundingClientRect();
    const fit = Math.abs(rect.width - rect.height) / Math.max(rect.width, rect.height, 1);
    const visible = visibleSquare(candidate);
    const id = candidate.id || "";
    const semantic = id === "board" ? 500 : id === "board-layout-pieces" ? 450 : /^(wc-chess-board|chess-board|cg-board)$/i.test(candidate.localName || "") ? 450 : 0;
    const shape = fit < 0.08 ? 200 : fit < 0.2 ? 100 : 0;
    return { candidate, visible, score: (visible ? 1000 : 0) + semantic + shape + Math.min(rect.width * rect.height / 10000, 100) };
  }).filter((item) => item.visible).sort((a, b) => b.score - a.score);
  return scored[0]?.candidate || null;
}

function readBoardPieces(board, searchRoot = board) {
  const layout = chessboardLayout(board) || chessboardLayout(searchRoot);
  const roots = new Set([board, searchRoot, layout]);
  const nodes = new Set();
  for (const root of roots) {
    if (!root) continue;
    for (const node of deepQueryAll(root, PIECE_SELECTOR)) nodes.add(node);
  }

  const pieces = {};
  for (const node of nodes) {
    const piece = parsePieceToken(node);
    if (!piece) continue;
    const square = squareFromNode(node, board);
    if (square) pieces[square] = piece;
  }
  return pieces;
}

function findBoard() {
  const matches = deepQueryAll(document, `${BOARD_SELECTOR}, ${PIECE_SELECTOR}`);
  const candidates = new Set(matches.filter((element) => element.matches?.(BOARD_SELECTOR)));
  const groups = new Set();

  for (const candidate of candidates) {
    const layout = chessboardLayout(candidate);
    groups.add(layout || candidate);
  }
  for (const piece of matches.filter((element) => element.matches?.(PIECE_SELECTOR))) {
    let ancestor = piece;
    for (let depth = 0; ancestor && depth < 7; depth += 1, ancestor = composedParent(ancestor)) {
      const layout = chessboardLayout(ancestor);
      if (layout) {
        groups.add(layout);
        break;
      }
      if (ancestor.matches?.(BOARD_SELECTOR)) groups.add(ancestor);
    }
  }

  const scored = [];
  const visitedSurfaces = new Set();
  for (const group of groups) {
    const layout = group.matches?.("#board-layout-chessboard, .board-layout-chessboard") ? group : chessboardLayout(group);
    const surface = boardSurfaceFor(group, layout);
    if (!surface || visitedSurfaces.has(surface)) continue;
    visitedSurfaces.add(surface);
    const rect = surface.getBoundingClientRect();
    const pieces = readBoardPieces(surface, layout || group);
    const pieceValues = Object.values(pieces);
    if (pieceValues.length < 2 || !pieceValues.includes("K") || !pieceValues.includes("k")) continue;
    const score = (surface.id === "board" ? 10000 : 0) + Math.min(rect.width * rect.height / 10000, 100);
    scored.push({ element: surface, pieces, area: rect.width * rect.height, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored[0] || null;
}

function isFlipped(board) {
  let current = board;
  for (let depth = 0; current && depth < 8; depth += 1, current = composedParent(current)) {
    const classes = String(current.className?.baseVal || current.className || "").toLowerCase();
    if (/\bflipped\b|orientation-black|board-black/.test(classes)) return true;
  }
  return false;
}

function bottomPlayerColor(board) {
  return isFlipped(board) ? "b" : "w";
}

function fenPlacement(pieces) {
  const ranks = [];
  for (let rank = 8; rank >= 1; rank -= 1) {
    let row = "";
    let empty = 0;
    for (const file of FILES) {
      const piece = pieces[`${file}${rank}`];
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty) row += empty;
      empty = 0;
      row += piece;
    }
    if (empty) row += empty;
    ranks.push(row);
  }
  return ranks.join("/");
}

function chessPiecesFromFen(fen) {
  try {
    const game = new Chess(fen);
    const pieces = {};
    game.board().forEach((row, rowIndex) => {
      row.forEach((piece, fileIndex) => {
        if (!piece) return;
        const square = `${FILES[fileIndex]}${8 - rowIndex}`;
        pieces[square] = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
      });
    });
    return pieces;
  } catch {
    return null;
  }
}

function readPositionFenFromPage(board, pieces) {
  const expected = positionSignature(pieces);
  let node = board;
  for (let depth = 0; node && depth < 9; depth += 1, node = composedParent(node)) {
    for (const name of ["data-fen", "fen", "data-position", "position"]) {
      const value = node.getAttribute?.(name);
      if (!value || value.length > 180) continue;
      const fen = value.trim();
      const fenPieces = chessPiecesFromFen(fen);
      if (fenPieces && positionSignature(fenPieces) === expected) return fen;
    }
  }
  return null;
}

function sideFromValue(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (/^(?:w|white|light)$/.test(normalized)) return "w";
  if (/^(?:b|black|dark)$/.test(normalized)) return "b";
  return null;
}

function sideFromTurnText(text) {
  const match = String(text || "").match(/\b(white|black)(?:['’]s)?\s+(?:to\s+move|to\s+play|moves?|turn)\b|\b(?:turn|move)\s*[:—-]\s*(white|black)\b/i);
  const side = match?.[1] || match?.[2];
  return side ? side.toLowerCase() === "white" ? "w" : "b" : null;
}

function activeClockColor(board) {
  const selector = '[class*="turn"], [class*="clock"], [data-turn], [aria-current="true"]';
  const nodes = deepQueryAll(document, selector).slice(0, 500);
  for (const node of nodes) {
    const classes = String(node.className?.baseVal || node.className || "").toLowerCase();
    const dataTurn = node.getAttribute("data-turn");
    const active = /clock-player-turn|player-turn|to-move|active-clock|turn-active/.test(classes)
      || dataTurn === "active"
      || Boolean(sideFromValue(dataTurn))
      || node.getAttribute("aria-current") === "true";
    if (!active) continue;

    const directTurn = sideFromValue(dataTurn);
    if (directTurn) return directTurn;

    let scope = node;
    for (let depth = 0; scope && depth < 6; depth += 1, scope = composedParent(scope)) {
      const context = `${scope.getAttribute?.("data-color") || ""} ${scope.getAttribute?.("data-side") || ""} ${scope.getAttribute?.("data-player-color") || ""} ${scope.className?.baseVal || scope.className || ""}`.toLowerCase();
      if (/\bwhite\b|clock-white|player-white/.test(context)) return "w";
      if (/\bblack\b|clock-black|player-black/.test(context)) return "b";
      if (/player-bottom/.test(context)) return isFlipped(board) ? "b" : "w";
      if (/player-top/.test(context)) return isFlipped(board) ? "w" : "b";
    }
  }
  return null;
}

function detectTurn(board, pieces) {
  let node = board;
  for (let depth = 0; node && depth < 9; depth += 1, node = composedParent(node)) {
    for (const name of ["data-turn", "data-to-move", "data-side-to-move", "side-to-move", "turn"]) {
      const side = sideFromValue(node.getAttribute?.(name));
      if (side) return side;
    }
  }

  const clockColor = activeClockColor(board);
  if (clockColor) return clockColor;

  const statusNodes = deepQueryAll(document, '[aria-live], [role="status"], [aria-label], [class*="turn"], [data-turn], [data-to-move], [data-side-to-move]').slice(0, 300);
  for (const status of statusNodes) {
    const attributeSide = sideFromValue(status.getAttribute?.("data-turn") || status.getAttribute?.("data-to-move") || status.getAttribute?.("data-side-to-move"));
    if (attributeSide) return attributeSide;
    const side = sideFromTurnText(`${status.getAttribute?.("aria-label") || ""} ${status.textContent || ""}`);
    if (side) return side;
  }
  const bodyTurn = sideFromTurnText(document.body?.innerText || "");
  if (bodyTurn) return bodyTurn;

  const plyNodes = deepQueryAll(document, "[data-ply]");
  const plyValues = Array.from(new Set(plyNodes
    .map((item) => Number(item.getAttribute("data-ply")))
    .filter((value) => Number.isInteger(value) && value >= 0)));
  if (plyValues.length) return plyValues.length % 2 ? "b" : "w";

  const moveNodes = deepQueryAll(document, ".move-text-component, .move-list-row, [data-san], [data-uci]");
  if (moveNodes.length) return moveTokensFromNodes(".move-text-component, .move-list-row, [data-san], [data-uci]").length % 2 ? "b" : "w";

  if (state.boardDetected && positionSignature(pieces) === positionSignature(state.pieces)) return state.turn;
  return "w";
}

function inferCastling(pieces) {
  let rights = "";
  if (pieces.e1 === "K") {
    if (pieces.h1 === "R") rights += "K";
    if (pieces.a1 === "R") rights += "Q";
  }
  if (pieces.e8 === "k") {
    if (pieces.h8 === "r") rights += "k";
    if (pieces.a8 === "r") rights += "q";
  }
  return rights || "-";
}

function guessFullmoveNumber() {
  if (state.boardDetected && Number(state.moveNumber) > 1) return Number(state.moveNumber);
  const sanPlyCount = moveTokensFromNodes(".move-text-component").length;
  if (sanPlyCount) return Math.max(1, Math.floor(sanPlyCount / 2) + 1);
  const plyValues = deepQueryAll(document, "[data-ply]")
    .map((node) => Number(node.getAttribute("data-ply")))
    .filter(Number.isFinite);
  if (plyValues.length) return Math.max(1, Math.floor(Math.max(...plyValues) / 2) + 1);
  return 1;
}

function fallbackFen(board, pieces) {
  const turn = detectTurn(board, pieces);
  const fullmove = guessFullmoveNumber();
  const rights = fullmove <= 1 ? inferCastling(pieces) : "-";
  const fen = `${fenPlacement(pieces)} ${turn} ${rights} - 0 ${fullmove}`;
  try {
    new Chess(fen);
    return fen;
  } catch {
    return `${fenPlacement(pieces)} ${turn} - - 0 ${fullmove}`;
  }
}

function moveTokensFromNodes(selector) {
  const nodes = deepQueryAll(document, selector).slice(0, 500);
  const tokens = [];
  for (const node of nodes) {
    const uci = node.getAttribute("data-uci") || node.getAttribute("data-move-uci");
    if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(uci || "")) {
      tokens.push({ uci: uci.toLowerCase() });
      continue;
    }

    const text = node.getAttribute("data-san") || node.getAttribute("data-notation") || node.textContent || "";
    const cleaned = text
      .replace(/\u00a0/g, " ")
      .replace(/\b(?:1-0|0-1|1\/2-1\/2|\*)\b/g, " ")
      .replace(/\d+\.(?:\.\.)?/g, " ");
    for (const raw of cleaned.split(/[\s,]+/)) {
      const san = raw.replace(/^[.\d]+/, "").replace(/[!?]+$/g, "");
      if (/^(?:O-O(?:-O)?|0-0(?:-0)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h][1-8](?:=[QRBN])?[+#]?)$/i.test(san)) {
        tokens.push({ san });
      }
    }
  }
  return tokens;
}

function restoreGameFromHistory(targetSignature) {
  const selectors = ["[data-uci]", "[data-san]", ".move-text-component", ".move-list-row"];
  const seenSequences = new Set();
  for (const selector of selectors) {
    const tokens = moveTokensFromNodes(selector);
    if (!tokens.length) continue;
    const sequenceKey = tokens.map((token) => token.uci || token.san).join(" ");
    if (seenSequences.has(sequenceKey)) continue;
    seenSequences.add(sequenceKey);

    const game = new Chess();
    let lastStep = null;
    for (const token of tokens) {
      const beforeFen = game.fen();
      try {
        const move = token.uci
          ? game.move({ from: token.uci.slice(0, 2), to: token.uci.slice(2, 4), ...(token.uci[4] ? { promotion: token.uci[4] } : {}) })
          : game.move(token.san, { strict: false });
        lastStep = { beforeFen, move };
      } catch {
        break;
      }
    }
    if (game.history().length && chessSignature(game) === targetSignature) {
      return { game, lastStep };
    }
  }
  return null;
}

function findMovePath(baseGame, targetSignature, maxPlies = 2) {
  let frontier = [{ game: new Chess(baseGame.fen()), path: [] }];
  for (let ply = 1; ply <= maxPlies; ply += 1) {
    const nextFrontier = [];
    for (const entry of frontier) {
      let legalMoves;
      try {
        legalMoves = entry.game.moves({ verbose: true });
      } catch {
        continue;
      }
      for (const candidate of legalMoves) {
        const beforeFen = entry.game.fen();
        const nextGame = new Chess(beforeFen);
        let played;
        try {
          played = nextGame.move({
            from: candidate.from,
            to: candidate.to,
            ...(candidate.promotion ? { promotion: candidate.promotion } : {}),
          });
        } catch {
          continue;
        }
        const path = [...entry.path, { beforeFen, move: played }];
        if (chessSignature(nextGame) === targetSignature) {
          return { game: nextGame, path };
        }
        if (ply < maxPlies) nextFrontier.push({ game: nextGame, path });
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

function formatPhase(pieces, moveNumber) {
  const pieceCount = Object.keys(pieces).length;
  const queens = Object.values(pieces).filter((piece) => piece.toLowerCase() === "q").length;
  if (pieceCount <= 12 || queens === 0) return "Endgame";
  if (moveNumber <= 8) return "Opening";
  return "Middlegame";
}

function routeIsGame() {
  return /\/(game\/(live|daily)|play\/(online|computer)|live)(\/|$)/i.test(location.pathname);
}

function isRestrictedLiveGame() {
  return /\/(game\/(live|daily)|play\/online|live)(\/|$)/i.test(location.pathname);
}

function buildPosition(board, pieces, signature) {
  const pageFen = readPositionFenFromPage(board, pieces);
  let pageGame = null;
  if (pageFen) {
    try {
      pageGame = new Chess(pageFen);
    } catch {
      pageGame = null;
    }
  }

  if (signature === START_SIGNATURE && (!trackerKnown || chessSignature(trackedGame) !== START_SIGNATURE)) {
    const initialFen = pageFen || fallbackFen(board, pieces);
    try {
      trackedGame = new Chess(initialFen);
    } catch {
      trackedGame = new Chess();
    }
    trackerKnown = true;
    state.lastMove = null;
    state.brilliant = { status: "waiting" };
  }

  let newMove = null;
  if (!trackerKnown && signature !== START_SIGNATURE) {
    const restored = restoreGameFromHistory(signature);
    if (restored) {
      trackedGame = restored.game;
      trackerKnown = true;
      newMove = restored.lastStep;
    } else if (pageGame) {
      trackedGame = pageGame;
      trackerKnown = true;
    }
  }

  if (trackerKnown && signature !== chessSignature(trackedGame)) {
    const found = findMovePath(trackedGame, signature, 2);
    if (found) {
      trackedGame = found.game;
      const lastStep = found.path[found.path.length - 1];
      newMove = { beforeFen: lastStep.beforeFen, move: lastStep.move, plies: found.path.length };
    } else if (pageGame) {
      trackedGame = pageGame;
    } else {
      trackerKnown = false;
    }
  }

  if (pageGame && signature === chessSignature(trackedGame) && pageGame.fen() !== trackedGame.fen()) {
    trackedGame = pageGame;
  } else if (!pageGame && trackerKnown && signature === chessSignature(trackedGame)) {
    const hintedGame = new Chess(fallbackFen(board, pieces));
    if (hintedGame.turn() !== trackedGame.turn()) trackedGame = hintedGame;
  }

  let fen = pageFen;
  if (trackerKnown && chessSignature(trackedGame) === signature) fen = pageFen || trackedGame.fen();
  if (!fen) fen = fallbackFen(board, pieces);

  let positionGame;
  try {
    positionGame = new Chess(fen);
  } catch {
    fen = fallbackFen(board, pieces);
    positionGame = new Chess(fen);
  }

  if (newMove) {
    const move = newMove.move;
    state.lastMove = {
      san: move.san,
      uci: `${move.from}${move.to}${move.promotion || ""}`,
      from: move.from,
      to: move.to,
      piece: move.piece,
      captured: move.captured || null,
    };
    const likelySacrifice = isSacrificeCandidate(move, positionGame);
    state.brilliant = likelySacrifice
      ? { status: "checking", moveSan: move.san, uci: state.lastMove.uci }
      : { status: "no-candidate", moveSan: move.san };
    pendingSacrificeCheck = likelySacrifice
      ? { fen: newMove.beforeFen, moveUci: state.lastMove.uci, moveSan: move.san }
      : null;
  }

  const fullmove = Number(fen.split(/\s+/)[5]) || 1;
  return {
    fen,
    pieces,
    turn: positionGame.turn(),
    moveNumber: fullmove,
    phase: formatPhase(pieces, fullmove),
    lastMove: state.lastMove,
    newMove,
  };
}

function isSacrificeCandidate(move, afterGame) {
  if (move.captured) return false;
  const movedValue = PIECE_VALUES[move.piece] || 0;
  const opponentReplies = afterGame.moves({ verbose: true });
  return opponentReplies.some((reply) => reply.to === move.to && reply.captured && (PIECE_VALUES[reply.captured] || 0) <= movedValue);
}

function cleanUci(value) {
  const match = String(value || "").match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/i);
  if (!match) return null;
  return { from: match[1].toLowerCase(), to: match[2].toLowerCase(), promotion: match[3]?.toLowerCase() || null };
}

function uciToSan(fen, uci) {
  const parsed = cleanUci(uci);
  if (!parsed) return null;
  try {
    const game = new Chess(fen);
    return game.move({ from: parsed.from, to: parsed.to, ...(parsed.promotion ? { promotion: parsed.promotion } : {}) });
  } catch {
    return null;
  }
}

function requestAnalysis(fen, depth, purpose, metadata = {}) {
  const requestId = `${purpose}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  requests.set(requestId, { purpose, fen, metadata });
  state.engineStatus = "loading";
  chrome.runtime.sendMessage({ type: "ca:analyze", requestId, fen, depth }).catch(() => {
    state.engineStatus = "error";
    publishState();
  });
  return requestId;
}

const requests = new Map();

function analyzeCurrentPosition(fen) {
  currentRequestId = null;
  state.bestMove = null;
  state.pv = [];
  state.scoreType = null;
  state.score = null;
  state.depth = 0;
  clearArrow();
  if (!state.hintsAllowed || isRestrictedLiveGame()) {
    state.hintsAllowed = false;
    pendingSacrificeCheck = null;
    state.engineStatus = "paused";
    state.practiceResult = null;
    return;
  }
  if (!fen) return;
  const requestId = `position-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  currentRequestId = requestId;
  requests.set(requestId, { purpose: "position", fen, metadata: {} });
  state.engineStatus = "loading";
  chrome.runtime.sendMessage({ type: "ca:analyze", requestId, fen, depth: settings.depth }).catch(() => {
    state.engineStatus = "error";
    publishState();
  });
}

function handleEngineProgress(message) {
  if (message.requestId !== currentRequestId || !state.hintsAllowed || isRestrictedLiveGame()) return;
  const request = requests.get(message.requestId);
  if (!request || request.purpose !== "position") return;
  const move = uciToSan(request.fen, message.bestMove);
  if (!move) return;

  state.bestMove = {
    san: move.san,
    uci: `${move.from}${move.to}${move.promotion || ""}`,
    from: move.from,
    to: move.to,
    promotion: move.promotion || null,
  };
  state.pv = Array.isArray(message.pv) ? message.pv : [];
  state.scoreType = message.scoreType || null;
  state.score = typeof message.score === "number" ? message.score : null;
  state.depth = Number(message.depth) || 0;
  state.engineStatus = "loading";
  updateArrow();
  publishState();
}

function handleEngineResult(message) {
  const request = requests.get(message.requestId);
  requests.delete(message.requestId);
  if (!request) return;

  if (request.purpose === "position") {
    if (message.requestId !== currentRequestId) return;
    if (isRestrictedLiveGame()) {
      currentRequestId = null;
      state.hintsAllowed = false;
      state.bestMove = null;
      state.pv = [];
      state.scoreType = null;
      state.score = null;
      state.depth = 0;
      state.engineStatus = "paused";
      clearArrow();
      publishState();
      return;
    }
    const move = uciToSan(request.fen, message.bestMove);
    state.bestMove = move
      ? {
          san: move.san,
          uci: `${move.from}${move.to}${move.promotion || ""}`,
          from: move.from,
          to: move.to,
          promotion: move.promotion || null,
        }
      : null;
    state.pv = Array.isArray(message.pv) ? message.pv : [];
    state.scoreType = message.scoreType || null;
    state.score = typeof message.score === "number" ? message.score : null;
    state.depth = Number(message.depth) || settings.depth;
    state.engineStatus = "ready";
    updateArrow();
    publishState();

    if (pendingSacrificeCheck) {
      const candidate = pendingSacrificeCheck;
      pendingSacrificeCheck = null;
      requestAnalysis(candidate.fen, Math.max(9, settings.depth - 2), "brilliant", candidate);
    }
    return;
  }

  if (request.purpose === "brilliant") {
    if (!state.hintsAllowed || isRestrictedLiveGame()) return;
    const candidate = request.metadata;
    const found = String(message.bestMove || "").toLowerCase() === String(candidate.moveUci || "").toLowerCase();
    state.brilliant = {
      status: found ? "found" : "not-found",
      moveSan: candidate.moveSan,
      uci: candidate.moveUci,
      depth: Number(message.depth) || 0,
      scoreType: message.scoreType || null,
      score: typeof message.score === "number" ? message.score : null,
    };
    publishState();
    return;
  }

  if (request.purpose === "practice") {
    const candidate = request.metadata;
    if (message.requestId !== currentPracticeRequestId || !state.hintsAllowed || isRestrictedLiveGame() || candidate.positionFen !== state.fen) return;
    currentPracticeRequestId = null;
    const foundBest = String(candidate.moveUci || "").toLowerCase() === String(candidate.bestMoveUci || "").toLowerCase();
    const afterType = message.scoreType || null;
    const beforeType = candidate.beforeScoreType || null;
    let centipawnLoss = null;
    let grade = "Review the line";
    let detail = "The engine found a forcing line here; compare the top alternative before judging the move.";

    if (foundBest) {
      grade = "Best move";
      detail = "You found the local engine’s top choice for this position.";
    } else if (beforeType !== "mate" && afterType !== "mate" && typeof candidate.beforeScore === "number" && typeof message.score === "number") {
      centipawnLoss = Math.max(0, Math.round(candidate.beforeScore + message.score));
      if (centipawnLoss <= 50) {
        grade = "Strong";
        detail = `Only about ${centipawnLoss} centipawns from the top line — a very strong choice.`;
      } else if (centipawnLoss <= 110) {
        grade = "Sound";
        detail = `A playable move, roughly ${centipawnLoss} centipawns below the engine’s top line.`;
      } else if (centipawnLoss <= 200) {
        grade = "Inaccuracy";
        detail = `The position slips by about ${centipawnLoss} centipawns. Check the top alternative.`;
      } else if (centipawnLoss <= 350) {
        grade = "Mistake";
        detail = `This gives up about ${centipawnLoss} centipawns. The engine has a stronger continuation.`;
      } else {
        grade = "Blunder";
        detail = `The engine sees a large swing of about ${centipawnLoss} centipawns. Review the alternative.`;
      }
    }

    state.practiceResult = {
      status: "complete",
      moveSan: candidate.moveSan,
      moveUci: candidate.moveUci,
      grade,
      detail,
      centipawnLoss,
      bestMoveSan: candidate.bestMoveSan || null,
      bestMoveUci: candidate.bestMoveUci || null,
      depth: Number(message.depth) || settings.depth,
      pv: Array.isArray(message.pv) ? message.pv : [],
    };
    state.engineStatus = "ready";
    publishState();
  }
}

function handleEngineError(message) {
  const request = message.requestId ? requests.get(message.requestId) : null;
  if (message.requestId) requests.delete(message.requestId);
  if (request?.purpose === "brilliant") {
    if (!state.hintsAllowed || isRestrictedLiveGame()) return;
    state.brilliant = {
      status: "not-found",
      moveSan: request.metadata.moveSan,
      uci: request.metadata.moveUci,
    };
    if (state.bestMove) state.engineStatus = "ready";
    publishState();
    return;
  }
  if (request?.purpose === "practice") {
    if (message.requestId !== currentPracticeRequestId || request.metadata.positionFen !== state.fen || !state.hintsAllowed || isRestrictedLiveGame()) return;
    currentPracticeRequestId = null;
    state.practiceResult = {
      status: "error",
      moveSan: request.metadata.moveSan,
      message: message.message || "Could not evaluate that move.",
    };
    if (state.bestMove) state.engineStatus = "ready";
    publishState();
    return;
  }
  if (message.requestId && message.requestId !== currentRequestId) return;
  state.engineStatus = "error";
  state.engineMessage = message.message || "The local engine could not start.";
  publishState();
}

function ensureOverlay(board) {
  if (boardElement === board && overlayHost?.isConnected) return;
  overlayHost?.remove();
  boardElement = board;
  const position = getComputedStyle(board).position;
  if (position === "static") board.style.position = "relative";

  overlayHost = document.createElement("div");
  overlayHost.setAttribute("aria-hidden", "true");
  overlayHost.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;overflow:hidden;";
  const shadow = overlayHost.attachShadow({ mode: "open" });
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 1000 1000");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.style.cssText = "display:block;width:100%;height:100%;overflow:visible;";

  const fromCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  fromCircle.setAttribute("data-role", "origin");
  fromCircle.setAttribute("r", "34");
  fromCircle.setAttribute("fill", "#27bd78");
  fromCircle.setAttribute("fill-opacity", "0.24");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("data-role", "arrow");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "#27bd78");
  path.setAttribute("stroke-width", "12");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("opacity", "0.92");

  const arrowhead = document.createElementNS("http://www.w3.org/2000/svg", "path");
  arrowhead.setAttribute("data-role", "arrowhead");
  arrowhead.setAttribute("fill", "#27bd78");
  arrowhead.setAttribute("opacity", "0.98");

  svg.append(fromCircle, path, arrowhead);
  shadow.append(svg);
  (board.shadowRoot || board).append(overlayHost);
  overlaySvg = svg;
}

function squareCenter(square, flipped) {
  const file = FILES.indexOf(square?.[0]);
  const rank = Number(square?.[1]);
  if (file < 0 || rank < 1 || rank > 8) return null;
  const xIndex = flipped ? 7 - file : file;
  const yIndex = flipped ? rank - 1 : 8 - rank;
  return { x: (xIndex + 0.5) * 125, y: (yIndex + 0.5) * 125 };
}

function updateArrow() {
  if (!boardElement || !state.arrowsEnabled || !state.hintsAllowed || isRestrictedLiveGame() || practiceModeActive || state.turn !== bottomPlayerColor(boardElement) || !state.bestMove) {
    clearArrow();
    return;
  }
  ensureOverlay(boardElement);
  if (!overlaySvg) return;
  const from = squareCenter(state.bestMove.from, isFlipped(boardElement));
  const to = squareCenter(state.bestMove.to, isFlipped(boardElement));
  if (!from || !to) return clearArrow();

  const origin = overlaySvg.querySelector('[data-role="origin"]');
  const path = overlaySvg.querySelector('[data-role="arrow"]');
  const arrowhead = overlaySvg.querySelector('[data-role="arrowhead"]');
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (!distance) return clearArrow();

  const unitX = dx / distance;
  const unitY = dy / distance;
  const perpendicularX = -unitY;
  const perpendicularY = unitX;
  const headLength = Math.min(54, distance * 0.35);
  const headWidth = headLength * 0.9;
  const baseX = to.x - unitX * headLength;
  const baseY = to.y - unitY * headLength;
  const leftX = baseX + perpendicularX * headWidth / 2;
  const leftY = baseY + perpendicularY * headWidth / 2;
  const rightX = baseX - perpendicularX * headWidth / 2;
  const rightY = baseY - perpendicularY * headWidth / 2;

  origin.setAttribute("cx", String(from.x));
  origin.setAttribute("cy", String(from.y));
  path.setAttribute("d", `M ${from.x} ${from.y} L ${baseX} ${baseY}`);
  arrowhead.setAttribute("d", `M ${to.x} ${to.y} L ${leftX} ${leftY} L ${rightX} ${rightY} Z`);
  overlayHost.style.display = "block";
}

function clearArrow() {
  if (overlayHost) overlayHost.style.display = "none";
}

function publicState() {
  const restrictedLiveGame = isRestrictedLiveGame();
  const playerColor = boardElement ? bottomPlayerColor(boardElement) : state.playerColor;
  const waitingForMyTurn = state.boardDetected && state.turn !== playerColor;
  const hideMoveHints = restrictedLiveGame || waitingForMyTurn;
  return {
    boardDetected: state.boardDetected,
    gameDetected: state.gameDetected || restrictedLiveGame,
    hintsAllowed: !restrictedLiveGame && state.hintsAllowed,
    url: location.href,
    turn: state.turn,
    playerColor,
    moveNumber: state.moveNumber,
    phase: state.phase,
    fen: state.fen,
    pieces: state.pieces,
    bestMove: hideMoveHints ? null : state.bestMove,
    pv: hideMoveHints ? [] : state.pv,
    scoreType: hideMoveHints ? null : state.scoreType,
    score: hideMoveHints ? null : state.score,
    depth: hideMoveHints ? 0 : state.depth,
    engineStatus: restrictedLiveGame ? "paused" : waitingForMyTurn ? "waiting-turn" : state.engineStatus,
    engineMessage: restrictedLiveGame || waitingForMyTurn ? null : (state.engineMessage || null),
    arrowsEnabled: settings.arrowsEnabled,
    lastMove: state.lastMove,
    brilliant: restrictedLiveGame ? { status: "waiting" } : state.brilliant,
    practiceResult: restrictedLiveGame ? null : state.practiceResult,
  };
}

function publishState() {
  const message = { type: "ca:state-update", state: publicState() };
  chrome.runtime.sendMessage(message).catch(() => {});
}

let scanTimer = null;
function scheduleScan(delay = 75) {
  clearTimeout(scanTimer);
  scanTimer = setTimeout(scanBoard, delay);
}

function startPracticeReview(message, sendResponse) {
  if (!state.boardDetected || !state.hintsAllowed || isRestrictedLiveGame()) {
    sendResponse({ accepted: false, reason: "Move Lab is available on study and practice boards, not live games." });
    return;
  }
  if (message.fen !== state.fen) {
    sendResponse({ accepted: false, reason: "The board changed. Please select your move again." });
    return;
  }
  if (state.engineStatus !== "ready" || !state.bestMove || typeof state.score !== "number") {
    sendResponse({ accepted: false, reason: "Wait for the position analysis to finish first." });
    return;
  }

  const parsed = cleanUci(message.moveUci);
  if (!parsed) {
    sendResponse({ accepted: false, reason: "That move could not be read." });
    return;
  }

  let game;
  let move;
  try {
    game = new Chess(state.fen);
    move = game.move({ from: parsed.from, to: parsed.to, ...(parsed.promotion ? { promotion: parsed.promotion } : {}) });
  } catch {
    sendResponse({ accepted: false, reason: "That is not a legal move in this position." });
    return;
  }
  if (!move) {
    sendResponse({ accepted: false, reason: "That is not a legal move in this position." });
    return;
  }

  const moveUci = `${move.from}${move.to}${move.promotion || ""}`;
  const metadata = {
    positionFen: state.fen,
    moveUci,
    moveSan: move.san,
    bestMoveUci: state.bestMove.uci,
    bestMoveSan: state.bestMove.san,
    beforeScore: state.score,
    beforeScoreType: state.scoreType,
  };
  state.practiceResult = { status: "checking", moveSan: move.san };
  currentPracticeRequestId = requestAnalysis(game.fen(), settings.depth, "practice", metadata);
  publishState();
  sendResponse({ accepted: true, moveSan: move.san });
}

function scanBoard() {
  let previousPathname = null;
  try {
    previousPathname = new URL(state.url).pathname;
  } catch {
    previousPathname = null;
  }
  const routeChanged = Boolean(previousPathname && previousPathname !== location.pathname);
  if (routeChanged) {
    trackerKnown = false;
    trackedGame = new Chess();
    state.boardDetected = false;
    state.gameDetected = false;
    state.turn = "w";
    state.playerColor = "w";
    state.moveNumber = 1;
    state.phase = "Waiting for a board";
    state.fen = new Chess().fen();
    state.pieces = {};
    state.bestMove = null;
    state.pv = [];
    state.scoreType = null;
    state.score = null;
    state.depth = 0;
    state.engineStatus = "idle";
    state.lastMove = null;
    state.brilliant = { status: "waiting" };
    state.practiceResult = null;
    currentRequestId = null;
    currentPracticeRequestId = null;
    pendingSacrificeCheck = null;
    clearArrow();
    observedPathname = location.pathname;
  }

  const found = findBoard();
  if (!found) {
    const wasDetected = state.boardDetected;
    const wasAllowed = state.hintsAllowed;
    state.boardDetected = false;
    state.gameDetected = false;
    state.hintsAllowed = !isRestrictedLiveGame();
    state.url = location.href;
    state.turn = "w";
    state.playerColor = "w";
    state.moveNumber = 1;
    state.phase = "Waiting for a board";
    state.fen = new Chess().fen();
    state.pieces = {};
    state.bestMove = null;
    state.pv = [];
    state.scoreType = null;
    state.score = null;
    state.depth = 0;
    state.practiceResult = null;
    state.engineStatus = "idle";
    practiceModeActive = false;
    currentPracticeRequestId = null;
    currentRequestId = null;
    pendingSacrificeCheck = null;
    boardElement = null;
    clearArrow();
    if (wasDetected || routeChanged || wasAllowed !== state.hintsAllowed) publishState();
    return;
  }

  const board = found.element;
  const pieces = found.pieces;
  const signature = positionSignature(pieces);
  const sameBoard = state.boardDetected && state.fen && signature === positionSignature(state.pieces);
  const previousHintsAllowed = state.hintsAllowed;
  const previousPlayerColor = state.playerColor;
  const previousUrl = state.url;
  const position = buildPosition(board, pieces, signature);
  const fenChanged = position.fen !== state.fen;

  state.boardDetected = true;
  state.gameDetected = routeIsGame();
  state.hintsAllowed = !isRestrictedLiveGame();
  state.url = location.href;
  state.turn = position.turn;
  state.playerColor = bottomPlayerColor(board);
  state.moveNumber = position.moveNumber;
  state.phase = position.phase;
  state.fen = position.fen;
  state.pieces = pieces;
  state.lastMove = position.lastMove;
  if (fenChanged) {
    currentPracticeRequestId = null;
    state.practiceResult = null;
  }

  ensureOverlay(board);
  if (!state.hintsAllowed) {
    currentRequestId = null;
    currentPracticeRequestId = null;
    pendingSacrificeCheck = null;
    practiceModeActive = false;
    state.bestMove = null;
    state.pv = [];
    state.scoreType = null;
    state.score = null;
    state.depth = 0;
    state.engineStatus = "paused";
    state.practiceResult = null;
    state.brilliant = { status: "waiting" };
    clearArrow();
  } else if (fenChanged || !sameBoard || state.engineStatus === "idle" || state.engineStatus === "paused") {
    analyzeCurrentPosition(position.fen);
  } else {
    updateArrow();
  }

  if (fenChanged || !sameBoard || previousHintsAllowed !== state.hintsAllowed || previousPlayerColor !== state.playerColor || previousUrl !== state.url) publishState();
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "ca:get-state") {
    sendResponse(publicState());
    return false;
  }

  if (message?.type === "ca:practice-mode") {
    if (!state.hintsAllowed || isRestrictedLiveGame()) {
      practiceModeActive = false;
      clearArrow();
      sendResponse({ ok: false, reason: "Move Lab is paused during live games." });
      return false;
    }
    practiceModeActive = Boolean(message.enabled);
    if (practiceModeActive) clearArrow();
    else updateArrow();
    publishState();
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === "ca:practice-check") {
    startPracticeReview(message, sendResponse);
    return false;
  }

  if (message?.type === "ca:practice-reset") {
    if (state.hintsAllowed) {
      currentPracticeRequestId = null;
      state.practiceResult = null;
      publishState();
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === "ca:settings-update") {
    const previousDepth = settings.depth;
    settings = {
      arrowsEnabled: Boolean(message.settings?.arrowsEnabled),
      depth: Math.max(8, Math.min(18, Number(message.settings?.depth) || DEFAULT_SETTINGS.depth)),
    };
    state.arrowsEnabled = settings.arrowsEnabled;
    if (state.boardDetected && settings.depth !== previousDepth) {
      analyzeCurrentPosition(state.fen);
    } else {
      updateArrow();
      publishState();
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === "ca:engine-progress") {
    handleEngineProgress(message);
    return false;
  }

  if (message?.type === "ca:engine-result") {
    handleEngineResult(message);
    return false;
  }

  if (message?.type === "ca:engine-error") {
    handleEngineError(message);
    return false;
  }

  return false;
});

chrome.storage.local.get(DEFAULT_SETTINGS, (stored) => {
  settings = {
    arrowsEnabled: stored.arrowsEnabled !== false,
    depth: Math.max(8, Math.min(18, Number(stored.depth) || DEFAULT_SETTINGS.depth)),
  };
  state.arrowsEnabled = settings.arrowsEnabled;

  const observer = new MutationObserver((mutations) => {
    if (mutations.some((mutation) => mutation.type === "attributes" || mutation.type === "characterData" || mutation.addedNodes.length || mutation.removedNodes.length)) {
      scheduleScan();
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "style", "data-piece", "data-square", "data-fen", "fen", "data-position", "position", "data-turn", "data-to-move", "data-side-to-move", "data-ply", "data-san", "aria-label", "aria-current"],
  });

  window.addEventListener("popstate", () => scheduleScan(75));
  window.addEventListener("hashchange", () => scheduleScan(75));
  window.setInterval(() => {
    if (location.pathname !== observedPathname) {
      observedPathname = location.pathname;
      scheduleScan(0);
    }
  }, 500);
  scanBoard();
});
