import { memo, useRef } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { GlyphAt } from "../common/glyphs";
import { FACTIONS } from "./data";
import { clampPitch, createProjector } from "./globe";
import type { TPoint } from "../common/geometry";
import type { TOrientation } from "./globe";
import type { TCell } from "./world";

// The world as a 3D globe: hex cells on a sphere, orthographic projection, the back side culled.
// Dragging turns the globe; a click on a front cell selects it.
// It is memoized: a page that re-renders on every hover of its island does not redraw a hidden globe.

// Cell content (glyphs, labels) is drawn for a flat hex of this corner radius.
const CONTENT_SIZE = 80;
// The darkest shade of a cell that faces away from the light.
const SHADE_MAX = 0.3;
const DRAG_THRESHOLD = 4;

const factionOf = (id?: string) => FACTIONS.find((faction) => faction.id === id);

const CellContent = ({ cell }: { cell: TCell }): ReactNode => {
  const faction = factionOf(cell.faction);
  if (cell.fog) {
    return (
      <text y={8} textAnchor="middle" fontSize={24} fontWeight={800} fill="var(--muted)">
        ?
      </text>
    );
  }
  return (
    <>
      {cell.kind === "clouds" ? (
        <path
          d="M-30 10 a12 12 0 0 1 8 -20 a16 16 0 0 1 30 -2 a12 12 0 0 1 22 12 a10 10 0 0 1 -2 10 Z"
          fill="var(--soft)"
          stroke="var(--muted)"
          strokeWidth={1.5}
        />
      ) : null}
      {cell.kind === "wild" ? (
        <g data-guide={cell.key === "0,1" ? "faction-badge" : undefined}>
          <circle r={15 + (cell.wildIslands ?? 1) * 4} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2} />
          <text y={7} textAnchor="middle" fontSize={20} fontWeight={800} fill="var(--ink)">
            {faction?.letter}
          </text>
          <text y={50} textAnchor="middle" fontSize={11} fill="var(--muted)">
            ×{cell.wildIslands}
          </text>
        </g>
      ) : null}
      {cell.kind === "settlement" ? (
        <>
          <GlyphAt name="village" x={0} y={-6} size={40} />
          <text y={30} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--ink)">
            {faction?.letter} · поселение
          </text>
        </>
      ) : null}
      {cell.kind === "rival" ? (
        <>
          <GlyphAt name="flag" x={0} y={-6} size={38} />
          <text y={30} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--ink)">
            {cell.label}
          </text>
        </>
      ) : null}
      {cell.kind === "lair" ? (
        <>
          <circle r={40} fill="none" stroke="var(--danger)" strokeWidth={5} />
          <text y={-2} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--danger)">
            Логово
          </text>
          <text y={13} textAnchor="middle" fontSize={10} fill="var(--danger)">
            босса
          </text>
        </>
      ) : null}
      {cell.trail > 0 && cell.kind !== "own" ? (
        <text y={-32} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--danger)">
          шлейф ☣ {cell.trail}
        </text>
      ) : null}
    </>
  );
};

