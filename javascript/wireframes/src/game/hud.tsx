import { useState } from "react";
import type { ReactNode } from "react";
import { Glyph } from "../common/glyphs";
import { Box, anchorX, useStageFrame } from "../common/stage";
import { FLASK_MARKS, FLASK_MAX, MAIN_RESOURCES, PLAYER_NAMES, RESOURCES, SPECIAL_RESOURCES, flaskZone } from "./data";
import type { TAnchor, TPoint, TRect } from "../common/geometry";
import type { TPool, TResourceId } from "./data";

// The parts of the game HUD that several phases share.
// Stage units: the game screen is designed at 1600 × 900, as the SVG of docs/spec/ui-phase-*.html.
// On a wide window the left parts stick to the left edge, the right parts to the right edge (TRect.anchor).

const BOTTOM_TOP = 777;
const BOTTOM_HEIGHT = 110;
const bottomPanel = (x: number, w: number, anchor?: TAnchor): TRect => ({ x, y: BOTTOM_TOP, w, h: BOTTOM_HEIGHT, anchor });

// The players panel: equal rows with equal gaps, the same padding on every side.
const PLAYER_ROW = { height: 56, gap: 4, padding: 8, inset: 8, border: 1.5 };
const PLAYERS_HEIGHT =
  PLAYER_ROW.border * 2 + PLAYER_ROW.padding * 2 + 4 * PLAYER_ROW.height + 3 * PLAYER_ROW.gap;

// The phase wheel panel: the button on top and the wheel under it, the same padding on every side.
const WHEEL = { width: 205, padding: 12, button: 34, radius: 88, border: 1.5 };
const WHEEL_SVG = WHEEL.radius * 2 + 4;
const WHEEL_HEIGHT = WHEEL.border * 2 + WHEEL.padding * 3 + WHEEL.button + WHEEL_SVG;

const HUD = {
  players: { x: 13, y: 13, w: 300, h: PLAYERS_HEIGHT, anchor: "left" } as TRect,
  turn: { x: 672, y: 13, w: 256, h: 91 } as TRect,
  flask: { x: 1463, y: 13, w: 123, h: 515, anchor: "right" } as TRect,
  mainResources: bottomPanel(13, 242, "left"),
  specialResources: bottomPanel(262, 167, "left"),
  tools: bottomPanel(439, 60, "left"),
  // The bottom slot between the left panels and the mini map: the hex panel of the globe.
  hexPanel: bottomPanel(506, 745, "stretch"),
  miniMap: bottomPanel(1261, 110, "right"),
  wheel: { x: 1586 - WHEEL.width, y: BOTTOM_TOP + BOTTOM_HEIGHT - WHEEL_HEIGHT, w: WHEEL.width, h: WHEEL_HEIGHT, anchor: "right" } as TRect,
  // The hex card covers the flask while it is open.
  card: { x: 1176, y: 13, w: 410, h: 594, anchor: "right" } as TRect,
};

// ---------- Players ----------

const PLAYER_STATS = [
  "армия 3 · зданий 5 · техн. 1",
  "армия 5 · зданий 6 · техн. 2",
  "армия 2 · зданий 4 · техн. 0",
  "армия 4 · зданий 5 · техн. 1",
];

