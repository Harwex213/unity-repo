import type { CSSProperties, ReactNode } from "react";

// Outline glyphs in a 24 × 24 box: buildings, resources and tools. No game sprites.
// The stroke is the ink color, closed shapes are filled with paper.

type TGlyphName =
  | "stronghold"
  | "village"
  | "farm"
  | "mine"
  | "sawmill"
  | "masons_guild"
  | "observatory"
  | "university"
  | "converter"
  | "food"
  | "wood"
  | "stone"
  | "population"
  | "mad"
  | "hammers"
  | "power"
  | "scouting"
  | "science"
  | "mana"
  | "demolish"
  | "tech"
  | "globe"
  | "lock"
  | "soldier"
  | "sword"
  | "flag"
  | "module"
  | "mine-trap";

const PAPER = "var(--paper)";

const house = "M4 21 V11 L12 4 L20 11 V21 Z";
const hammer = (
  <>
    <path d="M3.5 8.5 L9 3.5 L13.5 8 L8 13 Z" fill={PAPER} />
    <path d="M11 10.5 L20.5 20" strokeWidth={3} />
  </>
);
const person = (
  <>
    <circle cx={12} cy={7} r={3.4} fill={PAPER} />
    <path d="M5 21 a7 7 0 0 1 14 0 Z" fill={PAPER} />
  </>
);

