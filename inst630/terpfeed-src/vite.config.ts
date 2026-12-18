import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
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
const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  base: "./", // relative URLs, so the build works at /inst630/terpfeed/ on GitHub Pages
  plugins: [react()],
  build: {
    // GitHub Pages serves ../terpfeed straight from the repo, so the build goes there.
    outDir: "../terpfeed",
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p, `${root}${p}.html`])),
    },
  },
});
