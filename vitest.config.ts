import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },

  test: {
    coverage: {
      exclude: ["**/*.test.{ts,tsx}", "**/globals.css"],
      include: ["lib/**", "app/**"],
      provider: "v8",
      reporter: ["text", "html", "json"],
    },

    environment: "jsdom",
    exclude: ["node_modules/**", ".next/**", "out/**"],

    globals: true,
    include: ["**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
