//
import { reloadCount } from "./counter.js";

const mainListContainer = document.getElementById("main-list-container");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");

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
            .replace("\\", "")
          }" />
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
  reloadCount();
  return listHTML;
}

async function loadURL() {
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  rules.map((rule) => {
    let listHTML = createListComponent(rule);
    mainListContainer.appendChild(listHTML);
  });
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
  timeout = setTimeout(() => {
    if (e.target.value && e.target.value != "") clearSearchBtn.classList.remove("hidden");
    console.log("input fired: ", e.target.value);
  }, 500);
});

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = "";
  clearSearchBtn.classList.add("hidden");
})

loadURL();

//
