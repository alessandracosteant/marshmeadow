/**
 * Builds the .vsix: icon, production bundles, then `vsce package`. Until
 * package.json has a `repository`, relative images and links in the README
 * cannot be resolved for the Marketplace, so a copy of the README without
 * them is packaged instead. Never publishes.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const run = (cmd: string, args: string[]): void => void execFileSync(cmd, args, { stdio: "inherit" });
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { repository?: unknown };

run("node", ["scripts/icon.ts"]);
run("node", ["scripts/build.ts", "--production"]);
const args = ["vsce", "package", "--no-dependencies"];
if (!pkg.repository) {
  mkdirSync("out", { recursive: true });
  const readme = readFileSync("README.md", "utf8")
    .replace(/^!\[[^\]]*\]\([^)]*\)\n\n?/gm, "") // relative images
    .replace(/<p align="center">\s*<img src="(?!https?:)[^"]*"[^>]*>\s*<\/p>\n\n?/g, "") // relative <img> blocks
    .replace(/\[([^\]]+)\]\((?!https?:|#)[^)]*\)/g, "$1"); // relative links become plain text
  writeFileSync("out/README.marketplace.md", readme);
  args.push("--allow-missing-repository", "--readme-path", "out/README.marketplace.md");
}
run("npx", args);
