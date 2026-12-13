export const THEME_STORAGE_KEY = "tb_theme";
export const THEMES = Object.freeze(["light", "dark"]);

export function normalizeTheme(value) {
  return value === "dark" ? "dark" : "light";
}

export function loadStoredTheme() {
  try {
    return normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "light";
  }
}

export function applyTheme(theme) {
  const next = normalizeTheme(theme);

  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.dataset.theme = next;
    root.classList.toggle("dark", next === "dark");
    root.style.colorScheme = next;
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota or private-mode errors.
  }

  return next;
}
