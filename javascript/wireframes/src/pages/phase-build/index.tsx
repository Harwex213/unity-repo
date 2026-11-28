import { useState } from "react";
import { Glyph } from "../../common/glyphs";
import { useKeydown, usePageAction } from "../../common/page-context";
import { Box } from "../../common/stage";
import { Button, Checkbox, Modal, useToast } from "../../common/ui";
import { BuildingCard, EmptyHexCard } from "../../game/cards";
import { CentralViewSwitch, useCentralView } from "../../game/central-view";
import { GlobeHexPanel } from "../../game/globe-hex-panel";
import { BUILDINGS, CONTAMINATION_MAX, STARTING_POOL } from "../../game/data";
import { HexTooltip, placementProblem } from "../../game/hex-tooltip";
import { Flask, HUD, PhaseWheel, PlayersPanel, ResourcePanels, TurnBox } from "../../game/hud";
import { createIsland } from "../../game/island";
import { IslandView, hexCenter } from "../../game/island-view";
import { useReady } from "../../game/ready";
import { createWorld } from "../../game/world";
import { BuildingBar, CATEGORY_ACTIONS, categoryOf } from "./building-bar";
import { steps } from "./steps";
import { TechModal } from "./tech-modal";
import type { TBuilding, TBuildingId, TPool } from "../../game/data";
import type { TCategoryId } from "./building-bar";
import type { TIslandHex } from "../../game/island";
import type { TPage } from "../types";

// Фаза Строительства: docs/spec/ui-phase-1-build.html.
// The center shows the own island (the home view), a rival's island or the globe of the world (view-only):
// the shared switch of src/game/central-view.tsx. Building, ghosts and tooltips work on the own island only.
// On the globe the building bar hides; its place takes the panel of the selected cell (no actions in this phase).

const ISLAND_CENTER = { x: 790, y: 440 };
const HEX_SIZE = 56;

// The hexes the guide uses for its on-action steps.
const GUIDE_HEX = {
  ghost: "-2,1",
  emptyCard: "-3,1",
  tooltip: "1,-2",
  farm: "-1,0",
  stronghold: "0,0",
  village: "-1,1",
  sawmill: "2,-1",
};

const START_FLASK = 186;
const WORLD = createWorld();
const OWN_CELL = WORLD.find((cell) => cell.kind === "own");

const peopleHint = (hexes: TIslandHex[], pool: TPool) => {
  const workers = hexes.reduce((sum, hex) => sum + hex.workers, 0);
  const soldiers = hexes.reduce((sum, hex) => sum + hex.soldiers, 0);
  return `Свободно: ${pool.population} · работают: ${workers} · служат: ${soldiers}`;
};

const foodHint = (hexes: TIslandHex[]) => {
  const workers = hexes.reduce((sum, hex) => sum + hex.workers, 0);
  const soldiers = hexes.reduce((sum, hex) => sum + hex.soldiers, 0);
  return `Расход за ход: ${soldiers * 2 + workers} (солдаты ${soldiers * 2}, рабочие ${workers}). Если еды не хватит — голодный бунт в фазе боя.`;
};

type TSoilStep = 0 | 1 | 2;