// `statuses` replaces the stats line of a row, e.g. «ставит твердыню…» at the start of the game.
const PlayersPanel = ({ ready = [], onSelect, viewing = 0, statuses }: {
  ready?: number[];
  onSelect?: (index: number) => void;
  viewing?: number;
  statuses?: string[];
}) => (
  <Box
    rect={HUD.players}
    className="panel"
    guide="players"
    style={{ display: "flex", flexDirection: "column", gap: PLAYER_ROW.gap, padding: PLAYER_ROW.padding }}
  >
    {PLAYER_NAMES.map((name, index) => (
      <div
        key={name}
        onClick={() => onSelect?.(index)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flex: "none",
          height: PLAYER_ROW.height,
          padding: `0 ${PLAYER_ROW.inset}px`,
          borderRadius: 6,
          background: index === viewing ? "var(--soft)" : undefined,
          border: `${PLAYER_ROW.border}px solid ${index === viewing ? "var(--line)" : "transparent"}`,
          cursor: onSelect ? "pointer" : "default",
        }}
      >
        <div style={{ flex: "none", width: 10, height: 36, borderRadius: 3, background: "var(--ink)", opacity: 1 - index * 0.2 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="bold">{name}</div>
          <div className="tiny muted">{statuses?.[index] ?? PLAYER_STATS[index]}</div>
        </div>
        <div
          title={ready.includes(index) ? "Нажал «Готов»" : "Ещё думает"}
          style={{
            flex: "none",
            width: 26,
            height: 26,
            borderRadius: "50%",
            border: "1.5px solid var(--ink)",
            display: "grid",
            placeItems: "center",
            fontWeight: 800,
          }}
        >
          {ready.includes(index) ? "✓" : ""}
        </div>
      </div>
    ))}
  </Box>
);

// ---------- Turn and phase ----------

const TurnBox = ({ phase, turn = 1 }: { phase: string; turn?: number }) => (
  <Box
    rect={HUD.turn}
    className="panel"
    guide="turn"
    style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}
  >
    <div style={{ fontSize: 26, fontWeight: 800 }}>Ход {turn}</div>
    <div style={{ fontSize: 16 }}>{phase}</div>
  </Box>
);

// ---------- Island contamination flask ----------

const FLASK_TUBE = { top: 64, height: 380 };

const Flask = ({ value, pulse }: { value: number; pulse?: boolean }) => {
  const share = Math.min(1, value / FLASK_MAX);
  return (
    <Box rect={HUD.flask} className="panel" guide="flask">
      <div className="tiny bold" style={{ textAlign: "center", marginTop: 10, lineHeight: 1.2 }}>
        Заражение
        <br />
        острова
      </div>
      <div
        style={{
          position: "absolute",
          left: 44,
          top: FLASK_TUBE.top,
          width: 34,
          height: FLASK_TUBE.height,
          border: "2px solid var(--ink)",
          borderRadius: 17,
          overflow: "hidden",
          background: "var(--paper)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: `${share * 100}%`,
            background: "var(--danger)",
            opacity: 0.85,
            transition: "height 0.8s",
          }}
        />
        {FLASK_MARKS.map((mark) => (
          <div
            key={mark}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: `${(mark / FLASK_MAX) * 100}%`,
              borderTop: "1.5px dashed var(--ink)",
            }}
          />
        ))}
      </div>
      {FLASK_MARKS.map((mark) => (
        <div
          key={mark}
          className="tiny muted num"
          style={{
            position: "absolute",
            left: 82,
            top: FLASK_TUBE.top + FLASK_TUBE.height * (1 - mark / FLASK_MAX) - 8,
          }}
        >
          {mark}
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 452, textAlign: "center" }}>
        <div className="small bold num danger">
          <span className="biohazard">☣</span> {value}/{FLASK_MAX}
        </div>
        <div className={pulse ? "tiny pulse" : "tiny muted"} style={{ marginTop: 2 }}>
          {flaskZone(value)}
        </div>
      </div>
    </Box>
  );
};

// ---------- Resources ----------

type TResourceBadge = { text: string; bad?: boolean };

// A resource panel is a grid of equal cells: an icon and a number centered in each cell.
// The free width is split evenly: the same space at both edges and between the columns.
const RESOURCE_CELL = { width: 46, height: 34, rowGap: 10, icon: 24, gap: 5, digit: 10 };
const RESOURCE_PANELS = [
  { rect: HUD.mainResources, ids: MAIN_RESOURCES, columns: 3, guide: "main-resources" },
  { rect: HUD.specialResources, ids: SPECIAL_RESOURCES, columns: 2, guide: "special-resources" },
];

