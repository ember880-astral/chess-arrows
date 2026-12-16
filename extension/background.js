const OFFSCREEN_URL = "offscreen.html";
let offscreenCreation = null;

async function ensureOffscreenDocument() {
  if (await chrome.offscreen.hasDocument()) return;
  if (!offscreenCreation) {
    offscreenCreation = chrome.offscreen
      .createDocument({
        url: OFFSCREEN_URL,
        reasons: ["WORKERS"],
        justification: "Run the bundled Stockfish worker locally to analyze chess positions.",
      })
      .finally(() => {
        offscreenCreation = null;
      });
  }
  await offscreenCreation;
}

function sendToTab(tabId, message) {
  if (typeof tabId !== "number") return;
  chrome.tabs.sendMessage(tabId, message).catch(() => {});
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target === "ca-background" && message.type === "ca:engine-progress") {
    const { target, ...progress } = message;
    sendToTab(message.tabId, progress);
    return false;
  }

  if (message?.target === "ca-background" && message.type === "ca:engine-result") {
    const { target, ...result } = message;
    sendToTab(message.tabId, result);
    return false;
  }

  if (message?.target === "ca-background" && message.type === "ca:engine-error") {
    const { target, ...error } = message;
    if (typeof message.tabId === "number") sendToTab(message.tabId, error);
    return false;
  }

  if (message?.type !== "ca:analyze") return false;

  const tabId = sender.tab?.id;
  if (typeof tabId !== "number") {
    sendResponse({ accepted: false, reason: "No Chess.com tab is associated with this request." });
    return false;
  }

  ensureOffscreenDocument()
    .then(() =>
      chrome.runtime.sendMessage({
        ...message,
        target: "ca-engine",
        tabId,
      }),
    )
    .catch((error) => {
      sendToTab(tabId, {
        type: "ca:engine-error",
        requestId: message.requestId,
        message: error instanceof Error ? error.message : "Could not start the local engine.",
      });
    });

  sendResponse({ accepted: true });
  return false;
});
