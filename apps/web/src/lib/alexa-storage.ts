import { isKioskRoute } from "./cloud";

// Alexa's HTML runtime disables local storage. Depending on the WebView,
// accessing the property, reading it or writing to it can fail independently.
// Give the kiosk a separate, page-lifetime store for each unavailable API.
function memoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() { return entries.size; },
    key: (index) => Array.from(entries.keys())[index] ?? null,
    getItem: (key) => entries.get(String(key)) ?? null,
    setItem(key, value) { entries.set(String(key), String(value)); },
    removeItem(key) { entries.delete(String(key)); },
    clear() { entries.clear(); },
  };
}

function ensureStorage(name: "localStorage" | "sessionStorage"): void {
  try {
    const storage = window[name];
    const probe = "openframe.alexa.probe";
    const previous = storage.getItem(probe);
    storage.setItem(probe, previous ?? "1");
    if (previous === null) storage.removeItem(probe);
  } catch {
    Reflect.defineProperty(window, name, { configurable: true, value: memoryStorage() });
  }
}

// Run before Zustand captures its storage reference at module initialization.
// Leave ordinary browsers and kiosk launches outside the Alexa skill alone.
if (isKioskRoute() && new URLSearchParams(window.location.search).get("alexa") === "1") {
  ensureStorage("localStorage");
  ensureStorage("sessionStorage");
}
