import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

const testDir = path.resolve(__dirname, "../test cases/frontend");

export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: [".."] },
  },
  resolve: {
    // When resolving bare imports (e.g. @testing-library/react) from test files
    // that live outside frontend/, look in frontend/node_modules too.
    modules: [path.resolve(__dirname, "node_modules"), "node_modules"],
    dedupe: ["react", "react-dom"],
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.js"],
    include: [path.join(testDir, "**/*.test.{jsx,js}")],
  },
});
