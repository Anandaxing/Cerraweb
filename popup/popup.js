import {
  getFaviconUrl,
  renderMostUsedDomains,
  removeDomainRegex,
  renderEmptyList
} from "../scripts/utils.js";

const activityContainer = document.getElementById("recommendation-tag");
const counter = document.getElementById("counter");
const mainTag = document.getElementById("blocked-tag");
const recommendationListTemplate = document.createElement("template");
const blockedListTemplate = document.createElement("template");
const viewMoreBtn = document.getElementById("view-more-btn");

async function loadTemplateInto(template, path) {
  try {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    template.innerHTML = await response.text();
    return true;
  } catch (err) {
    console.error(`Failed to load template "${path}":`, err);
    return false;
  }
}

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

async function loadData(hasBlockedTemplate = true) {
  try {
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    const numberOfRules = rules.length;
    counter.innerText = numberOfRules;
    mainTag.innerHTML = "";

    if (numberOfRules === 0) {
      mainTag.append(renderEmptyList());
      return;
    }

    if (!hasBlockedTemplate) {
      const li = document.createElement("li");
      li.textContent = "Unable to display blocked sites.";
      mainTag.append(li);
      return;
    }

    rules.slice(0, 4).forEach((rule) => {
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
  } catch (err) {
    console.error("Failed to load blocked sites:", err);
    counter.innerText = "0";
    mainTag.innerHTML = "";
    const li = document.createElement("li");
    li.textContent = "Failed to load blocked sites.";
    mainTag.append(li);
  }
}

async function loadRecommendation() {
  try {
    const parentComponent = await renderMostUsedDomains();
    activityContainer.prepend(parentComponent);
  } catch (err) {
    console.error("Failed to load most used domains:", err);
  }
}

async function init() {
  const [, hasBlockedTemplate] = await Promise.all([
    loadTemplateInto(recommendationListTemplate, "/components/recommendation.html"),
    loadTemplateInto(blockedListTemplate, "/components/blockedlist.html"),
  ]);

  await Promise.all([
    loadRecommendation(),
    loadData(hasBlockedTemplate),
  ]);
}

init();
