import { useState } from "react";
import { Glyph } from "../../common/glyphs";
import { useKeydown, usePageAction } from "../../common/page-context";
import { Box } from "../../common/stage";
import { Button, Modal, useToast } from "../../common/ui";
import { CentralViewSwitch, useCentralView } from "../../game/central-view";
import { FACTIONS, STARTING_POOL } from "../../game/data";
import { GlobeHexPanel } from "../../game/globe-hex-panel";
import { keyOf, neighbors } from "../../game/hex";
import { Flask, PhaseWheel, PlayersPanel, ResourcePanels, TurnBox, bottomPanel } from "../../game/hud";
import { createIsland } from "../../game/island";
import { IslandView } from "../../game/island-view";
import { useReady } from "../../game/ready";
import { createWorld, describeCell, scoutCost } from "../../game/world";
import { steps } from "./steps";
import type { TPoint } from "../../common/geometry";
import type { TPool } from "../../game/data";
import type { TCell } from "../../game/world";
import type { TPage } from "../types";

// Фаза Разведки (the world map): docs/spec/ui-phase-3-movement.html.
// The center shows the world as a globe (the home view here) or the player's own island:
// the shared switch of src/game/central-view.tsx. Only this phase scouts and flies from the globe:
// the hex panel at the bottom shows the selected cell with the actions; without a selection there is no panel.

const ISLAND_CENTER: TPoint = { x: 800, y: 440 };
const ISLAND_HEX_SIZE = 56;
const FACTIONS_RECT = bottomPanel(439, 60, "left");
const FLASK_VALUE = 254;
const ISLAND = createIsland();
const ISLAND_TRAIL = ISLAND.reduce((sum, hex) => sum + hex.contamination, 0);
// The wild island next to the own one: `?open=select-wild` (and `?open=globe-cell`) selects it.
const GUIDE_CELL = "0,1";
const START_POOL: TPool = { ...STARTING_POOL, food: 2, power: 0, scouting: 3, mad: 2 };

const describe = (cell: TCell, isOwn: boolean) =>
  isOwn && !cell.fog
    ? [
        `Если остаться: в клетку уйдёт шлейф ☣ ${ISLAND_TRAIL} (сумма заражения гексов острова).`,
        `Шанс события шлейфа: ${Math.min(60, ISLAND_TRAIL)}%.`,
      ]
    : describeCell(cell);

