<p align="center">
  <img src="assets/cerraweb-icon.png" alt="Cerraweb Logo" width="96" height="96" />
</p>

<h1 align="center">Cerraweb</h1>

<p align="center">
  A lightweight Chrome extension for blocking distracting websites with features of redirecting and tracking daily browsing time — stored 100% locally in your browser.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.0.1-2750d1?style=for-the-badge" alt="Version 0.0.1" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-16a34a?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/manifest-V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/status-Early%20Dev-f59e0b?style=for-the-badge" alt="Status: Early Development" />
  <img src="https://img.shields.io/badge/dependencies-Zero-0f766e?style=for-the-badge" alt="Zero Dependencies" />
</p>

<p align="center">
  <a href="#features">🚀 Features</a> ·
  <a href="#tech-stack">🧰 Tech Stack</a> ·
  <a href="#architecture">🏗️ Architecture</a> ·
  <a href="#installation">📦 Installation</a> ·
  <a href="#how-to-use">📖 How to Use</a> ·
  <a href="#permissions">🔐 Permissions</a>
</p>

---

## ✨ Overview & Preview

Managing distractions online shouldn't require accounts, cloud sync, or bloated extensions that ship your browsing history to a remote server. **Cerraweb** lets you block distracting domains, optionally redirect them to a more productive page, and see where your time goes across sites and all data are locally stored inside Chrome using native Manifest V3 APIs.

> [!TIP]
> **Preview:** Add screenshots or a short demo GIF of the **Popup**, **Dashboard**, and **Website Activity** pages here (for example: `docs/preview-dashboard.png`).

<!--
  Replace the note above with your screenshots/GIF once captured:
  ![Cerraweb Popup](docs/popup.png)
  ![Cerraweb Dashboard](docs/dashboard.png)
  ![Cerraweb Activity](docs/activity.png)
-->

---

<a id="features"></a>
## 🚀 Features

- 🚫 **Website Blocking & Optional Redirects:** Block any domain on `main_frame` navigation via Chrome's `declarativeNetRequest` engine, or redirect it to a custom URL instead.
- ⚡ **Quick-Access Popup (`popup/popup.html`):** View total blocked sites, today's top 3 most-visited domains, recent blocked rules (rendered as Shadow DOM `<blocked-card>` Web Components), and one-click shortcuts to add a site or open full pages.
- 🎛️ **Full Dashboard (`pages/dashboard.html`):** Add rules via a modal dialog, search blocked and redirected domains with debounced fuzzy matching, edit rules inline (the **Save** button enables automatically on change), and delete rules safely through a confirmation modal.
- 📊 **Website Activity Analytics (`pages/activity.html`):** Inspect today's top 3 sites plus **"Other sites"** in a CSS `conic-gradient` donut chart with a legend, browse a ranked usage list with relative duration bars, filter by **Today / Last 7 Days / All Time**, and manually flush/reload active stats.
- 🔒 **Privacy-First & Zero Dependencies:** Runs on plain HTML, CSS, and ES Modules with no bundler, no backend, no accounts, and no telemetry. All data stays in `chrome.storage.local` and `chrome.storage.session`.

---

## 🗺️ Version & Roadmap

- **Current version:** <img src="https://img.shields.io/badge/0.0.1-2750d1?style=flat-square" alt="0.0.1" />
- **Manifest version:** <img src="https://img.shields.io/badge/MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="MV3" />
- **Status:** <img src="https://img.shields.io/badge/Early%20Development-f59e0b?style=flat-square" alt="Early Development" /> — core blocking, redirects, fuzzy search, and local activity tracking are working.

### 📌 Planned
- [ ] 🌙 Dark mode theme switching (toggle buttons and `assets/moon.svg` / `assets/sun.svg` icons are already scaffolded)
- [ ] 🧹 Remove unused `browsingData` permission and update placeholder `description` in `manifest.json`
- [ ] ✅ Add UI validation feedback for invalid or overly long URLs
- [ ] 📦 Add screenshots / demo GIF and package for the Chrome Web Store

---

