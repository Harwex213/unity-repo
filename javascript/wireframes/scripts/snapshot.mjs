// Renders hash routes of the app to PNG files with headless Chromium, to look at a change without a browser.
//
// Usage:
//   npm run snapshot                                   # the default set, see DEFAULT_SHOTS
//   npm run snapshot -- [--scheme=light|dark|both] [--size=WxH] [--suffix=-wide] <route>[@name] ...
//
// Examples:
//   npm run snapshot -- /phase-build
//   npm run snapshot -- --scheme=both "/phase-build?open=hex-card@build-card"
//   npm run snapshot -- "/phase-build?guide=13@build-guide"
//   npm run snapshot -- --size=2560x1300 --suffix=-wide        # the default set in a wide window
//
// - Builds the app into .snapshots/dist-<pid> (not dist/), serves it on a free port, removes it at the end.
//   A folder per run: two runs at once must not delete each other's build (that gave 404 on the pages).
// - Writes .snapshots/<name>.png, and .snapshots/<name>-dark.png for the dark scheme.
//   The name defaults to the route with "/" and "?" replaced.
// - Exits with code 1 when a page throws or logs an error.
//
// Playwright: `playwright-core` of this package when installed, else PLAYWRIGHT_MODULE,
// else a copy in a sibling package (e.g. ../ostrov-prototypes/node_modules/playwright-core).
// Chromium: CHROMIUM_PATH, else the newest headless shell in ~/Library/Caches/ms-playwright.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let viewport = { width: 1600, height: 960 };
let suffix = "";
const SETTLE_MS = 500;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

