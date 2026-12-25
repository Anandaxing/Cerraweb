export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function extractDomain(url) {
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

export function formatDuration(ms) {
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);

  if (hours > 0) return `${hours}hr ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `1m`;
}

export function getFaviconUrl(domain, size = 32) {
  const url = new URL(chrome.runtime.getURL("/_favicon/"));
  url.searchParams.set("pageUrl", `https://${domain}`);
  url.searchParams.set("size", size.toString());
  return url.toString();
}

function generateMostUsedDomain(icon, domain, duration) {
  const componentHTML = document.createElement("div");
  componentHTML.classList.add("activity-row");
  componentHTML.innerHTML = `
    <div class="activity-site">
      <div class="site-icon placeholder-icon">
        <img src="${icon ?? "../assets/img-placeholder.svg"}" alt="domain-icon">
      </div>
      <span class="site-name">${domain}</span>
    </div>
    <span class="site-duration">${formatDuration(duration)}</span>
  `;
  return componentHTML;
}

export async function renderMostUsedDomains(className = "activity-list") {
  const { usageByDate = {} } = await chrome.storage.local.get("usageByDate");
  const totals = aggregateUsage(usageByDate, "today");
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const segments = entries.slice(0, 3).map(([domain, ms]) => ({ domain, ms }));
  const parent = document.createElement("div");
  parent.classList.add(className);

  segments.forEach((seg) => {
    const childComponent = generateMostUsedDomain(
      getFaviconUrl(seg.domain),
      seg.domain,
      seg.ms,
    );
    parent.append(childComponent);
  });

  return parent;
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

export function aggregateUsage(usageByDate, range) {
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

export function simplifyDomain(url) {
  return url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0];
}

export function removeDomainRegex(domain) {
  return domain
    .replace(/^\^https\?:\/\/\(www\\\\?\.\)\?/, "")
    .replace(/\(\[\/\?#\]\|\$\)$/, "")
    .replaceAll("\\", "");
}