// The center of the icon of a resource in design units (a one-digit number), with the anchor of its panel.
const resourceIconPoint = (id: TResourceId): TPoint & { anchor?: TAnchor } => {
  const panel = RESOURCE_PANELS.find((item) => item.ids.includes(id)) ?? RESOURCE_PANELS[0]!;
  const index = panel.ids.indexOf(id);
  const column = index % panel.columns;
  const row = Math.floor(index / panel.columns);
  const rows = Math.ceil(panel.ids.length / panel.columns);
  const space = (panel.rect.w - panel.columns * RESOURCE_CELL.width) / (panel.columns + 1);
  const content = RESOURCE_CELL.icon + RESOURCE_CELL.gap + RESOURCE_CELL.digit;
  const cellLeft = panel.rect.x + space * (column + 1) + RESOURCE_CELL.width * column;
  const gridHeight = rows * RESOURCE_CELL.height + (rows - 1) * RESOURCE_CELL.rowGap;
  const rowTop = panel.rect.y + (panel.rect.h - gridHeight) / 2 + row * (RESOURCE_CELL.height + RESOURCE_CELL.rowGap);
  return {
    x: cellLeft + (RESOURCE_CELL.width - content) / 2 + RESOURCE_CELL.icon / 2,
    y: rowTop + RESOURCE_CELL.height / 2,
    anchor: panel.rect.anchor,
  };
};

// Where particles land on the HUD, in units of the design area: the icons of the resources and the flask tube.
const useHudPoints = () => {
  const { extra } = useStageFrame();
  const at = (point: TPoint, anchor?: TAnchor): TPoint => ({ x: anchorX(point.x, anchor, extra), y: point.y });
  const resources = Object.fromEntries(
    Object.keys(RESOURCES).map((id) => {
      const point = resourceIconPoint(id as TResourceId);
      return [id, at(point, point.anchor)];
    }),
  ) as Record<TResourceId, TPoint>;
  const flask = at({ x: HUD.flask.x + 62, y: 300 }, HUD.flask.anchor);
  return { resources, flask };
};

const ResourceCell = ({ id, value, badge, hint }: {
  id: TResourceId;
  value: number;
  badge?: TResourceBadge;
  hint?: string;
}) => {
  const [hover, setHover] = useState(false);
  const resource = RESOURCES[id];
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: RESOURCE_CELL.gap,
        height: RESOURCE_CELL.height,
        cursor: "default",
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      data-resource={id}
    >
      <Glyph name={resource.glyph} size={RESOURCE_CELL.icon} />
      <span className="bold num" style={{ fontSize: 16 }}>
        {value}
      </span>
      {badge ? (
        <span
          className="num pulse"
          data-guide={`badge-${id}`}
          style={{
            position: "absolute",
            left: 0,
            top: -18,
            padding: "0 5px",
            fontSize: 11,
            fontWeight: 800,
            border: `1.5px solid ${badge.bad ? "var(--danger)" : "var(--ink)"}`,
            color: badge.bad ? "var(--danger)" : "var(--ink)",
            background: "var(--paper)",
            borderRadius: 8,
          }}
        >
          {badge.text}
        </span>
      ) : null}
      {hover ? (
        <div className="tooltip" style={{ left: 0, bottom: 40, width: 220 }}>
          <div className="bold">{resource.label}</div>
          <div className="small muted">{hint ?? resource.hint}</div>
        </div>
      ) : null}
    </div>
  );
};

const ResourceGrid = ({ rect, ids, pool, columns, badges, hints, guide }: {
  rect: TRect;
  ids: TResourceId[];
  pool: TPool;
  columns: number;
  badges?: Partial<Record<TResourceId, TResourceBadge>>;
  hints?: Partial<Record<TResourceId, string>>;
  guide: string;
}) => (
  <Box
    rect={rect}
    className="panel"
    guide={guide}
    style={{
      display: "grid",
      gridTemplateColumns: `repeat(${columns}, ${RESOURCE_CELL.width}px)`,
      justifyContent: "space-evenly",
      justifyItems: "center",
      alignContent: "center",
      rowGap: RESOURCE_CELL.rowGap,
    }}
  >
    {ids.map((id) => (
      <ResourceCell key={id} id={id} value={pool[id]} badge={badges?.[id]} hint={hints?.[id]} />
    ))}
  </Box>
);

