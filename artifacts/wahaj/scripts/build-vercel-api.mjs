import { build } from "esbuild";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const artifactRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const entryPoint = resolve(artifactRoot, "../../lib/baseera/src/service.ts");
const outfile = resolve(artifactRoot, "baseera-runtime.js");

const result = await build({
  entryPoints: [entryPoint],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node26",
  sourcemap: false,
  legalComments: "none",
  metafile: true,
});

const output = Object.values(result.metafile.outputs).find((item) => item.entryPoint);
const externalImports = output?.imports.filter((item) => item.external) ?? [];
if (externalImports.length > 0) {
  throw new Error(
    `BASEERA server bundle is not self-contained: ${externalImports.map((item) => item.path).join(", ")}`,
  );
}

console.info("Built self-contained BASEERA server runtime.");
