const DEFAULTS = {
  endpointMode: "preset",
  endpointKey: "google",
  refreshMs: 2000,
  colorsEnabled: true,
  enabled: true
};

const ENDPOINTS = {
  google: {
    label: "Google",
    url: "https://www.gstatic.com/generate_204"
  },
  cloudflare: {
    label: "Cloudflare",
    url: "https://developers.cloudflare.com/"
  },
  github: {
    label: "GitHub",
    url: "https://github.com"
  }
};

let settings = { ...DEFAULTS };
let timerId = null;
let loopVersion = 0;
let history = [];
let fetchController = null;
let currentTarget = null;
let currentTabIsActive = true;

function extractTarget(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.protocol.startsWith("http")) return null;
    return {
      label: parsed.hostname,
      url: parsed.origin
    };
  } catch {
    return null;
  }
}

async function updateCurrentTarget() {
  const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const tab = tabs[0];
  
  if (!tab) {
    currentTabIsActive = false;
    if (settings.endpointMode === "current") {
      chrome.action.setTitle({ title: "LivePing\nStatus: No active window" });
    }
    return;
  }
  
  currentTabIsActive = true;
  const prevUrl = currentTarget?.url;
  currentTarget = extractTarget(tab.url);

  if (prevUrl !== currentTarget?.url) {
    history = [];
    chrome.runtime.sendMessage({ type: "LIVEPING_TARGET_CHANGED" }).catch(() => {});
    if (settings.endpointMode === "current") {
      startLoop();
    }
  }
}

function getPingColor(ping) {
  if (ping <= 20) return "#00e676";
  if (ping <= 50) return "#4caf50";
  if (ping <= 100) return "#ffeb3b";
  if (ping <= 199) return "#ff9800";
  return "#f44336";
}

function average(values) {
  return Math.round(values.reduce((sum, n) => sum + n, 0) / values.length);
}

function drawIcon(text, color) {
  const sizes = [16, 32];
  const imageData = {};

  for (const size of sizes) {
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, size, size);

    const fontSize = Math.floor(size * 0.68);
    ctx.font = `700 ${fontSize}px "Roboto Condensed", "Arial Narrow", Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.lineWidth = Math.max(1, Math.ceil(size / 16));
    ctx.strokeStyle = "#000000";
    ctx.strokeText(text, size / 2, size / 2 + 1);

    ctx.fillStyle = color;
    ctx.fillText(text, size / 2, size / 2 + 1);

    imageData[size] = ctx.getImageData(0, 0, size, size);
  }

  chrome.action.setIcon({ imageData });
}

async function measurePing(url) {
  fetchController = new AbortController();
  const start = performance.now();

  try {
    await fetch(`${url}?t=${Date.now()}`, {
      cache: "no-store",
      mode: "no-cors",
      signal: fetchController.signal
    });

    return Math.round(performance.now() - start);
  } catch (err) {
    if (err?.name === "AbortError") return null;
    console.error("LivePing fetch failed:", err);
    return null;
  } finally {
    fetchController = null;
  }
}

async function update() {
  let endpoint = null;
  if (settings.endpointMode === "current") {
    endpoint = currentTarget;
  } else {
    endpoint = ENDPOINTS[settings.endpointKey] ?? ENDPOINTS.google;
  }

  if (!settings.enabled) {
    chrome.action.setTitle({
      title: `LivePing\nStatus: disabled\nEndpoint: ${endpoint?.label || "None"}`
    });
    drawIcon("OFF", "#7c7c7c");
    return;
  }

  if (settings.endpointMode === "current" && !currentTabIsActive) {
    chrome.action.setTitle({
      title: `LivePing\nStatus: No active window`
    });
    return;
  }

  if (settings.endpointMode === "current" && !endpoint) {
    chrome.action.setTitle({
      title: `LivePing\nStatus: Unsupported page`
    });
    drawIcon("---", "#9e9e9e");
    return;
  }

  const ping = await measurePing(endpoint.url);

  let text = "ERR";
  let color = "#9e9e9e";

  if (ping !== null) {
    history.push(ping);
    if (history.length > 10) history.shift();

    text = String(Math.min(ping, 999));
    color = settings.colorsEnabled ? getPingColor(ping) : "#cfcfcf";
  }

  const avg = history.length ? average(history) : null;

  chrome.action.setTitle({
    title:
      ping === null
        ? `LivePing\nStatus: offline\nEndpoint: ${endpoint.label}`
        : `LivePing\nCurrent: ${ping} ms\nAverage: ${avg} ms\nEndpoint: ${endpoint.label}\nRefresh: ${settings.refreshMs} ms`
  });

  drawIcon(text, color);
}

function stopLoop() {
  if (timerId) {
    clearTimeout(timerId);
    timerId = null;
  }

  if (fetchController) {
    fetchController.abort();
    fetchController = null;
  }
}

async function loop(version) {
  if (version !== loopVersion) return;
  if (!settings.enabled) return;

  await update();

  if (version === loopVersion) {
    timerId = setTimeout(() => loop(version), settings.refreshMs);
  }
}

function startLoop() {
  stopLoop();
  loopVersion++;

  if (!settings.enabled) {
    let label = "None";
    if (settings.endpointMode === "current") {
      label = currentTarget?.label || "None";
    } else {
      label = (ENDPOINTS[settings.endpointKey] ?? ENDPOINTS.google).label;
    }
    chrome.action.setTitle({
      title: `LivePing\nStatus: disabled\nEndpoint: ${label}`
    });
    drawIcon("OFF", "#7c7c7c");
    return;
  }

  loop(loopVersion);
}

async function loadSettings() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  settings = { ...DEFAULTS, ...stored };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "LIVEPING_SET_ENABLED") {
    settings.enabled = Boolean(message.enabled);
    chrome.storage.local.set({ enabled: settings.enabled }).then(() => {
      startLoop();
      sendResponse({ ok: true });
    });
    return true;
  }
  if (message?.type === "LIVEPING_GET_CURRENT_TARGET") {
    sendResponse(currentTarget || { label: "No website selected" });
    return true;
  }
});

loadSettings().then(() => {
  updateCurrentTarget();
  startLoop();
});

chrome.runtime.onInstalled.addListener(async () => {
  await loadSettings();
  startLoop();
});

chrome.runtime.onStartup.addListener(async () => {
  await loadSettings();
  startLoop();
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== "local") return;

  if (
    changes.endpointMode ||
    changes.endpointKey ||
    changes.refreshMs ||
    changes.colorsEnabled ||
    changes.enabled
  ) {
    const stored = await chrome.storage.local.get(DEFAULTS);
    settings = { ...DEFAULTS, ...stored };
    updateCurrentTarget();
    startLoop();
  }
});

chrome.tabs.onActivated.addListener(updateCurrentTarget);
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) updateCurrentTarget();
});
chrome.windows.onFocusChanged.addListener(updateCurrentTarget);
