import { Chess } from "chess.js";
import { DRAW_PUZZLES } from "./draw-lab-data.js";

const DEFAULT_SETTINGS = { arrowsEnabled: true, depth: 11, solvedPuzzles: [] };
const PIECE_SYMBOLS = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};
const START_FEN = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";

let settings = { ...DEFAULT_SETTINGS };
let solvedPuzzles = [];
let activeTabId = null;
let isDemo = !globalThis.chrome?.tabs;
let activeView = "home";
let currentState = emptyState();
let puzzleIndex = 0;
let puzzleGame = null;
let selectedSquare = null;
let puzzleSolved = false;
let practiceGame = null;
let selectedPracticeSquare = null;
let selectedPracticeMove = null;
let practiceFeedback = "Tap one of your pieces, then a legal destination.";
let practiceSubmitting = false;

function emptyState() {
  return {
    boardDetected: false,
    gameDetected: false,
    hintsAllowed: true,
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
    arrowsEnabled: settings.arrowsEnabled,
    lastMove: null,
    brilliant: { status: "waiting" },
    practiceResult: null,
  };
}

function demoState() {
  return {
    boardDetected: true,
    gameDetected: false,
    hintsAllowed: true,
    turn: "b",
    playerColor: "b",
    moveNumber: 1,
    phase: "Opening",
    fen: START_FEN,
    pieces: {},
    bestMove: { san: "c5", uci: "c7c5", from: "c7", to: "c5" },
    pv: ["c7c5", "g1f3", "d7d6", "d2d4"],
    scoreType: "cp",
    score: 18,
    depth: 12,
    engineStatus: "ready",
    arrowsEnabled: settings.arrowsEnabled,
    lastMove: { san: "e4", from: "e2", to: "e4", uci: "e2e4" },
    brilliant: { status: "no-candidate", moveSan: "e4" },
    practiceResult: null,
  };
}

function storageGet(defaults) {
  if (!globalThis.chrome?.storage?.local) {
    try {
      return Promise.resolve({ ...defaults, ...JSON.parse(localStorage.getItem("chess-arrows-settings") || "{}") });
    } catch {
      return Promise.resolve(defaults);
    }
  }
  return new Promise((resolve) => chrome.storage.local.get(defaults, resolve));
}

function storageSet(values) {
  if (!globalThis.chrome?.storage?.local) {
    const previous = JSON.parse(localStorage.getItem("chess-arrows-settings") || "{}");
    localStorage.setItem("chess-arrows-settings", JSON.stringify({ ...previous, ...values }));
    return Promise.resolve();
  }
  return new Promise((resolve) => chrome.storage.local.set(values, resolve));
}

function loadActiveTabState() {
  if (isDemo) {
    currentState = demoState();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs?.[0];
      if (!tab?.id || !/https:\/\/(www\.)?chess\.com\//i.test(tab.url || "")) {
        currentState = emptyState();
        resolve();
        return;
      }

      activeTabId = tab.id;
      chrome.tabs.sendMessage(tab.id, { type: "ca:practice-mode", enabled: false }, () => void chrome.runtime.lastError);
      chrome.tabs.sendMessage(tab.id, { type: "ca:get-state" }, (response) => {
        const error = chrome.runtime.lastError;
        if (!error && response) currentState = response;
        else currentState = emptyState();
        resolve();
      });
    });
  });
}

function init() {
  storageGet(DEFAULT_SETTINGS).then(async (stored) => {
    settings = {
      arrowsEnabled: stored.arrowsEnabled !== false,
      depth: Math.max(8, Math.min(18, Number(stored.depth) || DEFAULT_SETTINGS.depth)),
      solvedPuzzles: Array.isArray(stored.solvedPuzzles) ? stored.solvedPuzzles : [],
    };
    solvedPuzzles = settings.solvedPuzzles;
    await loadActiveTabState();
    renderHome();
    bindEvents();
    window.addEventListener("pagehide", () => {
      if (activeView === "practice") setPracticeMode(false);
    });
    if (globalThis.chrome?.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener((message) => {
        if (message?.type !== "ca:state-update" || (activeTabId && message.state?.url && !message.state.url.startsWith("https://www.chess.com") && !message.state.url.startsWith("https://chess.com"))) return;
        currentState = message.state;
        renderHome();
        if (activeView === "brilliant") renderBrilliant();
        if (activeView === "practice") renderPractice();
      });
    }
  });
}

