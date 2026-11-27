// @ts-check
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/", "out/", "preview/", "coverage/", ".vscode-test/", ".vscode-test-web/", ".claude/"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { ecmaVersion: 2023, sourceType: "module" },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-non-null-assertion": "off",
      eqeqeq: ["error", "always"],
      "no-console": "off",
    },
  },
  {
    // The engine is pure: no DOM, no Node, no network.
    files: ["src/engine/**/*.ts", "src/shared/**/*.ts"],
    rules: {
      "no-restricted-globals": ["error", "document", "window", "fetch", "XMLHttpRequest", "WebSocket", "localStorage"],
      "no-restricted-imports": ["error", { patterns: ["node:*", "vscode"] }],
    },
  },
  {
    // The extension host also runs on the web: no Node APIs, no network.
    files: ["src/extension/**/*.ts"],
    rules: {
      "no-restricted-globals": ["error", "fetch", "XMLHttpRequest", "WebSocket"],
      "no-restricted-imports": ["error", { patterns: ["node:*"] }],
    },
  },
);
