import { useEffect, useRef, useState } from "react";
import { GlyphAt } from "../../common/glyphs";
import { useKeydown, usePageAction, usePreview } from "../../common/page-context";
import { navigate } from "../../common/router";
import { BuildingCard, EmptyHexCard } from "../../game/cards";
import { CentralViewSwitch, useCentralView } from "../../game/central-view";
import { GlobeHexPanel } from "../../game/globe-hex-panel";
import { BUILDINGS, CONTAMINATION_MAX, RESOURCES, STARTING_POOL, facesOn } from "../../game/data";
import { HexTooltip } from "../../game/hex-tooltip";
import { Flask, HUD, PhaseWheel, PlayersPanel, ResourcePanels, TurnBox, useHudPoints } from "../../game/hud";
import { createIsland } from "../../game/island";
import { IslandView, hexCenter } from "../../game/island-view";
import { createWorld } from "../../game/world";
import { FacetsModal } from "./facets-modal";
import { GatherLayer, arrivedDice, createGather, useElapsed } from "./gather-roll";
import { SlotModal } from "./slot-modal";
import { steps } from "./steps";
import type { TPoint } from "../../common/geometry";
import type { TFace, TPool } from "../../game/data";
import type { TGather } from "./gather-roll";
import type { TIslandHex } from "../../game/island";
import type { TPage } from "../types";

// Фаза Сбора Ресурсов: docs/spec/ui-phase-2-resources.html.
// The center shows the own island (the home view), a rival's island or the globe of the world (view-only):
// the shared switch of src/game/central-view.tsx. The dice roll keeps the own island in the center.
// On the globe a selected cell shows its panel at the bottom (no actions in this phase).

const ISLAND_CENTER = { x: 790, y: 440 };
const HEX_SIZE = 56;
const START_FLASK = 246;
// The slot of contamination spins when the flask shows at least this value.
const SLOT_THRESHOLD = 250;
const POWER_PER_CHANGE = 1;

// The pool at the start of the phase: little food, so the food forecast is red.
const START_POOL: TPool = { ...STARTING_POOL, food: 3, wood: 2, stone: 1, hammers: 1 };

// The face each die rolled. The sawmill has no worker and does not roll; the village waits for launch.
const ROLLS: Record<string, number> = { "0,0": 1, "-1,0": 4, "1,-2": 1 };
const VILLAGE_KEY = "-1,1";
const VILLAGE_ROLL = 4;
const FARM_KEY = "-1,0";
const WORLD = createWorld();
const OWN_CELL = WORLD.find((cell) => cell.kind === "own");

type TFlight = { from: TPoint; to: TPoint; danger: boolean };

const arcPath = ({ from, to }: TFlight) => {
  const control = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 220 };
  return `M ${from.x} ${from.y} Q ${control.x} ${control.y} ${to.x} ${to.y}`;
};

// plan: the player chooses faces; rolling: the dice roll and the payouts fly (gather-roll.tsx); done: wait for the next phase.
type TPhase = "plan" | "rolling" | "done";

