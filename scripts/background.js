import { getTodayKey, extractDomain } from "./utils.js";

const IDLE_SECONDS = 60;
const ALARM_NAME = "flush-usage";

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
    console.log(`[Cerraweb] saved +${Math.round(elapsedMs / 1000)}s for ${activeSession.domain}`);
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
  console.log(`[Cerraweb] tracking: ${domain}`);
}

// Runs when the user switch to another tab
chrome.tabs.onActivated.addListener(() => {
  syncActiveTab();
});


// Runs when the active tab navigates to a new URL
chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (tab.active && changeInfo.url) {
    syncActiveTab();
  }
});

// Runs when you switch away from chrome or focus a chrome view
chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    console.log("[Cerraweb] Left Chrome - Pausing");
    flushSession();
  } else {
    syncActiveTab();
  }
});

// Runs when you go AFK, lock your screen, or come back
chrome.idle.onStateChanged.addListener((state) => {
  if (state === "active") {
    console.log("[Cerraweb] User active - resuming");
    syncActiveTab();
  } else {
    console.log(`[Cerraweb] User ${state} - pausing`);
    flushSession();
  }
});

function initTracker() {
  chrome.idle.setDetectionInterval(IDLE_SECONDS);
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
  syncActiveTab();
}

// Runs when the extension is installed/reloaded or when chrome starts 
chrome.runtime.onInstalled.addListener(initTracker);
chrome.runtime.onStartup.addListener(initTracker);

// Runs every 1 minute to save ongoing single-tab sessions 
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    flushSession(true);
  }
});

// Lets activity.html request an immediate save before reading usageByDate
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "FLUSH_USAGE") {
    flushSession(true).then(() => { sendResponse({ ok: true }) });
    return true; // Keeps the message channel open for async sendResponse
  }
});