import { theme } from "../models";
import type { ThemePref } from "../models/ThemeModel";
import { useModel } from "./shared";

const LABEL: Record<ThemePref, string> = { auto: "Auto", light: "Light", dark: "Dark" };

/** The header's theme button: shows the current choice and moves to the next one on click. */
export function useThemeController() {
  useModel(theme);
  const pref = theme.pref();
  const next = theme.next();
  return {
    pref,
    label: LABEL[pref],
    description:
      pref === "auto"
        ? `Theme: Auto, following your device (${theme.resolved()} now). Switch to ${LABEL[next]}.`
        : `Theme: ${LABEL[pref]}. Switch to ${LABEL[next]}.`,
    cycle: () => theme.set(next),
  };
}
