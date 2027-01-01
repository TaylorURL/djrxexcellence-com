import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    // Read, then deleted, by scripts/PrerenderService.js.
    manifest: true,
    target: "es2019",
    cssTarget: ["chrome111", "edge111", "firefox113", "safari16.4"],
    rollupOptions: {
      output: {
        // Match on the node_modules folder, not the package name: a name misses
        // `react-dom/client`, and React then lands in the main chunk.
        manualChunks(id) {
          if (
            /\/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(
              id,
            )
          ) {
            return "react";
          }
          if (/\/node_modules\/@supabase\//.test(id)) return "supabase";
          return undefined;
        },
      },
    },
  },
});
