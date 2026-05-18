const { build } = require("esbuild");
const pkg = require("./package.json");

const versionDefine = { __APP_VERSION__: JSON.stringify(pkg.version) };

async function main() {
  // Library bundle: self-contained ESM for consumers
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
