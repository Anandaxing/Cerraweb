const IDLE_SECONDS = 60;

function extractDomain(url) {
  if (!url) return null;
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "http:" && protocol !== "https:") return null;
    return hostname.replace(/^www\./i, "").toLowerCase();
  } catch (err) {
    console.error("Error: ", err);
    return null;
  }
}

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

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function flushSession() {
  const { activeSession } = await chrome.storage.session.get("activeSession");
  if (!activeSession) return;

  const elapsedMs = Date.now() - activeSession.startTime;

  if (elapsedMs > 0) {
    const today = getTodayKey();
    const { usageByDate = {} } = await chrome.storage.local.get("usageByDate");
    const dayData = usageByDate[today] ?? {};
    dayData[activeSession.domain] = (dayData[activeSession.domain] ?? 0) + elapsedMs;
    usageByDate[today] = dayData;

    await chrome.storage.local.set({ usageByDate });
    console.log(`[Cerraweb] saved +${Math.round(elapsedMs / 1000)}s for ${activeSession.domain}`);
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

// Set how many seconds of inactivity counts as idle
chrome.idle.setDetectionInterval(IDLE_SECONDS);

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