function bindEvents() {
  document.querySelector(".brand")?.addEventListener("click", (event) => {
    event.preventDefault();
    showView("home");
  });
  document.querySelectorAll("[data-go-home]").forEach((button) => button.addEventListener("click", () => showView("home")));
  document.getElementById("arrow-toggle")?.addEventListener("click", toggleArrow);
  document.getElementById("open-draw")?.addEventListener("click", openDrawLab);
  document.getElementById("open-practice")?.addEventListener("click", openPracticeLab);
  document.getElementById("open-brilliant")?.addEventListener("click", () => showView("brilliant"));
  document.getElementById("puzzle-reset")?.addEventListener("click", resetPuzzle);
  document.getElementById("puzzle-next")?.addEventListener("click", nextPuzzle);
  document.getElementById("practice-reset")?.addEventListener("click", resetPracticeChoice);
  document.getElementById("practice-check")?.addEventListener("click", submitPracticeMove);
  const depthSlider = document.getElementById("depth-slider");
  depthSlider?.addEventListener("input", () => {
    document.getElementById("depth-value").textContent = depthSlider.value;
  });
  depthSlider?.addEventListener("change", updateDepth);
}

async function updateDepth(event) {
  settings.depth = Math.max(8, Math.min(16, Number(event.currentTarget.value) || DEFAULT_SETTINGS.depth));
  await storageSet({ depth: settings.depth });
  updateContentSettings();
  renderHome();
}

function updateContentSettings() {
  if (isDemo || !activeTabId) return;
  chrome.tabs.sendMessage(activeTabId, {
    type: "ca:settings-update",
    settings: { arrowsEnabled: settings.arrowsEnabled, depth: settings.depth },
  }, () => void chrome.runtime.lastError);
}

async function toggleArrow() {
  settings.arrowsEnabled = !settings.arrowsEnabled;
  currentState.arrowsEnabled = settings.arrowsEnabled;
  await storageSet({ arrowsEnabled: settings.arrowsEnabled });
  updateContentSettings();
  renderHome();
}