// The default set: every page, the open hex cards, guide steps, both schemes for some.
const DEFAULT_SHOTS = [
  { route: "/", name: "home", schemes: ["light", "dark"] },
  { route: "/?guide=4", name: "home-guide", schemes: ["light"] },
  { route: "/main", name: "main", schemes: ["light"] },
  { route: "/main?open=exit", name: "main-exit", schemes: ["light"] },
  { route: "/new-game", name: "new-game", schemes: ["light"] },
  { route: "/continue", name: "continue", schemes: ["light"] },
  { route: "/network", name: "network", schemes: ["light"] },
  { route: "/network?open=create", name: "network-create", schemes: ["light"] },
  { route: "/network?open=password", name: "network-password", schemes: ["light"] },
  { route: "/lobby", name: "lobby", schemes: ["light", "dark"] },
  { route: "/lobby?room=Небесные бароны&seats=4&players=2&lock=1&join=1", name: "lobby-join", schemes: ["light"] },
  { route: "/lobby?open=full", name: "lobby-full", schemes: ["light"] },
  { route: "/settings", name: "settings", schemes: ["light"] },
  { route: "/game-start", name: "game-start", schemes: ["light"] },
  { route: "/game-start?open=placed", name: "game-start-placed", schemes: ["light", "dark"] },
  { route: "/phase-build", name: "phase-build", schemes: ["light", "dark"] },
  { route: "/phase-build?open=hex-card", name: "phase-build-hex-empty", schemes: ["light", "dark"] },
  { route: "/phase-build?open=building-card", name: "phase-build-hex-farm", schemes: ["light", "dark"] },
  { route: "/phase-build?open=building-card-village", name: "phase-build-hex-village", schemes: ["light"] },
  { route: "/phase-build?open=building-card-stronghold", name: "phase-build-hex-stronghold", schemes: ["light"] },
  { route: "/phase-build?open=module", name: "phase-build-module", schemes: ["light"] },
  { route: "/phase-build?open=module-add", name: "phase-build-module-add", schemes: ["light"] },
  { route: "/phase-build?open=ghost", name: "phase-build-ghost", schemes: ["light"] },
  { route: "/phase-build?open=tech", name: "phase-build-tech", schemes: ["light"] },
  { route: "/phase-build?open=globe", name: "phase-build-globe", schemes: ["light", "dark"] },
  { route: "/phase-build?open=globe-cell", name: "phase-build-globe-cell", schemes: ["light"] },
  { route: "/phase-build?open=cat-advanced", name: "phase-build-cat-advanced", schemes: ["light"] },
  { route: "/phase-build?open=cat-attack", name: "phase-build-cat-attack", schemes: ["light"] },
  { route: "/phase-build?guide=1", name: "phase-build-guide-1", schemes: ["light"] },
  { route: "/phase-build?guide=13", name: "phase-build-guide-13", schemes: ["light", "dark"] },
  { route: "/phase-build?guide=14", name: "phase-build-guide-14", schemes: ["light"] },
  { route: "/phase-resources", name: "phase-resources", schemes: ["light", "dark"] },
  { route: "/phase-resources?open=facets", name: "phase-resources-facets", schemes: ["light"] },
  { route: "/phase-resources?open=particles", name: "phase-resources-particles", schemes: ["light"] },
  { route: "/phase-resources?open=slot", name: "phase-resources-slot", schemes: ["light"] },
  { route: "/phase-resources?open=village-card", name: "phase-resources-village", schemes: ["light"] },
  { route: "/phase-resources?guide=12", name: "phase-resources-guide-12", schemes: ["light"] },
  { route: "/phase-resources?open=globe", name: "phase-resources-globe", schemes: ["light"] },
  { route: "/phase-resources?open=globe-cell", name: "phase-resources-globe-cell", schemes: ["light"] },
  { route: "/phase-movement", name: "phase-movement", schemes: ["light", "dark"] },
  { route: "/phase-movement?open=select-wild", name: "phase-movement-selected", schemes: ["light"] },
  { route: "/phase-movement?open=factions", name: "phase-movement-factions", schemes: ["light"] },
  { route: "/phase-movement?open=mini-island", name: "phase-movement-island", schemes: ["light"] },
  { route: "/phase-movement?guide=11", name: "phase-movement-guide-11", schemes: ["light"] },
  { route: "/phase-battle", name: "phase-battle", schemes: ["light", "dark"] },
  { route: "/phase-battle?open=skill", name: "phase-battle-skill", schemes: ["light"] },
  { route: "/phase-battle?open=results", name: "phase-battle-results", schemes: ["light"] },
  { route: "/phase-battle?guide=12", name: "phase-battle-guide-12", schemes: ["light"] },
];

const nameOf = (route) =>
  route === "/"
    ? "home"
    : route
        .replace(/^\//, "")
        .replace(/[/?&=]+/g, "-")
        .replace(/-+$/, "");

const parseArgs = (args) => {
  let schemes = ["light"];
  const shots = [];
  for (const arg of args) {
    if (arg.startsWith("--size=")) {
      const match = /^(\d+)x(\d+)$/.exec(arg.slice("--size=".length));
      if (!match) {
        fail(`--size is WxH, got "${arg}"`);
      }
      viewport = { width: Number(match[1]), height: Number(match[2]) };
    } else if (arg.startsWith("--suffix=")) {
      suffix = arg.slice("--suffix=".length);
    } else if (arg.startsWith("--scheme=")) {
      const value = arg.slice("--scheme=".length);
      if (!["light", "dark", "both"].includes(value)) {
        fail(`--scheme is light, dark or both, got "${value}"`);
      }
      schemes = value === "both" ? ["light", "dark"] : [value];
    } else {
      const at = arg.lastIndexOf("@");
      const route = at > 0 ? arg.slice(0, at) : arg;
      if (!route.startsWith("/")) {
        fail(`A route starts with "/", got "${route}"`);
      }
      shots.push({ route, name: at > 0 ? arg.slice(at + 1) : nameOf(route) });
    }
  }
  const list = shots.length === 0 ? DEFAULT_SHOTS : shots.map((shot) => ({ ...shot, schemes }));
  return list.map((shot) => ({ ...shot, name: `${shot.name}${suffix}` }));
};

// Copies of Playwright in the sibling packages, for a machine where this package has none.
const siblingPlaywrights = () => {
  const parent = join(ROOT, "..");
  return readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => [
      join(parent, entry.name, "node_modules", "playwright-core", "index.mjs"),
      join(parent, entry.name, "node_modules", "playwright", "index.mjs"),
    ])
    .filter((path) => existsSync(path));
};

