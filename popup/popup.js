import {
  getFaviconUrl,
  renderMostUsedDomains,
  removeDomainRegex,
  renderEmptyList
} from "../scripts/utils.js";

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
        webIcon
          ? `
      <span slot="web-icon">
        <img src="${webIcon}" alt="domain-icon">
      </span>`
          : ``
      }
      <span slot="web-domain"></span>
      <span slot="domain-ranges"></span>
      <span slot="redirect-url"></span>
  `;
  generateHTML.querySelector('[slot="web-domain"]').textContent = webDomain;
  generateHTML.querySelector('[slot="domain-ranges"]').textContent = webURL;
  generateHTML.querySelector('[slot="redirect-url"]').textContent = redirectURL ?? "N/A";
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
      const hostname = removeDomainRegex(rule.condition.regexFilter);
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

  mainTag.append(renderEmptyList());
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