function showView(view) {
  const previousView = activeView;
  if (previousView === "practice" && view !== "practice") setPracticeMode(false);
  activeView = view;
  document.getElementById("home-view").hidden = view !== "home";
  document.getElementById("draw-view").hidden = view !== "draw";
  document.getElementById("practice-view").hidden = view !== "practice";
  document.getElementById("brilliant-view").hidden = view !== "brilliant";
  if (view === "home") renderHome();
  if (view === "draw") renderPuzzle();
  if (view === "practice") {
    setPracticeMode(true);
    initializePracticePosition();
    renderPractice();
  }
  if (view === "brilliant") renderBrilliant();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setPracticeMode(enabled) {
  if (isDemo || !activeTabId || currentState.hintsAllowed === false) return;
  chrome.tabs.sendMessage(activeTabId, { type: "ca:practice-mode", enabled }, () => void chrome.runtime.lastError);
}

function renderHome() {
  const pill = document.getElementById("connection-pill");
  const connectionLabel = document.getElementById("connection-label");
  const phaseBadge = document.getElementById("phase-badge");
  const arrowToggle = document.getElementById("arrow-toggle");
  if (!pill) return;

  pill.classList.remove("is-connected", "is-loading", "is-error", "is-preview", "is-paused");
  if (isDemo) {
    pill.classList.add("is-preview");
    connectionLabel.textContent = "PREVIEW MODE";
  } else if (currentState.boardDetected && currentState.hintsAllowed === false) {
    pill.classList.add("is-paused");
    connectionLabel.textContent = "LIVE PLAY · HINTS OFF";
  } else if (currentState.boardDetected) {
    pill.classList.add("is-connected");
    connectionLabel.textContent = currentState.gameDetected ? "PRACTICE GAME" : "STUDY BOARD";
  } else if (currentState.engineStatus === "error") {
    pill.classList.add("is-error");
    connectionLabel.textContent = "ENGINE ISSUE";
  } else {
    connectionLabel.textContent = "OPEN CHESS.COM";
  }

  document.getElementById("position-status-label").textContent = currentState.hintsAllowed === false
    ? "LIVE GAME · HINTS PAUSED"
    : (currentState.gameDetected ? "PRACTICE POSITION" : (currentState.boardDetected ? "STUDY POSITION" : "POSITION"));
  phaseBadge.textContent = currentState.boardDetected
    ? (currentState.hintsAllowed === false ? "Hints paused" : (currentState.phase || "Position"))
    : "No board";
  arrowToggle?.setAttribute("aria-pressed", String(settings.arrowsEnabled && currentState.hintsAllowed !== false));
  if (arrowToggle) arrowToggle.disabled = currentState.hintsAllowed === false;
  const practiceCard = document.getElementById("open-practice");
  if (practiceCard) {
    practiceCard.disabled = !currentState.boardDetected || currentState.hintsAllowed === false;
    const practiceSubline = practiceCard.querySelector(".training-copy small");
    if (practiceSubline) {
      practiceSubline.textContent = currentState.hintsAllowed === false
        ? "Available only on study and practice boards."
        : "Choose a move, then get a local quality check.";
    }
  }
  const depthSlider = document.getElementById("depth-slider");
  const depthValue = document.getElementById("depth-value");
  if (depthSlider) depthSlider.value = String(settings.depth);
  if (depthValue) depthValue.textContent = String(settings.depth);
  const boardElement = document.getElementById("mini-board");
  renderMiniBoard(boardElement, currentState.fen, currentState.turn, {
    orientation: currentState.playerColor || currentState.turn,
    move: currentState.bestMove,
    showArrow: Boolean(settings.arrowsEnabled && currentState.hintsAllowed !== false && currentState.bestMove),
    interactive: false,
  });

  document.getElementById("best-move").textContent = currentState.hintsAllowed === false ? "—" : (currentState.bestMove?.san || "—");
  const moveCaption = document.getElementById("move-caption");
  const engineLabel = document.getElementById("engine-label");
  if (!currentState.boardDetected && !isDemo) {
    moveCaption.textContent = "Open a Chess.com board to connect";
    engineLabel.textContent = "READY WHEN YOU ARE";
  } else if (currentState.hintsAllowed === false) {
    moveCaption.textContent = "Move hints are paused during live Chess.com games.";
    engineLabel.textContent = "STUDY MODE ONLY";
  } else if (currentState.engineStatus === "waiting-turn") {
    moveCaption.textContent = "Opponent to move · arrows are for your bottom side only";
    engineLabel.textContent = "WAITING FOR YOUR TURN";
  } else if (currentState.engineStatus === "loading") {
    const sideToMove = currentState.turn === "w" ? "White to move" : "Black to move";
    moveCaption.textContent = `${sideToMove} · Stockfish is reading the position…`;
    engineLabel.textContent = "ANALYZING";
    pill.classList.add("is-loading");
    if (!isDemo) connectionLabel.textContent = "ENGINE THINKING";
  } else if (currentState.engineStatus === "error") {
    moveCaption.textContent = currentState.engineMessage || "Local engine unavailable";
    engineLabel.textContent = "ENGINE OFFLINE";
    pill.classList.add("is-error");
    if (!isDemo) connectionLabel.textContent = "ENGINE ISSUE";
  } else if (currentState.bestMove) {
    moveCaption.textContent = `${currentState.turn === "w" ? "White" : "Black"} to move · top engine idea`;
    engineLabel.textContent = "ENGINE IDEA";
  } else {
    moveCaption.textContent = "Waiting for an engine line";
    engineLabel.textContent = "LOCAL ENGINE";
  }

  document.getElementById("eval-value").textContent = formatEvaluation(currentState);
  document.getElementById("depth-label").textContent = `DEPTH ${currentState.depth || "—"}`;
  document.getElementById("pv-text").textContent = currentState.hintsAllowed === false
    ? "Open an analysis board to study engine lines."
    : currentState.engineStatus === "waiting-turn"
      ? "An engine arrow will appear when your side at the bottom is to move."
      : (formatPrincipalVariation(currentState) || "Open a Chess.com board to start.");
  document.getElementById("draw-progress").textContent = `${solvedPuzzles.length} / ${DRAW_PUZZLES.length}`;

  const brilliant = currentState.brilliant || {};
  const brilliantHeadline = document.getElementById("brilliant-headline");
  const brilliantSubline = document.getElementById("brilliant-subline");
  if (brilliant.status === "found") {
    brilliantHeadline.textContent = `Brilliant move: ${brilliant.moveSan || "!"}`;
    brilliantSubline.textContent = "The engine agrees this sacrifice is best.";
  } else if (brilliant.status === "checking") {
    brilliantHeadline.textContent = "Checking a sacrifice…";
    brilliantSubline.textContent = `${brilliant.moveSan || "Last move"} is under the microscope.`;
  } else if (brilliant.status === "not-found") {
    brilliantHeadline.textContent = "Sacrifice checked";
    brilliantSubline.textContent = `${brilliant.moveSan || "That move"} was not the engine’s top choice.`;
  } else if (brilliant.status === "no-candidate") {
    brilliantHeadline.textContent = "No sacrifice yet";
    brilliantSubline.textContent = "Radar checks quiet moves that offer material.";
  } else {
    brilliantHeadline.textContent = "Find the hidden sacrifice";
    brilliantSubline.textContent = "Checks a sacrifice against the local engine.";
  }
}

function formatEvaluation(position) {
  if (position.scoreType === "mate" && typeof position.score === "number") {
    return `M${Math.abs(position.score)}`;
  }
  if (typeof position.score !== "number") return "—";
  const score = position.score / 100;
  const whiteScore = position.turn === "b" ? -score : score;
  return `${whiteScore > 0 ? "+" : ""}${whiteScore.toFixed(1)}`;
}

function formatPrincipalVariation(position) {
  if (!position.fen || !Array.isArray(position.pv) || !position.pv.length) return "";
  try {
    const game = new Chess(position.fen);
    const san = [];
    for (const uci of position.pv.slice(0, 6)) {
      const match = String(uci).match(/^([a-h][1-8])([a-h][1-8])([qrbn])?/i);
      if (!match) break;
      const move = game.move({ from: match[1].toLowerCase(), to: match[2].toLowerCase(), ...(match[3] ? { promotion: match[3].toLowerCase() } : {}) });
      if (!move) break;
      san.push(move.san);
    }
    return san.join("  ·  ");
  } catch {
    return "";
  }
}

function renderMiniBoard(container, fen, turn, options = {}) {
  if (!container) return;
  const { interactive = false, onSquareClick, selected = null, move = null, showArrow = false, orientation = turn } = options;
  let game;
  try {
    game = new Chess(fen || new Chess().fen());
  } catch {
    game = new Chess();
  }

  container.querySelectorAll(".board-square").forEach((square) => square.remove());
  const arrow = container.querySelector(".mini-arrow");
  if (arrow) arrow.classList.toggle("is-hidden", !showArrow || !move);
  const flipped = orientation === "b";
  const board = game.board();

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const file = flipped ? 7 - col : col;
      const rank = flipped ? row + 1 : 8 - row;
      const squareName = `${"abcdefgh"[file]}${rank}`;
      const piece = board[8 - rank][file];
      const square = document.createElement(interactive ? "button" : "div");
      if (interactive) square.type = "button";
      square.className = `board-square ${(row + col) % 2 === 0 ? "light" : "dark"}${selected === squareName ? " selected" : ""}`;
      square.dataset.square = squareName;
      square.setAttribute("aria-label", `${squareName}${piece ? ` ${piece.color === "w" ? "white" : "black"} ${piece.type}` : " empty"}`);
      if (interactive) square.addEventListener("click", () => onSquareClick?.(squareName));
      if (piece) {
        const glyph = document.createElement("span");
        const symbol = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
        glyph.className = `piece-glyph${piece.color === "b" ? " black-piece" : ""}`;
        glyph.textContent = PIECE_SYMBOLS[symbol];
        square.append(glyph);
      }
      container.append(square);
    }
  }

  if (arrow && move && showArrow) {
    const from = miniSquareCenter(move.from, flipped);
    const to = miniSquareCenter(move.to, flipped);
    const origin = arrow.querySelector("#mini-arrow-origin");
    const path = arrow.querySelector("#mini-arrow-path");
    origin?.setAttribute("cx", String(from.x));
    origin?.setAttribute("cy", String(from.y));
    path?.setAttribute("d", `M ${from.x} ${from.y} L ${to.x} ${to.y}`);
  }
}

