const ENGINE_URL = chrome.runtime.getURL(
  "vendor/stockfish/stockfish-19-lite-single.js",
);

let worker;
let engineReady = false;
let activeRequest = null;
let pendingRequest = null;

function notifyBackground(message) {
  chrome.runtime.sendMessage({ target: "ca-background", ...message }).catch(() => {});
}

function startEngine() {
  try {
    worker = new Worker(ENGINE_URL);
  } catch (error) {
    const failed = pendingRequest;
    pendingRequest = null;
    notifyBackground({
      type: "ca:engine-error",
      ...(failed ? { tabId: failed.tabId, requestId: failed.requestId } : {}),
      message: error instanceof Error ? error.message : "Could not start Stockfish.",
    });
    return;
  }

  worker.addEventListener("message", (event) => handleEngineLine(String(event.data ?? "")));
  worker.addEventListener("error", (event) => {
    const failedRequests = [activeRequest, pendingRequest].filter(Boolean);
    activeRequest = null;
    pendingRequest = null;
    engineReady = false;
    worker?.terminate();
    worker = null;
    for (const failed of failedRequests) {
      notifyBackground({
        type: "ca:engine-error",
        tabId: failed.tabId,
        requestId: failed.requestId,
        message: event.message || "The local engine stopped unexpectedly.",
      });
    }
  });
  worker.postMessage("uci");
}

function handleEngineLine(line) {
  if (line === "uciok") {
    worker.postMessage("setoption name Threads value 1");
    worker.postMessage("setoption name Hash value 32");
    worker.postMessage("isready");
    return;
  }

  if (line === "readyok") {
    engineReady = true;
    if (pendingRequest && !activeRequest) runRequest(takePendingRequest());
    return;
  }

  if (!activeRequest) return;

  if (line.startsWith("info ")) {
    captureInfo(line);
    return;
  }

  const bestMove = line.match(/^bestmove\s+(\S+)(?:\s+ponder\s+(\S+))?/);
  if (!bestMove) return;

  const completed = activeRequest;
  const result = {
    type: "ca:engine-result",
    tabId: completed.tabId,
    requestId: completed.requestId,
    bestMove: bestMove[1],
    ponder: bestMove[2] || null,
    depth: completed.info.depth || completed.depth,
    scoreType: completed.info.scoreType || null,
    score: completed.info.score ?? null,
    pv: completed.info.pv || [],
  };

  activeRequest = null;
  notifyBackground(result);

  const next = takePendingRequest();
  if (next && engineReady) runRequest(next);
}

function captureInfo(line) {
  const depthMatch = line.match(/\bdepth\s+(\d+)/);
  const depth = depthMatch ? Number(depthMatch[1]) : 0;
  const multiPvMatch = line.match(/\bmultipv\s+(\d+)/);
  if (multiPvMatch && Number(multiPvMatch[1]) !== 1) return;
  if (depth < (activeRequest.info.depth || 0)) return;

  const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
  const pvMatch = line.match(/\bpv\s+(.+)$/);
  activeRequest.info = {
    depth,
    scoreType: scoreMatch?.[1] || activeRequest.info.scoreType || null,
    score: scoreMatch ? Number(scoreMatch[2]) : activeRequest.info.score,
    pv: pvMatch ? pvMatch[1].trim().split(/\s+/) : activeRequest.info.pv,
  };

  const bestMove = activeRequest.info.pv?.[0];
  if (bestMove && depth >= 2 && depth > (activeRequest.lastProgressDepth || 0)) {
    activeRequest.lastProgressDepth = depth;
    notifyBackground({
      type: "ca:engine-progress",
      tabId: activeRequest.tabId,
      requestId: activeRequest.requestId,
      bestMove,
      depth,
      scoreType: activeRequest.info.scoreType,
      score: activeRequest.info.score,
      pv: activeRequest.info.pv,
    });
  }
}

function takePendingRequest() {
  const request = pendingRequest;
  pendingRequest = null;
  return request;
}

function runRequest(request) {
  if (!request) return;
  activeRequest = { ...request, info: { depth: 0, pv: [] } };
  worker.postMessage(`position fen ${request.fen}`);
  worker.postMessage(`go depth ${request.depth}`);
}

function queueRequest(request) {
  if (!worker) {
    pendingRequest = request;
    startEngine();
    return;
  }

  if (!engineReady || activeRequest) {
    pendingRequest = request;
    if (activeRequest) worker.postMessage("stop");
    return;
  }

  runRequest(request);
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.target !== "ca-engine" || message.type !== "ca:analyze") return;
  if (typeof message.tabId !== "number" || typeof message.requestId !== "string") return;
  if (typeof message.fen !== "string" || message.fen.length > 180) return;

  const depth = Math.max(8, Math.min(18, Number(message.depth) || 11));
  queueRequest({
    tabId: message.tabId,
    requestId: message.requestId,
    fen: message.fen,
    depth,
  });
});

startEngine();
