const DEFAULTS = {
  endpointKey: "google",
  refreshMs: 1000,
  colorsEnabled: true,
  enabled: true
};

const isExtensionContext =
  typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

const storage = {
  async get(keys) {
    if (isExtensionContext) {
      return chrome.storage.local.get(keys);
    }
    const result = {};
    for (const key in keys) {
      const val = localStorage.getItem(key);
      if (val !== null) {
        try {
          result[key] = JSON.parse(val);
        } catch {
          result[key] = val;
        }
      } else {
        result[key] = keys[key];
      }
    }
    return result;
  },
  async set(items) {
    if (isExtensionContext) {
      return chrome.storage.local.set(items);
    }
    for (const key in items) {
      localStorage.setItem(key, JSON.stringify(items[key]));
    }
  }
};

const endpointEl = document.getElementById("endpointKey");
const refreshEl = document.getElementById("refreshMs");
const colorsEl = document.getElementById("colorsEnabled");
const statusEl = document.getElementById("status");
const powerBtn = document.getElementById("togglePower");
const cardEl = document.querySelector(".card");

let statusTimeout = null;
let isEnabled = true;

async function saveSettings() {
  await storage.set({
    endpointKey: endpointEl.value,
    refreshMs: Number(refreshEl.value),
    colorsEnabled: colorsEl.checked
  });
}

async function savePowerState() {
  if (isExtensionContext && chrome.runtime?.sendMessage) {
    await chrome.runtime.sendMessage({
      type: "LIVEPING_SET_ENABLED",
      enabled: isEnabled
    });
  } else {
    await storage.set({ enabled: isEnabled });
  }
}

async function flashSaved() {
  statusEl.textContent = "Saved";
  statusEl.classList.add("show");

  if (statusTimeout) clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => {
    statusEl.classList.remove("show");
  }, 800);
}

async function load() {
  const stored = await storage.get(DEFAULTS);

  endpointEl.value = stored.endpointKey;
  refreshEl.value = String(stored.refreshMs);
  colorsEl.checked = stored.colorsEnabled;
  isEnabled = stored.enabled;

  updatePowerUI();
}

function updatePowerUI() {
  if (isEnabled) {
    powerBtn.classList.remove("off");
    cardEl.classList.remove("disabled");
    endpointEl.disabled = false;
    refreshEl.disabled = false;
    colorsEl.disabled = false;
  } else {
    powerBtn.classList.add("off");
    cardEl.classList.add("disabled");
    endpointEl.disabled = true;
    refreshEl.disabled = true;
    colorsEl.disabled = true;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  await load();

  endpointEl.addEventListener("change", async () => {
    await saveSettings();
    await flashSaved();
  });

  refreshEl.addEventListener("change", async () => {
    await saveSettings();
    await flashSaved();
  });

  colorsEl.addEventListener("change", async () => {
    await saveSettings();
    await flashSaved();
  });

  powerBtn.addEventListener("click", async () => {
    isEnabled = !isEnabled;
    updatePowerUI();
    await savePowerState();
    
    statusEl.textContent = isEnabled ? "Turned ON" : "Turned OFF";
    statusEl.classList.add("show");

    if (statusTimeout) clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => {
      statusEl.classList.remove("show");
    }, 800);
  });
});
