import { useSignals } from "@preact/signals-react/runtime";
import { getEnemy } from "../../core/enemies";
import { enemyIdOf, enemyNodeId, unitIdOf, unitNodeId } from "../../core/unit-star";
import { getUnit } from "../../core/units";
import { useStore } from "../../store/store";
import { CombatStar } from "./combat-star";
import type { FC } from "react";
import type {
  TFocusBoardNodeAction,
  TMoveBoardNodeAction,
  TSaveBoardAction,
  TSelectEnemyAction,
  TSelectUnitAction,
  TSetBoardCameraAction,
  TSetStarViewAction,
} from "../../domain/registry";
import type { TStarView } from "../../store/ui-state";

type TUnitsStarProps = {
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    moveBoardNodeAction: TMoveBoardNodeAction;
    saveBoardAction: TSaveBoardAction;
    selectEnemyAction: TSelectEnemyAction;
    selectUnitAction: TSelectUnitAction;
    setBoardCameraAction: TSetBoardCameraAction;
    setStarViewAction: TSetStarViewAction;
  };
};

const VIEWS: readonly { id: TStarView; label: string }[] = [
  { id: "units", label: "Игрок" },
  { id: "enemies", label: "Враги" },
  { id: "both", label: "Оба" },
];

const isEnemyNode = (nodeId: string) => nodeId.startsWith("enemy:");

/**
 * One star for the units of the player and the enemies. The switch shows one
 * roster or both. In both, an enemy has a red ring. The places are saved to
 * `data/units-star.json`.
 */
const UnitsStar: FC<TUnitsStarProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const view = store.ui.starView.value;
  const selectedNodeId =
    store.ui.unitsRoster.value === "enemies"
      ? enemyNodeId(store.ui.selectedEnemyId.value)
      : unitNodeId(store.ui.selectedUnitId.value);

  return (
    <CombatStar
      boardId="units"
      selectedNodeId={selectedNodeId}
      isNodeVisible={(nodeId) => view === "both" || (view === "enemies") === isEnemyNode(nodeId)}
      nodeOf={(nodeId) => (isEnemyNode(nodeId) ? getEnemy(enemyIdOf(nodeId)) : getUnit(unitIdOf(nodeId)))}
      nodeClassName={(nodeId) => (isEnemyNode(nodeId) ? "unit-node--enemy" : "")}
      onSelect={(nodeId) =>
        isEnemyNode(nodeId)
          ? registry.selectEnemyAction(enemyIdOf(nodeId))
          : registry.selectUnitAction(unitIdOf(nodeId))
      }
      toolbar={
        <span className="segmented" role="radiogroup" aria-label="Кого показать">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={item.id === view}
              className={item.id === view ? "segmented-item segmented-item--active" : "segmented-item"}
              onClick={() => registry.setStarViewAction(item.id)}
            >
              {item.label}
            </button>
          ))}
        </span>
      }
      registry={registry}
    />
  );
};

export { UnitsStar };
