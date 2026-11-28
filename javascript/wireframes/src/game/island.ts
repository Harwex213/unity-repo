import { keyOf } from "./hex";
import type { TBiomeId, TBuildingId } from "./data";

// The island of the player: a blob of hexes around (0, 0) with a frayed rim,
// as ostrov-prototype grows its islands (island-gen.ts: radius 3, rim hexes dropped).

type TIslandHex = {
  key: string;
  q: number;
  r: number;
  biome: TBiomeId;
  building: TBuildingId | null;
  // Points of contamination, 0..CONTAMINATION_MAX.
  contamination: number;
  // Workers of a building with workers: 0 or 1 of 1.
  workers: number;
  // People who live in a village, out of VILLAGE_CAPACITY.
  residents: number;
  // Soldiers of the stronghold.
  soldiers: number;
  // Filled module slots out of MODULE_SLOTS.
  modules: number;
  hp: number;
};

const VILLAGE_CAPACITY = 5;
const MODULE_SLOTS = 3;
const ISLAND_RADIUS = 3;

// One string per row r = -3..3. A character is the hex at the next q of the row;
// the row starts at q = max(-3, -3 - r). "." is a hex the rim lost.
const BIOME_CODES: Record<string, TBiomeId> = {
  G: "grassland",
  P: "plains",
  F: "forrest",
  T: "taiga",
  U: "tundra",
  S: "swamp",
  H: "hills",
  M: "mountains",
  C: "cliffs",
};
const ROWS = [".MM.", "HMMF.", "GHPFFT", ".GGPFTT", "SGGPH.", ".SGPU", "..CU"];

type TSeed = Partial<Omit<TIslandHex, "key" | "q" | "r" | "biome">>;

// Buildings and contamination of the start of the build phase.
const SEEDS: Record<string, TSeed> = {
  "0,0": { building: "stronghold", soldiers: 3, contamination: 3, hp: 400 },
  "-1,0": { building: "farm", workers: 1, contamination: 6, modules: 1, hp: 120 },
  "-1,1": { building: "village", residents: 3, contamination: 2, modules: 1, hp: 150 },
  "1,-2": { building: "mine", workers: 1, contamination: 9, hp: 140 },
  "2,-1": { building: "sawmill", workers: 0, contamination: 4, hp: 120 },
  "-3,1": { contamination: 12 },
  "-2,2": { contamination: 8 },
  "0,-2": { contamination: 5 },
  "0,-1": { contamination: 1 },
  "1,1": { contamination: 2 },
};

const createIsland = (seeds: Record<string, TSeed> = SEEDS, rows: string[] = ROWS): TIslandHex[] => {
  const hexes: TIslandHex[] = [];
  rows.forEach((row, rowIndex) => {
    const r = rowIndex - ISLAND_RADIUS;
    const firstQ = Math.max(-ISLAND_RADIUS, -ISLAND_RADIUS - r);
    [...row].forEach((code, index) => {
      const biome = BIOME_CODES[code];
      if (!biome) {
        return;
      }
      const q = firstQ + index;
      const key = keyOf({ q, r });
      hexes.push({
        key,
        q,
        r,
        biome,
        building: null,
        contamination: 0,
        workers: 0,
        residents: 0,
        soldiers: 0,
        modules: 0,
        hp: 0,
        ...seeds[key],
      });
    });
  });
  return hexes;
};

// The islands of the rivals, for the read-only view from the players panel.
// Index 1..3 is the row of the rival in PLAYER_NAMES. Each island has its own shape, biomes and buildings;
// the buildings and the army match PLAYER_STATS of the players panel.
const RIVAL_ISLANDS: Record<number, { rows: string[]; seeds: Record<string, TSeed> }> = {
  1: {
    rows: [".MMH", "HMMTT", "GHPFTT", ".GGPFF.", "SGGPF.", ".SGPH", "..CC"],
    seeds: {
      "0,0": { building: "stronghold", soldiers: 5, contamination: 4, hp: 400 },
      "-1,0": { building: "farm", workers: 1, contamination: 7, modules: 2, hp: 120 },
      "1,-2": { building: "mine", workers: 1, contamination: 11, hp: 180 },
      "1,-1": { building: "sawmill", workers: 1, contamination: 3, hp: 120 },
      "-1,1": { building: "village", residents: 4, contamination: 2, modules: 1, hp: 150 },
      "0,1": { building: "observatory", workers: 1, contamination: 2, hp: 130 },
      "2,0": { contamination: 6 },
      "-2,2": { contamination: 9 },
    },
  },
  2: {
    rows: ["..U.", ".UTT.", ".SGTT.", "SSGPGU.", ".SPGC.", "..CC.", "...."],
    seeds: {
      "0,0": { building: "stronghold", soldiers: 2, contamination: 6, hp: 320 },
      "1,-1": { building: "sawmill", workers: 1, contamination: 8, hp: 120 },
      "-1,0": { building: "farm", workers: 1, contamination: 10, hp: 90 },
      "0,1": { building: "village", residents: 2, contamination: 5, hp: 150 },
      "-3,0": { contamination: 20 },
      "-2,0": { contamination: 14 },
      "0,-1": { contamination: 4 },
    },
  },
  3: {
    rows: ["MMM.", "CMMMH", ".CHGPF", ".CGPGFF", "..GPFT", "..UT.", "..U."],
    seeds: {
      "0,0": { building: "stronghold", soldiers: 4, contamination: 3, hp: 400 },
      "1,-3": { building: "mine", workers: 1, contamination: 13, hp: 180 },
      "0,-2": { building: "mine", workers: 1, contamination: 9, modules: 1, hp: 180 },
      "2,0": { building: "sawmill", workers: 1, contamination: 2, hp: 120 },
      "-1,1": { building: "masons_guild", workers: 1, contamination: 3, hp: 150 },
      "1,-1": { contamination: 5 },
      "-1,2": { contamination: 7 },
    },
  },
};

const createPlayerIsland = (player: number): TIslandHex[] => {
  const rival = RIVAL_ISLANDS[player];
  return rival ? createIsland(rival.seeds, rival.rows) : createIsland();
};

export { MODULE_SLOTS, VILLAGE_CAPACITY, createIsland, createPlayerIsland };
export type { TIslandHex };
