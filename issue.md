# Code simplicity and clean code review

Scope: all files in the extension (`scripts/`, `popup/`, `pages/`, `styles/`, `components/`, `manifest.json`). About 2,400 lines in total. This is a read-only review. No code was changed.

## Verdict

**Partly.** The code is small and easy to follow overall. It uses ES modules, small files, shared helpers, and CSS variables. But it does not fully meet a clean code standard. The main problems are repeated logic, modules that run code on import, unsafe HTML string building, state kept in DOM text, and hard-coded values in more than one place.

## What is done well

- **Small files.** Most JS files are 50 to 200 lines. Each file has one clear job: `counter.js`, `updatelist.js`, `modal.js`, `background.js`, `activity.js`.
- **Shared helpers.** `scripts/utils.js` holds `formatDuration`, `aggregateUsage`, `getFaviconUrl`, and `renderMostUsedDomains`. The activity page and the popup use the same helpers.
- **Clear background worker.** `scripts/background.js` has named constants (`IDLE_SECONDS`, `ALARM_NAME`), small functions (`syncActiveTab`, `flushSession`, `startSession`), and one comment per event listener.
- **CSS tokens.** `styles/dashboard.css` defines colors and radii as custom properties on `:root`. Pages use `var(--text-link)`, `var(--bg-card)`, and so on.
- **Good accessibility basics.** The icon buttons have `aria-label`. The back link arrow has `aria-hidden="true"`.

## Problems found

### 1. Repeated logic (DRY breaks)

The same rule is written more than once. A change in one copy can be missed in the other.

- **Rule to domain parsing.** The regex `.replace(/^\\^https\\?:\\/\\/\\(www\\\\\\\\?\\.\\)\\?/, "")` chain appears in `dashboard.js` (`createListComponent`), `dashboard.js` (`extractDomain`), and `popup.js` (`loadData`). Three copies. V
- **URL to domain cleaning.** The `.replace(/^https?:\\/\\//, "").replace(/^www\\./, "").split(/[/?#]/)[0]` chain appears in `updatelist.js` (`saveURL`) and `dashboard.js` (`searchURL`). `utils.js` (`extractDomain`) does the same job with the `URL` API. Two different methods for one task. V
- **Empty state HTML.** "No blocked sites yet!" with the same SVG is in `dashboard.js` (`renderEmptyList`) and `popup.js` (`createNotFoundComponent`). "No Result Found!" is a third copy in `dashboard.js` (`performSearchInput`).
- **Empty state CSS.** `.notFoundContainer` styles are copied in both `styles/dashboard.css` and `popup/popup.css`.
- **Top 3 usage pipeline.** `entries -> sort -> slice(0, 3)` is in `activity.js` (`renderOverview`) and in `utils.js` (`renderMostUsedDomains`).
- **Colors in JS and CSS.** `RING_COLORS` in `activity.js` repeats `.dot-1` to `.dot-4` in `activity.css`. The value `#e6edfb` is in both files. `#b91c1c` in `modal.js` repeats `--danger-text` in `dashboard.css`. The colors can drift apart.

### 2. Module side effects and circular imports

- `dashboard.js`, `popup.js`, and `activity.js` call `init()` at the top level. To import one function from `dashboard.js` also runs the whole page setup.
- `counter.js` reads `document.getElementById("blockedCount")` when it is imported. It fails if the page has no counter.
- `modal.js` imports `dashboard.js`, and `dashboard.js` does not import `modal.js`, but they share the page through global DOM ids. `modal.js` uses `addSiteBtn` as a global variable without `getElementById`.
- `modal.js` has a stale commented block in `handleBlockSubmit` and an unused import `createListComponent`. The block and the import can be removed.

### 3. State kept in the DOM

`counter.js` stores the blocked count as the text of `#blockedCount`. `reloadCount(-1)` and `getCurrentCount()` read and parse `innerText`. The number is data, not display text. One render glitch or format change breaks the logic.

Also, `reloadCount(number = 1)` uses `number != 0` as a special reset signal. `reloadCount(0)` is not clear at the call site.

### 4. Unsafe HTML string building

`activity.js`, `dashboard.js`, and `popup.js` put values into `innerHTML` with template strings:

- `domain` (comes from page URLs), `rule.condition.regexFilter`, `rule.action.redirect.url`, and `modal` input values.
- No HTML escaping is used. A URL or redirect value with `<`, `>`, or `"` can break the markup or inject HTML.
- `activity.js` also uses the old attribute `align="center"`.

