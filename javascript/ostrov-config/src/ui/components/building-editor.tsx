import { useSignals } from "@preact/signals-react/runtime";
import { BIOMES } from "../../core/biomes";
import { getBuilding } from "../../core/buildings";
import { allowedBiomes } from "../../core/links";
import { technologyFor } from "../../core/technologies";
import { useStore } from "../../store/store";
import { BiomeCard } from "./biome-card";
import { Icon } from "./icon";
import { ShiftTable } from "./shift-table";
import type { FC } from "react";
import type {
  TAddProductionRowAction,
  TRemoveProductionRowAction,
  TSelectTechnologyAction,
  TSetBiomeAllowedAction,
  TSetContaminationAction,
  TSetRowResourceAction,
  TSetRowValueAction,
  TToggleRowBiomeAction,
} from "../../domain/registry";

type TBuildingEditorProps = {
  registry: {
    addProductionRowAction: TAddProductionRowAction;
    removeProductionRowAction: TRemoveProductionRowAction;
    selectTechnologyAction: TSelectTechnologyAction;
    setBiomeAllowedAction: TSetBiomeAllowedAction;
    setContaminationAction: TSetContaminationAction;
    setRowResourceAction: TSetRowResourceAction;
    setRowValueAction: TSetRowValueAction;
    toggleRowBiomeAction: TToggleRowBiomeAction;
  };
};

/**
 * Two questions about one building. The shift section answers "что даёт
 * рабочая смена здания". The biomes section answers "на каком биоме можно
 * строить здание".
 */
const BuildingEditor: FC<TBuildingEditorProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const building = store.derived.selectedBuilding.value;
  const info = getBuilding(building.id);
  const allowedCount = allowedBiomes(building).length;
  const technology = technologyFor(building.id);

  return (
    <div className="editor">
      <header className="editor-header">
        <Icon src={info.art} size="l" className="editor-art" />
        <div>
          <h1 className="editor-title">{info.label}</h1>
          <div className="muted">id: {building.id}</div>
          {technology ? (
            <button
              type="button"
              className="link-button muted"
              onClick={() => registry.selectTechnologyAction(technology.id)}
            >
              Технология: {technology.label} · {technology.science} науки
            </button>
          ) : null}
        </div>
      </header>

      <p className="intention">{info.intention}</p>

      {info.hasShift ? (
        <section className="section">
          <div className="section-head">
            <h2>Рабочая смена 🎲</h2>
            <span className="muted">
              В фазу ресурсов смена выпадает случайно: пять исходов с одним шансом. Исход задаёт, сколько ресурсов и
              заражения даёт здание.
            </span>
          </div>
          <ShiftTable building={building} registry={registry} />
        </section>
      ) : (
        <section className="section">
          <div className="section-head">
            <h2>Смены нет</h2>
            <span className="muted">Здание само не производит ресурсы. Что оно делает, говорит design intention.</span>
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>
            Где можно строить{" "}
            <span className="muted">
              · {allowedCount} из {BIOMES.length}
            </span>
          </h2>
          <span className="muted">Отметьте биом, чтобы разрешить стройку.</span>
        </div>

        <div className="biome-grid">
          {BIOMES.map((biome) => (
            <BiomeCard
              key={biome.id}
              biome={biome}
              building={building}
              hasShift={info.hasShift}
              onToggle={(allowed) => registry.setBiomeAllowedAction(building.id, biome.id, allowed)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

export { BuildingEditor };
