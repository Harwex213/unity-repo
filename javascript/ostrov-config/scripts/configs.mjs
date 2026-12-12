/**
 * The config versions of the editor. Each version is one file `data/configs/<n>.json`, in git.
 * `n` is a whole number from 1. `data/configs/index.json` lists the versions.
 *
 * The dev server serves these files from disk and writes a version on POST.
 * A POST of a new version also adds it to the index.
 * The build copies `data/` next to `index.html`; there the versions are read-only.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const CONFIG_FORMAT = "ostrov-links";
const INDEX_FILE = "index.json";
const VERSION_FILE = /^\/data\/configs\/([1-9][0-9]{0,5})\.json$/;
/** A config is a few dozen kilobytes; anything bigger is a mistake. */
const MAX_BODY_BYTES = 2 * 1024 * 1024;

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

const configsDir = (root) => path.join(root, "data", "configs");

const readIndex = async (root) => {
  try {
    const value = JSON.parse(await readFile(path.join(configsDir(root), INDEX_FILE), "utf8"));
    return Array.isArray(value.versions) ? value.versions.filter((item) => Number.isInteger(item) && item > 0) : [];
  } catch {
    return [];
  }
};

const writeIndex = async (root, versions) => {
  const sorted = [...new Set(versions)].sort((a, b) => a - b);
  await writeFile(path.join(configsDir(root), INDEX_FILE), `${JSON.stringify({ versions: sorted })}\n`);
};

/** Throws on a body that is not a config of this version. The app checks the content in depth. */
const parseConfig = (text, version) => {
  const value = JSON.parse(text);
  if (!isRecord(value) || value.format !== CONFIG_FORMAT) {
    throw new Error(`expected { "format": "${CONFIG_FORMAT}" }`);
  }

  if (value.configTemplateVersion !== version) {
    throw new Error(`configTemplateVersion must be ${version}`);
  }

  if (!Array.isArray(value.buildings) || !isRecord(value.combat)) {
    throw new Error("buildings must be an array, combat must be an object");
  }

  return value;
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("body is too big"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
};

/** A connect middleware for `devServer.setupMiddlewares`. */
const configsMiddleware = (root) => async (req, res, next) => {
  const url = (req.url ?? "").split("?")[0];

  try {
    if (url === `/data/configs/${INDEX_FILE}`) {
      if (req.method !== "GET") {
        send(res, 405, JSON.stringify({ ok: false, error: "method not allowed" }));
        return;
      }

      send(res, 200, JSON.stringify({ versions: await readIndex(root) }));
      return;
    }

    const match = VERSION_FILE.exec(url);
    if (!match) {
      next();
      return;
    }

    const version = Number(match[1]);
    const file = path.join(configsDir(root), `${version}.json`);

    if (req.method === "GET") {
      send(res, 200, await readFile(file, "utf8"));
      return;
    }

    if (req.method === "POST") {
      const config = parseConfig(await readBody(req), version);
      await mkdir(configsDir(root), { recursive: true });
      await writeFile(file, `${JSON.stringify(config, null, 2)}\n`);

      const versions = await readIndex(root);
      if (!versions.includes(version)) {
        await writeIndex(root, [...versions, version]);
      }

      send(res, 200, JSON.stringify({ ok: true }));
      return;
    }

    send(res, 405, JSON.stringify({ ok: false, error: "method not allowed" }));
  } catch (error) {
    const status = error && error.code === "ENOENT" ? 404 : 400;
    send(res, status, JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }));
  }
};

export { configsMiddleware };