const GlobeView = memo(({ world, center, radius, orientation, ownKey, selectedKey, flightKeys, onOrientation, onSelect, onHover }: {
  world: TCell[];
  center: TPoint;
  radius: number;
  orientation: TOrientation;
  ownKey: string;
  selectedKey: string | null;
  flightKeys: string[];
  onOrientation: (orientation: TOrientation) => void;
  onSelect: (key: string) => void;
  onHover?: (inside: boolean) => void;
}) => {
  const drag = useRef<{ start: TPoint; from: TOrientation; scale: number; moved: boolean } | null>(null);
  const projector = createProjector(center, radius, orientation);

  // Front cells only, far ones first. A cell with a corner behind the rim is culled whole.
  const shown = world
    .map((cell) => ({ cell, outline: projector.cellOutline(cell), frame: projector.cellFrame(cell, CONTENT_SIZE) }))
    .filter((item) => item.outline.minZ > 0)
    .sort((a, b) => a.frame.z - b.frame.z);
  const shownByKey = new Map(shown.map((item) => [item.cell.key, item]));
  const own = shownByKey.get(ownKey);
  const selected = selectedKey ? shownByKey.get(selectedKey) : undefined;
  // Content fades near the rim, where it is squeezed.
  const rimOpacity = (z: number) => 0.35 + 0.65 * Math.min(1, z / 0.35);

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    drag.current = { start: { x: event.clientX, y: event.clientY }, from: orientation, scale: box.width / 1600, moved: false };
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    const state = drag.current;
    if (!state) return;
    const dx = (event.clientX - state.start.x) / state.scale;
    const dy = (event.clientY - state.start.y) / state.scale;
    if (Math.hypot(dx, dy) > DRAG_THRESHOLD) state.moved = true;
    if (!state.moved) return;
    // The surface under the cursor follows it near the center of the globe.
    onOrientation({ yaw: state.from.yaw + dx / radius, pitch: clampPitch(state.from.pitch - dy / radius) });
  };
  const onPointerUp = () => {
    window.setTimeout(() => {
      drag.current = null;
    }, 0);
  };
  const clickCell = (key: string) => {
    if (drag.current?.moved) return;
    onSelect(key);
  };

  return (
    <svg
      className="box"
      style={{ left: 0, top: 0, width: 1600, height: 900, cursor: drag.current?.moved ? "grabbing" : "grab", touchAction: "none" }}
      viewBox="0 0 1600 900"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerEnter={() => onHover?.(true)}
      onPointerLeave={() => {
        onPointerUp();
        onHover?.(false);
      }}
    >
      <defs>
        <pattern id="fog-hatch" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={10} height={10} fill="var(--soft)" />
          <path d="M0 0 V10" stroke="var(--pattern)" strokeWidth={1.4} />
        </pattern>
        {/* The sphere is lit from the upper left: the rim on the lower right is darker. */}
        <radialGradient
          id="globe-shade"
          gradientUnits="userSpaceOnUse"
          cx={center.x - radius * 0.35}
          cy={center.y - radius * 0.4}
          r={radius * 1.45}
        >
          <stop offset="0" stopColor="#000" stopOpacity={0} />
          <stop offset="0.55" stopColor="#000" stopOpacity={0.06} />
          <stop offset="1" stopColor="#000" stopOpacity={0.32} />
        </radialGradient>
      </defs>
      <circle cx={center.x} cy={center.y} r={radius} fill="var(--soft)" />
      <path d={projector.graticule()} fill="none" stroke="var(--line)" strokeWidth={1.2} style={{ pointerEvents: "none" }} />
      {shown.map(({ cell, outline, frame }) => (
        <g
          key={cell.key}
          onClick={() => clickCell(cell.key)}
          style={{ cursor: "pointer" }}
          data-guide={cell.key === "-1,-1" && cell.fog ? "fog-cell" : undefined}
        >
          <polygon
            points={outline.points}
            fill={cell.fog ? "url(#fog-hatch)" : "var(--paper)"}
            stroke="var(--ink)"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <polygon points={outline.points} fill="#000" fillOpacity={SHADE_MAX * (1 - frame.light)} style={{ pointerEvents: "none" }} />
          {cell.key === ownKey ? null : (
            <g transform={frame.transform} opacity={rimOpacity(frame.z)}>
              <CellContent cell={cell} />
            </g>
          )}
        </g>
      ))}
      <circle cx={center.x} cy={center.y} r={radius} fill="url(#globe-shade)" style={{ pointerEvents: "none" }} />
      <g data-guide="flight-cells" style={{ pointerEvents: "none" }}>
        {flightKeys.map((key) => {
          const item = shownByKey.get(key);
          return item ? (
            <polygon
              key={key}
              points={projector.cellOutline(item.cell, 0.92).points}
              fill="none"
              stroke="var(--ink)"
              strokeWidth={2.5}
              strokeDasharray="8 6"
            />
          ) : null;
        })}
      </g>
      {own ? (
        <g data-guide="own-cell" style={{ pointerEvents: "none" }}>
          <polygon points={own.outline.points} fill="var(--soft-2)" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          <g transform={own.frame.transform} opacity={rimOpacity(own.frame.z)}>
            <GlyphAt name="stronghold" x={0} y={-8} size={46} />
            <text y={34} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--ink)">
              Ваш остров
            </text>
          </g>
        </g>
      ) : null}
      {selected ? (
        <polygon
          points={selected.outline.points}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={6}
          strokeLinejoin="round"
          style={{ pointerEvents: "none" }}
        />
      ) : null}
      <circle cx={center.x} cy={center.y} r={radius} fill="none" stroke="var(--ink)" strokeWidth={2.5} style={{ pointerEvents: "none" }} />
    </svg>
  );
});

export { GlobeView };
