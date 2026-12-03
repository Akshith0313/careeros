import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text", "html", "json-summary", "lcov"],
      thresholds: {
        statements: 74,
        branches: 69,
        functions: 67,
        lines: 76,
        "src/domain/**": {
          statements: 94,
          branches: 88,
          functions: 97,
          lines: 94,
        },
        "src/app/store.tsx": {
          statements: 87,
          branches: 82,
          functions: 90,
          lines: 88,
        },
      },
    },
  },
});
