import { getFaviconUrl, renderMostUsedDomains } from "../scripts/utils.js";

const recommendationList = await fetch("/components/recommendation.html");
const blockedList = await fetch("/components/blockedlist.html");
const recommendationListHTML = await recommendationList.text();
const blockedListHTML = await blockedList.text();

const activityContainer = document.getElementById("recommendation-tag");
const counter = document.getElementById("counter");
const mainTag = document.getElementById("blocked-tag");
const recommendationListTemplate = document.createElement("template");
const blockedListTemplate = document.createElement("template");
const viewMoreBtn = document.getElementById("view-more-btn");
blockedListTemplate.innerHTML = blockedListHTML;
recommendationListTemplate.innerHTML = recommendationListHTML;

function createBlockedListHTML(webDomain, webURL, redirectURL) {
  const generateHTML = document.createElement("blocked-card");
  const webIcon = getFaviconUrl(webDomain);
  generateHTML.innerHTML = `
      ${
      webIcon ? `
      <span slot="web-icon">
        <img src="${webIcon}" alt="domain-icon"> 
      </span>` : ``
      }
      <span slot="web-domain">${webDomain}</span>
      <span slot="domain-ranges">${webURL}</span>
      <span slot="redirect-url">${redirectURL ?? "N/A"}</span>
  `;
  return generateHTML;
}

function createNotFoundComponent() {
  const generateHTML = `
    <li class="notFoundContainer">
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
      </div>
    </li>
  `;
  return generateHTML;
}

class RecommendationCard extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    const template = recommendationListTemplate;
    shadow.appendChild(template.content.cloneNode(true));
  }
}

class BlockedCard extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    const template = blockedListTemplate;
    shadow.appendChild(template.content.cloneNode(true));
  }
}

customElements.define("recommendation-card", RecommendationCard);
customElements.define("blocked-card", BlockedCard);

// Open the activity page from the activity card footer
document.getElementById("viewActivityBtn").addEventListener("click", () => {
  chrome.tabs.create({ url: "../pages/activity.html" });
});

// Open the dashboard and show the add-site modal right away
document.querySelector(".block-button").addEventListener("click", () => {
  chrome.tabs.create({ url: "../pages/dashboard.html?add=1" });
});

viewMoreBtn.addEventListener("click", function () {
  chrome.tabs.create({ url: "../pages/dashboard.html" });
});

async function loadData() {
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  const numberOfRules = rules.length;
  counter.innerText = numberOfRules;
  mainTag.innerHTML = "";

  if (numberOfRules > 0) {
    rules.slice(0, 4).map((rule) => {
      const hostname = rule.condition.regexFilter
        .replace(/^\^https\?:\/\/\(www\\\\?\.\)\?/, "")
        .replace(/\(\[\/\?#\]\|\$\)$/, "")
        .replaceAll("\\", "");
      const webURL = `https://${hostname}/*`;
      const redirectURL = rule.action.redirect?.url ?? null;
      const generatedHTML = createBlockedListHTML(
        hostname,
        webURL,
        redirectURL,
      );
      mainTag.prepend(generatedHTML);
    });
    return;
  }

  mainTag.innerHTML = createNotFoundComponent();
}

async function loadRecommendation() {
  const parentComponent = await renderMostUsedDomains();
  activityContainer.prepend(parentComponent);
}

function init() {
  loadRecommendation();
  loadData();
}

init();