function miniSquareCenter(square, flipped) {
  const file = "abcdefgh".indexOf(square[0]);
  const rank = Number(square[1]);
  return {
    x: ((flipped ? 7 - file : file) + 0.5) * 100,
    y: ((flipped ? rank - 1 : 8 - rank) + 0.5) * 100,
  };
}

function openDrawLab() {
  const firstUnsolved = DRAW_PUZZLES.findIndex((puzzle) => !solvedPuzzles.includes(puzzle.id));
  puzzleIndex = firstUnsolved >= 0 ? firstUnsolved : 0;
  resetPuzzle();
  showView("draw");
}

function openPracticeLab() {
  if (!currentState.boardDetected || currentState.hintsAllowed === false) return;
  showView("practice");
}

function initializePracticePosition() {
  if (!currentState.fen) {
    practiceGame = null;
    return;
  }
  try {
    practiceGame = new Chess(currentState.fen);
  } catch {
    practiceGame = null;
  }
  selectedPracticeSquare = null;
  selectedPracticeMove = null;
  practiceSubmitting = false;
  practiceFeedback = currentState.hintsAllowed === false
    ? "Move Lab is unavailable during live play."
    : "Tap one of your pieces, then a legal destination.";
}

function renderPractice() {
  const view = document.getElementById("practice-view");
  if (!view) return;
  const locked = !currentState.boardDetected || currentState.hintsAllowed === false;
  view.classList.toggle("practice-view-locked", locked);
  document.getElementById("practice-locked").hidden = !locked;
  if (locked) {
    setPracticeMode(false);
    document.getElementById("practice-locked").querySelector("strong").textContent = currentState.hintsAllowed === false
      ? "Move Lab is paused in live games."
      : "Open a study board to begin.";
    document.getElementById("practice-locked").querySelector("p").textContent = currentState.hintsAllowed === false
      ? "Open a Chess.com analysis board or practice position to use this trainer."
      : "Load a Chess.com analysis or practice position, then open Move Lab.";
    return;
  }

  if (!practiceGame) initializePracticePosition();
  renderMiniBoard(document.getElementById("practice-board"), currentState.fen, currentState.turn, {
    orientation: currentState.playerColor || currentState.turn,
    interactive: true,
    selected: selectedPracticeSquare,
    move: selectedPracticeMove,
    onSquareClick: selectPracticeSquare,
  });
  const board = document.getElementById("practice-board");
  board.style.pointerEvents = practiceSubmitting ? "none" : "auto";
  board.style.opacity = practiceSubmitting ? ".72" : "1";
  const choiceLabel = document.getElementById("practice-choice");
  choiceLabel.textContent = selectedPracticeMove
    ? `${selectedPracticeMove.san} · ${selectedPracticeMove.uci}`
    : "Choose a piece and destination";
  const status = document.getElementById("practice-status");
  status.classList.remove("is-correct", "is-wrong");
  status.querySelector("span:last-child").textContent = practiceFeedback;
  status.querySelector(".status-mark").textContent = practiceSubmitting ? "…" : "✦";

  const result = currentState.practiceResult;
  const resultVisible = result && (!selectedPracticeMove || result.moveSan === selectedPracticeMove.san);
  const resultPanel = document.getElementById("practice-result");
  resultPanel.hidden = !resultVisible;
  if (resultVisible) renderPracticeResult(result);

  const resetButton = document.getElementById("practice-reset");
  resetButton.disabled = practiceSubmitting;
  const check = document.getElementById("practice-check");
  check.disabled = !selectedPracticeMove || practiceSubmitting || currentState.engineStatus !== "ready" || !currentState.bestMove;
  if (practiceSubmitting || result?.status === "checking") {
    check.innerHTML = 'Checking… <span aria-hidden="true">◌</span>';
  } else {
    check.innerHTML = 'Check my move <span aria-hidden="true">→</span>';
  }
}

