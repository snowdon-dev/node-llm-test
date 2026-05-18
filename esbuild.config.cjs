const { build } = require("esbuild");
const pkg = require("./package.json");

const versionDefine = { __APP_VERSION__: JSON.stringify(pkg.version) };

async function main() {
  // Node bundle: self-contained ESM for Node.js consumers
  await build({
    entryPoints: ["src/index.ts"],
    outdir: "dist",
    bundle: true,
    platform: "node",
    format: "esm",
    sourcemap: true,
    splitting: false,
    external: [],
    define: versionDefine,
  });

  // Browser bundle: ESM with Node builtins externalized
  await build({
    entryPoints: ["src/index.browser.ts"],
    outdir: "dist",
    bundle: true,
    platform: "browser",
    format: "esm",
    sourcemap: true,
    splitting: false,
    external: ["node:*"],
    define: versionDefine,
  });

  // CLI bundle: CJS so that require() in dependencies works at runtime
  await build({
    entryPoints: ["src/interface/cli.ts"],
    outbase: "src",
    outdir: "dist",
    outExtension: { ".js": ".cjs" },
    bundle: true,
    platform: "node",
    format: "cjs",
    sourcemap: true,
    define: versionDefine,
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
