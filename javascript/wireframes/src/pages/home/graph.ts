import type { TPoint, TRect } from "../../common/geometry";

// The graph of pages, as in Ostrov 11 - Карта страниц: the main page opens four menu pages,
// «Новая Игра» and the lobby lead to «Начало Игры», then the four phases of a turn go round:
// after the battle the next turn starts with the build phase.
// Stage units of the home stage.

const NODE = { width: 204, height: 150 };
const PREVIEW_SCALE = 0.1175;

type TNode = { id: string; x: number; y: number };

const NODES: TNode[] = [
  { id: "main", x: 40, y: 375 },
  { id: "new-game", x: 340, y: 120 },
  { id: "continue", x: 340, y: 320 },
  { id: "network", x: 340, y: 520 },
  { id: "lobby", x: 640, y: 520 },
  { id: "settings", x: 340, y: 720 },
  { id: "game-start", x: 640, y: 120 },
  { id: "phase-build", x: 980, y: 120 },
  { id: "phase-resources", x: 1340, y: 120 },
  { id: "phase-movement", x: 1340, y: 520 },
  { id: "phase-battle", x: 980, y: 520 },
];

// `bendX`: the arrow leaves the right side, turns on this vertical line and enters the left side of the target.
type TEdge = { from: string; to: string; label?: string; guide?: string; bendX?: number };

const EDGES: TEdge[] = [
  { from: "main", to: "new-game" },
  { from: "main", to: "continue" },
  { from: "main", to: "network" },
  { from: "main", to: "settings" },
  { from: "new-game", to: "game-start", label: "Начать" },
  { from: "game-start", to: "phase-build", label: "Начать" },
  { from: "network", to: "lobby", label: "Войти" },
  { from: "lobby", to: "game-start", label: "Начать игру" },
  { from: "phase-build", to: "phase-resources", label: "Готов" },
  { from: "phase-resources", to: "phase-movement", label: "Собрать" },
  { from: "phase-movement", to: "phase-battle", label: "Готов" },
  { from: "phase-battle", to: "phase-build", label: "Следующий ход", guide: "return-arrow" },
];

const rectOf = (node: TNode): TRect => ({ x: node.x, y: node.y, w: NODE.width, h: NODE.height });

const nodeById = (id: string) => NODES.find((node) => node.id === id);

// The points of an arrow. A horizontal neighbor gets a straight line, a node below or above
// gets a vertical line; the menu arrows split on a vertical line between the main page and the menu column.
const edgePoints = (edge: TEdge): TPoint[] => {
  const from = nodeById(edge.from);
  const to = nodeById(edge.to);
  if (!from || !to) {
    return [];
  }
  const a = rectOf(from);
  const b = rectOf(to);
  const aMiddle = a.y + a.h / 2;
  const bMiddle = b.y + b.h / 2;
  if (edge.from === "main" || edge.bendX !== undefined) {
    const branchX = edge.bendX ?? a.x + a.w + (b.x - a.x - a.w) / 2;
    return [
      { x: a.x + a.w, y: aMiddle },
      { x: branchX, y: aMiddle },
      { x: branchX, y: bMiddle },
      { x: b.x, y: bMiddle },
    ];
  }
  if (Math.abs(aMiddle - bMiddle) < 1) {
    return b.x > a.x
      ? [
          { x: a.x + a.w, y: aMiddle },
          { x: b.x, y: bMiddle },
        ]
      : [
          { x: a.x, y: aMiddle },
          { x: b.x + b.w, y: bMiddle },
        ];
  }
  const x = a.x + a.w / 2;
  return b.y > a.y
    ? [
        { x, y: a.y + a.h },
        { x, y: b.y },
      ]
    : [
        { x, y: a.y },
        { x, y: b.y + b.h },
      ];
};

export { EDGES, NODE, NODES, PREVIEW_SCALE, edgePoints, rectOf };
export type { TEdge, TNode };
