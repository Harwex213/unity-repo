import { BUILDINGS } from "./buildings";
import { MODULES } from "./modules";
import type { TSize } from "./board";
import type { TBuildingId, TModuleId } from "./types";

/**
 * The graph of buildings: a card for every building and every module. An arrow
 * from one card to another sets the order: the first card comes before the second.
 */

type TGraphNode =
  | {
      readonly id: string;
      readonly kind: "building";
      readonly refId: TBuildingId;
      readonly label: string;
      /** The design intention. */
      readonly intention: string;
      readonly art: string;
    }
  | {
      readonly id: string;
      readonly kind: "module";
      readonly refId: TModuleId;
      readonly label: string;
      readonly intention: string;
      readonly art: string;
    };

/** Every card has the same size. The first layout copies a hand-drawn map with this card size. */
const GRAPH_NODE_SIZE: TSize = { width: 240, height: 88 };

const GRAPH_NODES: readonly TGraphNode[] = [
  ...BUILDINGS.map((building): TGraphNode => ({
    id: `building:${building.id}`,
    kind: "building",
    refId: building.id,
    label: building.label,
    intention: building.intention,
    art: building.art,
  })),
  ...MODULES.map((module): TGraphNode => ({
    id: `module:${module.id}`,
    kind: "module",
    refId: module.id,
    label: module.label,
    intention: module.intention,
    art: module.art,
  })),
];

const GRAPH_NODE_IDS = GRAPH_NODES.map((node) => node.id);

const GRAPH_NODE_BY_ID = new Map(GRAPH_NODES.map((node) => [node.id, node]));

const buildingNodeId = (id: TBuildingId) => `building:${id}`;

const moduleNodeId = (id: TModuleId) => `module:${id}`;

export type { TGraphNode };
export { buildingNodeId, GRAPH_NODE_BY_ID, GRAPH_NODE_IDS, GRAPH_NODE_SIZE, GRAPH_NODES, moduleNodeId };
