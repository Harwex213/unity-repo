import { useSignals } from "@preact/signals-react/runtime";
import { BUILDINGS } from "../../core/buildings";
import { buildingNodeId, moduleNodeId } from "../../core/graph";
import { buildingResources } from "../../core/links";
import { MODULES } from "../../core/modules";
import { getResource } from "../../core/resources";
import { useStore } from "../../store/store";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TFocusBoardNodeAction, TSelectBuildingAction, TSelectModuleAction } from "../../domain/registry";

type TBuildingListProps = {
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    selectBuildingAction: TSelectBuildingAction;
    selectModuleAction: TSelectModuleAction;
  };
};

const byLabel = (a: { readonly label: string }, b: { readonly label: string }) => a.label.localeCompare(b.label, "ru");

const SORTED_BUILDINGS = [...BUILDINGS].sort(byLabel);
const SORTED_MODULES = [...MODULES].sort(byLabel);

/**
 * The left column of "Здания": the buildings, then the modules, both by name.
 * A building shows the icons of the resources it gives. A click selects the
 * item and shows it on the graph.
 */
const BuildingList: FC<TBuildingListProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const links = store.links.links.value;
  const selection = store.ui.buildingsSelection.value;
  const selectedBuildingId = selection === "building" ? store.ui.selectedBuildingId.value : null;
  const selectedModuleId = selection === "module" ? store.ui.selectedModuleId.value : null;

  return (
    <nav className="building-list" aria-label="Здания и модули">
      <div className="sidebar-title">Здания</div>
      {SORTED_BUILDINGS.map((info) => {
        const isActive = info.id === selectedBuildingId;

        return (
          <button
            key={info.id}
            type="button"
            className={isActive ? "building-item building-item--active" : "building-item"}
            aria-current={isActive ? "true" : undefined}
            onClick={() => {
              registry.selectBuildingAction(info.id);
              registry.focusBoardNodeAction("buildings", buildingNodeId(info.id));
            }}
          >
            <Icon src={info.art} size="l" />
            <span className="building-item-label">{info.label}</span>
            <span className="building-item-resources">
              {buildingResources(links[info.id]).map((id) => {
                const resource = getResource(id);

                return <Icon key={id} src={resource.icon} label={resource.label} size="m" />;
              })}
            </span>
          </button>
        );
      })}

      <div className="sidebar-title">Модули</div>
      {SORTED_MODULES.map((module) => {
        const isActive = module.id === selectedModuleId;

        return (
          <button
            key={module.id}
            type="button"
            className={isActive ? "building-item building-item--active" : "building-item"}
            aria-current={isActive ? "true" : undefined}
            onClick={() => {
              registry.selectModuleAction(module.id);
              registry.focusBoardNodeAction("buildings", moduleNodeId(module.id));
            }}
          >
            <Icon src={module.art} size="l" />
            <span className="building-item-label">{module.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export { BuildingList };
