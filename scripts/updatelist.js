import { reloadCount } from "./counter.js";

export async function saveURL(blockedURL, redirectURL = "", id = null) {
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

export async function removeURL(id) {
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [id],
  });
  reloadCount(-1);
  return true;
}