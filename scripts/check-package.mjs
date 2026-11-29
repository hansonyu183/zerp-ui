import { execFileSync } from "node:child_process";
import {
  mkdir,
  realpath,
  mkdtemp,
  cp,
  readFile,
  writeFile,
  stat,
  readdir,
} from "node:fs/promises";
import { resolve, join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { chromium, webkit } from "@playwright/test";
import { applicationAlignmentSmoke } from "./application-alignment-smoke.mjs";
import { authAlignmentSmoke } from "./auth-alignment-smoke.mjs";
import { directModelSmoke } from "./direct-model-smoke.mjs";
import { uiPreferencesSmoke } from "./ui-preferences-smoke.mjs";
import { recordWindowSmoke } from "./record-window-smoke.mjs";
import { voucherWindowSmoke } from "./voucher-window-smoke.mjs";
import { templatePrintSmoke } from "./template-print-smoke.mjs";
async function modelSmoke(page) {
  const model = await directModelSmoke(page);
  await page.reload();
  const alignment = await applicationAlignmentSmoke(page);
  await page.reload();
  const preferences = await uiPreferencesSmoke(page, {
    layout: false,
    workbench: false,
  });
  return { ...model, alignment, preferences };
}

const modelScenario = {
  name: "model",
  smoke: modelSmoke,
  check:
    "model-only authentication/customer and business operation interactions",
};
const printScenario = {
  name: "print",
  smoke: templatePrintSmoke,
  check: "template print preview and Chromium PDF output",
};
const recordWindowScenario = {
  name: "record-window",
  async smoke(page) {
    return [
      ...(await recordWindowSmoke(page)),
      ...(await voucherWindowSmoke(page)),
    ];
  },
  check: "shared object, owned detail and VOU windows",
};
const scenario = process.argv.includes("--record-window")
  ? recordWindowScenario
  : process.argv.includes("--voucher")
    ? {
        name: "voucher",
        smoke: voucherWindowSmoke,
        check: "shared VOU window and child creation",
      }
    : process.argv.includes("--print-template")
      ? printScenario
      : process.argv.includes("--ui-preferences")
        ? {
            name: "ui-preferences",
            smoke: uiPreferencesSmoke,
            check: "UI preferences interactions and layout",
          }
        : process.argv.includes("--auth-alignment")
          ? {
              name: "auth-alignment",
              smoke: authAlignmentSmoke,
              check: "authentication layout and actions",
            }
          : modelScenario;

function outputPath(flag) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return;
  assert.ok(process.argv[index + 1], `${flag} requires a path`);
  return resolve(process.argv[index + 1]);
}

const releaseEvidenceDir = outputPath("--release-evidence-dir");
const evidencePath = outputPath("--evidence");
const scenarios = releaseEvidenceDir
  ? [modelScenario, printScenario, recordWindowScenario]
  : [scenario];
const exampleName = "model";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceBase = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const commands = [];
const run = (cmd, args, cwd = root) => {
  try {
    execFileSync(cmd, args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 32 << 20,
      env:
        cmd === "npm" && args[0] === "install"
          ? {
              ...process.env,
              HTTP_PROXY: "",
              HTTPS_PROXY: "",
              ALL_PROXY: "",
              http_proxy: "",
              https_proxy: "",
              all_proxy: "",
              NO_PROXY: "*",
            }
          : process.env,
    });
  } catch (error) {
    if (error.stdout) process.stderr.write(error.stdout);
    if (error.stderr) process.stderr.write(error.stderr);
    throw error;
  }
  commands.push({ command: [cmd, ...args], cwd, exitCode: 0 });
  console.log(`✓ ${cmd} ${args.join(" ")}`);
};
await mkdir(join(root, ".scratch"), { recursive: true });
const dir = await realpath(
  await mkdtemp(join(root, ".scratch/package-check-")),
);
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const artifactIndex = process.argv.indexOf("--tgz");
assert.ok(
  artifactIndex < 0 || process.argv[artifactIndex + 1],
  "--tgz requires a path",
);
if (artifactIndex < 0) run("pnpm", ["pack", "--pack-destination", dir]);
const tgz =
  artifactIndex < 0
    ? join(dir, `zerp-ui-${pkg.version}.tgz`)
    : resolve(process.argv[artifactIndex + 1]);
