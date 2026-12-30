// Delete confirmation
import { saveURL, removeURL } from "./updatelist.js";
import { createListComponent, loadURL } from "./dashboard.js";
import { getCurrentCount, reloadCount } from "./counter.js";

const confirmCancelBtn = document.getElementById("confirmCancelBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const confirmModal = document.getElementById("confirmModal");
const blockModal = document.getElementById("blockModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalSubmitBtn = document.getElementById("modalSubmitBtn");
const modalBlockedUrl = document.getElementById("modalBlockedUrl");
const modalRedirectUrl = document.getElementById("modalRedirectUrl");
const mainListContainer = document.getElementById("main-list-container");
let rowToDelete = null;

function openConfirm(row) {
  rowToDelete = row;
  confirmModal.classList.remove("hidden");
  confirmDeleteBtn.focus();
}

function closeConfirm() {
  confirmModal.classList.add("hidden");
  rowToDelete = null;
}

confirmCancelBtn.addEventListener("click", closeConfirm);

confirmDeleteBtn.addEventListener("click", async () => {
  const row = rowToDelete;
  closeConfirm();
  if (!row) return;

  const result = await removeURL(parseInt(row.getAttribute("data-key")));
  if (result) {
    reloadCount(-1);
    row.remove();
    if (getCurrentCount() === 0) loadURL();
    return;
  }
  console.error("Error: error occured at deleting the URL");
});

confirmModal.addEventListener("click", (e) => {
  if (e.target === confirmModal) closeConfirm();
});

// Close on Escape, submit on Enter inside the modal
document.addEventListener("keydown", (e) => {
  if (!confirmModal.classList.contains("hidden")) {
    if (e.key === "Escape") closeConfirm();
    return;
  }

  if (blockModal.classList.contains("hidden")) return;

  if (e.key === "Escape") closeModal();
  if (e.key === "Enter") handleBlockSubmit();
});

document.body.addEventListener('click', async function (e) {
  const saveButton = e.target.closest(".save-btn");
  const deleteButton = e.target.closest(".delete-btn");

  if (saveButton) {
    const parentElement = saveButton.closest(".list-tag");
    const parentId = parseInt(parentElement.getAttribute("data-key"));
    const mainURL = parentElement.querySelectorAll("input")[0];
    const redirectTo = parentElement.querySelectorAll("input")[1];

    if (mainURL.value.length > 255 || redirectTo.value.length > 255) {
      console.error("Error: URL is too long");
      return;
    }
    
    const result = await saveURL(mainURL.value, redirectTo.value, parentId);

    if (result) {
      saveButton.disabled = true;
      return;
    }
    console.error("Error: error occured at saving URL");
    return;
  }

  if (deleteButton) {
    openConfirm(deleteButton.closest(".list-tag"));
    return;
  }
});


// Modal Operations
function openModal() {
  blockModal.classList.remove("hidden");
  modalBlockedUrl.focus();
}

function closeModal() {
  blockModal.classList.add("hidden");
  modalBlockedUrl.value = "";
  modalRedirectUrl.value = "";
  modalBlockedUrl.style.borderColor = "";
}

async function handleBlockSubmit() {
  const blocked = modalBlockedUrl.value.trim();
  const redirect = modalRedirectUrl.value.trim();

  // Mandatory field check
  if (!blocked) {
    modalBlockedUrl.style.borderColor = "#b91c1c";
    modalBlockedUrl.focus();
    return;
  }

  if (blocked.length > 255 || redirect.length > 255) {
    console.error("Error: URL is too long");
    return;
  }

  const newRuleId = await saveURL(blocked, redirect);

  if (getCurrentCount() === 0) mainListContainer.innerHTML = "";
  
  if (newRuleId) {
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    const rule = rules.find(rule => rule.id === newRuleId);
    const listHTML = createListComponent(rule);
    mainListContainer.prepend(listHTML);
    reloadCount();
    closeModal();
  } else {
    console.error("Error: could not save URL");
  }
}

addSiteBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
modalSubmitBtn.addEventListener("click", handleBlockSubmit);

// Reset red border once the user starts typing
modalBlockedUrl.addEventListener("input", () => {
  modalBlockedUrl.style.borderColor = "";
});

// Close when clicking the blurred backdrop
blockModal.addEventListener("click", (e) => {
  if (e.target === blockModal) closeModal();
});

// Open the add-site modal when coming from the popup add button
if (new URLSearchParams(location.search).has("add")) {
  history.replaceState(null, "", location.pathname);
  openModal();
}
