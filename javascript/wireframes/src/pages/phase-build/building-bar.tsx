import { useState } from "react";
import { Glyph } from "../../common/glyphs";
import { useKeydown } from "../../common/page-context";
import { Box } from "../../common/stage";
import { BUILDINGS, canAfford } from "../../game/data";
import { FaceChip } from "../../game/cards";
import { HUD } from "../../game/hud";
import { TECHS } from "../../game/techs";
import type { TGlyphName } from "../../common/glyphs";
import type { TRect } from "../../common/geometry";
import type { TBuilding, TBuildingId, TPool } from "../../game/data";

// The building panel: a row of four square category buttons at the bottom line of the HUD.
// At the start no category is open and only the buttons are shown. A click on a button opens
// one wide bar with BAR_SLOTS equal tiles of that category above the buttons (the open button is filled);
// a second click closes it. A category with fewer buildings shows empty dashed slots.
// A click on a tile selects it (frame), a second click drops it. A tile without enough resources is dimmed.
// A locked card has a dashed frame and a lock: the converter waits for the boss,
// the military buildings (mock data, not in BUILDINGS yet) wait for a technology of src/game/techs.ts
// that the player has not learned yet.
// Keys 1–4 open and close a category the same way. The link `?open=cat-attack`
// (cat-basic, cat-advanced, cat-defense) opens a category: the page handles CATEGORY_ACTIONS.

type TCategoryId = "basic" | "advanced" | "attack" | "defense";

// A military building of the mock: a name, the id of the technology that opens it and one line of text.
type TMockBuilding = { key: string; label: string; tech: string; text: string };

type TTile =
  | { kind: "building"; key: TBuildingId; building: TBuilding }
  | { kind: "mock"; key: string; mock: TMockBuilding };

type TCategory = { id: TCategoryId; label: string; glyph: TGlyphName; tiles: TTile[] };

const real = (id: TBuildingId): TTile => ({ kind: "building", key: id, building: BUILDINGS[id] });
const mock = (item: TMockBuilding): TTile => ({ kind: "mock", key: item.key, mock: item });

const BASIC: TCategory = {
  id: "basic",
  label: "Основное",
  glyph: "village",
  tiles: (["farm", "mine", "sawmill", "village"] as TBuildingId[]).map(real),
};

const CATEGORIES: TCategory[] = [
  BASIC,
  {
    id: "advanced",
    label: "Продвинутое",
    glyph: "tech",
    tiles: (["masons_guild", "observatory", "university", "converter"] as TBuildingId[]).map(real),
  },
  {
    id: "attack",
    label: "Атака",
    glyph: "sword",
    tiles: [
      mock({ key: "barracks", label: "Казарма", tech: "swords", text: "Обучает пехоту для армии." }),
      mock({ key: "range", label: "Стрельбище", tech: "archery", text: "Обучает лучников." }),
      mock({ key: "stable", label: "Конюшня", tech: "stables", text: "Обучает конницу." }),
    ],
  },
  {
    id: "defense",
    label: "Защита",
    glyph: "soldier",
    tiles: [
      mock({ key: "wall", label: "Каменная стена", tech: "fortification", text: "Прибавляет HP соседним зданиям." }),
      mock({ key: "tower", label: "Сторожевая башня", tech: "longbow", text: "Стреляет по врагам рядом с гексом." }),
      mock({ key: "infirmary", label: "Лечебница", tech: "infirmary", text: "Лечит солдат между боями." }),
    ],
  },
];

const CATEGORY_COUNT = CATEGORIES.length;

const CATEGORY_ACTIONS: Record<string, TCategoryId> = {
  "cat-basic": "basic",
  "cat-advanced": "advanced",
  "cat-attack": "attack",
  "cat-defense": "defense",
};

const categoryOf = (id: TBuildingId) =>
  CATEGORIES.find((category) => category.tiles.some((tile) => tile.key === id))?.id;

// The bar and the row of category buttons stand between the left panels (tools) and the mini map:
// the row ends at the bottom line of the HUD, the bar stands above it.
const BAR_SLOTS = 5;
const TILE = { width: 116, height: 88, gap: 10, padding: 10 };
const TAB = { size: 72, gap: 8 };
const STACK_GAP = 8;
const BAR_WIDTH = TILE.padding * 2 + BAR_SLOTS * TILE.width + (BAR_SLOTS - 1) * TILE.gap;
const BAR_HEIGHT = TILE.padding * 2 + TILE.height;
const TABS_WIDTH = CATEGORY_COUNT * TAB.size + (CATEGORY_COUNT - 1) * TAB.gap;
const SLOT_CENTER = (HUD.tools.x + HUD.tools.w + HUD.miniMap.x) / 2;
const HUD_BOTTOM = HUD.miniMap.y + HUD.miniMap.h;
const TABS_RECT: TRect = { x: SLOT_CENTER - TABS_WIDTH / 2, y: HUD_BOTTOM - TAB.size, w: TABS_WIDTH, h: TAB.size };
const BAR_RECT: TRect = { x: SLOT_CENTER - BAR_WIDTH / 2, y: TABS_RECT.y - STACK_GAP - BAR_HEIGHT, w: BAR_WIDTH, h: BAR_HEIGHT };
const tileLeft = (index: number) => TILE.padding + index * (TILE.width + TILE.gap);

const techLabel = (id: string) => TECHS.find((tech) => tech.id === id)?.label ?? id;

const lockReason = (tile: TTile) => {
  if (tile.kind === "mock") return `Откроется технологией «${techLabel(tile.mock.tech)}»`;
  return tile.building.trophy ? "Закрыт до победы над боссом" : null;
};

