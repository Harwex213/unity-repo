import type { TCamera, TPoint } from "../core/board";
import type { TBoardId } from "../core/boards";
import type { TRosterId, TStatBound } from "../core/combat";
import type {
  TArtifactId,
  TBiomeId,
  TBuildingId,
  TCombatStat,
  TCombatStats,
  TEnemyId,
  TFactionId,
  TModuleId,
  TShiftId,
  TTechnologyId,
  TUnitId,
  TYieldResourceId,
} from "../core/types";
import type { TSection, TStarView } from "../store/ui-state";

/** The public contract of the domain layer. It is hand-written, never inferred. */

type TSetBiomeAllowedAction = (buildingId: TBuildingId, biomeId: TBiomeId, allowed: boolean) => void;
type TAddProductionRowAction = (buildingId: TBuildingId) => void;
type TRemoveProductionRowAction = (buildingId: TBuildingId, index: number) => void;
type TSetRowResourceAction = (buildingId: TBuildingId, index: number, resource: TYieldResourceId) => void;
type TSetRowValueAction = (buildingId: TBuildingId, index: number, shift: TShiftId, value: number) => void;
type TToggleRowBiomeAction = (buildingId: TBuildingId, index: number, biomeId: TBiomeId | null) => void;
type TSetContaminationAction = (buildingId: TBuildingId, shift: TShiftId, value: number) => void;

type TSelectArtifactAction = (artifactId: TArtifactId) => void;
type TSelectBuildingAction = (buildingId: TBuildingId) => void;
type TSelectModuleAction = (moduleId: TModuleId) => void;
type TSelectTechnologyAction = (technologyId: TTechnologyId) => void;
type TSelectUnitAction = (unitId: TUnitId) => void;
type TSelectFactionAction = (factionId: TFactionId) => void;
type TSelectEnemyAction = (enemyId: TEnemyId) => void;
type TSetCombatStatsAction = (roster: TRosterId, id: string, patch: Partial<TCombatStats>) => void;
type TSetStatBoundAction = (roster: TRosterId, stat: TCombatStat, patch: Partial<TStatBound>) => void;
type TOpenBoundsModalAction = (roster: TRosterId | null) => void;
type TSetSectionAction = (section: TSection) => void;
type TSetUnitsRosterAction = (roster: TRosterId) => void;
type TSetStarViewAction = (view: TStarView) => void;
type TStartRouteSyncAction = () => void;

type TLoadBoardAction = (boardId: TBoardId) => Promise<void>;
type TMoveBoardNodeAction = (boardId: TBoardId, nodeId: string, position: TPoint) => void;
type TSaveBoardAction = (boardId: TBoardId) => Promise<void>;
type TToggleBoardEdgeAction = (boardId: TBoardId, a: string, b: string) => void;
type TAddBoardEdgeAction = (boardId: TBoardId, from: string, to: string) => void;
type TRemoveBoardEdgeAction = (boardId: TBoardId, from: string, to: string) => void;
type TSetBoardCameraAction = (boardId: TBoardId, camera: TCamera | null) => void;
type TFocusBoardNodeAction = (boardId: TBoardId, nodeId: string | null) => void;

type TLoadConfigsAction = () => Promise<void>;
type TSelectConfigVersionAction = (version: number) => Promise<void>;
type TCreateConfigVersionAction = () => Promise<void>;

type TAppRegistry = {
  addBoardEdgeAction: TAddBoardEdgeAction;
  addProductionRowAction: TAddProductionRowAction;
  createConfigVersionAction: TCreateConfigVersionAction;
  focusBoardNodeAction: TFocusBoardNodeAction;
  loadBoardAction: TLoadBoardAction;
  loadConfigsAction: TLoadConfigsAction;
  moveBoardNodeAction: TMoveBoardNodeAction;
  openBoundsModalAction: TOpenBoundsModalAction;
  removeBoardEdgeAction: TRemoveBoardEdgeAction;
  removeProductionRowAction: TRemoveProductionRowAction;
  saveBoardAction: TSaveBoardAction;
  selectArtifactAction: TSelectArtifactAction;
  selectBuildingAction: TSelectBuildingAction;
  selectConfigVersionAction: TSelectConfigVersionAction;
  selectEnemyAction: TSelectEnemyAction;
  selectFactionAction: TSelectFactionAction;
  selectModuleAction: TSelectModuleAction;
  selectTechnologyAction: TSelectTechnologyAction;
  selectUnitAction: TSelectUnitAction;
  setBiomeAllowedAction: TSetBiomeAllowedAction;
  setBoardCameraAction: TSetBoardCameraAction;
  setCombatStatsAction: TSetCombatStatsAction;
  setContaminationAction: TSetContaminationAction;
  setRowResourceAction: TSetRowResourceAction;
  setRowValueAction: TSetRowValueAction;
  setSectionAction: TSetSectionAction;
  setStarViewAction: TSetStarViewAction;
  setStatBoundAction: TSetStatBoundAction;
  setUnitsRosterAction: TSetUnitsRosterAction;
  startRouteSyncAction: TStartRouteSyncAction;
  toggleBoardEdgeAction: TToggleBoardEdgeAction;
  toggleRowBiomeAction: TToggleRowBiomeAction;
};

export type {
  TAddBoardEdgeAction,
  TAddProductionRowAction,
  TAppRegistry,
  TCreateConfigVersionAction,
  TFocusBoardNodeAction,
  TLoadBoardAction,
  TLoadConfigsAction,
  TMoveBoardNodeAction,
  TOpenBoundsModalAction,
  TRemoveBoardEdgeAction,
  TRemoveProductionRowAction,
  TSaveBoardAction,
  TSelectArtifactAction,
  TSelectBuildingAction,
  TSelectConfigVersionAction,
  TSelectEnemyAction,
  TSelectFactionAction,
  TSelectModuleAction,
  TSelectTechnologyAction,
  TSelectUnitAction,
  TSetBiomeAllowedAction,
  TSetBoardCameraAction,
  TSetCombatStatsAction,
  TSetContaminationAction,
  TSetRowResourceAction,
  TSetRowValueAction,
  TSetSectionAction,
  TSetStarViewAction,
  TSetUnitsRosterAction,
  TSetStatBoundAction,
  TStartRouteSyncAction,
  TToggleBoardEdgeAction,
  TToggleRowBiomeAction,
};
