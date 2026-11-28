import { constrainToStar, STAR_BOUNDS, STAR_CORNERS, STAR_TRIANGLES, UNIT_CIRCLE_SIZE } from "../../core/unit-star";
import { BoardCanvas } from "./board-canvas";
import type { FC, ReactNode } from "react";
import type { TBoardId } from "../../core/boards";
import type { TStarCorner } from "../../core/unit-star";
import type {
  TFocusBoardNodeAction,
  TMoveBoardNodeAction,
  TSaveBoardAction,
  TSetBoardCameraAction,
} from "../../domain/registry";

type TCombatStarProps = {
  boardId: Extract<TBoardId, "units">;
  selectedNodeId: string;
  /** Controls in the board toolbar. */
  toolbar?: ReactNode;
  isNodeVisible?: (nodeId: string) => boolean;
  /** An extra class of a node, for example the ring of an enemy. */
  nodeClassName?: (nodeId: string) => string;
  /** The icon and the name of a node. */
  nodeOf: (nodeId: string) => { readonly icon: string; readonly label: string };
  onSelect: (nodeId: string) => void;
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    moveBoardNodeAction: TMoveBoardNodeAction;
    saveBoardAction: TSaveBoardAction;
    setBoardCameraAction: TSetBoardCameraAction;
  };
};

/** The height of one label line in board units. */
const LABEL_LINE = 42;
/** The gap between a corner and its label. */
const LABEL_GAP = 28;

const CornerLabel: FC<{ corner: TStarCorner }> = ({ corner }) => {
  const { point, label, side } = corner;
  if (label.length === 0) {
    return null;
  }

  const block = (label.length - 1) * LABEL_LINE;
  const anchor = side === "left" ? "end" : side === "right" ? "start" : "middle";
  const x = side === "left" ? point.x - LABEL_GAP : side === "right" ? point.x + LABEL_GAP : point.x;
  // The y of the first line baseline. A font of 34 units has its middle about 12 units above the baseline.
  const firstY =
    side === "top"
      ? point.y - LABEL_GAP - block
      : side === "bottom"
        ? point.y + LABEL_GAP + LABEL_LINE - 8
        : point.y + 12 - block / 2;

  return (
    <text className="unit-star-label" x={x} y={firstY} textAnchor={anchor}>
      {label.map((line, index) => (
        <tspan key={line} x={x} dy={index === 0 ? 0 : LABEL_LINE}>
          {line}
        </tspan>
      ))}
    </text>
  );
};

/** The star picture under the units: two triangles and the stat names at the corners. */
const StarPicture: FC = () => (
  <>
    {STAR_TRIANGLES.map((triangle, index) => (
      <polygon
        key={index}
        className="unit-star-line"
        points={triangle.map((point) => `${point.x},${point.y}`).join(" ")}
      />
    ))}
    {Object.values(STAR_CORNERS).map((corner) => (
      <g key={`${corner.point.x},${corner.point.y}`}>
        <circle className="unit-star-corner" cx={corner.point.x} cy={corner.point.y} r={8} />
        <CornerLabel corner={corner} />
      </g>
    ))}
  </>
);

/**
 * The star of units or of enemies. The designer drags a fighter toward the stats
 * it is good at. The place is saved to the board file in `data/`.
 */
const CombatStar: FC<TCombatStarProps> = ({
  boardId,
  selectedNodeId,
  toolbar,
  isNodeVisible,
  nodeClassName,
  nodeOf,
  onSelect,
  registry,
}) => (
  <BoardCanvas
    boardId={boardId}
    registry={registry}
    underlay={<StarPicture />}
    underlayBounds={STAR_BOUNDS}
    toolbar={toolbar}
    constrainNode={constrainToStar}
    isNodeVisible={isNodeVisible}
    nodeClassName={(nodeId) =>
      ["unit-node", nodeId === selectedNodeId ? "unit-node--selected" : "", nodeClassName?.(nodeId) ?? ""].join(" ")
    }
    renderNode={(nodeId) => {
      const node = nodeOf(nodeId);

      return (
        <>
          <span className="unit-node-circle" style={{ width: UNIT_CIRCLE_SIZE, height: UNIT_CIRCLE_SIZE }}>
            <img src={node.icon} alt="" width={60} height={60} draggable={false} />
          </span>
          <span className="unit-node-label">{node.label}</span>
        </>
      );
    }}
    onNodeClick={onSelect}
  />
);

export { CombatStar };
