const { build } = require("esbuild");
const pkg = require("./package.json");
const path = require("path");

const versionDefine = { __APP_VERSION__: JSON.stringify(pkg.version) };

async function main() {
  // Library build: share code between Node and Browser entry points
  await build({
    entryPoints: {
      index: "src/index.ts",
      "index.browser": "src/index.browser.ts",
    },
    outdir: "dist",
    bundle: true,
    platform: "neutral",
    format: "esm",
    sourcemap: true,
    splitting: true,
    external: ["node:*"],
    define: versionDefine,
  });

  // CLI build: thin wrapper referencing the library at runtime
  await build({
    entryPoints: { "interface/cli": "src/interface/cli.ts" },
    outbase: "src",
    outdir: "dist",
    bundle: true,
    platform: "node",
    format: "esm",
    sourcemap: true,
    external: ["node:*", "commander", "inquirer"],
    define: versionDefine,
    plugins: [
      {
        name: "external-lib",
        setup(build) {
          build.onResolve({ filter: /^\.\.$/ }, (args) => {
            if (args.importer.includes("src/interface")) {
              return { path: "../index.js", external: true };
            }
          });
        },
      },
    ],
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
