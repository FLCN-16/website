import path from "path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: process.env.VITEST_ENV === "jsdom" ? "jsdom" : "node",
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
})