const GLYPHS: Record<TGlyphName, ReactNode> = {
  stronghold: (
    <>
      <path d="M3 21 V7 H6.5 V10 H9.5 V7 H14.5 V10 H17.5 V7 H21 V21 Z" fill={PAPER} />
      <path d="M10 21 v-5 a2 2 0 0 1 4 0 v5" />
    </>
  ),
  village: (
    <>
      <path d={house} fill={PAPER} />
      <path d="M10 21 v-6 h4 v6" />
    </>
  ),
  farm: (
    <>
      <path d="M2.5 21 V12 L8 6.5 L13.5 12 V21 Z" fill={PAPER} />
      <path d="M6.5 21 v-4 h3 v4" />
      <path d="M15.5 21 H22 M15.5 17.5 H22 M15.5 14 H22" />
    </>
  ),
  mine: (
    <>
      <path d="M2 21 L9 7.5 L13 14 L16 9.5 L22 21 Z" fill={PAPER} />
      <path d="M8 21 v-3 a2 2 0 0 1 4 0 v3" />
    </>
  ),
  sawmill: (
    <>
      <rect x={2.5} y={16} width={19} height={5} rx={2.5} fill={PAPER} />
      <circle cx={12} cy={9} r={5.5} fill={PAPER} strokeDasharray="2 1.4" />
      <circle cx={12} cy={9} r={1.2} />
    </>
  ),
  masons_guild: hammer,
  observatory: (
    <>
      <path d="M5 14 A7 7 0 0 1 19 14 Z" fill={PAPER} />
      <path d="M4 21 V14 H20 V21 Z" fill={PAPER} />
      <path d="M13 9 L19.5 3.5" strokeWidth={2.4} />
    </>
  ),
  university: (
    <>
      <path d="M3 9 L12 4 L21 9 Z" fill={PAPER} />
      <path d="M6 10.5 V19 M10 10.5 V19 M14 10.5 V19 M18 10.5 V19 M3 20.5 H21" />
    </>
  ),
  converter: (
    <>
      <circle cx={12} cy={12} r={8.5} fill={PAPER} />
      <path d="M12 6.5 L17.5 12 L12 17.5 L6.5 12 Z" />
      <circle cx={12} cy={12} r={1.5} />
    </>
  ),
  food: (
    <>
      <circle cx={12} cy={14} r={6.5} fill={PAPER} />
      <path d="M12 7.5 q1.5 -4 5.5 -4.5" />
    </>
  ),
  wood: (
    <>
      <rect x={2.5} y={8} width={19} height={9} rx={4.5} fill={PAPER} />
      <circle cx={17} cy={12.5} r={2.6} />
    </>
  ),
  stone: <path d="M3.5 19 L6.5 9.5 L12.5 5.5 L19 9.5 L21 19 Z" fill={PAPER} />,
  population: person,
  mad: (
    <>
      {person}
      <path d="M7 2.2 l2.5 1.4 l2.5 -1.4 l2.5 1.4 l2.5 -1.4" />
    </>
  ),
  hammers: hammer,
  power: <path d="M3 18.5 L4.5 7.5 L9.5 12 L12 5 L14.5 12 L19.5 7.5 L21 18.5 Z" fill={PAPER} />,
  scouting: (
    <>
      <path d="M1.5 12 Q12 3.5 22.5 12 Q12 20.5 1.5 12 Z" fill={PAPER} />
      <circle cx={12} cy={12} r={3.2} />
    </>
  ),
  science: (
    <path
      d="M9 3 H15 M10 3 V9.5 L4.8 19 A1.5 1.5 0 0 0 6.1 21 H17.9 A1.5 1.5 0 0 0 19.2 19 L14 9.5 V3"
      fill={PAPER}
    />
  ),
  mana: <path d="M12 2.5 C16 8.5 18.5 12 18.5 15 A6.5 6.5 0 0 1 5.5 15 C5.5 12 8 8.5 12 2.5 Z" fill={PAPER} />,
  demolish: (
    <>
      <path d={house} fill={PAPER} />
      <path d="M8.5 12 L15.5 19 M15.5 12 L8.5 19" />
    </>
  ),
  tech: (
    <>
      <path d="M12 7 V12 M12 12 L6 16.5 M12 12 L18 16.5" />
      <circle cx={12} cy={5} r={2.6} fill={PAPER} />
      <circle cx={5.5} cy={18} r={2.6} fill={PAPER} />
      <circle cx={18.5} cy={18} r={2.6} fill={PAPER} />
    </>
  ),
  globe: (
    <>
      <circle cx={12} cy={12} r={9.5} fill={PAPER} />
      <ellipse cx={12} cy={12} rx={4} ry={9.5} />
      <path d="M2.5 12 H21.5" />
    </>
  ),
  lock: (
    <>
      <rect x={5} y={10.5} width={14} height={10.5} rx={2} fill={PAPER} />
      <path d="M8 10.5 V7.5 a4 4 0 0 1 8 0 V10.5" />
    </>
  ),
  soldier: <path d="M12 2.8 L20 5.8 V12 C20 16.8 16.5 19.8 12 21.2 C7.5 19.8 4 16.8 4 12 V5.8 Z" fill={PAPER} />,
  sword: (
    <>
      <path d="M17.5 3 H21 V6.5 L10.5 17 L7 13.5 Z" fill={PAPER} />
      <path d="M5 11.5 L12.5 19 M8.5 15.5 L4 20" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21 V3" />
      <path d="M5 4 H19 L16 8.5 L19 13 H5" fill={PAPER} />
    </>
  ),
  module: (
    <>
      <path d="M4 20 V11 L20 6 V20 Z" fill={PAPER} />
      <path d="M10.5 20 v-5 h3 v5" />
    </>
  ),
  "mine-trap": (
    <>
      <path d="M12 2.5 V21.5 M2.5 12 H21.5" />
      <circle cx={12} cy={12} r={5} fill="currentColor" />
    </>
  ),
};

const glyphGroup = (name: TGlyphName, strokeWidth: number) => (
  <g
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {GLYPHS[name]}
  </g>
);

// A glyph as an inline element.
const Glyph = ({ name, size = 20, style, className, strokeWidth = 1.7 }: {
  name: TGlyphName;
  size?: number;
  style?: CSSProperties;
  className?: string;
  strokeWidth?: number;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    aria-hidden
    className={className}
    style={{ flex: "none", verticalAlign: "middle", color: "var(--ink)", ...style }}
  >
    {glyphGroup(name, strokeWidth)}
  </svg>
);

// A glyph inside an SVG, centered at (x, y), `size` units wide.
const GlyphAt = ({ name, x, y, size, opacity, color = "var(--ink)", dashed }: {
  name: TGlyphName;
  x: number;
  y: number;
  size: number;
  opacity?: number;
  color?: string;
  dashed?: boolean;
}) => (
  <g
    transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}
    opacity={opacity}
    style={{ color }}
    strokeDasharray={dashed ? "2.5 2" : undefined}
  >
    {glyphGroup(name, 1.6)}
  </g>
);

export { Glyph, GlyphAt };
export type { TGlyphName };