function renderPracticeResult(result) {
  const tag = document.getElementById("practice-grade-tag");
  const grade = document.getElementById("practice-grade");
  const detail = document.getElementById("practice-detail");
  const alternative = document.getElementById("practice-alternative");
  tag.classList.remove("is-brilliant", "is-checking");

  if (result.status === "checking") {
    tag.textContent = "ANALYZING";
    tag.classList.add("is-checking");
    grade.textContent = "Checking…";
    detail.textContent = "The local engine is looking at the position after your move.";
    alternative.textContent = "";
    return;
  }
  if (result.status === "error") {
    tag.textContent = "ENGINE ISSUE";
    grade.textContent = "Try again";
    detail.textContent = result.message || "The local engine could not finish this review.";
    alternative.textContent = "";
    return;
  }

  tag.textContent = result.grade === "Best move" ? "TOP CHOICE" : "MOVE REVIEW";
  if (result.grade === "Best move" || result.grade === "Strong" || result.grade === "Sound") tag.classList.add("is-brilliant");
  grade.textContent = result.grade || "Reviewed";
  detail.textContent = result.detail || "Review the engine’s alternative.";

  const line = formatPrincipalVariation(currentState);
  if (result.bestMoveSan && result.bestMoveSan !== result.moveSan) {
    alternative.innerHTML = `<strong>Top alternative: ${escapeHtml(result.bestMoveSan)}</strong>${line ? ` · ${escapeHtml(line)}` : ""}`;
  } else if (result.bestMoveSan) {
    alternative.innerHTML = `<strong>You found ${escapeHtml(result.bestMoveSan)}.</strong>${line ? ` · ${escapeHtml(line)}` : ""}`;
  } else {
    alternative.textContent = "";
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>\"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;",
  }[character]));
}

