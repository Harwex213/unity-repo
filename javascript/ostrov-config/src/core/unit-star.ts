import { ENEMIES } from "./enemies";
import { UNITS } from "./units";
import type { TPoint, TRect, TSize } from "./board";
import type { TEnemyId, TUnitId } from "./types";

/**
 * The star of units and the star of enemies. Two triangles drawn by the designer: five corners carry a
 * stat, the sixth corner has no name. The designer places a unit near the stats
 * the unit is good at. The star only draws the picture: the place of a unit does
 * not change its numbers.
 */

type TStarStat = "attackSpeed" | "hp" | "range" | "damage" | "speed";

type TStarCorner = {
  readonly point: TPoint;
  /** Null for the corner without a name. */
  readonly stat: TStarStat | null;
  readonly label: readonly string[];
  /** Where the label sits around the corner. */
  readonly side: "top" | "bottom" | "left" | "right";
};

/** The corners in board units. The center of the star is near (0, 0). */
const STAR_CORNERS = {
  top: { point: { x: 0, y: -750 }, stat: "attackSpeed", label: ["Скорость", "атаки"], side: "top" },
  upperLeft: { point: { x: -780, y: -270 }, stat: "speed", label: ["Скорость", "передвижения"], side: "left" },
  upperRight: { point: { x: 780, y: -270 }, stat: "hp", label: ["ХП"], side: "right" },
  bottomLeft: { point: { x: -750, y: 600 }, stat: "damage", label: ["Урон"], side: "bottom" },
  bottomRight: { point: { x: 750, y: 600 }, stat: "range", label: ["Дальность", "атаки"], side: "bottom" },
  bottomMiddle: { point: { x: 0, y: 600 }, stat: null, label: [], side: "bottom" },
} as const satisfies Record<string, TStarCorner>;

/** The two triangles: one points up, one points down. */
const STAR_TRIANGLES: readonly (readonly TPoint[])[] = [
  [STAR_CORNERS.top.point, STAR_CORNERS.bottomRight.point, STAR_CORNERS.bottomLeft.point],
  [STAR_CORNERS.upperLeft.point, STAR_CORNERS.upperRight.point, STAR_CORNERS.bottomMiddle.point],
];

/** The star with room for its labels. The board fits this rect together with the units. */
const STAR_BOUNDS: TRect = { x: -1080, y: -890, width: 2160, height: 1630 };

/** The box of a unit: the circle and the name under it. */
const UNIT_NODE_SIZE: TSize = { width: 140, height: 126 };
/** The diameter of the circle at the top of the box. */
const UNIT_CIRCLE_SIZE = 80;
/** The gap between the top of the box and the circle. */
const UNIT_CIRCLE_TOP = 4;

/** The middle of the circle of a node box at `position`. The star holds this point. */
const circleCenterOf = (position: TPoint): TPoint => ({
  x: position.x + UNIT_NODE_SIZE.width / 2,
  y: position.y + UNIT_CIRCLE_TOP + UNIT_CIRCLE_SIZE / 2,
});

const cross = (a: TPoint, b: TPoint, p: TPoint) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);

const isInTriangle = (triangle: readonly TPoint[], p: TPoint) => {
  const [a, b, c] = triangle as [TPoint, TPoint, TPoint];
  const d1 = cross(a, b, p);
  const d2 = cross(b, c, p);
  const d3 = cross(c, a, p);

  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

/** The point of the segment from `a` to `b` closest to `p`. */
const closestOnSegment = (a: TPoint, b: TPoint, p: TPoint): TPoint => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));

  return { x: a.x + t * dx, y: a.y + t * dy };
};

/** A point inside the star stays. A point outside moves to the closest point of the star outline. */
const clampToStar = (p: TPoint): TPoint => {
  if (STAR_TRIANGLES.some((triangle) => isInTriangle(triangle, p))) {
    return p;
  }

  let best = p;
  let bestDistance = Infinity;
  for (const triangle of STAR_TRIANGLES) {
    triangle.forEach((a, index) => {
      const b = triangle[(index + 1) % triangle.length] as TPoint;
      const q = closestOnSegment(a, b, p);
      const distance = Math.hypot(q.x - p.x, q.y - p.y);
      if (distance < bestDistance) {
        best = q;
        bestDistance = distance;
      }
    });
  }

  return best;
};

/** Keeps the circle of a node inside the star: a drag cannot take a fighter out of it. */
const constrainToStar = (position: TPoint): TPoint => {
  const center = circleCenterOf(position);
  const inside = clampToStar(center);

  return { x: position.x + inside.x - center.x, y: position.y + inside.y - center.y };
};

const unitNodeId = (id: TUnitId) => `unit:${id}`;

const unitIdOf = (nodeId: string) => nodeId.slice("unit:".length) as TUnitId;

const UNIT_NODE_IDS = UNITS.map((unit) => unitNodeId(unit.id));

/** The enemies have their own star with the same corners. */
const enemyNodeId = (id: TEnemyId) => `enemy:${id}`;

const enemyIdOf = (nodeId: string) => nodeId.slice("enemy:".length) as TEnemyId;

const ENEMY_NODE_IDS = ENEMIES.map((enemy) => enemyNodeId(enemy.id));

export type { TStarCorner, TStarStat };
export {
  constrainToStar,
  ENEMY_NODE_IDS,
  enemyIdOf,
  enemyNodeId,
  STAR_BOUNDS,
  STAR_CORNERS,
  STAR_TRIANGLES,
  UNIT_CIRCLE_SIZE,
  UNIT_CIRCLE_TOP,
  UNIT_NODE_IDS,
  UNIT_NODE_SIZE,
  unitIdOf,
  unitNodeId,
};
