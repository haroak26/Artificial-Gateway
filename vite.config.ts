import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
    ...(process.env.REPL_ID !== undefined
      ? [
          (await import("@replit/vite-plugin-runtime-error-modal")).default(),
          (await import("@replit/vite-plugin-cartographer")).cartographer(),
          (await import("@replit/vite-plugin-dev-banner")).devBanner(),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
    // Use polling for HMR instead of native inotify watchers. Native watchers
    // hit `ENOSPC: System limit for number of file watchers reached` on
    // constrained hosts (e.g. Replit runners). Polling is reliable
    // everywhere at a small CPU cost; ignore node_modules to stay light.
    watch: {
      usePolling: true,
      interval: 500,
      binaryInterval: 1000,
      ignored: ["**/node_modules/**", "**/.git/**", "**/dist/**"],
    },
  },
});
