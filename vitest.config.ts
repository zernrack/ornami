import { defineConfig } from "vitest/config";

// Keep unit tests independent of the Workers plugin and the Playwright suite.
export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: { include: ["src/**/*.test.ts"] },
});