const ResourcePanels = ({ pool, badges, hints }: {
  pool: TPool;
  badges?: Partial<Record<TResourceId, TResourceBadge>>;
  hints?: Partial<Record<TResourceId, string>>;
}) => (
  <>
    {RESOURCE_PANELS.map((panel) => (
      <ResourceGrid key={panel.guide} {...panel} pool={pool} badges={badges} hints={hints} />
    ))}
  </>
);

// ---------- Mini globe ----------

const MiniMapButton = ({ onClick, disabled, title, guide = "mini-map", children }: {
  onClick?: () => void;
  disabled?: boolean;
  title: string;
  guide?: string;
  children?: ReactNode;
}) => {
  const [hover, setHover] = useState(false);
  return (
    <Box
      rect={HUD.miniMap}
      className="panel"
      guide={guide}
      style={{
        display: "grid",
        placeItems: "center",
        cursor: disabled ? "not-allowed" : "pointer",
        borderStyle: disabled ? "dashed" : "solid",
        opacity: disabled ? 0.55 : 1,
      }}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {children ?? <Glyph name="globe" size={78} strokeWidth={1.2} />}
      {hover ? (
        <div className="tooltip" style={{ right: 0, bottom: 118, width: 220 }}>
          {title}
        </div>
      ) : null}
    </Box>
  );
};

// ---------- Phase wheel ----------

const PHASE_SHORT = ["Стройка", "Ресурсы", "Разведка", "Бой"];

// Four phases on a circle; the current one is always the top quarter.
const PhaseWheel = ({ phase, button, onButton, disabled, tooltip }: {
  phase: number;
  button: string;
  onButton?: () => void;
  disabled?: boolean;
  tooltip?: string;
}) => {
  const [hover, setHover] = useState(false);
  const { radius } = WHEEL;
  const labelAt = [
    { x: 0, y: -radius * 0.55 },
    { x: radius * 0.52, y: 4 },
    { x: 0, y: radius * 0.62 },
    { x: -radius * 0.52, y: 4 },
  ];
  const reach = radius * Math.SQRT1_2;
  return (
    <Box
      rect={HUD.wheel}
      className="panel"
      guide="wheel"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: WHEEL.padding,
        padding: WHEEL.padding,
        borderStyle: disabled ? "dashed" : "solid",
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div style={{ display: "flex", justifyContent: "center", flex: "none" }}>
        <button
          type="button"
          className="btn btn-primary"
          style={{ width: 130, height: WHEEL.button }}
          onClick={onButton}
          disabled={disabled}
          data-guide="wheel-button"
        >
          {button}
        </button>
      </div>
      <svg
        width={WHEEL_SVG}
        height={WHEEL_SVG}
        viewBox={`${-WHEEL_SVG / 2} ${-WHEEL_SVG / 2} ${WHEEL_SVG} ${WHEEL_SVG}`}
        style={{ display: "block", flex: "none" }}
      >
        <circle r={radius} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.8} strokeDasharray={disabled ? "5 4" : undefined} />
        <path
          d={`M0 0 L${-reach} ${-reach} A${radius} ${radius} 0 0 1 ${reach} ${-reach} Z`}
          fill="var(--soft-2)"
          stroke="var(--ink)"
          strokeWidth={1.5}
        />
        <path d={`M${-reach} ${-reach} L${reach} ${reach} M${reach} ${-reach} L${-reach} ${reach}`} stroke="var(--ink)" strokeWidth={1.2} />
        {labelAt.map((point, slot) => (
          <text
            key={slot}
            x={point.x}
            y={point.y}
            textAnchor="middle"
            fontSize={slot === 0 ? 14 : 11.5}
            fontWeight={slot === 0 ? 800 : 500}
            fill={slot === 0 ? "var(--ink)" : "var(--muted)"}
          >
            {PHASE_SHORT[(phase + slot) % 4]}
          </text>
        ))}
      </svg>
      {hover && tooltip ? (
        <div className="tooltip" style={{ right: 0, bottom: HUD.wheel.h + 8, width: 240 }}>
          {tooltip}
        </div>
      ) : null}
    </Box>
  );
};

export { BOTTOM_TOP, Flask, HUD, MiniMapButton, PhaseWheel, PlayersPanel, ResourcePanels, TurnBox, bottomPanel, useHudPoints };
export type { TResourceBadge };
