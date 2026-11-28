import { useCallback, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { usePageAction, usePreview } from "../common/page-context";
import { anchorX, useStageFrame } from "../common/stage";
import { useInterval } from "../common/ui";
import { START_ORIENTATION, createProjector } from "./globe";
import { GlobeView } from "./globe-view";
import { axialToPoint } from "./hex";
import { MiniMapButton } from "./hud";
import { MiniIsland } from "./mini-island";
import { RivalIsland, usePlayerView } from "./player-view";
import { createWorld } from "./world";
import type { TPoint } from "../common/geometry";
import type { TOrientation } from "./globe";
import type { TIslandHex } from "./island";
import type { TCell } from "./world";

// The center of a game screen: the own island, the island of a rival or the world as a 3D globe.
// - The mini map button in the corner switches between the island and the globe; the phase stays the same.
//   On the island the button shows the globe glyph, on the globe it shows the mini island.
// - A row of the players panel shows that player's island; a rival's island is read-only.
//   The globe always leads back to the own island.
// - A switch by the button animates: the globe zooms into the own cell and fades,
//   the island grows out of that cell. A switch by the guide or a link is instant; a preview never animates.
// - A click on a cell of the globe selects it: `central.selectedKey`. The page shows the selected cell
//   in GlobeHexPanel (src/game/globe-hex-panel.tsx) at the bottom. Every switch drops the selection.
// - Links: `?open=globe` shows the globe, `?open=globe-cell` the globe with the cell `guideCell` selected,
//   `?open=mini-island` the own island, `?open=player-<n>` the island of rival n.
//   Any other action shows the home view of the page.
// A page wires it so:
//   const central = useCentralView({ home: "island", onSwitch: closeTransient });
//   <CentralViewSwitch central={central} island={<IslandView … />} islandCenter={…} islandSize={…} miniHexes={hexes} />
//   <PlayersPanel viewing={central.viewing} onSelect={central.showPlayer} />
//   overlays of the own island (tooltips, cards, dice): {central.ownIsland ? … : null}
//   {central.globe && selectedCell ? <GlobeHexPanel cell={selectedCell} … /> : <bottom parts of the island …>}
//   Escape: `if (!central.back()) …` — back() drops the selected cell or returns to the home view
//   and tells whether it did something.

type TCentralMode = "island" | "globe";

const PLAYER_ACTION = /^player-[1-9]$/;
// The cell that `?open=globe-cell` selects: the settlement «Порт Конкордата», two hexes from the own island.
const GUIDE_CELL = "2,-2";
// The idle globe sways slowly around its axis; it stops under the cursor.
const SWAY_TICK_MS = 40;
const SWAY_AMPLITUDE = 0.3;
const SWAY_PERIOD_MS = 32000;

// `home`: the view of the page at the start and after Escape.
// `onSwitch`: closes the transient parts of the page (cards, tooltips) before every switch by the player.
// `lock`: while set, the globe does not open and the button shows this text (e.g. during the dice roll).
// `guideCell`: the cell that the link `?open=globe-cell` selects.
const useCentralView = ({ home, onSwitch, lock = null, guideCell = GUIDE_CELL }: {
  home: TCentralMode;
  onSwitch?: () => void;
  lock?: string | null;
  guideCell?: string;
}) => {
  const [mode, setMode] = useState<TCentralMode>(home);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [animate, setAnimate] = useState(false);
  const [orientation, setOrientation] = useState<TOrientation>(START_ORIENTATION);
  const [sway, setSway] = useState(0);
  const [hovered, setHovered] = useState(false);
  const player = usePlayerView();
  const onSwitchRef = useRef(onSwitch);
  onSwitchRef.current = onSwitch;

  useInterval(() => setSway((time) => time + SWAY_TICK_MS), mode === "globe" && !hovered ? SWAY_TICK_MS : null);
  const shownOrientation = useMemo<TOrientation>(
    () => ({
      yaw: orientation.yaw + SWAY_AMPLITUDE * Math.sin((sway / SWAY_PERIOD_MS) * Math.PI * 2),
      pitch: orientation.pitch,
    }),
    [orientation, sway],
  );
  const turn = useCallback((next: TOrientation) => {
    setSway(0);
    setOrientation(next);
  }, []);

  // Both views lead to the own island next time: the globe and the island button reset the rival.
  const switchTo = (next: TCentralMode, animated = true) => {
    if (next === "globe" && lock) return;
    onSwitchRef.current?.();
    setAnimate(animated);
    setMode(next);
    setSelectedKey(null);
    player.select(0);
  };
  const showPlayer = (index: number) => {
    onSwitchRef.current?.();
    setSelectedKey(null);
    if (mode === "globe") {
      setAnimate(true);
      setMode("island");
    }
    player.select(index);
  };
  const back = () => {
    if (mode === "globe" && selectedKey) {
      setSelectedKey(null);
      return true;
    }
    if (mode === home) return false;
    switchTo(home);
    return true;
  };

  usePageAction((action) => {
    // usePlayerView reads `player-<n>` itself; here it only opens the island view.
    const toIsland = action === "mini-island" || PLAYER_ACTION.test(action ?? "");
    const toGlobe = (action === "globe" || action === "globe-cell") && !lock;
    setAnimate(false);
    setMode(toIsland ? "island" : toGlobe ? "globe" : home);
    setSelectedKey(action === "globe-cell" && !lock ? guideCell : null);
  });

  return {
    mode,
    animate,
    lock,
    player,
    globe: mode === "globe",
    // The selected cell of the globe; null on the island.
    selectedKey: mode === "globe" ? selectedKey : null,
    select: setSelectedKey,
    ownIsland: mode === "island" && player.own,
    // The row of the players panel to mark.
    viewing: mode === "island" ? player.viewing : 0,
    orientation: shownOrientation,
    turn,
    setHovered,
    switchTo,
    showPlayer,
    back,
  };
};

type TCentralView = ReturnType<typeof useCentralView>;

const GLOBE_CENTER: TPoint = { x: 800, y: 440 };
const GLOBE_RADIUS = 418;
const SWITCH_MS = 420;
const GLOBE_ZOOM = 2.4;
const ISLAND_ZOOM = 0.3;
const COMPASS: TPoint = { x: 92, y: 560 };
const DEFAULT_WORLD = createWorld();
const NO_KEYS: string[] = [];

// The two layers of the center (the globe and the island) and the mini map button that switches them.
// - `island`: the own island; the island of a rival is drawn here as RivalIsland.
// - A click on a cell selects it (`central.select`); the page shows the selected cell itself.
const CentralViewSwitch = ({
  central,
  island,
  islandCenter,
  islandSize,
  miniHexes,
  world = DEFAULT_WORLD,
  ownKey = "0,0",
  flightKeys = NO_KEYS,
}: {
  central: TCentralView;
  island: ReactNode;
  islandCenter: TPoint;
  islandSize: number;
  miniHexes: TIslandHex[];
  world?: TCell[];
  ownKey?: string;
  flightKeys?: string[];
}) => {
  const preview = usePreview();
  const { extra: stageExtra } = useStageFrame();
  const ownCell = world.find((cell) => cell.key === ownKey);
  const buttonTitles = { globe: "Глобус мира", island: "Свой остров" };

  const zoomOrigin = (() => {
    if (!ownCell) return GLOBE_CENTER;
    const point = createProjector(GLOBE_CENTER, GLOBE_RADIUS, central.orientation).projectFlat(axialToPoint(ownCell, 1));
    return point.z > 0 ? point : GLOBE_CENTER;
  })();
  const animated = central.animate && !preview;
  const layerStyle = (shown: boolean, hiddenScale: number): CSSProperties => ({
    position: "absolute",
    left: 0,
    top: 0,
    width: 1600,
    height: 900,
    opacity: shown ? 1 : 0,
    transform: shown ? "none" : `scale(${hiddenScale})`,
    transformOrigin: `${zoomOrigin.x}px ${zoomOrigin.y}px`,
    transition: animated ? `opacity ${SWITCH_MS}ms ease, transform ${SWITCH_MS}ms ease` : "none",
    pointerEvents: shown ? "auto" : "none",
    visibility: shown || animated ? "visible" : "hidden",
  });

  return (
    <>
      {/* The globe zooms into the own cell and fades; the island grows out of it. */}
      <div style={layerStyle(central.globe, GLOBE_ZOOM)} aria-hidden={!central.globe}>
        <GlobeView
          world={world}
          center={GLOBE_CENTER}
          radius={GLOBE_RADIUS}
          orientation={central.orientation}
          ownKey={ownKey}
          selectedKey={central.selectedKey}
          flightKeys={flightKeys}
          onOrientation={central.turn}
          onSelect={central.select}
          onHover={central.setHovered}
        />
        <svg className="box" style={{ left: 0, top: 0, width: 1600, height: 900, pointerEvents: "none" }} viewBox="0 0 1600 900">
          <g data-guide="compass" transform={`translate(${anchorX(COMPASS.x, "left", stageExtra)} ${COMPASS.y})`}>
            <circle r={40} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
            <path d="M0 -52 L12 0 L0 52 L-12 0 Z M-52 0 L0 -12 L52 0 L0 12 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.5} />
            <text y={-60} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--ink)">
              N
            </text>
          </g>
        </svg>
      </div>
      <div style={layerStyle(!central.globe, ISLAND_ZOOM)} aria-hidden={central.globe}>
        {central.player.own ? island : <RivalIsland view={central.player} center={islandCenter} size={islandSize} />}
      </div>
      {central.globe ? (
        <MiniMapButton title={buttonTitles.island} onClick={() => central.switchTo("island")}>
          <MiniIsland hexes={miniHexes} size={9} glyphs={false} />
        </MiniMapButton>
      ) : (
        <MiniMapButton
          title={central.lock ?? buttonTitles.globe}
          disabled={Boolean(central.lock)}
          onClick={() => central.switchTo("globe")}
        />
      )}
    </>
  );
};

export { CentralViewSwitch, useCentralView };
export type { TCentralMode, TCentralView };
