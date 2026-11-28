import { GRAPH_NODE_IDS, GRAPH_NODE_SIZE } from "./graph";
import { TECH_NODE_IDS, TECH_NODE_SIZE } from "./tech-tree";
import { ENEMY_NODE_IDS, UNIT_NODE_IDS, UNIT_NODE_SIZE } from "./unit-star";
import type { TSize } from "./board";

type TBoardId = "buildings" | "technologies" | "units";

type TBoardConfig = {
  /** Served at `data/<file>` and kept in git as `data/<file>`. */
  readonly file: string;
  readonly nodeIds: readonly string[];
  readonly nodeSize: TSize;
  /** A link has a direction: an arrow from one node to the next. */
  readonly directed: boolean;
};

const BOARDS: Readonly<Record<TBoardId, TBoardConfig>> = {
  buildings: { file: "buildings-graph.json", nodeIds: GRAPH_NODE_IDS, nodeSize: GRAPH_NODE_SIZE, directed: true },
  technologies: { file: "tech-tree.json", nodeIds: TECH_NODE_IDS, nodeSize: TECH_NODE_SIZE, directed: false },
  // The star keeps the units of the player and the enemies. The board shows one roster or both.
  units: {
    file: "units-star.json",
    nodeIds: [...UNIT_NODE_IDS, ...ENEMY_NODE_IDS],
    nodeSize: UNIT_NODE_SIZE,
    directed: false,
  },
};

export type { TBoardConfig, TBoardId };
export { BOARDS };
