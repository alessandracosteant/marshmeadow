import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // The real `vscode` module only exists inside the editor; tests use a small fake.
    alias: { vscode: fileURLToPath(new URL("./test/extension/vscode-fake.ts", import.meta.url)) },
  },
  test: {
    include: ["test/**/*.test.ts"],
    // Integration tests run inside VS Code (npm run test:integration).
    exclude: ["test/integration/**", "node_modules/**"],
    reporters: ["dot"],
  },
});