function selectPracticeSquare(square) {
  if (practiceSubmitting || !practiceGame || currentState.hintsAllowed === false) return;
  const piece = practiceGame.get(square);
  if (!selectedPracticeSquare) {
    if (!piece || piece.color !== practiceGame.turn()) {
      practiceFeedback = `Select a ${practiceGame.turn() === "w" ? "white" : "black"} piece first.`;
      renderPractice();
      return;
    }
    selectedPracticeSquare = square;
    practiceFeedback = "Now choose a legal destination square.";
    renderPractice();
    return;
  }

  if (selectedPracticeSquare === square) {
    selectedPracticeSquare = null;
    selectedPracticeMove = null;
    practiceFeedback = "Tap one of your pieces, then a legal destination.";
    renderPractice();
    return;
  }

  if (piece?.color === practiceGame.turn()) {
    selectedPracticeSquare = square;
    selectedPracticeMove = null;
    practiceFeedback = "Now choose a legal destination square.";
    renderPractice();
    return;
  }

  const candidates = practiceGame.moves({ square: selectedPracticeSquare, verbose: true }).filter((move) => move.to === square);
  const move = candidates.find((candidate) => candidate.promotion === "q") || candidates[0];
  if (!move) {
    selectedPracticeSquare = null;
    selectedPracticeMove = null;
    practiceFeedback = "That destination is not legal. Choose another move.";
    renderPractice();
    return;
  }

  selectedPracticeMove = {
    san: move.san,
    uci: `${move.from}${move.to}${move.promotion || ""}`,
    from: move.from,
    to: move.to,
  };
  selectedPracticeSquare = move.from;
  practiceFeedback = `Selected ${move.san}. Check it when you’re ready.`;
  clearPracticeResult();
  renderPractice();
}

function clearPracticeResult() {
  currentState.practiceResult = null;
  if (!isDemo && activeTabId) {
    chrome.tabs.sendMessage(activeTabId, { type: "ca:practice-reset" }, () => void chrome.runtime.lastError);
  }
}

function resetPracticeChoice() {
  selectedPracticeSquare = null;
  selectedPracticeMove = null;
  practiceSubmitting = false;
  practiceFeedback = "Tap one of your pieces, then a legal destination.";
  clearPracticeResult();
  renderPractice();
}

