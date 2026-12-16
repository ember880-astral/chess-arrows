import { build } from "esbuild";

const common = {
  bundle: true,
  platform: "browser",
  target: "chrome109",
  legalComments: "none",
  sourcemap: false,
};

await Promise.all([
  build({
    ...common,
    entryPoints: ["src/content.js"],
    outfile: "extension/content.js",
    format: "iife",
  }),
  build({
    ...common,
    entryPoints: ["src/popup.js"],
    outfile: "extension/popup.js",
    format: "iife",
  }),
]);

console.log("Built extension/content.js and extension/popup.js");
