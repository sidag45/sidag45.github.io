import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Every page stays its own HTML file so existing links (feed.html, group.html?id=...) keep working.
const pages = [
  "index",
  "about",
  "login",
  "onboarding",
  "feed",
  "explore",
  "group",
  "post",
  "friends",
  "games",
  "game",
  "announcements",
  "market",
  "listing",
  "person",
];
// Source pages, src/ and public/ live in app/. The built site is written to this folder itself,
// so inst630/terpfeed/index.html is the page GitHub Pages and Live Server open.
const root = fileURLToPath(new URL("./app/", import.meta.url));
const site = fileURLToPath(new URL(".", import.meta.url));

// The build can't empty its own folder (the source lives here too), so it clears the old bundles first.
const clearOldBundles = {
  name: "clear-old-bundles",
  apply: "build" as const,
  buildStart() {
    rmSync(`${site}assets`, { recursive: true, force: true });
  },
};

export default defineConfig({
  root,
  base: "./", // relative URLs, so the build works at /inst630/terpfeed/ on GitHub Pages
  plugins: [react(), clearOldBundles],
  build: {
    outDir: site,
    emptyOutDir: false,
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p, `${root}${p}.html`])),
    },
  },
});
