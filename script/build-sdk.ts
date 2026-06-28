import { build as esbuild } from "esbuild";
import { execSync } from "child_process";
import { rm } from "fs/promises";

async function main() {
  await rm("sdk/dist", { recursive: true, force: true }).catch(() => {});

  console.log("building sdk esm...");
  await esbuild({
    entryPoints: ["sdk/src/index.ts"],
    bundle: true,
    format: "esm",
    outfile: "sdk/dist/artificial-gateway.mjs",
    logLevel: "info",
  });

  console.log("building sdk cjs...");
  await esbuild({
    entryPoints: ["sdk/src/index.ts"],
    bundle: true,
    format: "cjs",
    outfile: "sdk/dist/artificial-gateway.cjs",
    logLevel: "info",
  });

  console.log("generating types...");
  execSync(
    "npx tsc sdk/src/index.ts --declaration --emitDeclarationOnly --outDir sdk/dist --moduleResolution bundler --module esnext --target es2022 --lib es2022,dom --skipLibCheck",
    { stdio: "inherit" },
  );
  execSync("mv -f sdk/dist/index.d.ts sdk/dist/artificial-gateway.d.ts 2>/dev/null", { stdio: "inherit" });

  console.log("packing tarball...");
  execSync("cd sdk && npm pack --pack-destination dist/ 2>/dev/null", { stdio: "inherit" });

  console.log("sdk built successfully");
}

main().catch((err) => {
  console.error("sdk build failed:", err);
  process.exit(1);
});
