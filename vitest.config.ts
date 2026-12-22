import { defineConfig } from "vitest/config";

// Keep unit tests independent of the Workers plugin and the Playwright suite.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
});
