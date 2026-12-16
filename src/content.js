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

function readBoardPieces(board) {
  const nodes = deepQueryAll(board, ".piece, [data-piece], [class*='piece']");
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
  const selector = "wc-chess-board, chess-board, cg-board, .board, [data-board], [class*='chessboard']";
  let candidates = Array.from(document.querySelectorAll(selector));

  if (!candidates.length) {
    const piece = document.querySelector(".piece, [data-piece], [class*='piece']");
    let ancestor = piece?.parentElement;
    for (let depth = 0; ancestor && depth < 6; depth += 1, ancestor = ancestor.parentElement) {
      candidates.push(ancestor);
    }
  }

  const scored = candidates
    .map((element) => {
      const rect = element.getBoundingClientRect();
      const pieces = readBoardPieces(element);
      return { element, pieces, area: rect.width * rect.height, visible: rect.width >= 100 && rect.height >= 100 };
    })
    .filter((item) => item.visible && Object.keys(item.pieces).length >= 2 && item.pieces.K && item.pieces.k)
    .sort((a, b) => b.area - a.area);

  return scored[0] || null;
}

function isFlipped(board) {
  let current = board;
  for (let depth = 0; current && depth < 5; depth += 1, current = current.parentElement) {
    const classes = String(current.className?.baseVal || current.className || "").toLowerCase();
    if (/\bflipped\b|orientation-black|board-black/.test(classes)) return true;
  }
  return false;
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
  let node = board;
  for (let depth = 0; node && depth < 5; depth += 1, node = node.parentElement) {
    for (const name of ["data-fen", "fen", "data-position", "position"]) {
      const value = node.getAttribute?.(name);
      if (!value || value.length > 180) continue;
      const fen = value.trim();
      const fenPieces = chessPiecesFromFen(fen);
      if (fenPieces && positionSignature(fenPieces) === positionSignature(pieces)) return fen;
    }
  }
  return null;
}

function activeClockColor(board) {
  const selector = '[class*="turn"], [class*="active"], [data-turn="active"], [aria-current="true"]';
  const nodes = Array.from(document.querySelectorAll(selector)).slice(0, 250);
  for (const node of nodes) {
    const classes = String(node.className?.baseVal || node.className || "").toLowerCase();
    if (!/clock-player-turn|player-turn|to-move|active-clock|data-turn/.test(classes) && node.getAttribute("data-turn") !== "active") continue;
    let scope = node;
    for (let depth = 0; scope && depth < 5; depth += 1, scope = scope.parentElement) {
      const context = `${scope.getAttribute?.("data-color") || ""} ${scope.getAttribute?.("data-side") || ""} ${scope.className?.baseVal || scope.className || ""}`.toLowerCase();
      if (/\bwhite\b|clock-white|player-white/.test(context)) return "w";
      if (/\bblack\b|clock-black|player-black/.test(context)) return "b";
      if (/player-bottom/.test(context)) return isFlipped(board) ? "b" : "w";
      if (/player-top/.test(context)) return isFlipped(board) ? "w" : "b";
    }
  }
  return null;
}

