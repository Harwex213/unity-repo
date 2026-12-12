import { DEFAULT_LINKS } from "../core/buildings";
import { DEFAULT_COMBAT, parseCombat } from "../core/combat";
import { CONFIG_INDEX_URL, configUrl, parseConfig, parseConfigIndex, serializeConfig } from "../core/config-file";
import { parseLinks } from "../core/links";
import { matchStarStats } from "../core/unit-star";
import { showNotice } from "./ui-actions";
import type { TConfig } from "../core/config-file";
import type { TStore } from "../store/store";

/**
 * The config versions live in `data/configs/<n>.json`. The toolbar selects one version.
 * Every edit of the links or the combat numbers is written to the selected version.
 */

const DEFAULT_CONFIG: TConfig = { links: DEFAULT_LINKS, combat: DEFAULT_COMBAT };

/** The browser remembers the selected version. */
const SELECTED_VERSION_KEY = "ostrov-links/config-version";

/** The old editor kept the edits in the browser. The first start moves them into a config version. */
const LEGACY_LINKS_KEY = "ostrov-links/v2";
const LEGACY_COMBAT_KEY = "ostrov-combat/v1";

/** Edits within this time go into one POST. */
const SAVE_DELAY_MS = 400;

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

const readStorage = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (key: string, value: string | null) => {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Storage can be off in a private window. The editor still works without it.
  }
};

const currentConfig = (store: TStore): TConfig => ({
  links: store.links.links.value,
  combat: store.combat.combat.value,
});

/** The star stats without an override follow the places on the star. A change is saved to the version. */
const applyConfig = (store: TStore, version: number, config: TConfig) => {
  const layout = store.boards.units.layout.value;
  const combat = layout ? matchStarStats(config.combat, layout.positions) : config.combat;
  store.links.links.value = config.links;
  store.combat.combat.value = combat;
  store.config.current.value = version;
  store.config.status.value = "saved";
  writeStorage(SELECTED_VERSION_KEY, String(version));
  if (combat !== config.combat) {
    saveConfigSoon(store);
  }
};

/* Saving */

/** Saves run one after another, so an older config never overwrites a newer one. */
let saveQueue: Promise<void> = Promise.resolve();
let saveTimeoutId: ReturnType<typeof setTimeout> | null = null;
/** The save that waits for the timer. */
let pendingSave: (() => void) | null = null;

/** Writes the config to `data/configs/<version>.json`. False when the file was not written. */
const postConfig = async (store: TStore, version: number, config: TConfig): Promise<boolean> => {
  store.config.status.value = "saving";
  try {
    const response = await fetch(configUrl(version), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: serializeConfig(version, config),
    });

    // A static server (dist/) answers a POST with 404, 405 or 501.
    if (response.status === 404 || response.status === 405 || response.status === 501) {
      store.config.status.value = "readonly";
      showNotice(store, { kind: "error", text: "Конфиг сохраняется только из dev-сервера (npm run dev)." });
      return false;
    }

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? `HTTP ${response.status}`);
    }

    store.config.status.value = "saved";
    return true;
  } catch (error) {
    store.config.status.value = "error";
    showNotice(store, { kind: "error", text: `Не удалось сохранить ${configUrl(version)}: ${errorText(error)}` });
    return false;
  }
};

/** Runs the waiting save now and waits for every save. */
const flushSaves = () => {
  if (saveTimeoutId !== null) {
    clearTimeout(saveTimeoutId);
    saveTimeoutId = null;
    pendingSave?.();
  }

  return saveQueue;
};

/** Called after every edit. The edit goes to the version that is selected now. */
const saveConfigSoon = (store: TStore) => {
  const version = store.config.current.value;
  if (version === null || store.config.status.value === "readonly") {
    return;
  }

  if (saveTimeoutId !== null) {
    clearTimeout(saveTimeoutId);
  }

  pendingSave = () => {
    pendingSave = null;
    saveQueue = saveQueue.then(async () => {
      await postConfig(store, version, currentConfig(store));
    });
  };
  saveTimeoutId = setTimeout(() => {
    saveTimeoutId = null;
    pendingSave?.();
  }, SAVE_DELAY_MS);
};

/* Loading */