<a id="tech-stack"></a>
## 🧰 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Platform** | <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome Manifest V3" /> Google Chrome Extensions — Manifest V3 |
| **Language** | <img src="https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=111111" alt="JavaScript" /> Vanilla JavaScript |
| **Markup** | <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5" /> HTML5 |
| **Styling** | <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css&logoColor=white" alt="CSS3" /> CSS3 |
| **Typography** | <img src="https://img.shields.io/badge/Google%20Fonts-Poppins%20%26%20Inter-4285F4?style=flat-square&logo=googlefonts&logoColor=white" alt="Google Fonts" /> `Poppins` and `Inter` (via Google Fonts) |
| **Chrome APIs** | <img src="https://img.shields.io/badge/Chrome%20APIs-Native%20MV3-0f766e?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome APIs" /> `declarativeNetRequest`, `storage` (`local` & `session`), `tabs`, `windows`, `idle`, `alarms`, `runtime`, `favicon` |

---

<a id="architecture"></a>
## 🏗️ Core Concepts & Architecture

```mermaid
flowchart LR
  subgraph Blocking["Blocking & Redirect Flow"]
    U["User Input (Dashboard Modal)"] --> S["simplifyDomain()"]
    S --> DNR["declarativeNetRequest (dynamic rules)"]
    DNR --> ACT["Block or Redirect (main_frame)"]
  end

  subgraph Tracking["Activity Tracking Flow"]
    TAB["tabs / windows / idle Events"] --> SW["background.js (Service Worker)"]
    SW --> SES["chrome.storage.session (activeSession)"]
    SES -->|"alarm (1m) / tab switch / FLUSH_USAGE"| LOC["chrome.storage.local (usageByDate)"]
    LOC --> UI["Popup & Activity Charts"]
  end

  style U fill:#2750d1,stroke:#1e40af,color:#ffffff
  style S fill:#7c3aed,stroke:#5b21b6,color:#ffffff
  style DNR fill:#0f766e,stroke:#115e59,color:#ffffff
  style ACT fill:#d97706,stroke:#b45309,color:#ffffff
  style TAB fill:#2750d1,stroke:#1e40af,color:#ffffff
  style SW fill:#7c3aed,stroke:#5b21b6,color:#ffffff
  style SES fill:#d97706,stroke:#b45309,color:#ffffff
  style LOC fill:#0f766e,stroke:#115e59,color:#ffffff
  style UI fill:#2750d1,stroke:#1e40af,color:#ffffff
```

### 🛡️ 1. Blocking & Redirect Engine (`scripts/updatelist.js`, `scripts/utils.js`)
1. User input is normalized with `simplifyDomain()` — trimming whitespace, lowercasing, stripping `http://` / `https://` and leading `www.`, and dropping paths, query strings, and hashes.
2. A `declarativeNetRequest` dynamic rule is registered for `main_frame` navigations using:
   ```text
   ^https?://(www\.)?<escaped-domain>([/?#]|$)
   ```
3. Leaving the redirect field blank creates a `"block"` action; filling it in creates a `"redirect"` action (automatically prefixing `https://` if no scheme is given).

### ⏱️ 2. Activity Tracking Lifecycle (`scripts/background.js`)
Time tracking runs in an event-driven Manifest V3 service worker with synchronous top-level Chrome event listeners:
- **Active session:** Stores `{ domain, startTime }` in `chrome.storage.session` when an active tab loads an `http:` or `https:` URL.
- **Idle & focus pause:** Uses `chrome.idle` (`IDLE_SECONDS = 60`) and `chrome.windows.onFocusChanged` to stop counting when you go AFK, lock your screen, or switch away from Chrome.
- **Flushing to disk:** A 1-minute alarm (`chrome.alarms`, `ALARM_NAME = "flush-usage"`), tab switches, URL changes, and `FLUSH_USAGE` messages from `activity.html` flush elapsed time into `usageByDate[YYYY-MM-DD][domain]` in `chrome.storage.local`.
- **Safe async execution:** Async listener work runs through `runSafely()`, and `onMessage` catches rejections so failures log cleanly instead of causing unhandled promise rejections or hanging message channels.