function detectTurn(board, pieces) {
  const statusText = (document.body?.innerText || "").slice(-8000);
  const explicitTurn = statusText.match(/\b(white|black)\s+(?:to\s+move|moves)\b/i);
  if (explicitTurn) return explicitTurn[1].toLowerCase() === "white" ? "w" : "b";

  const clockColor = activeClockColor(board);
  if (clockColor) return clockColor;

  const active = document.querySelector("[data-turn='white'], [data-turn='black']");
  if (active?.getAttribute("data-turn")) return active.getAttribute("data-turn")[0].toLowerCase();

  const moveNumberText = document.querySelectorAll("[data-ply], .move-text-component, [data-san]");
  if (moveNumberText.length) return moveNumberText.length % 2 ? "b" : "w";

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
  const plyValues = Array.from(document.querySelectorAll("[data-ply]"))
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
  const nodes = Array.from(document.querySelectorAll(selector)).slice(0, 500);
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
  if (signature === START_SIGNATURE && (!trackerKnown || chessSignature(trackedGame) !== START_SIGNATURE)) {
    trackedGame = new Chess();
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
    }
  }

  if (trackerKnown && signature !== chessSignature(trackedGame)) {
    const found = findMovePath(trackedGame, signature, 2);
    if (found) {
      trackedGame = found.game;
      const lastStep = found.path[found.path.length - 1];
      newMove = { beforeFen: lastStep.beforeFen, move: lastStep.move, plies: found.path.length };
    } else {
      trackerKnown = false;
    }
  }

  let fen = readPositionFenFromPage(board, pieces);
  if (trackerKnown && chessSignature(trackedGame) === signature) fen = trackedGame.fen();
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

  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  const marker = document.createElementNS("http://www.w3.org/2000/svg", "marker");
  marker.setAttribute("id", "ca-arrow-tip");
  marker.setAttribute("viewBox", "0 0 20 20");
  marker.setAttribute("refX", "17");
  marker.setAttribute("refY", "10");
  marker.setAttribute("markerWidth", "20");
  marker.setAttribute("markerHeight", "20");
  marker.setAttribute("markerUnits", "userSpaceOnUse");
  marker.setAttribute("orient", "auto");
  const tip = document.createElementNS("http://www.w3.org/2000/svg", "path");
  tip.setAttribute("d", "M 1 1 L 19 10 L 1 19 Q 5 10 1 1 Z");
  tip.setAttribute("fill", "#27bd78");
  marker.append(tip);
  defs.append(marker);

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
  path.setAttribute("marker-end", "url(#ca-arrow-tip)");
  path.setAttribute("opacity", "0.92");

  svg.append(defs, fromCircle, path);
  shadow.append(svg);
  board.append(overlayHost);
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
  if (!boardElement || !state.arrowsEnabled || !state.hintsAllowed || isRestrictedLiveGame() || practiceModeActive || !state.bestMove) {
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
  origin.setAttribute("cx", String(from.x));
  origin.setAttribute("cy", String(from.y));
  path.setAttribute("d", `M ${from.x} ${from.y} L ${to.x} ${to.y}`);
  overlayHost.style.display = "block";
}

function clearArrow() {
  if (overlayHost) overlayHost.style.display = "none";
}

function publicState() {
  const restrictedLiveGame = isRestrictedLiveGame();
  return {
    boardDetected: state.boardDetected,
    gameDetected: state.gameDetected || restrictedLiveGame,
    hintsAllowed: !restrictedLiveGame && state.hintsAllowed,
    url: location.href,
    turn: state.turn,
    moveNumber: state.moveNumber,
    phase: state.phase,
    fen: state.fen,
    pieces: state.pieces,
    bestMove: restrictedLiveGame ? null : state.bestMove,
    pv: restrictedLiveGame ? [] : state.pv,
    scoreType: restrictedLiveGame ? null : state.scoreType,
    score: restrictedLiveGame ? null : state.score,
    depth: restrictedLiveGame ? 0 : state.depth,
    engineStatus: restrictedLiveGame ? "paused" : state.engineStatus,
    engineMessage: restrictedLiveGame ? null : (state.engineMessage || null),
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
function scheduleScan(delay = 180) {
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
  const found = findBoard();
  if (!found) {
    const wasDetected = state.boardDetected;
    const wasAllowed = state.hintsAllowed;
    state.boardDetected = false;
    state.gameDetected = false;
    state.hintsAllowed = !isRestrictedLiveGame();
    state.url = location.href;
    state.turn = "w";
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
    if (wasDetected || wasAllowed !== state.hintsAllowed) publishState();
    return;
  }

  const board = found.element;
  const pieces = found.pieces;
  const signature = positionSignature(pieces);
  const sameBoard = state.boardDetected && state.fen && signature === positionSignature(state.pieces);
  const previousHintsAllowed = state.hintsAllowed;
  const previousUrl = state.url;
  const position = buildPosition(board, pieces, signature);
  const fenChanged = position.fen !== state.fen;

  state.boardDetected = true;
  state.gameDetected = routeIsGame();
  state.hintsAllowed = !isRestrictedLiveGame();
  state.url = location.href;
  state.turn = position.turn;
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

  if (fenChanged || !sameBoard || previousHintsAllowed !== state.hintsAllowed || previousUrl !== state.url) publishState();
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
    if (mutations.some((mutation) => mutation.type === "attributes" || mutation.addedNodes.length || mutation.removedNodes.length)) {
      scheduleScan();
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class", "style", "data-piece", "data-square", "data-fen", "fen", "data-position"],
  });

  window.addEventListener("popstate", () => scheduleScan(300));
  window.addEventListener("hashchange", () => scheduleScan(300));
  window.setInterval(() => {
    if (location.pathname !== observedPathname) {
      observedPathname = location.pathname;
      scheduleScan(0);
    }
  }, 1000);
  scanBoard();
});
