import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:3001" } },
  test: {
    exclude: [
      "node_modules/**",
      "functions/**",
      "tests/security.test.ts",
      "tests/integration.test.ts",
    ],
  },
});
