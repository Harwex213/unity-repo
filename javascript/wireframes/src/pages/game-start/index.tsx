import { useEffect, useMemo, useState } from "react";
import { Glyph } from "../../common/glyphs";
import { usePageAction } from "../../common/page-context";
import { navigate } from "../../common/router";
import { Box } from "../../common/stage";
import { Button, useInterval, useToast } from "../../common/ui";
import { FaceChip } from "../../game/cards";
import { BIOMES, BUILDINGS, CONTAMINATION_MAX, PLAYER_NAMES, RESOURCES } from "../../game/data";
import { hexPoints } from "../../game/hex";
import { HUD, PlayersPanel } from "../../game/hud";
import { createIsland } from "../../game/island";
import { IslandView, hexCenter } from "../../game/island-view";
import { RivalIsland, usePlayerView } from "../../game/player-view";
import { steps } from "./steps";
import type { TRect } from "../../common/geometry";
import type { TIslandHex } from "../../game/island";
import type { TPage } from "../types";

// Начало Игры: docs/spec/core-loop.html, step 1 «Старт».
// The player clicks a free hex of the own island to put the stronghold there.
// The stronghold can move until «Начать»; after «Начать» its place does not change.
// The rivals are bots: they put their strongholds one by one.

const ISLAND_CENTER = { x: 790, y: 450 };
const HEX_SIZE = 56;

const STRONGHOLD = BUILDINGS.stronghold;
// The army of the stronghold at the start: 3 soldiers (core loop, step 2).
const START_SOLDIERS = 3;

// When rival 1, 2 and 3 have put the stronghold, counted from the opening of the page.
const RIVAL_READY_MS = [1200, 2600, 4200];
const TICK_MS = 100;

// The hexes the guide uses.
const GUIDE_HEX = { stronghold: "0,0", ghost: "-1,1", allowed: "1,1" };

const INFO: TRect = { x: 1196, y: 13, w: 390, h: HUD.players.h, anchor: "right" };
// The «Начать» box fits its content: the button and one line of the hint, the same padding on every side.
const START_PADDING = 14;
const START: TRect = { x: 1306, y: 781, w: 280, h: 106, anchor: "right" };

// Why the stronghold can not stand on the hex, or null when it can: any free hex of the own island.
const placeProblem = (hex: TIslandHex) => {
  if (hex.building && hex.building !== "stronghold") return "Гекс занят";
  if (hex.contamination >= CONTAMINATION_MAX) return "Гекс мёртв";
  return null;
};

// The island of a rival at the start: no buildings, only the stronghold once the rival has put it.
const startIsland = (hexes: TIslandHex[], placed: boolean): TIslandHex[] =>
  hexes.map((hex) => ({
    ...hex,
    building: placed && hex.building === "stronghold" ? "stronghold" : null,
    contamination: 0,
    workers: 0,
    residents: 0,
    modules: 0,
    soldiers: placed && hex.building === "stronghold" ? START_SOLDIERS : 0,
    hp: placed && hex.building === "stronghold" ? STRONGHOLD.hp : 0,
  }));

