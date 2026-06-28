import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile } from "fs/promises";

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
async function buildSdkFiles() {
  await esbuild({
    entryPoints: ["sdk/src/index.ts"],
    bundle: true,
    format: "esm",
    outfile: "sdk/dist/artificial-gateway.mjs",
    logLevel: "info",
  });
  await esbuild({
    entryPoints: ["sdk/src/index.ts"],
    bundle: true,
    format: "cjs",
    outfile: "sdk/dist/artificial-gateway.cjs",
    logLevel: "info",
  });
  const { execSync } = await import("child_process");
  execSync(
    "npx tsc sdk/src/index.ts --declaration --emitDeclarationOnly --outDir sdk/dist --moduleResolution bundler --module esnext --target es2022 --lib es2022,dom --skipLibCheck",
    { stdio: "inherit" },
  );
  execSync("mv -f sdk/dist/index.d.ts sdk/dist/artificial-gateway.d.ts 2>/dev/null", { stdio: "inherit" });
  execSync("cd sdk && npm pack --pack-destination dist/ 2>/dev/null", { stdio: "inherit" });
}

const allowlist = [
  "@google/generative-ai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  console.log("building sdk...");
  await buildSdkFiles();

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
