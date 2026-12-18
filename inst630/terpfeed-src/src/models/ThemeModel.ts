import { Observable } from "./Observable";
import { read, write } from "./storage";

export type ThemePref = "auto" | "light" | "dark";
const KEY = "tf_theme";
const ORDER: ThemePref[] = ["auto", "light", "dark"];
const BAR_COLOR = { light: "#f6f4fb", dark: "#1d1e2a" } as const;

/** The color theme: Auto follows the device's light/dark setting, or the student picks one.
    The choice is saved in this browser. A tiny script in each page's <head> applies it before
    the page draws (no flash); this model keeps it applied and reacts to device changes. */
export class ThemeModel extends Observable {
  private media = window.matchMedia("(prefers-color-scheme: light)");

  constructor() {
    super();
    this.media.addEventListener("change", () => {
      if (this.pref() === "auto") this.apply();
    });
    this.apply();
  }

  pref(): ThemePref {
    const p = read<ThemePref>(KEY, "auto");
    return ORDER.includes(p) ? p : "auto";
  }
  resolved(): "light" | "dark" {
    const p = this.pref();
    return p === "auto" ? (this.media.matches ? "light" : "dark") : p;
  }
  next(): ThemePref {
    return ORDER[(ORDER.indexOf(this.pref()) + 1) % ORDER.length];
  }
  set(pref: ThemePref): void {
    write(KEY, pref);
    this.apply();
  }

  private apply(): void {
    const theme = this.resolved();
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOR[theme]);
    this.notify();
  }
}