const GameStartPage = () => {
  const baseHexes = useMemo(() => createIsland({}), []);
  const [strongholdKey, setStrongholdKey] = useState<string | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  // The guide shows the wait and holds it: the clock stops, the page does not leave.
  const [held, setHeld] = useState(false);
  const view = usePlayerView();
  const toast = useToast();

  const rivalsReady = RIVAL_READY_MS.filter((ms) => elapsed >= ms).length;
  const allRivalsReady = rivalsReady === RIVAL_READY_MS.length;
  const isRivalReady = (index: number) => index >= 1 && index <= rivalsReady;

  useInterval(() => setElapsed((value) => value + TICK_MS), allRivalsReady || held ? null : TICK_MS);

  useEffect(() => {
    if (started && allRivalsReady && !held) {
      navigate("/phase-build");
    }
  }, [started, allRivalsReady, held]);

  usePageAction((action) => {
    setHoverKey(null);
    setStarted(false);
    setHeld(false);
    const rival = /^player-([1-9])$/.exec(action ?? "");
    if (action === "ghost") {
      setHoverKey(GUIDE_HEX.ghost);
    } else if (action === "placed") {
      setStrongholdKey(GUIDE_HEX.stronghold);
      setElapsed(RIVAL_READY_MS[1] ?? 0);
    } else if (action === "waiting") {
      setStrongholdKey((key) => key ?? GUIDE_HEX.stronghold);
      setElapsed(RIVAL_READY_MS[1] ?? 0);
      setStarted(true);
      setHeld(true);
    } else if (rival) {
      // A link to the island of rival n shows it with the stronghold already put.
      setElapsed(RIVAL_READY_MS[Number(rival[1]) - 1] ?? 0);
    }
  });

  const hexes = useMemo(
    () =>
      baseHexes.map((hex) =>
        hex.key === strongholdKey ? { ...hex, building: STRONGHOLD.id, soldiers: START_SOLDIERS, hp: STRONGHOLD.hp } : hex,
      ),
    [baseHexes, strongholdKey],
  );
  const rivalView = { ...view, hexes: startIsland(view.hexes, isRivalReady(view.viewing)) };

  const hoverHex = hoverKey ? hexes.find((hex) => hex.key === hoverKey) : undefined;
  const canMove = !started;

  const clickHex = (key: string) => {
    const hex = hexes.find((item) => item.key === key);
    if (!hex) return;
    if (!canMove) {
      toast.show("После «Начать» место твердыни не меняется");
      return;
    }
    const problem = placeProblem(hex);
    if (problem) {
      toast.show(problem);
      return;
    }
    setStrongholdKey(key);
  };

  const ghost =
    canMove && hoverHex && hoverHex.key !== strongholdKey
      ? { key: hoverHex.key, building: STRONGHOLD.id, allowed: placeProblem(hoverHex) === null }
      : null;

  // The marks over the island: a dashed outline on every hex the stronghold can go to,
  // and a frame for the guide around the placed stronghold.
  const marks = (hex: TIslandHex, at: { x: number; y: number }) => {
    if (hex.key === strongholdKey) {
      return <polygon data-guide="stronghold" points={hexPoints(HEX_SIZE, at)} fill="none" style={{ pointerEvents: "none" }} />;
    }
    if (!canMove || placeProblem(hex) || hex.key === hoverKey) {
      return null;
    }
    return (
      <polygon
        data-guide={hex.key === GUIDE_HEX.allowed ? "allowed" : undefined}
        points={hexPoints(HEX_SIZE - 9, at)}
        fill="none"
        stroke="var(--muted)"
        strokeWidth={1.4}
        strokeDasharray="4 5"
        style={{ pointerEvents: "none" }}
      />
    );
  };

  const playerStatus = started ? "готов" : strongholdKey ? "твердыня стоит" : "ставит твердыню…";
  const statuses = PLAYER_NAMES.map((_, index) =>
    index === 0 ? playerStatus : isRivalReady(index) ? "твердыня стоит" : "ставит твердыню…",
  );
  const ready = [...(started ? [0] : []), ...PLAYER_NAMES.map((_, index) => index).filter(isRivalReady)];

  return (
    <>
      {view.own ? (
        <IslandView
          hexes={hexes}
          center={ISLAND_CENTER}
          size={HEX_SIZE}
          hoverKey={hoverKey}
          ghost={ghost}
          renderAbove={marks}
          plaqueGuideKey={strongholdKey ?? undefined}
          onHover={setHoverKey}
          onClick={clickHex}
          guide="island"
        />
      ) : (
        <RivalIsland view={rivalView} center={ISLAND_CENTER} size={HEX_SIZE} />
      )}
      {view.own && hoverHex ? (
        <div
          className="tooltip"
          data-guide="hex-tooltip"
          style={{
            left: hexCenter(hoverHex, ISLAND_CENTER, HEX_SIZE).x,
            top: hexCenter(hoverHex, ISLAND_CENTER, HEX_SIZE).y - HEX_SIZE - 6,
            transform: "translate(-50%, -100%)",
            width: 240,
          }}
        >
          <div className="bold">{BIOMES[hoverHex.biome].label}</div>
          <div className="tiny muted">
            {hoverHex.key === strongholdKey
              ? "Здесь стоит твердыня"
              : !canMove
                ? "После «Начать» место твердыни не меняется"
                : placeProblem(hoverHex)
                  ? `Нельзя: ${placeProblem(hoverHex)}`
                  : strongholdKey
                    ? "Клик переносит твердыню сюда"
                    : "Клик ставит твердыню сюда"}
          </div>
        </div>
      ) : null}

      <PlayersPanel ready={ready} statuses={statuses} viewing={view.viewing} onSelect={(index) => (setHoverKey(null), view.select(index))} />

      <Box
        rect={HUD.turn}
        className="panel"
        guide="start-box"
        style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}
      >
        <div style={{ fontSize: 26, fontWeight: 800 }}>Начало игры</div>
        <div style={{ fontSize: 16 }}>{started ? "Ждём соперников" : strongholdKey ? "Нажмите «Начать»" : "Поставьте твердыню"}</div>
      </Box>

      <Box rect={INFO} className="panel" guide="stronghold-info" style={{ padding: "14px 16px" }}>
        <div className="row" style={{ gap: 10 }}>
          <Glyph name={STRONGHOLD.glyph} size={40} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{STRONGHOLD.label}</div>
            <div className="tiny muted">Начальное здание · HP {STRONGHOLD.hp}</div>
          </div>
        </div>
        <div className="small" style={{ marginTop: 10 }}>
          Ставится на любой свободный гекс своего острова. До «Начать» её можно перенести кликом по другому гексу.
        </div>
        <div className="tiny bold muted" style={{ marginTop: 10 }}>
          КУБИК В ФАЗЕ РЕСУРСОВ (ОДИН НА ВСЕХ БИОМАХ)
        </div>
        <div className="row" style={{ flexWrap: "wrap", gap: 4, marginTop: 4 }}>
          {STRONGHOLD.baseFaces.map((face, index) => (
            <FaceChip key={index} face={face} />
          ))}
        </div>
        <div className="row small" style={{ gap: 6, marginTop: 10 }}>
          <Glyph name={RESOURCES[STRONGHOLD.everyTurn.resource].glyph} size={18} />
          <span>
            Каждый ход: +{STRONGHOLD.everyTurn.amount} {RESOURCES[STRONGHOLD.everyTurn.resource].label.toLowerCase()} — меняет
            выпавшую грань
          </span>
        </div>
        <div className="row small" style={{ gap: 6, marginTop: 6 }}>
          <Glyph name="soldier" size={18} />
          <span>Армия: {START_SOLDIERS} солдата, призыв новых — в окне твердыни</span>
        </div>
        <div className="small muted" style={{ marginTop: 8 }}>
          Снести твердыню нельзя. Твердыня в руинах — поражение.
        </div>
      </Box>

      <Box
        rect={START}
        className="panel"
        guide="start"
        style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, padding: START_PADDING }}
      >
        <Button
          size="big"
          variant="primary"
          disabled={!strongholdKey || started}
          onClick={() => setStarted(true)}
          style={{ width: "100%" }}
        >
          Начать
        </Button>
        <div className="tiny muted" style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          {started
            ? "Ждём остальных…"
            : strongholdKey
              ? "После «Начать» место твердыни не меняется"
              : "Сначала поставьте твердыню"}
        </div>
      </Box>

      {started ? (
        <div
          className="stage-fill"
          style={{
            zIndex: 60,
            pointerEvents: "none",
            background: "radial-gradient(ellipse at center, transparent 45%, var(--modal-scrim) 100%)",
          }}
        >
          <div
            className="panel"
            data-guide="waiting"
            style={{
              position: "absolute",
              left: "50%",
              top: view.own ? 120 : 170,
              transform: "translateX(-50%)",
              padding: "10px 18px",
              boxShadow: "var(--shadow)",
            }}
          >
            <span className="bold pulse">
              Ждём остальных… {ready.length} / {PLAYER_NAMES.length}
            </span>
          </div>
        </div>
      ) : null}
      {toast.element}
    </>
  );
};

const page: TPage = {
  id: "game-start",
  path: "/game-start",
  title: "Начало Игры",
  Component: GameStartPage,
  steps,
  alwaysTag: "на экране",
};

export { page };
