import { useSignals } from "@preact/signals-react/runtime";
import { unitIdOf, unitNodeId } from "../../core/unit-star";
import { getUnit } from "../../core/units";
import { useStore } from "../../store/store";
import { CombatStar } from "./combat-star";
import type { FC } from "react";
import type {
  TFocusBoardNodeAction,
  TMoveBoardNodeAction,
  TSaveBoardAction,
  TSelectUnitAction,
  TSetBoardCameraAction,
} from "../../domain/registry";

type TUnitsStarProps = {
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    moveBoardNodeAction: TMoveBoardNodeAction;
    saveBoardAction: TSaveBoardAction;
    selectUnitAction: TSelectUnitAction;
    setBoardCameraAction: TSetBoardCameraAction;
  };
};

/** The star of every unit. The places are saved to `data/units-star.json`. */
const UnitsStar: FC<TUnitsStarProps> = ({ registry }) => {
  useSignals();
  const store = useStore();

  return (
    <CombatStar
      boardId="units"
      selectedNodeId={unitNodeId(store.ui.selectedUnitId.value)}
      nodeOf={(nodeId) => getUnit(unitIdOf(nodeId))}
      onSelect={(nodeId) => registry.selectUnitAction(unitIdOf(nodeId))}
      registry={registry}
    />
  );
};

export { UnitsStar };
