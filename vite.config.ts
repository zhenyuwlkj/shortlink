import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import path from "node:path";

export default defineConfig({
  root: "frontend",
  plugins: [react(), tailwindcss(), cloudflare({ configPath: "../wrangler.jsonc" })],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./frontend/src"),
      "@shared": path.resolve(import.meta.dirname, "./shared"),
    },
  },
});