const loadPlaywright = async () => {
  const candidates = ["playwright-core", process.env.PLAYWRIGHT_MODULE, ...siblingPlaywrights()].filter(Boolean);
  for (const candidate of candidates) {
    try {
      const specifier = candidate.includes(sep) ? pathToFileURL(candidate).href : candidate;
      const module = await import(specifier);
      return module.chromium ?? module.default.chromium;
    } catch {
      // Try the next candidate.
    }
  }
  return fail("Playwright was not found. Install playwright-core or set PLAYWRIGHT_MODULE.");
};

const findChromium = () => {
  if (process.env.CHROMIUM_PATH) {
    return process.env.CHROMIUM_PATH;
  }
  const cache = join(homedir(), "Library", "Caches", "ms-playwright");
  const shells = existsSync(cache)
    ? readdirSync(cache)
        .filter((name) => name.startsWith("chromium_headless_shell-"))
        .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]))
    : [];
  for (const shell of shells) {
    for (const folder of ["chrome-headless-shell-mac-arm64", "chrome-headless-shell-mac-x64"]) {
      const binary = join(cache, shell, folder, "chrome-headless-shell");
      if (existsSync(binary)) {
        return binary;
      }
    }
  }
  return undefined;
};

const CONTENT_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
};

const serve = (dir) =>
  new Promise((done) => {
    const server = createServer((request, response) => {
      const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
      const file = normalize(join(dir, path === "/" ? "index.html" : path));
      if (!file.startsWith(dir + sep) || !existsSync(file)) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, { "content-type": CONTENT_TYPES[extname(file)] ?? "application/octet-stream" });
      response.end(readFileSync(file));
    });
    server.listen(0, "127.0.0.1", () => done(server));
  });

const shots = parseArgs(process.argv.slice(2));
const outDir = join(ROOT, ".snapshots");
const distDir = join(outDir, `dist-${process.pid}`);
rmSync(distDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

try {
  execFileSync(join(ROOT, "node_modules", ".bin", "rspack"), ["build"], {
    cwd: ROOT,
    env: { ...process.env, WIREFRAMES_OUT_DIR: distDir },
    stdio: ["ignore", "ignore", "inherit"],
  });
} catch {
  fail("The build failed.");
}

const chromium = await loadPlaywright();
const server = await serve(resolve(distDir));
const { port } = server.address();
const browser = await chromium.launch({ executablePath: findChromium() });
const errors = [];

try {
  for (const scheme of ["light", "dark"]) {
    const list = shots.filter((shot) => shot.schemes.includes(scheme));
    if (list.length === 0) {
      continue;
    }
    const context = await browser.newContext({ viewport, colorScheme: scheme });
    for (const shot of list) {
      // A fresh page per shot: the app keeps state per page load.
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(`${shot.route}: ${error}`));
      page.on("response", (response) => {
        if (response.status() >= 400) {
          errors.push(`${shot.route}: ${response.status()} ${response.url()}`);
        }
      });
      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(`${shot.route}: ${message.text()}`);
        }
      });
      await page.goto(`http://127.0.0.1:${port}/#${shot.route}`);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(SETTLE_MS);
      const file = join(outDir, `${shot.name}${scheme === "dark" ? "-dark" : ""}.png`);
      await page.screenshot({ path: file });
      console.log(file);
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
  rmSync(distDir, { recursive: true, force: true });
}

if (errors.length > 0) {
  fail(`The page reported errors:\n${errors.join("\n")}`);
}
