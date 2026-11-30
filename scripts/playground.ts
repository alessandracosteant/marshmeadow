/**
 * Builds the in-browser playground: bundles tools/playground/entry.ts with
 * esbuild and inlines it into tools/playground/template.html.
 * Output: preview/playground.html (gitignored).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const result = await build({
  entryPoints: ["tools/playground/entry.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  write: false,
  logLevel: "warning",
});
const js = result.outputFiles[0]?.text ?? "";
if (js.includes("</script")) throw new Error("The bundle contains </script and cannot be inlined");
const page = readFileSync("tools/playground/template.html", "utf8").replace("/*BUNDLE*/", () => js);
mkdirSync("preview", { recursive: true });
writeFileSync("preview/playground.html", page);
console.log(`preview/playground.html (${(page.length / 1024).toFixed(0)} KiB)`);
