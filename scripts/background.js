import { getTodayKey, extractDomain } from "./utils.js";

const IDLE_SECONDS = 60;
const ALARM_NAME = "flush-usage";
const RETENTION_DAYS = 30;

async function syncActiveTab() {
  await flushSession();

  const idleState = await chrome.idle.queryState(IDLE_SECONDS);
  if (idleState !== "active") return;
  
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const domain = extractDomain(tab?.url);

  if (domain) {
    await startSession(domain);
  }
}

async function flushSession(keepRunning = false) {
  const { activeSession } = await chrome.storage.session.get("activeSession");
  if (!activeSession) return;

  const now = Date.now();
  const elapsedMs = now - activeSession.startTime;

  if (elapsedMs > 0) {
    const today = getTodayKey();
    const { usageByDate = {} } = await chrome.storage.local.get("usageByDate");
    const dayData = usageByDate[today] ?? {};
    dayData[activeSession.domain] = (dayData[activeSession.domain] ?? 0) + elapsedMs;
    usageByDate[today] = dayData;

    await chrome.storage.local.set({ usageByDate });
  }

  if (keepRunning) {
    await chrome.storage.session.set({
      activeSession: { domain: activeSession.domain, startTime: now }
    });
    return;
  }
  await chrome.storage.session.remove("activeSession");
}

async function startSession(domain) {
  await chrome.storage.session.set({
    activeSession: { domain, startTime: Date.now() }
  });
}

async function runSafely(label, fn) {
  try {
    await fn();
  } catch (err) {
    console.error(`[background] ${label} failed:`, err);
  }
}

function getCutOffDateKey(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function rollupAndPruneUsage(days = RETENTION_DAYS) {
  const { usageByDate = {} } = await chrome.storage.local.get("usageByDate");
  const cutOffKey = getCutOffDateKey(days);
  let changed = false;

  for (const dateKey of Object.keys(usageByDate)) {
    if (dateKey < cutOffKey) {
      // Delete the old daily entry
      delete usageByDate[dateKey]
      changed = true;
    }
  }

  if (changed) {
    await chrome.storage.local.set({ usageByDate });
  }
}

// Runs when the user switch to another tab
chrome.tabs.onActivated.addListener(() => {
  runSafely("tabs.onActivated", syncActiveTab);
});


// Runs when the active tab navigates to a new URL
chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (tab.active && changeInfo.url) {
    runSafely("tabs.onUpdated", syncActiveTab);
  }
});

// Runs when you switch away from chrome or focus a chrome view
chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    runSafely("windows.onFocusChanged", flushSession);
  } else {
    runSafely("windows.onFocusChanged", syncActiveTab);
  }
});

// Runs when you go AFK, lock your screen, or come back
chrome.idle.onStateChanged.addListener((state) => {
  if (state === "active") {
    runSafely("idle.onStateChanged", syncActiveTab);
  } else {
    runSafely("idle.onStateChanged", flushSession);
  }
});

function initTracker() {
  runSafely("initTracker", async () => {
    chrome.idle.setDetectionInterval(IDLE_SECONDS);
    await chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
    await rollupAndPruneUsage();
    await syncActiveTab();
  });
}

// Runs when the extension is installed/reloaded or when chrome starts 
chrome.runtime.onInstalled.addListener(initTracker);
chrome.runtime.onStartup.addListener(initTracker);

// Runs every 1 minute to save ongoing single-tab sessions 
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    runSafely("alarms.onAlarm", () => flushSession(true));
  }
});

// Lets activity.html request an immediate save before reading usageByDate
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "FLUSH_USAGE") {
    flushSession(true)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => {
        console.error("[background] FLUSH_USAGE failed:", err);
        sendResponse({ ok: false, error: err?.message ?? String(err) });
      });
    return true; // Keeps the message channel open for async sendResponse
  }
});