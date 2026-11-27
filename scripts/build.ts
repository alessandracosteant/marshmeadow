/**
 * Three bundles: the extension host for desktop (Node, CJS), the extension
 * host for the web (webworker), and the webview script (browser IIFE).
 * `--production` minifies and drops source maps.
 */
import { build, type BuildOptions } from "esbuild";

const production = process.argv.includes("--production");
const common: BuildOptions = {
  bundle: true,
  minify: production,
  sourcemap: !production,
  legalComments: "none",
  logLevel: "warning",
};

await Promise.all([
  build({
    ...common,
    entryPoints: ["src/extension/extension.ts"],
    outfile: "dist/extension.cjs",
    platform: "node",
    format: "cjs",
    target: "node18",
    external: ["vscode"],
  }),
  build({
    ...common,
    entryPoints: ["src/extension/extension.ts"],
    outfile: "dist/web/extension.js",
    platform: "browser",
    format: "cjs",
    target: "es2022",
    external: ["vscode"],
  }),
  build({
    ...common,
    entryPoints: ["src/webview/main.ts"],
    outfile: "dist/webview.js",
    platform: "browser",
    format: "iife",
    target: "es2022",
  }),
]);
console.log(`built dist/ (${production ? "production" : "development"})`);