function submitPracticeMove() {
  if (!selectedPracticeMove) return;
  const submittedMove = { ...selectedPracticeMove };
  if (currentState.hintsAllowed === false) {
    practiceFeedback = "Move Lab is paused during live games.";
    renderPractice();
    return;
  }
  if (currentState.engineStatus !== "ready" || !currentState.bestMove) {
    practiceFeedback = "Wait for the current position’s engine line first.";
    renderPractice();
    return;
  }

  if (isDemo) {
    currentState.practiceResult = {
      status: "complete",
      moveSan: submittedMove.san,
      grade: submittedMove.uci === currentState.bestMove.uci ? "Best move" : "Sound",
      detail: "Preview mode: install the extension to run a real local engine review.",
      bestMoveSan: currentState.bestMove.san,
      bestMoveUci: currentState.bestMove.uci,
    };
    practiceFeedback = "Move checked in the UI preview.";
    renderPractice();
    return;
  }

  if (!activeTabId) {
    practiceFeedback = "Open a Chess.com study board to connect the local engine.";
    renderPractice();
    return;
  }

  practiceSubmitting = true;
  practiceFeedback = `Checking ${selectedPracticeMove.san} against the local engine…`;
  currentState.practiceResult = { status: "checking", moveSan: selectedPracticeMove.san };
  renderPractice();
  chrome.tabs.sendMessage(activeTabId, {
    type: "ca:practice-check",
    fen: currentState.fen,
    moveUci: submittedMove.uci,
  }, (response) => {
    const error = chrome.runtime.lastError;
    practiceSubmitting = false;
    if (error) {
      practiceFeedback = "Could not reach the Chess Arrows content script. Reload the Chess.com tab.";
      currentState.practiceResult = { status: "error", moveSan: submittedMove.san, message: practiceFeedback };
    } else if (!response?.accepted) {
      practiceFeedback = response?.reason || "This move could not be checked.";
      currentState.practiceResult = null;
    } else {
      practiceFeedback = `${response.moveSan || submittedMove.san} submitted for local review.`;
    }
    renderPractice();
  });
}

function renderPuzzle() {
  const puzzle = DRAW_PUZZLES[puzzleIndex];
  if (!puzzle) return;
  document.getElementById("puzzle-count").textContent = `${puzzleIndex + 1} / ${DRAW_PUZZLES.length}`;
  document.getElementById("puzzle-title").textContent = puzzle.title;
  document.getElementById("puzzle-prompt").textContent = puzzle.prompt;
  document.getElementById("puzzle-explanation").textContent = puzzleSolved
    ? puzzle.explanation
    : "A stalemate is a draw: the player to move has no legal move, but their king is not in check.";

  const next = document.getElementById("puzzle-next");
  next.disabled = !puzzleSolved;
  next.innerHTML = puzzleIndex === DRAW_PUZZLES.length - 1 ? 'Finish lab <span aria-hidden="true">→</span>' : 'Next puzzle <span aria-hidden="true">→</span>';

  const status = document.getElementById("puzzle-status");
  status.classList.toggle("is-correct", puzzleSolved);
  status.classList.remove("is-wrong");
  status.querySelector("span:last-child").textContent = puzzleSolved
    ? "Excellent save — stalemate, and the half-point is yours."
    : "Tap a piece, then its destination square.";
  status.querySelector(".status-mark").textContent = puzzleSolved ? "✓" : "✦";

  renderMiniBoard(document.getElementById("puzzle-board"), puzzleGame?.fen() || puzzle.fen, "b", {
    interactive: true,
    selected: selectedSquare,
    onSquareClick: selectPuzzleSquare,
  });
}

function resetPuzzle() {
  const puzzle = DRAW_PUZZLES[puzzleIndex];
  if (!puzzle) return;
  puzzleGame = new Chess(puzzle.fen);
  selectedSquare = null;
  puzzleSolved = solvedPuzzles.includes(puzzle.id);
  if (puzzleSolved) {
    const move = puzzleGame.moves({ verbose: true }).find((candidate) => `${candidate.from}${candidate.to}${candidate.promotion || ""}` === puzzle.answer);
    if (move) puzzleGame.move(move);
  }
  renderPuzzle();
}