### 🔍 3. Fuzzy Rule Search (`scripts/dashboard.js`)
- Matches against both each rule's blocked domain and its redirect target using **N-gram (`n = 3`)** character overlap scoring with a **`0.4`** threshold.
- Queries of length `<= 3` fall back to direct substring matching.
- Input is debounced by **`500ms`** while typing.

### 🎨 4. Shared UI & Styling (`styles/globals.css`)
- `styles/globals.css` centralizes shared design layouts, activity list layout, and empty-state styling across the Popup, Dashboard, and Activity pages.
- Popup card styles live in `components/blockedlist.html` and `components/recommendation.html` and mount inside Shadow DOM roots.

---

<a id="installation"></a>
## 📦 Installation

### ✅ Prerequisites
- Google Chrome (or another Chromium-based browser such as Edge, Brave, or Arc) supporting Manifest V3 extensions.
- No Node.js, npm, or build tools are required.

### 🔧 Load Unpacked
1. **Clone the repository:**
   ```bash
   git clone https://github.com/Anandaxing/Cerraweb.git
   cd Cerraweb
   ```
2. Open `chrome://extensions` in your browser.
3. Enable **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the cloned `Cerraweb` directory.
5. *(Optional)* Open the toolbar puzzle icon and **pin** Cerraweb for quick access.

---

<a id="how-to-use"></a>
## 📖 How to Use

### 🧩 Popup
Click the Cerraweb icon in your toolbar to:
- Check your current blocked site count.
- See today's top 3 most-visited domains and durations (durations under 1 minute show as `<1m`).
- Preview up to 4 recent block/redirect rules.
- Click **Block more site** to open the Dashboard with the add-site modal ready.
- Click **View website activity details** or **View more** to open the full Activity or Dashboard pages.

### 🚫 Block or Redirect a Website
1. On the Dashboard, click **Block more site** to open the **Block Website** modal.
2. Enter a **Blocked URL** (required — e.g. `youtube.com` or `https://www.youtube.com`).
3. Optionally enter a **Redirect** URL (e.g. `https://example.com` or `example.com`).
4. Click **Block website**.

### ✏️ Search, Edit & Delete Rules
- Type into the Dashboard search bar to filter by blocked domain or redirect URL; click the clear (`×`) button to reset.
- Edit any rule's **Blocked** or **Redirect** input directly — **Save** becomes enabled once modified.
- Click **Delete** on a row and confirm in the dialog to remove the rule.

### 📊 View Website Activity
1. Open the Activity page from the popup or Dashboard.
2. Review today's **Overall activity** ring chart and legend.
3. Filter the **Website usage ranking** by **Today**, **Last 7 Days**, or **All Time**.
4. Click the reload icon in the header to flush the active session and refresh stats.

### ⌨️ Shortcuts & Modal Controls
| Action | Shortcut / Interaction |
| :--- | :--- |
| Submit **Block Website** modal | <kbd>Enter</kbd> |
| Close open modal (Add or Delete confirmation) | <kbd>Esc</kbd> or click outside the modal backdrop |

---

<a id="permissions"></a>
## 🔐 Permissions / Configuration

> [!IMPORTANT]
> Cerraweb requires **no environment variables**, no backend, and no external configuration files. All data stays strictly local in your browser, and every permission is declared in [`manifest.json`](manifest.json).

| Permission | Purpose |
| :--- | :--- |
| 🛡️ `declarativeNetRequest` | Create, update, list, and remove dynamic blocking and redirect rules. |
| 💾 `storage` | Store daily usage totals (`storage.local`) and active tracking state (`storage.session`). |
| 🗂️ `tabs` | Track active tab switches/navigations and open extension pages in new tabs. |
| 💤 `idle` | Pause time tracking after 60 seconds of inactivity or screen lock. |
| ⏰ `alarms` | Flush ongoing single-tab sessions every minute. |
| 🖼️ `favicon` | Load site icons via Chrome's internal `/_favicon/` endpoint. |
| 🌐 `host_permissions: <all_urls>` | Apply dynamic block/redirect rules and fetch favicons for any domain the user configures. |

> [!NOTE]
> `browsingData` is currently declared in `manifest.json` as well, though it is not yet called by any script.

