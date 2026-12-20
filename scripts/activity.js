import { getTodayKey } from "./utils.js";

const totalEl = document.getElementById("total-time");
const listEl = document.getElementById("domain-list");
let cachedUsageByDate = {};
let currentRange = "today";

function formatDuration(ms) {
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);

  if (hours > 0) return `${hours}hr ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `1m`;
}

function getLast7DateKeys() {
  const keys = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    keys.push(`${y}-${m}-${day}`);
  }
  return keys;
}

function aggregateUsage(usageByDate, range) {
  const totals = {};
  let dateKeys = [];

  if (range === "today") {
    dateKeys = [getTodayKey()];
  } else if (range === "7d") {
    dateKeys = getLast7DateKeys();
  } else {
    dateKeys = Object.keys(usageByDate);
  }

  for (const key of dateKeys) {
    const dayData = usageByDate[key];
    if (!dayData) continue;

    for (const [domain, ms] of Object.entries(dayData)) {
      totals[domain] = (totals[domain] ?? 0) + ms;
    }
  }

  return totals;
}

function render() {
  const totals = aggregateUsage(cachedUsageByDate, currentRange);
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const totalMs = entries.reduce((sum, [, ms]) => sum + ms, 0);
  const maxMs = entries[0]?.[1] || 1;

  totalEl.textContent = `Total: ${formatDuration(totalMs)}`;
  listEl.innerHTML = "";

  if (entries.length === 0) {
    listEl.innerHTML = `
      <li>
        <h1>No browsing activity recorded for this period</li>
      </li>
    `;
    return;
  }

  for (const [domain, ms] of entries) {
    const widthPct = Math.max(2, Math.round((ms / maxMs) * 100));
    const li = document.createElement("li");
    li.innerHTML = `
          <div class="row">
            <span class="domain">${domain}</span>
            <span class="time">${formatDuration(ms)}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${widthPct}%"></div>
          </div>
        `;
    listEl.appendChild(li);
  }
}

async function init() {
  try {
    await chrome.runtime.sendMessage({ type: "FLUSH_USAGE" });
  } catch {
    // Ignore if no active session is running
  }

  const { usageByDate = {} } = await chrome.storage.local.get("usageByDate");
  cachedUsageByDate = usageByDate;  
  render();
}

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentRange = btn.dataset.range;
    document.querySelectorAll(".filter-btn").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    render();
  });
});

init();