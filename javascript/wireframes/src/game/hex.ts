import type { TPoint } from "../common/geometry";

// Pointy-top hexes in axial coordinates (q, r). Neighbors share an edge exactly,
// so the rows interlock: every second row is shifted by half a hex.
// `size` is the distance from the center to a corner.

type TAxial = { q: number; r: number };

const SQRT3 = Math.sqrt(3);

const axialToPoint = ({ q, r }: TAxial, size: number): TPoint => ({
  x: size * SQRT3 * (q + r / 2),
  y: size * 1.5 * r,
});

// The corners of a hex around (0, 0), as the `points` of an SVG polygon.
const hexPoints = (size: number, center: TPoint = { x: 0, y: 0 }) =>
  Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 180) * (60 * index - 90);
    return `${(center.x + size * Math.cos(angle)).toFixed(2)},${(center.y + size * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");

const hexDistance = (a: TAxial, b: TAxial = { q: 0, r: 0 }) =>
  Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.q + a.r - b.q - b.r));

const NEIGHBOR_STEPS: TAxial[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

const neighbors = ({ q, r }: TAxial): TAxial[] => NEIGHBOR_STEPS.map((step) => ({ q: q + step.q, r: r + step.r }));

const hexArea = (radius: number): TAxial[] => {
  const cells: TAxial[] = [];
  for (let r = -radius; r <= radius; r++) {
    for (let q = Math.max(-radius, -radius - r); q <= Math.min(radius, radius - r); q++) {
      cells.push({ q, r });
    }
  }
  return cells;
};

const keyOf = ({ q, r }: TAxial) => `${q},${r}`;

export { SQRT3, axialToPoint, hexArea, hexDistance, hexPoints, keyOf, neighbors };
export type { TAxial };
