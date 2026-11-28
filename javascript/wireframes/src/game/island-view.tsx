import { useId } from "react";
import type { ReactNode } from "react";
import { GlyphAt } from "../common/glyphs";
import { BUILDINGS, CONTAMINATION_MAX } from "./data";
import { axialToPoint, hexPoints } from "./hex";
import { VILLAGE_CAPACITY } from "./island";
import type { TPoint } from "../common/geometry";
import type { TBiomeId, TBuildingId } from "./data";
import type { TIslandHex } from "./island";

// The island field: a correct pointy-top hex grid in stage units.
// Biomes are light fills with an outline pattern; a building is a glyph with a plaque under it:
// workers (or residents, or soldiers) and the contamination of the hex «☣ X/20».

const PATTERN_TILE = 24;

// The outline marks of a biome inside one pattern tile.
const BIOME_MARKS: Record<TBiomeId, ReactNode> = {
  grassland: <path d="M3 9 l1.5 -3.5 l1.5 3.5 M14 20 l1.5 -3.5 l1.5 3.5" />,
  plains: (
    <>
      <circle cx={6} cy={6} r={0.9} />
      <circle cx={18} cy={17} r={0.9} />
    </>
  ),
  forrest: (
    <>
      <circle cx={6} cy={6} r={2.6} />
      <path d="M6 8.6 V11" />
      <circle cx={17} cy={16} r={2.6} />
      <path d="M17 18.6 V21" />
    </>
  ),
  taiga: <path d="M6 3 L8.5 10 H3.5 Z M17 13 L19.5 20 H14.5 Z" />,
  tundra: <path d="M3 6 H9 M14 17 H20" />,
  swamp: <path d="M2 8 q2 -2.4 4 0 t4 0 M13 19 q2 -2.4 4 0 t4 0" />,
  hills: <path d="M2.5 10 a3.5 3.5 0 0 1 7 0 M13.5 21 a3.5 3.5 0 0 1 7 0" />,
  mountains: <path d="M2.5 10 L6 4.5 L9.5 10 M13.5 21 L17 15.5 L20.5 21" />,
  cliffs: <path d="M0 12 L12 0 M12 24 L24 12" />,
};

const BIOME_FILL: Record<TBiomeId, string> = {
  grassland: "var(--paper)",
  plains: "var(--paper)",
  forrest: "var(--soft)",
  taiga: "var(--soft)",
  tundra: "var(--paper)",
  swamp: "var(--soft)",
  hills: "var(--paper)",
  mountains: "var(--soft-2)",
  cliffs: "var(--soft-2)",
};

