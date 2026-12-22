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
      <h2>No URL Available!</h2>
      <p>Let's create one</p>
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

const viewMoreBtn = document.getElementById("view-more-btn");
viewMoreBtn.addEventListener("click", function () {
  chrome.tabs.create({ url: "../pages/dashboard.html" });
});

async function loadData() {
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  const numberOfRules = rules.length;
  counter.innerText = numberOfRules;
  mainTag.innerHTML = "";

  if (numberOfRules > 0) {
    rules.map((rule) => {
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
  const parentComponent = await renderMostUsedDomains("recommendation-list");
  activityContainer.prepend(parentComponent);
}

function init() {
  loadRecommendation();
  loadData();
}

init();
