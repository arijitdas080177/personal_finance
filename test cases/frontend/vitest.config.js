import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

// Run from test cases/frontend/ so @testing-library/* resolves from its own node_modules.
// Alias react and react-dom so the component source also uses the SAME copies,
// avoiding the dual-React "Invalid hook call" crash.
const ownModules = path.resolve(__dirname, "node_modules");

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./setup.js"],
  },
  resolve: {
    alias: [
      { find: /^react$/, replacement: path.join(ownModules, "react") },
      { find: /^react-dom$/, replacement: path.join(ownModules, "react-dom") },
      { find: /^react-dom\/(.+)$/, replacement: path.join(ownModules, "react-dom/$1") },
    ],
    dedupe: ["react", "react-dom"],
  },
});
