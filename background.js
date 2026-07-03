const DEFAULTS = {
  endpointKey: "google",
  refreshMs: 1000,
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
    url: "https://1.1.1.1/cdn-cgi/trace"
  },
  github: {
    label: "GitHub",
    url: "https://github.com/favicon.ico"
  }
};

let settings = { ...DEFAULTS };
let timerId = null;
let history = [];
let fetchController = null;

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
  const endpoint = ENDPOINTS[settings.endpointKey] ?? ENDPOINTS.google;

  if (!settings.enabled) {
    chrome.action.setTitle({
      title: `LivePing\nStatus: disabled\nEndpoint: ${endpoint.label}`
    });
    drawIcon("OFF", "#7c7c7c");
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
    clearInterval(timerId);
    timerId = null;
  }

  if (fetchController) {
    fetchController.abort();
    fetchController = null;
  }
}

function startLoop() {
  stopLoop();

  if (!settings.enabled) {
    chrome.action.setTitle({
      title: `LivePing\nStatus: disabled\nEndpoint: ${(ENDPOINTS[settings.endpointKey] ?? ENDPOINTS.google).label}`
    });
    drawIcon("OFF", "#7c7c7c");
    return;
  }

  update();
  timerId = setInterval(update, settings.refreshMs);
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
});

loadSettings().then(() => {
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
    changes.endpointKey ||
    changes.refreshMs ||
    changes.colorsEnabled ||
    changes.enabled
  ) {
    const stored = await chrome.storage.local.get(DEFAULTS);
    settings = { ...DEFAULTS, ...stored };
    startLoop();
  }
});
