import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globalSetup: ["src/__tests__/integration/preparation.ts"],
    setupFiles: ["src/__tests__/integration/environnement.ts"],
    fileParallelism: false,
  },
});