await stat(tgz);
const consumer = join(dir, "consumer");
await mkdir(consumer);
const dev = Object.fromEntries(
  ["vite", "@vitejs/plugin-vue", "typescript", "vue-tsc", "@types/node"].map(
    (key) => [key, pkg.devDependencies[key]],
  ),
);
await writeFile(
  join(consumer, "package.json"),
  JSON.stringify(
    {
      private: true,
      type: "module",
      dependencies: {
        "@zerp/ui": `file:${tgz}`,
        ...Object.fromEntries(
          Object.keys(pkg.peerDependencies).map((name) => [
            name,
            pkg.devDependencies[name],
          ]),
        ),
      },
      devDependencies: dev,
    },
    null,
    2,
  ),
);
await cp(join(root, "examples", exampleName), consumer, {
  recursive: true,
  filter: (path) => !path.includes("/dist"),
});
await cp(join(root, "examples/shared"), join(consumer, "shared"), {
  recursive: true,
});
for (const name of ["main.ts"]) {
  const path = join(consumer, name);
  await writeFile(
    path,
    (await readFile(path, "utf8")).replaceAll('"../shared/', '"./shared/'),
  );
}
for (const name of ["business-model", "families", "workbench", "public-api"]) {
  const fixture = await readFile(
    join(root, `tests/${name}.type-test.ts`),
    "utf8",
  );
  await writeFile(
    join(consumer, `${name}.type-test.ts`),
    fixture
      .replaceAll("../src/index", "@zerp/ui")
      .replaceAll("../src/model", "@zerp/ui/model"),
  );
}
await cp(
  join(root, "examples/model-contract/static-application.type-example.ts"),
  join(consumer, "business-model.type-example.ts"),
);
await writeFile(
  join(consumer, "tsconfig.json"),
  JSON.stringify(
    {
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "Bundler",
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        lib: ["ES2022", "DOM"],
        types: ["vite/client"],
      },
      include: ["**/*.ts", "**/*.vue"],
    },
    null,
    2,
  ),
);
run(
  "npm",
  ["install", "--ignore-scripts", "--no-audit", "--no-fund"],
  consumer,
);
const require = createRequire(join(consumer, "package.json"));
for (const name of ["vue", "vuetify", "vue-router", "@zerp/ui/style.css"])
  assert.ok(
    require.resolve(name).startsWith(join(consumer, "node_modules")),
    `${name} escaped independent install tree`,
  );
