import { FACTIONS } from "./data";
import { hexArea, hexDistance, keyOf } from "./hex";
import type { TAxial } from "./hex";

// The world map around the player's island: cells of the sky with clouds, wild islands,
// settlements, rival islands and the boss lair. Fog hides a cell until it is scouted.

type TCellKind = "own" | "empty" | "clouds" | "wild" | "settlement" | "rival" | "lair";

type TCell = TAxial & {
  key: string;
  kind: TCellKind;
  fog: boolean;
  // The faction of wild islands or a settlement.
  faction?: string;
  wildIslands?: number;
  label?: string;
  // The toxic trail left in the cell by islands that stayed.
  trail: number;
};

// The map covers a cap of about 110° on the globe (see globe.ts); the rest of the sphere is bare.
const WORLD_RADIUS = 5;

type TSeed = Omit<TCell, "key" | "q" | "r" | "trail" | "fog"> & { fog?: boolean; trail?: number };

const SEEDS: Record<string, TSeed> = {
  "0,0": { kind: "own" },
  "1,0": { kind: "empty" },
  "1,-1": { kind: "rival", label: "Соперник 2" },
  "0,-1": { kind: "clouds" },
  "-1,0": { kind: "empty", trail: 14 },
  "-1,1": { kind: "wild", faction: "crimson_tide", wildIslands: 1 },
  "0,1": { kind: "wild", faction: "children_of_roots", wildIslands: 2 },
  "2,-2": { kind: "settlement", faction: "azure_concordat", label: "Порт Конкордата" },
  "2,0": { kind: "wild", faction: "iron_frontier", wildIslands: 3 },
  "1,1": { kind: "clouds" },
  "-2,2": { kind: "clouds" },
  "-2,0": { kind: "empty" },
  "3,-2": { kind: "lair", label: "Логово Повелителя Мора" },
  // Under the fog.
  "2,-1": { kind: "wild", faction: "white_spark", wildIslands: 1, fog: true },
  "0,2": { kind: "empty", fog: true },
  "-1,2": { kind: "settlement", faction: "children_of_roots", label: "Деревня племени", fog: true },
  "-2,1": { kind: "clouds", fog: true },
  "-1,-1": { kind: "empty", fog: true },
  "0,-2": { kind: "wild", faction: "helios", wildIslands: 2, fog: true },
  "1,-2": { kind: "clouds", fog: true },
};

const createWorld = (): TCell[] =>
  hexArea(WORLD_RADIUS).map((cell) => {
    const key = keyOf(cell);
    const seed = SEEDS[key];
    const fogByDefault = hexDistance(cell) >= 2;
    return {
      ...cell,
      key,
      kind: seed?.kind ?? ((cell.q * 7 + cell.r * 3) % 4 === 0 ? "clouds" : "empty"),
      fog: seed ? (seed.fog ?? false) : fogByDefault,
      faction: seed?.faction,
      wildIslands: seed?.wildIslands,
      label: seed?.label,
      trail: seed?.trail ?? 0,
    };
  });

const KIND_LABEL: Record<TCellKind, string> = {
  own: "Ваш остров",
  empty: "Чистое небо",
  clouds: "Облака",
  wild: "Дикие острова",
  settlement: "Поселение",
  rival: "Остров соперника",
  lair: "Логово босса",
};

const factionOf = (id?: string) => FACTIONS.find((faction) => faction.id === id);

// The lines about a cell of another kind than the own island: what lies there and its trail.
const describeCell = (cell: TCell) => {
  if (cell.fog) {
    return ["Туман: клетка ещё не разведана.", "Под туманом могут быть облака, остров или поселение."];
  }
  const faction = factionOf(cell.faction);
  const trail = `Шлейф заражения: ☣ ${cell.trail} · шанс события: ${Math.min(60, cell.trail * 2)}%`;
  switch (cell.kind) {
    case "wild":
      return [`Дикие острова: ${cell.wildIslands} · фракция «${faction?.name ?? "—"}»`, `${trail}. Перелёт сюда запускает зачистку.`];
    case "settlement":
      return [`${cell.label} · фракция «${faction?.name ?? "—"}»`, trail];
    case "rival":
      return [`Остров игрока «${cell.label}».`, "Занятая клетка закрыта для перелёта."];
    case "lair":
      return [
        "Логово Повелителя Мора: одно на мир.",
        "Победа даёт технологию «Центральная конверсия» и Центральный конвертер.",
      ];
    case "clouds":
      return ["Ядовитые облака. Здесь пусто.", trail];
    default:
      return ["Пустое небо: здесь нет островов.", trail];
  }
};

// Scouting costs half the distance from the island, rounded up, at least 1.
const scoutCost = (cell: TAxial, own: TAxial) => Math.max(1, Math.ceil(hexDistance(cell, own) / 2));

export { KIND_LABEL, createWorld, describeCell, scoutCost };
export type { TCell, TCellKind };
