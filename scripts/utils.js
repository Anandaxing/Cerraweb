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
  if (!Number.isFinite(ms) || ms <= 0) return "0m";

  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);

  if (hours > 0) return `${hours}hr ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return "<1m";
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
    <span class="site-duration"></span>
  `;
  componentHTML.querySelector(".site-duration").textContent = formatDuration(duration);
  return componentHTML;
}

export function generateSlicing(entries, start = 0, end = 3) {
  return entries.slice(start, end).map(([domain, ms]) => ({ domain, ms }));
}

export async function renderMostUsedDomains(className = "activity-list") {
  const { usageByDate = {} } = await chrome.storage.local.get("usageByDate");
  const totals = aggregateUsage(usageByDate, "today");
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const segments = generateSlicing(entries);
  const parent = document.createElement("div");
  parent.classList.add(className);

  if (segments.length === 0) {
    parent.innerHTML = `   
    <li class="notFoundContainer" style="list-style-type: none">
      <div>
        <div>
          <svg xmlns="http://www.w3.org/2000/svg" class="icon" style="width: 64px;height: 64px;vertical-align: middle;fill: #888;overflow: hidden;" version="1.1" viewBox="0 0 1024 1024"><path d="M494.933333 53.333333h-1.450666c-70.442667 0-125.312 0-169.301334 3.584-44.672 3.669333-80.938667 11.178667-113.578666 27.818667a288 288 0 0 0-125.866667 125.866667c-16.64 32.64-24.149333 68.906667-27.818667 113.578666-3.584 43.989333-3.584 98.858667-3.584 169.301334V530.517333c0 70.442667 0 125.312 3.584 169.301334 3.669333 44.672 11.178667 80.938667 27.818667 113.578666a288 288 0 0 0 125.866667 125.866667c32.64 16.64 68.906667 24.149333 113.578666 27.818667 43.989333 3.584 98.858667 3.584 169.301334 3.584H530.517333c70.442667 0 125.312 0 169.301334-3.584 44.672-3.669333 80.938667-11.178667 113.578666-27.818667a288 288 0 0 0 125.866667-125.866667c16.64-32.64 24.149333-68.906667 27.818667-113.578666 3.584-43.989333 3.584-98.858667 3.584-169.301334V493.482667c0-70.442667 0-125.312-3.584-169.301334-3.669333-44.672-11.178667-80.938667-27.818667-113.578666a288 288 0 0 0-125.866667-125.866667c-32.64-16.64-68.906667-24.149333-113.578666-27.818667-43.989333-3.584-98.858667-3.584-169.301334-3.584H494.933333zM239.658667 141.738667c22.101333-11.264 49.066667-17.706667 89.728-21.034667 41.088-3.328 93.312-3.370667 165.546666-3.370667h34.133334c72.192 0 124.458667 0 165.546666 3.413334 40.704 3.285333 67.626667 9.728 89.770667 20.992a224 224 0 0 1 97.877333 97.92c11.264 22.101333 17.706667 49.066667 21.034667 89.728 3.328 41.088 3.370667 93.312 3.370667 165.546666v34.133334c0 72.192 0 124.458667-3.413334 165.546666-3.285333 40.704-9.728 67.626667-20.992 89.770667a224 224 0 0 1-97.877333 97.877333c-22.144 11.264-49.066667 17.706667-89.770667 21.034667-41.088 3.328-93.354667 3.370667-165.546666 3.370667h-34.133334c-72.234667 0-124.458667 0-165.546666-3.413334-40.704-3.285333-67.626667-9.728-89.728-20.992a224 224 0 0 1-97.92-97.877333c-11.264-22.144-17.706667-49.066667-21.034667-89.770667-3.328-41.088-3.370667-93.354667-3.370667-165.546666v-34.133334c0-72.234667 0-124.458667 3.413334-165.546666 3.285333-40.704 9.728-67.626667 20.992-89.728a224 224 0 0 1 97.92-97.92z m384.298666 224.512a32 32 0 0 0-53.248 0L426.666667 582.314667l-58.709334-88.064A32 32 0 0 0 341.333333 480H256a32 32 0 0 0 0 64h68.224l75.818667 113.749333a32 32 0 0 0 53.248 0L597.333333 441.685333l58.709334 88.064a32 32 0 0 0 26.624 14.250667h85.333333a32 32 0 0 0 0-64h-68.224l-75.818667-113.749333z" /></svg>
        </div>
        <h2>
          No activities!
        </h2>
        <p>
          You currently don't have any activities today
        </p>
      </div>
    </li>`;
    return parent;
  }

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

export function renderEmptyList() {
  const list = document.createElement("li");
  list.classList.add("notFoundContainer");
  list.innerHTML = `
      <div>
        <div>
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-shield-lock preview-icon"><path d="M20 9.807V6a1 1 0 0 0-1-1c-2 0-4.49-1.19-6.24-2.72a1.17 1.17 0 0 0-1.52 0C9.5 3.8 7 5 5 5a1 1 0 0 0-1 1v7c0 3.88 2.107 6.254 5 7.796"/><path d="M19 17v-2a2 2 0 0 0-4 0v2"/><rect x="13" y="17" width="8" height="5" rx="1"/></svg>
        </div>
        <h2>
          No blocked sites yet!
        </h2>
        <p>
          Add a distracting website to start staying focused.
        </p>
      </div>`;
  return list;
}
