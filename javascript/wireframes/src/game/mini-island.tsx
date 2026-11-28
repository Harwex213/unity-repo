import { GlyphAt } from "../common/glyphs";
import { BUILDINGS } from "./data";
import { axialToPoint, hexPoints } from "./hex";
import type { TIslandHex } from "./island";

// A small island without plaques: a preview of a save, the mini island of the world map.
const MiniIsland = ({ hexes, size, glyphs = true }: { hexes: TIslandHex[]; size: number; glyphs?: boolean }) => {
  const points = hexes.map((hex) => ({ hex, at: axialToPoint(hex, size) }));
  const halfWidth = (size * Math.sqrt(3)) / 2;
  const minX = Math.min(...points.map((item) => item.at.x)) - halfWidth - 2;
  const maxX = Math.max(...points.map((item) => item.at.x)) + halfWidth + 2;
  const minY = Math.min(...points.map((item) => item.at.y)) - size - 2;
  const maxY = Math.max(...points.map((item) => item.at.y)) + size + 2;
  const corner = hexPoints(size);
  return (
    <svg width={maxX - minX} height={maxY - minY} viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} aria-hidden>
      {points.map(({ hex, at }) => (
        <g key={hex.key} transform={`translate(${at.x} ${at.y})`}>
          <polygon
            points={corner}
            fill={hex.building ? "var(--soft-2)" : "var(--paper)"}
            stroke="var(--ink)"
            strokeWidth={Math.max(0.8, size / 18)}
          />
          {glyphs && hex.building ? <GlyphAt name={BUILDINGS[hex.building].glyph} x={0} y={0} size={size * 1.1} /> : null}
        </g>
      ))}
    </svg>
  );
};

export { MiniIsland };
