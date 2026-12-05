import { combatToJson, parseCombat } from "./combat";
import { parseLinks, serializeLinks } from "./links";
import type { TCombatData } from "./combat";
import type { TLinks } from "./types";

/**
 * A config version is one file `data/configs/<n>.json`: the links of the buildings
 * and, under `combat`, the numbers and the factions of the units. An old file with
 * `combat.enemies` still opens: its enemies become units.
 * `configVersion` repeats the number of the file.
 */

type TConfig = { readonly links: TLinks; readonly combat: TCombatData };

type TConfigParseResult =
  { readonly ok: true; readonly config: TConfig } | { readonly ok: false; readonly error: string };

const CONFIG_INDEX_URL = "data/configs/index.json";

const configUrl = (version: number) => `data/configs/${version}.json`;

const serializeConfig = (version: number, config: TConfig) => {
  const {
    format,
    version: formatVersion,
    buildings,
  } = JSON.parse(serializeLinks(config.links)) as Record<string, unknown>;
  const file = {
    format,
    version: formatVersion,
    configVersion: version,
    buildings,
    combat: combatToJson(config.combat),
  };

  return `${JSON.stringify(file, null, 2)}\n`;
};

/** A part missing from the file keeps its value from `fallback`. */
const parseConfig = (text: string, fallback: TConfig): TConfigParseResult => {
  const links = parseLinks(text, fallback.links);
  if (!links.ok) {
    return links;
  }

  try {
    const combat = parseCombat((JSON.parse(text) as { combat?: unknown }).combat, fallback.combat);

    return { ok: true, config: { links: links.links, combat } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
};

/** Whole numbers from 1, from the oldest to the newest. */
const parseConfigIndex = (value: unknown): number[] => {
  const versions = (value as { versions?: unknown } | null)?.versions;
  if (!Array.isArray(versions)) {
    return [];
  }

  return [...new Set(versions.filter((item): item is number => Number.isInteger(item) && item > 0))].sort(
    (a, b) => a - b,
  );
};

export type { TConfig };
export { CONFIG_INDEX_URL, configUrl, parseConfig, parseConfigIndex, serializeConfig };
