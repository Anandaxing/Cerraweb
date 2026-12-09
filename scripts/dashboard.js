//
const blockListContainer = document.getElementsByClassName("block-list")[0];
const deleteBtn = blockListContainer.querySelectorAll(".delete-btn");
const saveBtn = blockListContainer.querySelectorAll(".save-btn");
const mainListContainer = document.getElementById("main-list-container");
const blockModal = document.getElementById("blockModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalSubmitBtn = document.getElementById("modalSubmitBtn");
const modalBlockedUrl = document.getElementById("modalBlockedUrl");
const modalRedirectUrl = document.getElementById("modalRedirectUrl");
const confirmModal = document.getElementById("confirmModal");
const confirmCancelBtn = document.getElementById("confirmCancelBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const counter = document.getElementById("blockedCount");

function reloadCount(number) {
  let countValue = parseInt(counter.innerText);
  counter.innerText = countValue + number;
}

function createListComponent(rule) {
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
  reloadCount(1);
  return listHTML;
}

async function loadURL() {
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  rules.map((rule) => {
    let listHTML = createListComponent(rule);
    mainListContainer.appendChild(listHTML);
  });
}

async function saveURL(blockedURL, redirectURL = "", id = null) {
  // Clean the domain
  const cleanDomain = blockedURL
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0];

  if (!cleanDomain) return null;

  const escapedDomain = cleanDomain.replace(/\./g, "\\.");
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  const ruleId =
    id ?? (rules.length > 0 ? Math.max(...rules.map((r) => r.id)) + 1 : 1);
  const trimmedRedirect = redirectURL.trim();
  let action = { type: "block" };

  if (trimmedRedirect) {
    const formattedUrl = /^https?:\/\//i.test(trimmedRedirect)
      ? trimmedRedirect
      : `https://${trimmedRedirect}`;
    action = {
      type: "redirect",
      redirect: { url: formattedUrl },
    };
  }

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: id ? [id] : [],
    addRules: [
      {
        id: ruleId,
        priority: 1,
        action,
        condition: {
          regexFilter: `^https?://(www\\.)?${escapedDomain}([/?#]|$)`,
          resourceTypes: ["main_frame"],
        },
      },
    ],
  });

  return ruleId;
}

async function removeURL(id) {
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [id],
  });
  reloadCount(-1);
  return true;
}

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

// Enable the Save button once a field in the row is edited
document.body.addEventListener("input", (e) => {
  const row = e.target.closest(".list-tag");
  if (!row || !e.target.matches(".rule-field input")) return;
  row.querySelector(".save-btn").disabled = false;
});

// Delete confirmation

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
    row.remove();
    return;
  }
  console.error("Error: error occured at deleting the URL");
});

confirmModal.addEventListener("click", (e) => {
  if (e.target === confirmModal) closeConfirm();
});

// Model Operations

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
  if (newRuleId) {
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    const rule = rules.find(rule => rule.id === newRuleId);
    const listHTML = createListComponent(rule);
    mainListContainer.appendChild(listHTML);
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

loadURL();

//
