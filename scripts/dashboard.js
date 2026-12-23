//
import { reloadCount } from "./counter.js";
import { renderMostUsedDomains } from "./utils.js";

const mainListContainer = document.getElementById("main-list-container");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const activityContainer = document.getElementById("activityContainer");

export function createListComponent(rule) {
  const listHTML = document.createElement("li");
  listHTML.setAttribute("data-key", rule.id);
  listHTML.classList.add("list-tag");
  listHTML.innerHTML = `
      <div class="rule-fields">
        <div class="rule-field">
          <input id="input-url-${rule.id}" type="text" placeholder=" " value="${rule.condition.regexFilter
            .replace(/^\^https\?:\/\/\(www\\\\?\.\)\?/, "")
            .replace(/\(\[\/\?#\]\|\$\)$/, "")
            .replaceAll("\\", "")}" />
          <label for="input-url-${rule.id}">Blocked *</label>
        </div>
        <div class="rule-field">
          <input id="redirect-url-${rule.id}" type="text" placeholder=" " value="${rule.action?.redirect?.url ?? ""}" />
          <label for="redirect-url-${rule.id}">Redirect</label>
        </div>
      </div>
      <div class="rule-actions">
        <button class="delete-btn poppins-semibold">Delete</button>
        <button class="save-btn poppins-semibold" disabled>Save</button>
      </div>
    `;
  return listHTML;
}

export async function loadURL(rules = null) {
  if (!rules) rules = await chrome.declarativeNetRequest.getDynamicRules();
  reloadCount(0);
  clearMainListContainer();

  if (rules.length === 0) {
    const list = renderEmptyList();
    mainListContainer.append(list);
    return;
  }
  
  rules.map((rule) => {
    let listHTML = createListComponent(rule);
    mainListContainer.prepend(listHTML);
    reloadCount();
  });
}

function getNgrams(text, n = 3) {
  const grams = new Set();
  for (let i = 0; i < text.length - n; i++) {
    grams.add(text.slice(i, i + n));
  }
  return grams;
}

function scoreMatch(query, targetURL, n = 3) {
  if (!query) return 1;
  if (query.length <= n) {
    return targetURL.includes(query) ? 1 : 0;
  }

  const queryGrams = getNgrams(query);
  const targetGrams = getNgrams(targetURL);

  let hits = 0;
  for (const gram of queryGrams) {
    if (targetGrams.has(gram)) hits++;
  }
  return hits / queryGrams.size;
}

function extractDomain(rule, isRedirect) {
  if (isRedirect) {
    return rule.action.redirect?.url
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split(/[/?#]/)[0];
  }
  return rule.condition.regexFilter
    .replace(/^\^https\?:\/\/\(www\\\\?\.\)\?/, "")
    .replace(/\(\[\/\?#\]\|\$\)$/, "")
    .replace("\\", "");
}

async function searchURL(url, threshold = 0.4) {
  const cleanedURL = url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0];

  const rules = await chrome.declarativeNetRequest.getDynamicRules();

  return rules.map((rule) => {
    const domain = extractDomain(rule);
    const redirect = extractDomain(rule, true);
    const score = Math.max(
      scoreMatch(cleanedURL, domain),
      scoreMatch(cleanedURL, redirect ?? "")
    );
    return { rule, score };
  })
    .filter(item => item.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .map(item => item.rule);
}

async function performSearchInput(inputValue) {
  if (inputValue && inputValue != "") clearSearchBtn.classList.remove("hidden");
  const results = await searchURL(inputValue);
  mainListContainer.innerHTML = "";
  if (results.length === 0) {
    mainListContainer.innerHTML = `
    <li class="notFoundContainer">
      <div>
        <div>
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-search-x preview-icon"><path d="m13.5 8.5-5 5"/><path d="m8.5 8.5 5 5"/><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>
        <h2>
          No Result Found!
        </h2>
        <p>
          The URL you are looking for doesn't exist or has been modified
        </p>
      </div>
    </li>
    `;
    return;
  }
  loadURL(results);
}

function renderEmptyList() {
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

export function clearMainListContainer() {
  mainListContainer.innerHTML = "";
}

// Enable the Save button once a field in the row is edited
document.body.addEventListener("input", (e) => {
  const row = e.target.closest(".list-tag");
  if (!row || !e.target.matches(".rule-field input")) return;
  row.querySelector(".save-btn").disabled = false;
});

let timeout;
searchInput.addEventListener("input", (e) => {
  clearTimeout(timeout);
  timeout = setTimeout(async () => {
    await performSearchInput(e.target.value)
  }, 500);
});

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  performSearchInput("");
  clearSearchBtn.classList.add("hidden");
});

// Open the activity page from the activity card footer
document.getElementById("viewActivityBtn").addEventListener("click", () => {
  window.location.href = "activity.html";
});

async function loadRecommendationActivities() {
  const parentComponent = await renderMostUsedDomains();
  activityContainer.prepend(parentComponent);
}

function init() {
  loadRecommendationActivities();
  loadURL();
}

init();

//