function selectPuzzleSquare(square) {
  if (puzzleSolved || !puzzleGame) return;
  const piece = puzzleGame.get(square);
  if (!selectedSquare) {
    if (!piece || piece.color !== puzzleGame.turn()) {
      showPuzzleFeedback("Choose a black piece to move.", "wrong");
      return;
    }
    selectedSquare = square;
    renderPuzzle();
    return;
  }

  if (selectedSquare === square) {
    selectedSquare = null;
    renderPuzzle();
    return;
  }

  if (piece?.color === puzzleGame.turn()) {
    selectedSquare = square;
    renderPuzzle();
    return;
  }

  const legalMove = puzzleGame.moves({ square: selectedSquare, verbose: true })
    .find((candidate) => candidate.to === square);
  if (!legalMove) {
    selectedSquare = null;
    renderPuzzle();
    showPuzzleFeedback("That square is not a legal destination. Try a different move.", "wrong");
    return;
  }

  const uci = `${legalMove.from}${legalMove.to}${legalMove.promotion || ""}`;
  if (uci !== DRAW_PUZZLES[puzzleIndex].answer) {
    selectedSquare = null;
    renderPuzzle();
    showPuzzleFeedback("Legal move — but White still has an escape. Look for the stalemate net.", "wrong");
    return;
  }

  puzzleGame.move(legalMove);
  selectedSquare = null;
  puzzleSolved = true;
  if (!solvedPuzzles.includes(DRAW_PUZZLES[puzzleIndex].id)) {
    solvedPuzzles = [...solvedPuzzles, DRAW_PUZZLES[puzzleIndex].id];
    settings.solvedPuzzles = solvedPuzzles;
    storageSet({ solvedPuzzles });
  }
  renderPuzzle();
  document.getElementById("draw-progress").textContent = `${solvedPuzzles.length} / ${DRAW_PUZZLES.length}`;
}

function showPuzzleFeedback(message, kind) {
  const status = document.getElementById("puzzle-status");
  status.classList.toggle("is-wrong", kind === "wrong");
  status.classList.remove("is-correct");
  status.querySelector("span:last-child").textContent = message;
  status.querySelector(".status-mark").textContent = kind === "wrong" ? "↻" : "✦";
}

function nextPuzzle() {
  if (!puzzleSolved) return;
  if (puzzleIndex >= DRAW_PUZZLES.length - 1) {
    showView("home");
    return;
  }
  puzzleIndex += 1;
  resetPuzzle();
}

function renderBrilliant() {
  const result = currentState.brilliant || { status: "waiting" };
  const title = document.getElementById("brilliant-title");
  const copy = document.getElementById("brilliant-copy");
  const tag = document.getElementById("brilliant-tag");
  const move = document.getElementById("brilliant-move");
  const detail = document.getElementById("brilliant-detail");
  tag.classList.remove("is-brilliant", "is-checking");

  if (result.status === "found") {
    title.innerHTML = 'A brilliant move<br /><em>was hiding here.</em>';
    copy.textContent = "The move offered material and matched the local engine’s top choice.";
    tag.textContent = "BRILLIANT CANDIDATE";
    tag.classList.add("is-brilliant");
    move.textContent = `${result.moveSan || "?"} ✳`;
    detail.textContent = `Stockfish selected this move at depth ${result.depth || "—"}. The radar found a sound sacrifice.`;
  } else if (result.status === "checking") {
    title.innerHTML = 'A sacrifice is<br /><em>under review.</em>';
    copy.textContent = "The local engine is checking whether the offered material was the best idea.";
    tag.textContent = "ANALYZING";
    tag.classList.add("is-checking");
    move.textContent = result.moveSan || "…";
    detail.textContent = "The candidate will appear here when the engine finishes its line.";
  } else if (result.status === "not-found") {
    title.innerHTML = 'Good try.<br /><em>Keep looking.</em>';
    copy.textContent = "The move offered material, but the engine preferred another continuation.";
    tag.textContent = "NOT CONFIRMED";
    move.textContent = result.moveSan || "?";
    detail.textContent = "The radar only celebrates sacrifices that also match the local engine’s top move.";
  } else if (result.status === "no-candidate") {
    title.innerHTML = 'A brilliant move<br /><em>starts with a sacrifice.</em>';
    copy.textContent = "No quiet material offer in the last move was ready for a brilliant check.";
    tag.textContent = currentState.lastMove?.san ? "MOVE CHECKED" : "WAITING";
    move.textContent = result.moveSan || currentState.lastMove?.san || "—";
    detail.textContent = currentState.lastMove?.san
      ? `${currentState.lastMove.san} was tracked. The radar looks for a quiet move that puts material en prise.`
      : "Play a move on the board. The radar checks candidate sacrifices as the position changes.";
  } else {
    title.innerHTML = 'A brilliant move<br /><em>starts with a sacrifice.</em>';
    copy.textContent = "The radar watches for a quiet sacrifice, then checks whether Stockfish agrees it was the best move.";
    tag.textContent = "WAITING";
    move.textContent = "—";
    detail.textContent = "Play a move on the board. Candidate sacrifices are checked against the local engine.";
  }
}

init();