run(
  process.execPath,
  [
    "--input-type=module",
    "--eval",
    "import assert from 'node:assert/strict'; import * as model from '@zerp/ui/model'; assert.ok(Object.values(model).every((constructor) => typeof constructor === 'function')); const label = new model.LabelField({ key: 'number', label: '单号', value: 'AA01' }); assert.ok(!('kind' in label)); assert.equal(label.value, 'AA01');",
  ],
  consumer,
);
await cp(
  join(root, "examples/model-contract/static-application.type-test.ts"),
  join(consumer, "static-application.type-test.ts"),
);
const libraryRequire = createRequire(require.resolve("@zerp/ui/style.css"));
for (const name of Object.keys(pkg.peerDependencies)) {
  assert.equal(
    libraryRequire.resolve(name),
    require.resolve(name),
    `${name} has a second host instance`,
  );
}
run("npm", ["ls", "vue", "vuetify", "vue-router", "--all"], consumer);
for (const path of [
  "src/app/work/views/list/DataList.vue",
  "dist/app/work/views/list/DataList.vue.d.ts",
  "dist/index.js",
]) {
  assert.throws(() => require.resolve(`@zerp/ui/${path}`), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
}
const cssPath = require.resolve("@zerp/ui/style.css"),
  css = await readFile(cssPath, "utf8");
for (const [, url] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
  assert.ok(!url.startsWith("data:"));
  await stat(resolve(dirname(cssPath), url));
}
run(join(consumer, "node_modules/.bin/vue-tsc"), ["--noEmit"], consumer);
// Check every shipped declaration, including those not used by this example.
// Upstream Vuetify/TypeScript declarations have their own diagnostics; do not
// suppress our package's diagnostics with the consumer's skipLibCheck setting.
const ts = require("typescript");
const declarationRoot = dirname(require.resolve("@zerp/ui/style.css"));
const declarationFiles = (await readdir(declarationRoot, { recursive: true }))
  .filter((name) => name.endsWith(".d.ts"))
  .map((name) => join(declarationRoot, name));
const declarationProgram = ts.createProgram(declarationFiles, {
  strict: true,
  skipLibCheck: false,
  noEmit: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  types: [],
});
const declarationDiagnostics = ts.getPreEmitDiagnostics(declarationProgram);
const packageDiagnostics = declarationDiagnostics.filter(
  (diagnostic) =>
    !diagnostic.file ||
    diagnostic.file.fileName.startsWith(`${declarationRoot}/`),
);
assert.equal(
  packageDiagnostics.length,
  0,
  ts.formatDiagnosticsWithColorAndContext(packageDiagnostics, {
    getCanonicalFileName: (name) => name,
    getCurrentDirectory: () => consumer,
    getNewLine: () => "\n",
  }),
);
run(join(consumer, "node_modules/.bin/vite"), ["build"], consumer);
const { preview } = await import(pathToFileURL(require.resolve("vite")));
const printEvidenceRoot = join(
  root,
  ".scratch/print-output",
  dir.split("/").at(-1),
);
const digest = async () =>
  createHash("sha256")
    .update(await readFile(tgz))
    .digest("hex");
const sha256 = await digest();
let server, exampleServer, browser;
try {
  server = await preview({
    root: consumer,
    configFile: join(consumer, "vite.config.ts"),
    preview: { host: "127.0.0.1", port: 0, strictPort: false },
  });
  const exampleRoot = join(root, "examples", exampleName);
  exampleServer = await preview({
    root: exampleRoot,
    configFile: join(exampleRoot, "vite.config.ts"),
    preview: { host: "127.0.0.1", port: 0, strictPort: false },
  });
  browser = await (
    process.argv.includes("--webkit") ? webkit : chromium
  ).launch({
    headless: true,
    downloadsPath: join(dir, "downloads"),
  });
  const reports = [];
  for (const { name, smoke, check } of scenarios) {
    const errors = [];
    const requests = [];
    const callbackTrace = [];
    async function runScenario(previewServer, mode) {
      const address = previewServer.httpServer.address();
      assert.ok(address && typeof address !== "string");
      const context = await browser.newContext();
      try {
        context.setDefaultTimeout(30_000);
        const page = await context.newPage();
        page.on("request", (request) =>
          requests.push({
            url: request.url(),
            method: request.method(),
            type: request.resourceType(),
          }),
        );
        page.on("console", (message) => {
          if (message.text().startsWith("synthetic-call:"))
            callbackTrace.push(message.text().slice("synthetic-call:".length));
        });
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("requestfailed", (request) =>
          errors.push(`Failed resource: ${request.url()}`),
        );
        page.on("response", (response) => {
          if (response.status() >= 400)
            errors.push(`HTTP ${response.status()}: ${response.url()}`);
        });
        await page.addInitScript(() => {
          window.print = () => {};
        });
        await page.goto(`http://127.0.0.1:${address.port}`);
        return await smoke(page, {
          sourceBase,
          tgzSha256: sha256,
          mode,
          directory: join(printEvidenceRoot, mode),
        });
      } finally {
        await context.close();
      }
    }

    const installed = await runScenario(server, "installed-tgz");
    const built = await runScenario(exampleServer, "built-example");
    assert.deepEqual(errors, []);
    reports.push({
      name,
      report: {
        sourceBase,
        commands,
        requests,
        callbackTrace,
        scenarios: { installed, built },
        sha256,
        tgz,
        consumer,
        declarations: {
          checkedFiles: declarationFiles.length,
          packageErrors: packageDiagnostics.length,
          thirdPartyDiagnostics:
            declarationDiagnostics.length - packageDiagnostics.length,
        },
        checks: [
          "independent install",
          "type inference and rejected pairs",
          "production build",
          "CSS/font resolution",
          "public exports",
          "single Vue/Vuetify/Router host resolution and npm installation tree",
          "no failed browser assets",
          check,
        ],
        exitCode: 0,
      },
    });
  }
  assert.equal(
    execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
    }).trim(),
    sourceBase,
    "source HEAD must remain unchanged throughout package validation",
  );
  assert.equal(
    await digest(),
    sha256,
    "tarball changed during package validation",
  );
  for (const { name, report } of reports) {
    const json = JSON.stringify(report, null, 2);
    if (releaseEvidenceDir)
      await writeFile(join(releaseEvidenceDir, `${name}.json`), json + "\n");
    else {
      await writeFile(join(dir, "evidence.json"), json);
      if (evidencePath) await writeFile(evidencePath, json + "\n");
    }
    console.log(
      JSON.stringify({ slice: name, sourceBase, sha256, exitCode: 0 }),
    );
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await Promise.all(
      [server, exampleServer]
        .filter(Boolean)
        .map(
          ({ httpServer }) =>
            new Promise((resolve, reject) =>
              httpServer.close((error) => (error ? reject(error) : resolve())),
            ),
        ),
    );
  }
}