---

## 🗂️ Project Structure

```text
📁 cerraweb/
├── 📄 LICENSE                  # MIT License
├── 📄 manifest.json            # Extension manifest (MV3, permissions, service worker)
├── 🖼️ assets/                  # Icons and SVGs (logo, plus, sun, moon, placeholder)
├── 🧩 components/              # Shadow DOM HTML templates for popup cards
│   ├── 📄 blockedlist.html
│   └── 📄 recommendation.html
├── 📁 pages/                   # Extension pages (opened in browser tabs)
│   ├── 📄 activity.html        # Ring chart & ranked usage history
│   └── 📄 dashboard.html       # Stats, search, rule management & modals
├── 📁 popup/                   # Toolbar popup UI
│   ├── 📄 popup.html
│   ├── 🎨 popup.css
│   └── 📜 popup.js
├── 📁 scripts/                 # ES Modules
│   ├── 📜 activity.js          # Activity page rendering & range filters
│   ├── 📜 background.js        # MV3 service worker for time tracking
│   ├── 📜 counter.js           # Side-effect-free blocked count state helper
│   ├── 📜 dashboard.js         # Dashboard rendering, search & rule loading
│   ├── 📜 modal.js             # Add/delete modals & row actions
│   ├── 📜 updatelist.js        # declarativeNetRequest CRUD wrapper
│   └── 📜 utils.js             # Shared domain parsing, formatting & aggregation
└── 📁 styles/                  # Stylesheets
    ├── 🎨 globals.css          # Shared tokens, activity list & empty states
    ├── 🎨 dashboard.css        # Dashboard layout, fields, search & modals
    ├── 🎨 activity.css         # Ring chart, legend, filters & ranking rows
    └── 🎨 fontfamily.css       # Poppins & Inter font utility classes
```

---

## 🛠️ Development & Contributing

### 💻 Local Workflow
No build step is needed:
1. Edit any HTML, CSS, or JavaScript file.
2. Open `chrome://extensions` and click **Reload** on the Cerraweb card.
3. Debug each surface using Chrome DevTools:
   - **Popup:** Right-click inside the popup → **Inspect**.
   - **Dashboard / Activity:** Open the tab and press <kbd>F12</kbd> (<kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd> on macOS).
   - **Service worker:** Click **service worker** on the Cerraweb card in `chrome://extensions`.

### 📐 Conventions
- **Branches:** Use descriptive prefixes such as `feat/...`, `fix/...`, `refactor/...`, or `docs/...`.
- **Commits:** Use concise conventional-style messages (e.g., `feat: ...`, `fix: ...`, `refactor: ...`, `style: ...`, `docs: ...`).

### 🤝 Contributing & Reporting Issues
1. Fork the repository.
2. Create a branch (`git checkout -b feat/your-change`).
3. Test your changes by reloading the unpacked extension in Chrome.
4. Commit your changes and open a Pull Request against [`Anandaxing/Cerraweb`](https://github.com/Anandaxing/Cerraweb).
5. Found a bug or have a feature idea? Open an issue on [GitHub Issues](https://github.com/Anandaxing/Cerraweb/issues) with steps to reproduce, your Chrome version, and any relevant DevTools console output.

---

## 📄 License & Acknowledgments

- **License:** Distributed under the [MIT License](LICENSE) — Copyright (c) 2026 **Ananda Adiputra** ([@Anandaxing](https://github.com/Anandaxing)).
- **Acknowledgments:**
  - Built with [Chrome Extensions Manifest V3](https://developer.chrome.com/docs/extensions/develop/) APIs.
  - Typography powered by [Poppins](https://fonts.google.com/specimen/Poppins) and [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts.

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-16a34a?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="MIT License" /></a>
  <a href="https://github.com/Anandaxing/Cerraweb"><img src="https://img.shields.io/badge/GitHub-Cerraweb-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repo" /></a>
  <a href="https://github.com/Anandaxing/Cerraweb/issues"><img src="https://img.shields.io/badge/Report-Issue-e11d48?style=for-the-badge&logo=github&logoColor=white" alt="Report Issue" /></a>
</p>
