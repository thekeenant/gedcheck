// The reader's theme: Auto (the device's setting), Light or Dark, remembered in this browser.
// Loaded in <head> so the chosen theme applies before the page paints; the header's button
// (#theme) cycles through the three.
const KEY = "family-history-theme";
const ORDER = ["auto", "light", "dark"] as const;
type Mode = (typeof ORDER)[number];
const LABEL: Record<Mode, string> = { auto: "Theme: auto", light: "Theme: light", dark: "Theme: dark" };

const isMode = (v: string | null): v is Mode => ORDER.some((m) => m === v);

function read(): Mode {
  try {
    const v = localStorage.getItem(KEY);
    return isMode(v) ? v : "auto";
  } catch {
    return "auto";
  }
}

function apply(mode: Mode): void {
  if (mode === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.dataset["theme"] = mode;
}

apply(read());
document.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("theme");
  if (!button) return;
  const show = (mode: Mode): void => {
    button.textContent = LABEL[mode];
    button.setAttribute("aria-label", LABEL[mode] + ". Change theme");
  };
  show(read());
  button.addEventListener("click", () => {
    const next = ORDER[(ORDER.indexOf(read()) + 1) % ORDER.length] ?? "auto";
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private windows can refuse storage; the choice then lasts for this page only.
    }
    apply(next);
    show(next);
  });
});