const PhaseBuildPage = () => {
  const [hexes, setHexes] = useState<TIslandHex[]>(() => createIsland());
  const [pool, setPool] = useState<TPool>(STARTING_POOL);
  const [selected, setSelected] = useState<TBuildingId | null>(null);
  // The open category of the building bar; null: only the category buttons are shown.
  const [category, setCategory] = useState<TCategoryId | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [cardKey, setCardKey] = useState<string | null>(null);
  const [demolishMode, setDemolishMode] = useState(false);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [dontAsk, setDontAsk] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const [soilStep, setSoilStep] = useState<TSoilStep>(0);
  const [soilUsed, setSoilUsed] = useState(false);
  const toast = useToast();
  const ready = useReady("/phase-resources");

  const hexByKey = (key: string | null) => (key ? hexes.find((hex) => hex.key === key) : undefined);
  const cardHex = hexByKey(cardKey);
  const hoverHex = hexByKey(hoverKey);

  // Closing the bar drops the selected building too.
  const closeBar = () => {
    setCategory(null);
    setSelected(null);
  };
  const closeTransient = () => {
    closeBar();
    setHoverKey(null);
    setCardKey(null);
    setDemolishMode(false);
    setConfirmKey(null);
    setTechOpen(false);
    setSoilStep(0);
  };
  // `?open=globe` shows the globe: useCentralView handles it.
  const central = useCentralView({ home: "island", onSwitch: closeTransient });
  const ownIsland = central.ownIsland;
  const globeCell = WORLD.find((cell) => cell.key === central.selectedKey);

  usePageAction((action) => {
    closeTransient();
    const actionCategory = action ? CATEGORY_ACTIONS[action] : undefined;
    if (actionCategory) {
      setCategory(actionCategory);
    } else if (action === "ghost") {
      setSelected("farm");
      setCategory(categoryOf("farm") ?? null);
      setHoverKey(GUIDE_HEX.ghost);
    } else if (action === "hex-card") {
      setCardKey(GUIDE_HEX.emptyCard);
    } else if (action === "hex-tooltip") {
      setHoverKey(GUIDE_HEX.tooltip);
    } else if (action === "building-card" || action === "module" || action === "module-add") {
      // The card opens the module window itself for `module` and `module-add`.
      setCardKey(GUIDE_HEX.farm);
    } else if (action === "building-card-stronghold") {
      setCardKey(GUIDE_HEX.stronghold);
    } else if (action === "building-card-village") {
      setCardKey(GUIDE_HEX.village);
    } else if (action === "building-card-sawmill") {
      setCardKey(GUIDE_HEX.sawmill);
    } else if (action === "tech" || action?.startsWith("tech:")) {
      setTechOpen(true);
    }
  });

  useKeydown((event) => {
    if (event.key === "Escape") {
      if (confirmKey) setConfirmKey(null);
      else if (techOpen) setTechOpen(false);
      else if (central.back()) return;
      else if (cardKey) setCardKey(null);
      else if (soilStep) setSoilStep(0);
      else if (demolishMode) setDemolishMode(false);
      else if (category || selected) closeBar();
    }
  });

  const updateHex = (key: string, change: Partial<TIslandHex>) =>
    setHexes((list) => list.map((hex) => (hex.key === key ? { ...hex, ...change } : hex)));

  const build = (hex: TIslandHex, building: TBuilding) => {
    setPool((current) => ({
      ...current,
      stone: current.stone - building.cost.stone,
      wood: current.wood - building.cost.wood,
      hammers: current.hammers - building.cost.hammers,
    }));
    updateHex(hex.key, { building: building.id, workers: 0, residents: 0, modules: 0, hp: building.hp });
    closeBar();
  };

  const demolish = (key: string) => {
    const hex = hexes.find((item) => item.key === key);
    if (!hex?.building) return;
    setPool((current) => ({ ...current, population: current.population + hex.workers + hex.residents }));
    updateHex(key, { building: null, workers: 0, residents: 0, modules: 0, contamination: 0 });
    setConfirmKey(null);
    setCardKey((current) => (current === key ? null : current));
    toast.show(`${BUILDINGS[hex.building].label} снесена, заражение гекса 0/${CONTAMINATION_MAX}`);
  };

  const clickHex = (key: string) => {
    const hex = hexByKey(key);
    if (!hex) return;
    if (soilStep === 1) {
      if (hex.building === "stronghold") {
        toast.show("Гекс твердыни уничтожить нельзя");
        return;
      }
      setHexes((list) => list.filter((item) => item.key !== key));
      setSoilStep(2);
      return;
    }
    if (soilStep === 2) {
      updateHex(key, { contamination: 0 });
      setSoilStep(0);
      setSoilUsed(true);
      toast.show(`Почва очищена: заражение гекса 0/${CONTAMINATION_MAX}`);
      return;
    }
    // A click on the island closes the building bar; with a selected building it places the building first.
    if (!selected) setCategory(null);
    if (demolishMode) {
      if (!hex.building) {
        toast.show("Здесь нечего сносить");
      } else if (hex.building === "stronghold") {
        toast.show("Твердыню снести нельзя");
      } else if (dontAsk) {
        demolish(key);
      } else {
        setConfirmKey(key);
      }
      return;
    }
    if (selected) {
      const problem = placementProblem(hex, selected, pool);
      if (problem) {
        toast.show(problem);
      } else {
        build(hex, BUILDINGS[selected]);
      }
      return;
    }
    setCardKey(key);
  };

  const ghost =
    selected && hoverHex && ownIsland
      ? { key: hoverHex.key, building: selected, allowed: placementProblem(hoverHex, selected, pool) === null }
      : null;

  const confirmHex = hexByKey(confirmKey);

  return (
    <>
      <CentralViewSwitch
        central={central}
        islandCenter={ISLAND_CENTER}
        islandSize={HEX_SIZE}
        miniHexes={hexes}
        world={WORLD}
        island={
          <IslandView
            hexes={hexes}
            center={ISLAND_CENTER}
            size={HEX_SIZE}
            selectedKey={cardKey}
            hoverKey={hoverKey}
            ghost={ghost}
            plaqueGuideKey={GUIDE_HEX.farm}
            onHover={setHoverKey}
            onClick={clickHex}
            guide="island"
          />
        }
      />
      {ownIsland && hoverHex && !cardKey ? (
        <HexTooltip hex={hoverHex} at={hexCenter(hoverHex, ISLAND_CENTER, HEX_SIZE)} size={HEX_SIZE} selected={selected} pool={pool} />
      ) : null}

      <PlayersPanel ready={[2]} viewing={central.viewing} onSelect={central.showPlayer} />
      <TurnBox phase="Фаза строительства" />
      {soilStep ? (
        <div
          className="panel row"
          style={{ position: "absolute", left: "50%", top: 116, transform: "translateX(-50%)", padding: "8px 14px", zIndex: 25 }}
        >
          <span className="bold">Шаг {soilStep} из 2:</span>
          <span>{soilStep === 1 ? "кликните гекс, который будет уничтожен" : "кликните гекс, заражение которого упадёт до 0"}</span>
          <Button size="small" onClick={() => setSoilStep(0)}>
            Отмена (Esc)
          </Button>
        </div>
      ) : null}
      <Flask value={START_FLASK} />
      <ResourcePanels pool={pool} hints={{ population: peopleHint(hexes, pool), food: foodHint(hexes) }} />

      <Box
        rect={HUD.tools}
        className="panel"
        guide="tools"
        style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}
      >
        <Button
          className="btn-icon"
          active={demolishMode}
          title="Снести здание"
          onClick={() => {
            closeBar();
            setDemolishMode((value) => !value);
          }}
          style={{ width: 44, height: 44 }}
        >
          <Glyph name="demolish" size={24} style={{ color: demolishMode ? "var(--paper)" : "var(--ink)" }} />
        </Button>
        <Button className="btn-icon" title="Технологии" onClick={() => setTechOpen(true)} style={{ width: 44, height: 44 }}>
          <Glyph name="tech" size={24} />
        </Button>
      </Box>
      {central.globe ? (
        globeCell ? <GlobeHexPanel cell={globeCell} own={OWN_CELL} /> : null
      ) : (
        <BuildingBar
          selected={selected}
          pool={pool}
          categoryId={category}
          onCategory={(id) => {
            setCategory(id);
            setSelected(null);
          }}
          onSelect={(id) => {
            setDemolishMode(false);
            setSelected(id);
          }}
        />
      )}
      <PhaseWheel
        phase={0}
        button={ready.waiting ? "Отменить" : "Готов"}
        onButton={ready.waiting ? ready.cancel : ready.press}
      />

      {cardHex && !cardHex.building ? (
        <EmptyHexCard
          hex={cardHex}
          pool={pool}
          onClose={() => setCardKey(null)}
          onBuild={ownIsland ? (building) => build(cardHex, building) : undefined}
        />
      ) : null}
      {cardHex && cardHex.building ? (
        <BuildingCard
          hex={cardHex}
          onClose={() => setCardKey(null)}
          handlers={{
            freePeople: pool.population,
            pool,
            soilCleanseUsed: soilUsed,
            onWorkers: (workers) => {
              setPool((current) => ({ ...current, population: current.population - (workers - cardHex.workers) }));
              updateHex(cardHex.key, { workers });
            },
            onSoldiers: (soldiers) => {
              setPool((current) => ({ ...current, population: current.population - (soldiers - cardHex.soldiers) }));
              updateHex(cardHex.key, { soldiers });
            },
            onModule: (module) => {
              setPool((current) => ({
                ...current,
                stone: current.stone - module.cost.stone,
                wood: current.wood - module.cost.wood,
                hammers: current.hammers - module.cost.hammers,
              }));
              updateHex(cardHex.key, { modules: cardHex.modules + 1 });
            },
            onSoilCleanse: () => {
              setCardKey(null);
              setSoilStep(1);
            },
          }}
        />
      ) : null}

      {confirmHex?.building ? (
        <Modal title="Вы уверены?" onClose={() => setConfirmKey(null)} width={420}>
          <p>
            Снести здание «{BUILDINGS[confirmHex.building].label}»? Заражение гекса станет 0/{CONTAMINATION_MAX}.
          </p>
          <Checkbox checked={dontAsk} onChange={setDontAsk}>
            Больше не спрашивать
          </Checkbox>
          <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
            <Button onClick={() => setConfirmKey(null)}>Отмена</Button>
            <Button variant="danger" onClick={() => demolish(confirmHex.key)}>
              Снести
            </Button>
          </div>
        </Modal>
      ) : null}
      {techOpen ? <TechModal science={pool.science} onClose={() => setTechOpen(false)} /> : null}
      {toast.element}
      {ready.overlay}
    </>
  );
};

const page: TPage = {
  id: "phase-build",
  path: "/phase-build",
  title: "Фаза Строительства",
  Component: PhaseBuildPage,
  steps,
  alwaysTag: "всю фазу",
};

export { page };
