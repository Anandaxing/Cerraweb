import { getFaviconUrl, aggregateUsage, formatDuration, generateSlicing } from "./utils.js";

const totalEl = document.getElementById("total-time");
const listEl = document.getElementById("domain-list");
const ringEl = document.getElementById("ring");
const ringTotalEl = document.getElementById("ring-total");
const legendEl = document.getElementById("legend");
const RING_COLORS = [
  "var(--ring-1)",
  "var(--ring-2)",
  "var(--ring-3)",
  "var(--ring-4)",
];
const OTHER_LABEL = "Other sites";
let cachedUsageByDate = {};
let currentRange = "today";

// Ring diagram and legend: today's top 3 websites plus the rest
function renderOverview() {
  const totals = aggregateUsage(cachedUsageByDate, "today");
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const segments = generateSlicing(entries);
  const otherMs = entries.slice(3).reduce((sum, [, ms]) => sum + ms, 0);
  const totalMs = entries.reduce((sum, [, ms]) => sum + ms, 0);

  if (otherMs > 0) segments.push({ domain: OTHER_LABEL, ms: otherMs });

  ringTotalEl.textContent = formatDuration(totalMs);
  legendEl.innerHTML = "";

  if (totalMs === 0) {
    ringEl.style.background = "var(--ring-empty)";
    const li = document.createElement("li");
    li.textContent = "No browsing activity recorded today";
    legendEl.appendChild(li);
    return;
  }

  let acc = 0;
  const stops = segments.map((seg, i) => {
    const start = (acc / totalMs) * 100;
    acc += seg.ms;
    const end = (acc / totalMs) * 100;
    return `${RING_COLORS[i]} ${start}% ${end}%`;
  });
  ringEl.style.background = `conic-gradient(from -90deg, ${stops.join(", ")})`;

  segments.forEach((seg, i) => {
    const li = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = `legend-dot dot-${i + 1}`;
    const name = document.createElement("span");
    name.textContent = seg.domain;
    const value = document.createElement("span");
    value.className = "legend-value";
    value.textContent = formatDuration(seg.ms);
    li.append(dot, name, value);
    legendEl.appendChild(li);
  });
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
        <h2 align="center">No browsing activity recorded for this period</h2>
      </li>
    `;
    return;
  }

  let index = 1;
  for (const [domain, ms] of entries) {
    const widthPct = Math.max(2, Math.round((ms / maxMs) * 100));
    const li = document.createElement("li");
    li.classList.add("ranking-row");
    li.innerHTML = `
      <span class="rank-number">${index++}</span>
        <div class="activity-site">
          <img src="${getFaviconUrl(domain) ?? "/assets/img-placeholder.svg"}" alt="site-icon" class="site-icon" />
          <span class="site-name">${domain}</span>
        </div>
        <span class="site-duration"></span>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${widthPct}%"></div>
          </div>
        `;
    li.querySelector(".site-duration").textContent = formatDuration(ms);
    listEl.appendChild(li);
  }
}

async function init() {
  try {
    await chrome.runtime.sendMessage({ type: "FLUSH_USAGE" });
  } catch {
    // Ignore if no active session is running
  }

  try {
    const { usageByDate = {} } = await chrome.storage.local.get("usageByDate");
    cachedUsageByDate = usageByDate;
  } catch (err) {
    console.error("Failed to load usage data:", err);
    cachedUsageByDate = {};
  }
  renderOverview();
  render();
}

// Reload the page to flush and show the latest usage
document.getElementById("reloadBtn").addEventListener("click", () => {
  location.reload();
});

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