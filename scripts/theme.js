(() => {
  const STORAGE_KEY = "cerraweb-theme";
  const DARK = "dark";
  const LIGHT = "light";

  function getSystemTheme() {
    return window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? DARK
      : LIGHT;
  }

  function getCachedTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === DARK || saved === LIGHT) return saved;
    } catch {
      // Ignore localStorage access errors
    }
    return getSystemTheme();
  }

  function updateToggleButtons(theme) {
    const isDark = theme === DARK;
    const buttons = document.querySelectorAll("#themeToggleBtn, .theme-button");
    const iconSrc = isDark ? "../assets/sun.svg" : "../assets/moon.svg";
    const label = isDark ? "Switch to light mode" : "Switch to dark mode";

    buttons.forEach((btn) => {
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.setAttribute("aria-pressed", String(isDark));

      const img = btn.querySelector("img");
      if (img) {
        img.src = iconSrc;
        img.alt = isDark ? "Light mode" : "Dark mode";
      }
    });
  }

  function applyTheme(theme, { persist = false } = {}) {
    const normalized = theme === DARK ? DARK : LIGHT;
    document.documentElement.setAttribute("data-theme", normalized);

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
      } catch {
        // Ignore localStorage errors
      }
      if (globalThis.chrome?.storage?.local) {
        chrome.storage.local.set({ theme: normalized });
      }
    }

    updateToggleButtons(normalized);
  }

  // Apply cached theme synchronously before first paint to prevent FOUC
  const initialTheme = getCachedTheme();
  document.documentElement.setAttribute("data-theme", initialTheme);

  // Sync with chrome.storage.local if available
  if (globalThis.chrome?.storage?.local) {
    chrome.storage.local.get("theme", ({ theme }) => {
      if (theme === DARK || theme === LIGHT) {
        try {
          localStorage.setItem(STORAGE_KEY, theme);
        } catch {
          // Ignore localStorage errors
        }
        applyTheme(theme);
      }
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes.theme) {
        const next = changes.theme.newValue;
        if (next === DARK || next === LIGHT) {
          try {
            localStorage.setItem(STORAGE_KEY, next);
          } catch {
            // Ignore localStorage errors
          }
          applyTheme(next);
        }
      }
    });
  }

  // Keep multiple open tabs in sync via localStorage events as well
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY && (e.newValue === DARK || e.newValue === LIGHT)) {
      applyTheme(e.newValue);
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    const current =
      document.documentElement.getAttribute("data-theme") || initialTheme;
    updateToggleButtons(current);

    const buttons = document.querySelectorAll("#themeToggleBtn, .theme-button");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const active = document.documentElement.getAttribute("data-theme");
        const next = active === DARK ? LIGHT : DARK;
        applyTheme(next, { persist: true });
      });
    });
  });
})();