Fix: build nodes with `textContent`, or escape values before they go into a template string.

### 5. Magic values and flag arguments

- `flushSession(keepRunning = false)` is called as `flushSession(true)`. A boolean flag argument hides the meaning. Two named functions are easier to read.
- `255` (max URL length) is hard-coded in two places in `modal.js`. Name it and keep it in one place.
- `0.4` (search threshold) and `3` (n-gram size) are inline numbers.
- In `pages/activity.html`, the reload SVG uses `viewBox="-2.24 -2.24 28.48 28.48"` and `stroke-width="1.78"`. These values exist to make the icon 22px with a 2px line. No comment says that. The size is set in two places: the SVG `width`/`height` attributes and the `#reloadBtn svg` rule in `styles/activity.css`.

### 6. CSS structure and selector issues

- `.topbar div` in `styles/activity.css` targets every `div` in the topbar. It is broad and easy to break by adding a new `div`.
- `pages/activity.html` loads `activity.css` before `fontfamily.css`. So `.poppins-regular` (weight 400) wins over earlier page rules. To make the back link text bolder, the rule had to become `.back-link.poppins-regular`. The style now depends on a typography class and on link order. Load `fontfamily.css` first and keep page styles last.
- `styles/dashboard.css` has `font-weight: bold !important` in `.stat-number`. A class rule should not need `!important`.
- `popup/popup.css` defines its own `--text-link`, `--bg-btn-blue`, and `--bg-btn-blue-hover` with the same values as `dashboard.css`. The page does not share one token file, so values are copied.
- `styles/activity.css` starts with topbar layout rules, then card rules. A small topbar section comment would help.

### 7. Naming, style, and messages

- Mixed naming: `blockedURL` (with a capital acronym) next to `cleanDomain` (camelCase) in `updatelist.js`. `webURL`, `redirectURL`, `cleanDomain`, `cleanURL` across files.
- `modal.js` mixes single and double quotes in the same file.
- `dashboard.js` has stray `//` placeholder comments on the first and last line.
- `console.error("Error: error occured ...")` has a typo ("occured") and is used for user-facing checks, such as a URL that is too long. A user cannot see the console. Show a message in the UI or use a validation state.
- `.map(...)` is used where the result is thrown away (`dashboard.js` `loadURL`, `popup.js` `loadData`). `forEach` or `for...of` is correct there.

### 8. Error handling

- In `background.js`, listeners call async functions (`syncActiveTab()`, `flushSession()`) without `try/catch` or `.catch()`. A storage error becomes an unhandled promise rejection.
- `popup.js` uses top-level `await` for two `fetch` calls with no error path.
- `activity.js` catches the `FLUSH_USAGE` send error with an empty block and a comment. That is acceptable there because the call is optional, but a comment should say what is ignored, as it does.

### 9. Dead code and unused things

- `manifest.json` still has `"description": "Lorem ipsum"`.
- The `browsingData` permission in `manifest.json` is not used in any script.
- `assets/moon.svg` is unused. There is no dark mode code.
- `popup/popup.css` defines `--rounded-xl` and `--text-xl`; neither is used.
- The commented list HTML in `popup/popup.html` is stale and long. Remove it.
- `activity.js`: `getFaviconUrl(domain) ?? "/assets/img-placeholder.svg"` never uses the placeholder because `getFaviconUrl` never returns `null`.

## Small notes

- `formatDuration(0)` returns `"1m"` because the last line is `return "1m"` for any value under one minute. It may be on purpose, but zero should be `"0m"` or `"<1m"`.
- `dashboard.css` and `popup.css` repeat `.activity-list`, `.site-icon`, `.site-name`, and `.site-duration` rules. One shared activity stylesheet would keep them equal.

## Suggested order of fixes

1. Move domain parsing and URL cleaning into `scripts/utils.js` and use it in all files.
2. Add one escape helper for HTML, or switch to `textContent` and node building.
3. Move the blocked count out of the DOM into a small state variable in `counter.js`.
4. Remove the dead code and unused permission.
5. Make `fontfamily.css` load before page styles, and replace `.topbar div` with a clear class.
6. Move shared CSS tokens and activity list styles into one file.
7. Replace `flushSession(true)` with a named function and name the magic numbers.
8. Add `try/catch` to the background async listeners and the popup data loads.