const fetchConfig = async (version: number): Promise<TConfig> => {
  const response = await fetch(configUrl(version), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const result = parseConfig(await response.text(), DEFAULT_CONFIG);
  if (!result.ok) {
    throw new Error(result.error);
  }

  return result.config;
};

/**
 * The old editor wrote `biomes` for a building and `resource` for a shift row.
 * The file names are `validBiomesForBuilding` and `resourceId` now.
 */
const renameLegacyLinks = (text: string) => {
  try {
    const value = JSON.parse(text) as { buildings?: unknown };
    if (!Array.isArray(value.buildings)) {
      return text;
    }

    const buildings = value.buildings.map((building: Record<string, unknown>) => {
      const { biomes, production, ...rest } = building;
      const rows = Array.isArray(production)
        ? production.map(({ resource, ...row }: Record<string, unknown>) => ({ resourceId: resource, ...row }))
        : production;

      return { ...rest, validBiomesForBuilding: biomes, production: rows };
    });

    return JSON.stringify({ ...value, buildings });
  } catch {
    return text;
  }
};

/** The edits the old editor kept in this browser, or null when there are none. */
const readLegacyConfig = (): TConfig | null => {
  const linksText = readStorage(LEGACY_LINKS_KEY);
  const combatText = readStorage(LEGACY_COMBAT_KEY);
  if (linksText === null && combatText === null) {
    return null;
  }

  const links = linksText === null ? null : parseLinks(renameLegacyLinks(linksText), DEFAULT_LINKS);
  let combat = DEFAULT_COMBAT;
  try {
    combat = combatText === null ? DEFAULT_COMBAT : parseCombat(JSON.parse(combatText), DEFAULT_COMBAT);
  } catch {
    // A broken copy keeps the prototype numbers.
  }

  return { links: links?.ok ? links.links : DEFAULT_LINKS, combat };
};

const clearLegacyConfig = () => {
  writeStorage(LEGACY_LINKS_KEY, null);
  writeStorage(LEGACY_COMBAT_KEY, null);
};

const sameConfig = (a: TConfig, b: TConfig) => serializeConfig(0, a) === serializeConfig(0, b);

/** Writes `config` as a new version after the newest one and selects it. */
const addVersion = async (store: TStore, config: TConfig): Promise<number | null> => {
  const next = Math.max(0, ...store.config.versions.value) + 1;
  if (!(await postConfig(store, next, config))) {
    return null;
  }

  store.config.versions.value = [...store.config.versions.value, next];
  applyConfig(store, next, config);

  return next;
};

/** Reads the list of versions and opens the remembered one, or the newest. */
const loadConfigsAction = async (store: TStore) => {
  let versions: number[];
  try {
    const response = await fetch(CONFIG_INDEX_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    versions = parseConfigIndex(await response.json());
  } catch (error) {
    store.config.status.value = "error";
    showNotice(store, {
      kind: "error",
      text: `Не удалось прочитать ${CONFIG_INDEX_URL}: ${errorText(error)}. После обновления перезапусти npm run dev.`,
    });
    return;
  }

  store.config.versions.value = versions;
  const legacy = readLegacyConfig();

  // The first start: version 1 takes the edits of this browser or the prototype values.
  if (versions.length === 0) {
    const created = await addVersion(store, legacy ?? DEFAULT_CONFIG);
    if (created !== null) {
      clearLegacyConfig();
    }
    return;
  }

  const remembered = Number(readStorage(SELECTED_VERSION_KEY));
  const version = versions.includes(remembered) ? remembered : versions[versions.length - 1]!;

  try {
    applyConfig(store, version, await fetchConfig(version));
  } catch (error) {
    store.config.status.value = "error";
    showNotice(store, { kind: "error", text: `Не удалось прочитать ${configUrl(version)}: ${errorText(error)}` });
    return;
  }

  // The edits of the old editor become a new version, so nothing is lost.
  if (legacy !== null) {
    if (sameConfig(legacy, currentConfig(store))) {
      clearLegacyConfig();
      return;
    }

    const created = await addVersion(store, legacy);
    if (created !== null) {
      clearLegacyConfig();
      showNotice(store, { kind: "ok", text: `Правки из браузера сохранены как версия ${created}.` });
    }
  }
};

const selectConfigVersionAction = async (store: TStore, version: number) => {
  if (version === store.config.current.value) {
    return;
  }

  await flushSaves();
  store.config.status.value = "loading";
  try {
    applyConfig(store, version, await fetchConfig(version));
  } catch (error) {
    store.config.status.value = "error";
    showNotice(store, { kind: "error", text: `Не удалось прочитать ${configUrl(version)}: ${errorText(error)}` });
  }
};

/** Copies the selected version into a new one after the newest and selects it. */
const createConfigVersionAction = async (store: TStore) => {
  await flushSaves();
  const created = await addVersion(store, currentConfig(store));
  if (created !== null) {
    showNotice(store, { kind: "ok", text: `Создана версия ${created}.` });
  }
};

export { createConfigVersionAction, loadConfigsAction, saveConfigSoon, selectConfigVersionAction };