const PhaseResourcesPage = () => {
  // Where a payout lands: the icon of its resource. Contamination lands in the flask.
  const hudPoints = useHudPoints();
  const [hexes, setHexes] = useState<TIslandHex[]>(() => createIsland());
  const [pool, setPool] = useState<TPool>(START_POOL);
  const [flask, setFlask] = useState(START_FLASK);
  const [rolls, setRolls] = useState<Record<string, number>>(ROLLS);
  const [chosen, setChosen] = useState<Record<string, number>>(ROLLS);
  const [launched, setLaunched] = useState(false);
  const [phase, setPhase] = useState<TPhase>("plan");
  const [facetsKey, setFacetsKey] = useState<string | null>(null);
  const [cardKey, setCardKey] = useState<string | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [slotOpen, setSlotOpen] = useState(false);
  const [previewFlights, setPreviewFlights] = useState(false);
  const [gather, setGather] = useState<TGather | null>(null);
  const preview = usePreview();
  const elapsed = useElapsed(phase === "rolling");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const hexByKey = (key: string | null) => (key ? hexes.find((hex) => hex.key === key) : undefined);
  const faceOf = (hex: TIslandHex): TFace | null => {
    const index = chosen[hex.key];
    if (index === undefined || !hex.building) return null;
    return facesOn(BUILDINGS[hex.building], hex.biome)[index] ?? null;
  };
  const changes = Object.keys(chosen).filter((key) => chosen[key] !== rolls[key]).length;
  const powerSpent = changes * POWER_PER_CHANGE;

  const payouts = hexes
    .map((hex) => ({ hex, face: faceOf(hex) }))
    .filter((item): item is { hex: TIslandHex; face: TFace } => item.face !== null);
  const plannedFood = payouts.filter((item) => item.face.resource === "food").reduce((sum, item) => sum + item.face.amount, 0);
  const consumption =
    hexes.reduce((sum, hex) => sum + hex.soldiers, 0) * 2 + hexes.reduce((sum, hex) => sum + hex.workers, 0);

  const flights: TFlight[] = payouts.flatMap(({ hex, face }) => {
    const from = hexCenter(hex, ISLAND_CENTER, HEX_SIZE);
    const list: TFlight[] = [{ from, to: hudPoints.resources[face.resource], danger: false }];
    if (face.contamination > 0) {
      list.push({ from, to: hudPoints.flask, danger: true });
    }
    return list;
  });

  const closeTransient = () => {
    setFacetsKey(null);
    setCardKey(null);
    setHoverKey(null);
    setSlotOpen(false);
    setPreviewFlights(false);
  };
  const central = useCentralView({
    home: "island",
    onSwitch: closeTransient,
    lock: phase === "rolling" ? "Глобус откроется после броска кубиков" : null,
  });

  usePageAction((action) => {
    closeTransient();
    if (action === "particles") setPreviewFlights(true);
    else if (action === "facets") setFacetsKey(FARM_KEY);
    else if (action === "slot") setSlotOpen(true);
    else if (action === "village-card") setCardKey(VILLAGE_KEY);
    else if (action === "hex-card") setCardKey("-3,1");
    else if (action === "roll" && phase === "plan") collect();
  });

  const finish = () => {
    window.clearTimeout(timer.current);
    setPhase("done");
    const gained = { ...pool };
    let contamination = 0;
    payouts.forEach(({ face }) => {
      gained[face.resource] += face.amount;
      contamination += face.contamination;
    });
    gained.power -= powerSpent;
    gained.food = Math.max(0, gained.food - consumption);
    setPool(gained);
    setFlask((value) => value + contamination);
    setHexes((list) =>
      list.map((hex) => {
        const face = faceOf(hex);
        return face ? { ...hex, contamination: Math.min(CONTAMINATION_MAX, hex.contamination + face.contamination) } : hex;
      }),
    );
    if (flask + contamination >= SLOT_THRESHOLD) {
      timer.current = window.setTimeout(() => setSlotOpen(true), 500);
    } else {
      timer.current = window.setTimeout(() => navigate("/phase-movement"), 900);
    }
  };

  const collect = () => {
    closeTransient();
    // The roll is drawn over the own island: «Собрать» brings it back from a rival's island or the globe.
    central.switchTo("island");
    if (preview) {
      finish();
      return;
    }
    setGather(
      createGather(
        payouts.map(({ hex }) => ({
          key: hex.key,
          at: hexCenter(hex, ISLAND_CENTER, HEX_SIZE),
          faces: hex.building ? facesOn(BUILDINGS[hex.building], hex.biome) : [],
          result: chosen[hex.key] ?? 0,
        })),
      ),
    );
    setPhase("rolling");
  };

  useEffect(() => {
    if (phase === "rolling" && gather && elapsed >= gather.end) finish();
  });

  // While the dice roll, the counters grow by the payouts that have arrived; finish() sets the final values.
  const arrived = phase === "rolling" && gather ? arrivedDice(gather, elapsed) : [];
  const shownPool = { ...pool };
  arrived.forEach((die) => {
    shownPool[die.face.resource] += die.face.amount;
  });
  const shownFlask = flask + arrived.reduce((sum, die) => sum + die.face.contamination, 0);
  const shownHexes = arrived.length
    ? hexes.map((hex) => {
        const die = arrived.find((item) => item.key === hex.key);
        return die ? { ...hex, contamination: Math.min(CONTAMINATION_MAX, hex.contamination + die.face.contamination) } : hex;
      })
    : hexes;

  const clickHex = (key: string) => {
    const hex = hexByKey(key);
    if (!hex || phase !== "plan") return;
    if (hex.building && chosen[key] !== undefined) {
      setCardKey(null);
      setFacetsKey(key);
    } else {
      setFacetsKey(null);
      setCardKey(key);
    }
  };

  const launch = () => {
    setLaunched(true);
    setRolls((current) => ({ ...current, [VILLAGE_KEY]: VILLAGE_ROLL }));
    setChosen((current) => ({ ...current, [VILLAGE_KEY]: VILLAGE_ROLL }));
  };

  useKeydown((event) => {
    if (event.key === "Escape") {
      if (facetsKey) setFacetsKey(null);
      else if (cardKey) setCardKey(null);
      else central.back();
    }
  });

  const village = hexByKey(VILLAGE_KEY);
  const villageAt = village ? hexCenter(village, ISLAND_CENTER, HEX_SIZE) : null;
  const facetsHex = hexByKey(facetsKey);
  const cardHex = hexByKey(cardKey);
  const hoverHex = hexByKey(hoverKey);
  // Overlays of the own island (payouts, flights, dice, tooltip) hide while a rival's island or the globe is shown.
  const showPayouts = phase === "plan";
  const showFlights = central.ownIsland && previewFlights;
  const hoverFace = hoverHex ? faceOf(hoverHex) : null;
  const globeCell = WORLD.find((cell) => cell.key === central.selectedKey);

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
            hexes={shownHexes}
            center={ISLAND_CENTER}
            size={HEX_SIZE}
            selectedKey={facetsKey ?? cardKey}
            hoverKey={hoverKey}
            plaqueGuideKey="0,0"
            forecast={(hex) => (phase === "plan" ? faceOf(hex)?.contamination || null : null)}
            onHover={setHoverKey}
            onClick={clickHex}
            guide="island"
            renderAbove={(hex, at) => {
              const face = showPayouts ? faceOf(hex) : null;
              if (!face) return null;
              const paid = chosen[hex.key] !== rolls[hex.key];
              const width = paid ? 70 : 54;
              return (
                <g data-guide={hex.key === FARM_KEY ? "payouts" : undefined} style={{ pointerEvents: "none" }}>
                  <rect
                    x={at.x - width / 2}
                    y={at.y - 62}
                    width={width}
                    height={24}
                    rx={5}
                    fill="var(--paper)"
                    stroke="var(--ink)"
                    strokeWidth={1.5}
                  />
                  <GlyphAt name={RESOURCES[face.resource].glyph} x={at.x - width / 2 + 13} y={at.y - 50} size={16} />
                  <text x={at.x - width / 2 + 24} y={at.y - 45} fontSize={13} fontWeight={800} fill="var(--ink)">
                    +{face.amount}
                  </text>
                  {paid ? <GlyphAt name="power" x={at.x + width / 2 - 11} y={at.y - 50} size={14} /> : null}
                </g>
              );
            }}
          />
        }
      />
      {showFlights ? (
        <svg
          className="box"
          style={{ left: 0, top: 0, width: 1600, height: 900, pointerEvents: "none", zIndex: 29 }}
          viewBox="0 0 1600 900"
        >
          <g data-guide="particles">
            {flights.map((flight, index) => (
              <path
                key={index}
                d={arcPath(flight)}
                fill="none"
                stroke={flight.danger ? "var(--danger)" : "var(--ink)"}
                strokeWidth={1.5}
                strokeDasharray="6 6"
              />
            ))}
          </g>
        </svg>
      ) : null}
      {showFlights
        ? flights.map((flight, index) => (
            <div
              key={`p-${index}`}
              className={`particle${previewFlights ? " particle-loop" : ""}${flight.danger ? " particle-danger" : ""}`}
              style={{ offsetPath: `path("${arcPath(flight)}")`, animationDelay: `${(index % 3) * 0.12}s` }}
            />
          ))
        : null}

      {central.ownIsland && gather && phase !== "plan" ? (
        <GatherLayer
          gather={gather}
          elapsed={elapsed}
          done={phase === "done"}
          resourcePoints={hudPoints.resources}
          flaskPoint={hudPoints.flask}
        />
      ) : null}
      {central.ownIsland && phase === "rolling" ? (
        // A click anywhere on the stage skips the roll.
        <div
          onClick={finish}
          title="Клик — пропустить"
          className="stage-fill"
          style={{ zIndex: 40, cursor: "pointer" }}
        >
          <span
            className="tiny muted"
            style={{
              position: "absolute",
              left: HUD.turn.x,
              top: HUD.turn.y + HUD.turn.h + 8,
              width: HUD.turn.w,
              textAlign: "center",
            }}
          >
            Бросок кубиков · клик — пропустить
          </span>
        </div>
      ) : null}

      {central.ownIsland && hoverHex && !facetsKey && !cardKey && phase === "plan" ? (
        <HexTooltip
          hex={hoverHex}
          at={hexCenter(hoverHex, ISLAND_CENTER, HEX_SIZE)}
          size={HEX_SIZE}
          pool={pool}
          extra={
            hoverFace ? (
              <div className="small" style={{ marginTop: 6 }}>
                Выбрана грань: <b>+{hoverFace.amount} {RESOURCES[hoverFace.resource].label.toLowerCase()}</b>,{" "}
                <span className="danger bold">
                  <span className="biohazard">☣</span> +{hoverFace.contamination}
                </span>
                . Клик открывает окно граней.
              </div>
            ) : null
          }
        />
      ) : null}

      {central.ownIsland && villageAt && !launched && phase === "plan" ? (
        <button
          type="button"
          className="btn btn-small btn-primary pulse"
          data-guide="launch"
          onClick={launch}
          style={{
            position: "absolute",
            // Under the plaque of the village: above it stand the plaques of the neighbors.
            left: villageAt.x - 48,
            top: villageAt.y + 31,
            width: 96,
            minHeight: 20,
            height: 20,
            fontSize: 11,
            padding: 0,
            zIndex: 15,
          }}
        >
          ▶ Запустить
        </button>
      ) : null}

      <PlayersPanel ready={[1, 2]} viewing={central.viewing} onSelect={central.showPlayer} />
      <TurnBox phase="Фаза сбора налогов" />
      <Flask value={shownFlask} pulse={phase !== "plan"} />
      <ResourcePanels
        pool={shownPool}
        badges={{
          food: phase === "plan" ? { text: `−${consumption}`, bad: pool.food + plannedFood < consumption } : undefined,
          power: phase === "plan" && powerSpent > 0 ? { text: `−${powerSpent}` } : undefined,
        }}
        hints={{
          food: `Съедят в конце фазы: ${consumption}. По плану придёт ${plannedFood}. ${
            pool.food + plannedFood < consumption ? "Еды не хватит: голодный бунт в фазе боя." : "Еды хватит."
          }`,
        }}
      />
      {central.globe && globeCell ? <GlobeHexPanel cell={globeCell} own={OWN_CELL} /> : null}
      <PhaseWheel
        phase={1}
        button={phase === "plan" ? "Собрать" : phase === "rolling" ? "Пропустить" : "Ожидание"}
        onButton={phase === "plan" ? collect : phase === "rolling" ? finish : undefined}
        disabled={phase === "done"}
      />

      {facetsHex ? (
        <FacetsModal
          hex={facetsHex}
          rolled={rolls[facetsHex.key] ?? 0}
          chosen={chosen[facetsHex.key] ?? 0}
          powerLeft={pool.power - powerSpent}
          onChoose={(index) => setChosen((current) => ({ ...current, [facetsHex.key]: index }))}
          onClose={() => setFacetsKey(null)}
        />
      ) : null}
      {cardHex && !cardHex.building ? <EmptyHexCard hex={cardHex} pool={pool} onClose={() => setCardKey(null)} /> : null}
      {cardHex && cardHex.building ? (
        <BuildingCard
          hex={cardHex}
          onClose={() => setCardKey(null)}
          handlers={{ freePeople: pool.population, pool, canLaunch: phase === "plan", launched, onLaunch: launch }}
        />
      ) : null}
      {slotOpen ? <SlotModal flask={Math.max(flask, SLOT_THRESHOLD)} onNext={() => navigate("/phase-movement")} /> : null}
    </>
  );
};

const page: TPage = {
  id: "phase-resources",
  path: "/phase-resources",
  title: "Фаза Сбора Ресурсов",
  Component: PhaseResourcesPage,
  steps,
  alwaysTag: "всю фазу",
};

export { page };