const BiomePatterns = ({ prefix, scale }: { prefix: string; scale: number }) => (
  <defs>
    {(Object.keys(BIOME_MARKS) as TBiomeId[]).map((biome) => (
      <pattern
        key={biome}
        id={`${prefix}-${biome}`}
        width={PATTERN_TILE * scale}
        height={PATTERN_TILE * scale}
        patternUnits="userSpaceOnUse"
      >
        <rect width={PATTERN_TILE * scale} height={PATTERN_TILE * scale} fill={BIOME_FILL[biome]} />
        <g
          transform={`scale(${scale})`}
          fill="none"
          stroke="var(--pattern)"
          strokeWidth={1.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {BIOME_MARKS[biome]}
        </g>
      </pattern>
    ))}
  </defs>
);

// A biome hex alone, as the emblem of a card. `size` is the corner radius in pixels.
const BiomeHex = ({ biome, size, building }: { biome: TBiomeId; size: number; building?: TBuildingId | null }) => {
  const prefix = useId().replace(/:/g, "");
  const width = size * Math.sqrt(3) + 4;
  const height = size * 2 + 4;
  return (
    <svg width={width} height={height} viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`} aria-hidden>
      <BiomePatterns prefix={prefix} scale={size / 40} />
      <polygon points={hexPoints(size)} fill={`url(#${prefix}-${biome})`} stroke="var(--ink)" strokeWidth={2} />
      {building ? <GlyphAt name={BUILDINGS[building].glyph} x={0} y={-1} size={size * 1.05} /> : null}
    </svg>
  );
};

type TGhost = { key: string; building: TBuildingId; allowed: boolean };

type TIslandViewProps = {
  hexes: TIslandHex[];
  center: TPoint;
  size: number;
  selectedKey?: string | null;
  hoverKey?: string | null;
  ghost?: TGhost | null;
  readOnly?: boolean;
  // The key of the hex whose plaque the guide points at.
  plaqueGuideKey?: string;
  // A forecast of contamination drawn on the plaque, e.g. +2.
  forecast?: (hex: TIslandHex) => number | null;
  // Extra marks over a hex (payout plates, launch buttons), drawn above all hexes.
  renderAbove?: (hex: TIslandHex, center: TPoint) => ReactNode;
  onHover?: (key: string | null) => void;
  onClick?: (key: string) => void;
  guide?: string;
};

const PLAQUE = { width: 92, height: 19, top: 9 };

const Plaque = ({ hex, at, forecast, guide }: { hex: TIslandHex; at: TPoint; forecast: number | null; guide?: string }) => {
  const building = hex.building ? BUILDINGS[hex.building] : null;
  if (!building) {
    return null;
  }
  const width = PLAQUE.width;
  const left = at.x - width / 2;
  const top = at.y + PLAQUE.top;
  const middle = top + PLAQUE.height / 2;
  let people: { glyph: "population" | "soldier"; text: string; bad: boolean } | null = null;
  if (building.id === "stronghold") {
    people = { glyph: "soldier", text: String(hex.soldiers), bad: false };
  } else if (building.id === "village") {
    people = { glyph: "population", text: `${hex.residents}/${VILLAGE_CAPACITY}`, bad: false };
  } else if (building.sections.includes("workers")) {
    people = { glyph: "population", text: `${hex.workers}/1`, bad: hex.workers === 0 };
  }
  const contaminationRight = left + width - 6;
  return (
    <g data-guide={guide} style={{ pointerEvents: "none" }}>
      <rect x={left} y={top} width={width} height={PLAQUE.height} rx={4} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.2} />
      {people ? (
        <>
          <GlyphAt name={people.glyph} x={left + 10} y={middle} size={11} color={people.bad ? "var(--danger)" : "var(--ink)"} />
          <text
            x={left + 17}
            y={middle + 4}
            fontSize={11}
            fontWeight={700}
            fill={people.bad ? "var(--danger)" : "var(--ink)"}
          >
            {people.text}
          </text>
        </>
      ) : null}
      <text x={contaminationRight} y={middle + 4} fontSize={11} fontWeight={700} textAnchor="end" fill="var(--danger)">
        <tspan className="biohazard">☣</tspan> {hex.contamination}/{CONTAMINATION_MAX}
      </text>
      {forecast ? (
        // The forecast hangs under the plaque, inside the narrow bottom of the hex.
        <g className="pulse">
          <rect x={at.x - 20} y={top + PLAQUE.height + 2} width={40} height={15} rx={7} fill="var(--danger-soft)" stroke="var(--danger)" strokeWidth={1.2} />
          <text x={at.x} y={top + PLAQUE.height + 13} fontSize={10.5} fontWeight={800} textAnchor="middle" fill="var(--danger)">
            +{forecast} <tspan className="biohazard">☣</tspan>
          </text>
        </g>
      ) : null}
    </g>
  );
};

const IslandView = ({
  hexes,
  center,
  size,
  selectedKey,
  hoverKey,
  ghost,
  readOnly,
  plaqueGuideKey,
  forecast,
  renderAbove,
  onHover,
  onClick,
  guide,
}: TIslandViewProps) => {
  const prefix = useId().replace(/:/g, "");
  const pointOf = (hex: TIslandHex): TPoint => {
    const offset = axialToPoint(hex, size);
    return { x: center.x + offset.x, y: center.y + offset.y };
  };
  const points = hexPoints(size);
  const ghostHex = ghost ? hexes.find((hex) => hex.key === ghost.key) : undefined;

  // The guide frames the island by the box of its hexes.
  const xs = hexes.map((hex) => pointOf(hex).x);
  const ys = hexes.map((hex) => pointOf(hex).y);
  const halfWidth = (size * Math.sqrt(3)) / 2;
  const bounds = {
    x: Math.min(...xs) - halfWidth,
    y: Math.min(...ys) - size,
    w: Math.max(...xs) - Math.min(...xs) + halfWidth * 2,
    h: Math.max(...ys) - Math.min(...ys) + size * 2,
  };

  return (
    <svg
      className="box"
      style={{ left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" }}
      viewBox={`0 0 1600 900`}
      onMouseLeave={() => onHover?.(null)}
    >
      <BiomePatterns prefix={prefix} scale={size / 40} />
      <rect data-guide={guide} x={bounds.x} y={bounds.y} width={bounds.w} height={bounds.h} fill="none" />
      {hexes.map((hex) => {
        const at = pointOf(hex);
        const selected = hex.key === selectedKey;
        const hovered = hex.key === hoverKey;
        return (
          <g key={hex.key} transform={`translate(${at.x} ${at.y})`}>
            <polygon
              points={points}
              fill={`url(#${prefix}-${hex.biome})`}
              stroke="var(--ink)"
              strokeWidth={1.6}
              style={{ pointerEvents: readOnly ? "none" : "all", cursor: readOnly ? "default" : "pointer" }}
              onMouseEnter={() => onHover?.(hex.key)}
              onClick={() => onClick?.(hex.key)}
            />
            {hovered && !selected ? (
              <polygon points={hexPoints(size - 3)} fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" style={{ pointerEvents: "none" }} />
            ) : null}
            {hex.contamination >= CONTAMINATION_MAX ? (
              <path d={`M${-size * 0.5} ${-size * 0.5} L${size * 0.5} ${size * 0.5} M${size * 0.5} ${-size * 0.5} L${-size * 0.5} ${size * 0.5}`} stroke="var(--danger)" strokeWidth={2} style={{ pointerEvents: "none" }} />
            ) : null}
          </g>
        );
      })}
      {hexes.map((hex) => {
        if (!hex.building) {
          return null;
        }
        const at = pointOf(hex);
        return (
          <g key={`b-${hex.key}`} style={{ pointerEvents: "none" }}>
            <GlyphAt name={BUILDINGS[hex.building].glyph} x={at.x} y={at.y - 15} size={36} />
            <Plaque hex={hex} at={at} forecast={forecast?.(hex) ?? null} guide={hex.key === plaqueGuideKey ? "plaque" : undefined} />
          </g>
        );
      })}
      {selectedKey
        ? hexes
            .filter((hex) => hex.key === selectedKey)
            .map((hex) => {
              const at = pointOf(hex);
              return (
                <polygon
                  key="selected"
                  points={hexPoints(size, at)}
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth={4.5}
                  style={{ pointerEvents: "none" }}
                />
              );
            })
        : null}
      {ghost && ghostHex ? (
        <g data-guide="ghost" style={{ pointerEvents: "none" }}>
          <polygon
            points={hexPoints(size - 2, pointOf(ghostHex))}
            fill="var(--paper)"
            fillOpacity={0.55}
            stroke={ghost.allowed ? "var(--ink)" : "var(--danger)"}
            strokeWidth={2.5}
            strokeDasharray="7 5"
          />
          <GlyphAt
            name={BUILDINGS[ghost.building].glyph}
            x={pointOf(ghostHex).x}
            y={pointOf(ghostHex).y - 6}
            size={40}
            opacity={0.6}
            dashed
            color={ghost.allowed ? "var(--ink)" : "var(--danger)"}
          />
          {ghost.allowed ? null : (
            <g transform={`translate(${pointOf(ghostHex).x + size * 0.42} ${pointOf(ghostHex).y - size * 0.5})`}>
              <circle r={11} fill="var(--paper)" stroke="var(--danger)" strokeWidth={2.5} />
              <path d="M-6 6 L6 -6" stroke="var(--danger)" strokeWidth={2.5} />
            </g>
          )}
        </g>
      ) : null}
      {renderAbove ? hexes.map((hex) => <g key={`a-${hex.key}`}>{renderAbove(hex, pointOf(hex))}</g>) : null}
    </svg>
  );
};

const hexCenter = (hex: { q: number; r: number }, center: TPoint, size: number): TPoint => {
  const offset = axialToPoint(hex, size);
  return { x: center.x + offset.x, y: center.y + offset.y };
};

export { BiomeHex, BiomePatterns, IslandView, hexCenter };
export type { TGhost };
