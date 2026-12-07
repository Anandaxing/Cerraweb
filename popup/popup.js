const recommendationList = await fetch("/components/recommendation.html");
const blockedList = await fetch("/components/blockedlist.html");
const recommendationListHTML = await recommendationList.text();
const blockedListHTML = await blockedList.text();

const recommendationListTemplate = document.createElement("template");
const blockedListTemplate = document.createElement("template");
blockedListTemplate.innerHTML = blockedListHTML;
recommendationListTemplate.innerHTML = recommendationListHTML;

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
viewMoreBtn.addEventListener('click', function () {
  chrome.tabs.create({url: '../pages/dashboard.html'});
});