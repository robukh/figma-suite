import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://hobbin.design",
  trailingSlash: "always",
  // Every style and script is its own file, so the security policy needs no exceptions for inline code.
  build: { inlineStylesheets: "never" },
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
