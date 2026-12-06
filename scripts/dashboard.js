//
const blockListContainer = document.getElementsByClassName("block-list")[0];
const deleteBtn = blockListContainer.querySelectorAll(".delete-btn");
const saveBtn = blockListContainer.querySelectorAll(".save-btn");
const mainListContainer = document.getElementById("main-list-container");

async function loadURL() {
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  rules.map((rule) => {
    const listHTML = document.createElement("li");
    listHTML.setAttribute("data-key", rule.id);
    listHTML.classList.add("list-tag");
    listHTML.innerHTML = `
        <div>
          <div>
            <label for="input-url-${rule.id}">Blocked *</label>
            <input id="input-url-${rule.id}" type="text" value="${rule.condition.regexFilter
              .replace(/^\^https\?:\/\/\(www\\\\?\.\)\?/, "")
              .replace(/\(\[\/\?#\]\|\$\)$/, "")
              .replace("\\", "")
            }" />
          </div>
          <div>
            <label for="redirect-url-${rule.id}">Redirect</label>
            <input id="redirect-url-${rule.id}" type="text" value="${rule.action.redirect.url}" />
          </div>
        </div>
        <div>
          <button class="delete-btn">Delete</button>
          <button class="save-btn">Save</button>
        </div>
      `;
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
    
    const result = await saveURL(mainURL.value, redirectURL.value, parentId);
    
    if (result) return;
    console.error("Error: error occured at saving URL");
    return;
  }

  if (deleteButton) {
    const parentElement = deleteButton.closest(".list-tag");
    const parentId = parseInt(parentElement.getAttribute("data-key"));
    const result = await removeURL(parentId);
    if (result) return;
    console.error("Error: error occured at deleting the URL");
    return;
  }
});

loadURL();

//