const TileTooltip = ({ tile, left }: { tile: TTile; left: number }) => {
  const reason = lockReason(tile);
  return (
    <div className="tooltip" style={{ left, bottom: BAR_RECT.h + 8, width: 250 }}>
      <div className="bold">{tile.kind === "mock" ? tile.mock.label : tile.building.label}</div>
      {reason ? <div className="small danger bold">{reason}</div> : null}
      {tile.kind === "mock" ? (
        <div className="small" style={{ marginTop: 4 }}>
          {tile.mock.text}
        </div>
      ) : (
        <>
          <div className="tiny muted" style={{ marginTop: 2 }}>
            Грани кубика (ещё одна грань — от биома):
          </div>
          <div className="row" style={{ flexWrap: "wrap", gap: 3, marginTop: 4 }}>
            {tile.building.baseFaces.map((item, index) => (
              <FaceChip key={index} face={item} />
            ))}
          </div>
          <div className="small" style={{ marginTop: 6 }}>
            Цена: {tile.building.cost.stone} камня, {tile.building.cost.wood} дерева, {tile.building.cost.hammers} молотка
          </div>
        </>
      )}
    </div>
  );
};

// The page keeps the open category (`categoryId`, null: nothing is open) and closes it
// when a building is placed, the island is clicked or Escape is pressed.
const BuildingBar = ({ selected, pool, onSelect, categoryId, onCategory }: {
  selected: TBuildingId | null;
  pool: TPool;
  onSelect: (id: TBuildingId | null) => void;
  categoryId: TCategoryId | null;
  onCategory: (id: TCategoryId | null) => void;
}) => {
  const [hover, setHover] = useState<string | null>(null);
  const category = CATEGORIES.find((item) => item.id === categoryId);

  // A click on the open category (or its key) closes the bar.
  const toggle = (id: TCategoryId) => {
    onCategory(id === categoryId ? null : id);
    setHover(null);
  };

  useKeydown((event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = ["1", "2", "3", "4"].indexOf(event.key);
    const id = CATEGORIES[index]?.id;
    if (id) toggle(id);
  });

  const hoverIndex = category ? category.tiles.findIndex((tile) => tile.key === hover) : -1;
  const hoverTile = category?.tiles[hoverIndex];

  return (
    <>
      {category ? (
        <Box rect={BAR_RECT} className="panel" guide="building-bar" style={{ zIndex: 20 }}>
          {Array.from({ length: BAR_SLOTS }, (_, index) => {
            const tile = category.tiles[index];
            const slotStyle = {
              position: "absolute",
              left: tileLeft(index),
              top: TILE.padding,
              width: TILE.width,
              height: TILE.height,
              borderRadius: 8,
            } as const;
            if (!tile) {
              return <div key={`empty-${index}`} style={{ ...slotStyle, border: "1.5px dashed var(--line)" }} />;
            }
            const locked = lockReason(tile) !== null;
            const building = tile.kind === "building" ? tile.building : null;
            const affordable = building ? canAfford(pool, building.cost) : true;
            const isSelected = building !== null && selected === building.id;
            return (
              <button
                key={tile.key}
                type="button"
                onClick={() => (building && !locked ? onSelect(isSelected ? null : building.id) : undefined)}
                onMouseEnter={() => setHover(tile.key)}
                onMouseLeave={() => setHover(null)}
                data-guide={`card-${tile.key}`}
                style={{
                  ...slotStyle,
                  // A constant 1.5px border; the selection is an inset ring, so the content never moves.
                  border: `1.5px ${locked ? "dashed" : "solid"} var(--ink)`,
                  boxShadow: isSelected ? "inset 0 0 0 2px var(--ink)" : "none",
                  background: isSelected ? "var(--soft-2)" : "var(--paper)",
                  opacity: !locked && !affordable ? 0.45 : 1,
                  cursor: locked ? "not-allowed" : "pointer",
                  padding: "10px 4px 4px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Glyph name={locked ? "lock" : (building?.glyph ?? "lock")} size={36} />
                <span style={{ fontSize: 12, lineHeight: 1.15, fontWeight: 600, textAlign: "center" }}>
                  {tile.kind === "mock" ? tile.mock.label : tile.building.label}
                </span>
              </button>
            );
          })}
          {hoverTile ? <TileTooltip tile={hoverTile} left={tileLeft(hoverIndex)} /> : null}
        </Box>
      ) : null}
      <Box rect={TABS_RECT} guide="building-tabs">
        <div role="tablist" style={{ display: "flex", gap: TAB.gap }}>
          {CATEGORIES.map((item, index) => {
            const active = item.id === categoryId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                title={`${item.label} · клавиша ${index + 1}`}
                onClick={() => toggle(item.id)}
                style={{
                  position: "relative",
                  flex: "none",
                  width: TAB.size,
                  height: TAB.size,
                  padding: "8px 0 0",
                  // A constant 1.5px border; the selected button is filled, so nothing moves.
                  border: "1.5px solid var(--ink)",
                  borderRadius: 8,
                  background: active ? "var(--ink)" : "var(--paper)",
                  color: active ? "var(--paper)" : "var(--ink)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 5,
                  cursor: "pointer",
                }}
              >
                <Glyph name={item.glyph} size={24} style={{ color: active ? "var(--paper)" : "var(--ink)" }} />
                <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: -0.2, lineHeight: 1 }}>{item.label}</span>
                <span className="num" style={{ position: "absolute", right: 5, top: 3, fontSize: 10.5, fontWeight: 700, opacity: 0.75 }}>
                  {item.tiles.length}
                </span>
              </button>
            );
          })}
        </div>
      </Box>
    </>
  );
};

export { BuildingBar, CATEGORY_ACTIONS, categoryOf };
export type { TCategoryId };
