const recommendationList = await fetch("/components/recommendation.html");
const recommendationListHTML = await recommendationList.text();
const recommendationListTemplate = document.createElement("template");
recommendationListTemplate.innerHTML = recommendationListHTML;

class RecommendationCard extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    const template = recommendationListTemplate;
    shadow.appendChild(template.content.cloneNode(true));
  }
}

customElements.define("recommendation-card", RecommendationCard);