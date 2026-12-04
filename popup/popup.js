const recommendationListContainer = document.getElementById("recommendation-list-container");

class RecommendationCard extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    const template = recommendationListContainer;
    shadow.appendChild(template.content.cloneNode(true));
  }
}

customElements.define("recommendation-card", RecommendationCard);