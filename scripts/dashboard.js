//
const blockListContainer = document.getElementsByClassName("block-list")[0];
const mainURL = blockListContainer.querySelectorAll("input")[0];
const redirectTo = blockListContainer.querySelectorAll("input")[1];
const deleteBtn = blockListContainer.querySelectorAll("button")[0];
const saveBtn = blockListContainer.querySelectorAll("button")[1];

async function saveURL(blockedURL, redirectURL = "", id = null) {
  // Clean the domain
  const cleanDomain = blockedURL
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0]

  if (!cleanDomain) return null;

  const escapedDomain = cleanDomain.replace(/\./g, "\\.");
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  const ruleId = id ?? (rules.length > 0 ? Math.max(...rules.map(r => r.id)) + 1 : 1);
  const trimmedRedirect = redirectURL.trim();
  let action = { type: "block" }

  if (trimmedRedirect) {
    const formattedUrl = /^https?:\/\//i.test(trimmedRedirect) ? trimmedRedirect : `https://${trimmedRedirect}`;
    action = {
      type: "redirect",
      redirect: { url: formattedUrl } 
    };
  }

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRulesIds: id ? [id] : [],
    addRules: [
      {
        id: ruleId,
        priority: 1,
        action,
        condition: {
          regexFilter: `^https?://(www\\.)?${escapedDomain}([/?#]|$)`,
          resourceTypes: ["main_frame"]
        }
      }
    ]
  });

  return ruleId;
}

async function removeURL(id) {
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRulesIds: [id]
  });
}

saveBtn.addEventListener('click', function () {
  saveURL(mainURL.value, redirectTo.value ?? "", 1);
});

deleteBtn.addEventListener('click', function () {
  removeURL(1);
});

console.log(await chrome.declarativeNetRequest.getDynamicRules());

// 