const PhaseMovementPage = () => {
  const [world, setWorld] = useState<TCell[]>(createWorld);
  const [own, setOwn] = useState("0,0");
  const [flown, setFlown] = useState(false);
  const [pool, setPool] = useState<TPool>(START_POOL);
  const [factionsOpen, setFactionsOpen] = useState(false);
  const toast = useToast();
  const ready = useReady("/phase-battle");
  const central = useCentralView({ home: "globe", onSwitch: () => setFactionsOpen(false), guideCell: GUIDE_CELL });
  const selected = central.selectedKey;

  const cellByKey = (key: string | null) => (key ? world.find((cell) => cell.key === key) : undefined);
  const ownCell = cellByKey(own);
  const selectedCell = cellByKey(selected);
  const neighborKeys = ownCell ? neighbors(ownCell).map(keyOf) : [];
  const canFlyTo = (cell: TCell) =>
    !flown && neighborKeys.includes(cell.key) && !cell.fog && cell.kind !== "rival" && cell.kind !== "own";
  const flightCells = world.filter(canFlyTo);
  // A fog cell can be scouted when a neighbor of it is already explored.
  const canScout = (cell: TCell) =>
    cell.fog &&
    neighbors(cell).some((next) => {
      const neighbor = cellByKey(keyOf(next));
      return neighbor ? !neighbor.fog : false;
    });

  usePageAction((action) => {
    setFactionsOpen(false);
    // useCentralView shows the island for `mini-island` and `player-<n>`, the globe for the rest,
    // and drops the selected cell (`globe-cell` selects GUIDE_CELL).
    if (action === "select-wild") central.select(GUIDE_CELL);
    else if (action === "factions") setFactionsOpen(true);
  });

  useKeydown((event) => {
    if (event.key === "Escape") {
      if (factionsOpen) setFactionsOpen(false);
      else central.back();
    }
  });

  const scout = () => {
    if (!selectedCell || !ownCell) return;
    const cost = scoutCost(selectedCell, ownCell);
    if (!canScout(selectedCell)) {
      toast.show("Слишком далеко: сначала откройте соседний гекс");
      return;
    }
    if (pool.scouting < cost) {
      toast.show("Не хватает разведки");
      return;
    }
    setPool((current) => ({ ...current, scouting: current.scouting - cost }));
    setWorld((list) => list.map((cell) => (cell.key === selectedCell.key ? { ...cell, fog: false } : cell)));
  };

  const fly = () => {
    if (!selectedCell || !canFlyTo(selectedCell) || !ownCell) return;
    setWorld((list) =>
      list.map((cell) => {
        if (cell.key === ownCell.key) return { ...cell, kind: "empty" };
        if (cell.key === selectedCell.key) return { ...cell, kind: "own" };
        return cell;
      }),
    );
    setOwn(selectedCell.key);
    setFlown(true);
    if (selectedCell.kind === "wild") {
      toast.show("Дикие острова проснулись: зачистка в конце хода");
    }
  };

  const actionsLocked = ready.waiting;
  const cost = selectedCell && ownCell ? scoutCost(selectedCell, ownCell) : 0;

  return (
    <>
      <CentralViewSwitch
        central={central}
        world={world}
        ownKey={own}
        flightKeys={flightCells.map((cell) => cell.key)}
        islandCenter={ISLAND_CENTER}
        islandSize={ISLAND_HEX_SIZE}
        miniHexes={ISLAND}
        island={
          <>
            <IslandView hexes={ISLAND} center={ISLAND_CENTER} size={ISLAND_HEX_SIZE} readOnly guide="island" />
            <div
              className="panel row"
              style={{ position: "absolute", left: "50%", top: 116, transform: "translateX(-50%)", padding: "8px 14px", gap: 10 }}
            >
              <span className="bold">Ваш остров</span>
              <span className="small muted">
                Шлейф, если остаться: ☣ {ISLAND_TRAIL}. Глобус в углу возвращает карту мира.
              </span>
            </div>
          </>
        }
      />

      <PlayersPanel ready={[1]} viewing={central.viewing} onSelect={central.showPlayer} />
      <TurnBox phase="Фаза разведки" />
      <Flask value={FLASK_VALUE} />
      <ResourcePanels pool={pool} hints={{ scouting: "Платит за открытие гексов: половина расстояния с округлением вверх, минимум 1." }} />
      <Box
        rect={FACTIONS_RECT}
        className="panel"
        guide="factions"
        style={{ display: "grid", placeItems: "center", cursor: "pointer" }}
        onClick={() => setFactionsOpen(true)}
      >
        <div style={{ textAlign: "center" }}>
          <Glyph name="flag" size={30} />
          <div className="tiny bold">Фракции</div>
        </div>
      </Box>
      {central.globe && selectedCell ? (
        <GlobeHexPanel cell={selectedCell} own={ownCell} lines={describe(selectedCell, selectedCell.key === own)}>
          <div className="col" data-guide="hex-actions" style={{ gap: 6, width: 220, justifyContent: "center" }}>
            <Button size="small" disabled={actionsLocked || !selectedCell.fog} onClick={scout} style={{ height: 38 }}>
              <Glyph name="scouting" size={16} /> Разведать гекс{selectedCell.fog ? ` · ${cost}` : ""}
            </Button>
            <Button
              size="small"
              variant="primary"
              disabled={actionsLocked || flown || !canFlyTo(selectedCell)}
              onClick={fly}
              style={{ height: 38 }}
            >
              {flown ? "Уже перелетали" : "Перелететь сюда"}
            </Button>
          </div>
        </GlobeHexPanel>
      ) : null}
      <PhaseWheel
        phase={2}
        button={ready.waiting ? "Отменить" : "Готов"}
        onButton={ready.waiting ? ready.cancel : ready.press}
      />

      {factionsOpen ? (
        <Modal title="Фракции" onClose={() => setFactionsOpen(false)} width={900} guide="factions-modal">
          <div className="muted" style={{ marginBottom: 14 }}>
            Шесть фракций мира: кто держит острова, сильные стороны и слабости.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {FACTIONS.map((faction) => (
              <div key={faction.id} className="panel-soft row" style={{ alignItems: "flex-start", padding: 12, gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    border: "2px solid var(--ink)",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 800,
                    fontSize: 18,
                    flex: "none",
                    background: "var(--paper)",
                  }}
                >
                  {faction.letter}
                </div>
                <div>
                  <div className="bold">{faction.name}</div>
                  <div className="small muted">{faction.tagline}</div>
                  <div className="small">
                    <b className="good">Сила:</b> {faction.strength}
                  </div>
                  <div className="small">
                    <b className="danger">Слабость:</b> {faction.weakness}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      ) : null}
      {toast.element}
      {ready.overlay}
    </>
  );
};

const page: TPage = {
  id: "phase-movement",
  path: "/phase-movement",
  title: "Фаза Разведки",
  Component: PhaseMovementPage,
  steps,
  alwaysTag: "всю фазу",
};

export { page };
