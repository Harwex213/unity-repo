import { useSignals } from "@preact/signals-react/runtime";
import { buildingNodeId, GRAPH_NODE_BY_ID, moduleNodeId } from "../../core/graph";
import { useStore } from "../../store/store";
import { BoardCanvas } from "./board-canvas";
import { Icon } from "./icon";
import type { FC } from "react";
import type {
  TAddBoardEdgeAction,
  TFocusBoardNodeAction,
  TMoveBoardNodeAction,
  TRemoveBoardEdgeAction,
  TSaveBoardAction,
  TSelectBuildingAction,
  TSelectModuleAction,
  TSetBoardCameraAction,
} from "../../domain/registry";

type TBuildingsGraphProps = {
  registry: {
    addBoardEdgeAction: TAddBoardEdgeAction;
    focusBoardNodeAction: TFocusBoardNodeAction;
    moveBoardNodeAction: TMoveBoardNodeAction;
    removeBoardEdgeAction: TRemoveBoardEdgeAction;
    saveBoardAction: TSaveBoardAction;
    selectBuildingAction: TSelectBuildingAction;
    selectModuleAction: TSelectModuleAction;
    setBoardCameraAction: TSetBoardCameraAction;
  };
};

/**
 * The graph of buildings and modules. A click selects a card. An arrow from one
 * card to the next sets the order. A drag from the right pin of a card to
 * another card draws an arrow to that card; a drag from the left pin draws an
 * arrow from that card. A double click on an arrow removes it.
 */
const BuildingsGraph: FC<TBuildingsGraphProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const selectedNodeId =
    store.ui.buildingsSelection.value === "module"
      ? moduleNodeId(store.ui.selectedModuleId.value)
      : buildingNodeId(store.ui.selectedBuildingId.value);

  const select = (nodeId: string) => {
    const node = GRAPH_NODE_BY_ID.get(nodeId);
    if (node?.kind === "building") {
      registry.selectBuildingAction(node.refId);
    }
    if (node?.kind === "module") {
      registry.selectModuleAction(node.refId);
    }
  };

  return (
    <BoardCanvas
      boardId="buildings"
      registry={registry}
      highlightNodeId={selectedNodeId}
      nodeClassName={(nodeId) => {
        const kind = GRAPH_NODE_BY_ID.get(nodeId)?.kind ?? "building";
        return nodeId === selectedNodeId
          ? `graph-card graph-card--${kind} graph-card--selected`
          : `graph-card graph-card--${kind}`;
      }}
      renderNode={(nodeId) => {
        const node = GRAPH_NODE_BY_ID.get(nodeId);
        if (!node) {
          return null;
        }

        return (
          <>
            <Icon src={node.art} size="l" />
            <span className="graph-card-text">
              <span className="graph-card-label">{node.label}</span>
              <span className="graph-card-intention" title={node.intention}>
                {node.intention}
              </span>
            </span>
          </>
        );
      }}
      onNodeClick={select}
      onConnect={(from, to) => registry.addBoardEdgeAction("buildings", from, to)}
      onEdgeDoubleClick={(from, to) => registry.removeBoardEdgeAction("buildings", from, to)}
    />
  );
};

export { BuildingsGraph };
