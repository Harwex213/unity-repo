import toxicityIcon from "../../assets/icons/toxicity.png";
import { allowedBiomes, rowBiomes } from "../../core/links";
import { getResource, RESOURCES } from "../../core/resources";
import { shiftAverage, SHIFTS } from "../../core/shifts";
import { formatAverage } from "../format";
import { Icon } from "./icon";
import type { ChangeEvent, FC } from "react";
import type {
  TAddProductionRowAction,
  TRemoveProductionRowAction,
  TSetContaminationAction,
  TSetRowResourceAction,
  TSetRowValueAction,
  TToggleRowBiomeAction,
} from "../../domain/registry";
import type {
  TBiomeId,
  TBuildingLinks,
  TProductionRow,
  TShiftId,
  TShiftValues,
  TYieldResourceId,
} from "../../core/types";

type TShiftTableProps = {
  building: TBuildingLinks;
  registry: {
    addProductionRowAction: TAddProductionRowAction;
    removeProductionRowAction: TRemoveProductionRowAction;
    setContaminationAction: TSetContaminationAction;
    setRowResourceAction: TSetRowResourceAction;
    setRowValueAction: TSetRowValueAction;
    toggleRowBiomeAction: TToggleRowBiomeAction;
  };
};

/** An empty field changes nothing, so the user can clear it and type a new number. */
const readNumber = (event: ChangeEvent<HTMLInputElement>) => {
  return event.target.value === "" ? null : Number(event.target.value);
};

type TShiftInputsProps = {
  values: TShiftValues;
  label: string;
  onChange: (shift: TShiftId, value: number) => void;
};

/** Five number fields, one for every outcome, and the average of the five. */
const ShiftInputs: FC<TShiftInputsProps> = ({ values, label, onChange }) => (
  <>
    {SHIFTS.map((shift) => (
      <input
        key={shift.id}
        className={`shift-input shift-input--${shift.tone}`}
        type="number"
        min={0}
        step={1}
        value={values[shift.id]}
        aria-label={`${label}: смена ${shift.label}`}
        onChange={(event) => {
          const value = readNumber(event);
          if (value !== null) {
            onChange(shift.id, value);
          }
        }}
      />
    ))}
    <span className="shift-average" title="Среднее за смену: все исходы выпадают с одним шансом">
      {formatAverage(shiftAverage(values))}
    </span>
  </>
);

type TBiomeConditionProps = {
  building: TBuildingLinks;
  row: TProductionRow;
  onToggle: (biomeId: TBiomeId | null) => void;
};

/**
 * The condition of one resource: "Любой биом", or the chosen biomes.
 * The chips show only the biomes that can host the building.
 */
const BiomeCondition: FC<TBiomeConditionProps> = ({ building, row, onToggle }) => {
  const working = rowBiomes(building, row).length;

  return (
    <div className="shift-condition">
      <span className="muted">Где добывается:</span>
      <button
        type="button"
        className={row.biomes === null ? "biome-chip biome-chip--on" : "biome-chip"}
        aria-pressed={row.biomes === null}
        onClick={() => onToggle(null)}
      >
        Любой биом
      </button>
      {allowedBiomes(building).map((biome) => {
        const isOn = row.biomes !== null && row.biomes.includes(biome.id);

        return (
          <button
            key={biome.id}
            type="button"
            className={isOn ? "biome-chip biome-chip--on" : "biome-chip"}
            aria-pressed={isOn}
            title={biome.description}
            onClick={() => onToggle(biome.id)}
          >
            <img className="biome-chip-art" src={biome.art} alt="" width={18} height={18} draggable={false} />
            {biome.label}
          </button>
        );
      })}
      {working === 0 ? <span className="shift-warning">Ресурс не добывается ни на одном биоме здания.</span> : null}
    </div>
  );
};

/**
 * The work shift of one building: a row for every resource and a row of
 * contamination, a column for every outcome. A resource row can hold a condition:
 * the biomes where the resource comes.
 */
const ShiftTable: FC<TShiftTableProps> = ({ building, registry }) => {
  return (
    <div className="shift-table" role="table" aria-label="Рабочая смена">
      <span className="shift-head shift-head--first" role="columnheader">
        Ресурс
      </span>
      {SHIFTS.map((shift) => (
        <span key={shift.id} className={`shift-head shift-tone shift-tone--${shift.tone}`} role="columnheader">
          {shift.label}
        </span>
      ))}
      <span className="shift-head" role="columnheader">
        среднее
      </span>
      <span />

      {building.production.map((row, index) => {
        const resource = getResource(row.resource);

        return (
          <div key={index} className="shift-row" role="row">
            <label className="shift-resource">
              <Icon src={resource.icon} size="m" />
              <select
                value={row.resource}
                aria-label="Ресурс"
                onChange={(event) =>
                  registry.setRowResourceAction(building.id, index, event.target.value as TYieldResourceId)
                }
              >
                {RESOURCES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <ShiftInputs
              values={row.values}
              label={resource.label}
              onChange={(shift, value) => registry.setRowValueAction(building.id, index, shift, value)}
            />
            <button
              type="button"
              className="icon-button"
              title="Удалить ресурс"
              aria-label={`Удалить ресурс ${resource.label}`}
              onClick={() => registry.removeProductionRowAction(building.id, index)}
            >
              ✕
            </button>
            <BiomeCondition
              building={building}
              row={row}
              onToggle={(biomeId) => registry.toggleRowBiomeAction(building.id, index, biomeId)}
            />
          </div>
        );
      })}

      {/* A new resource row appears right above the button. */}
      <button type="button" className="button shift-add" onClick={() => registry.addProductionRowAction(building.id)}>
        + Добавить ресурс
      </button>

      <div className="shift-row shift-row--contamination" role="row">
        <span className="shift-resource">
          <Icon src={toxicityIcon} size="m" />
          Заражение
        </span>
        <ShiftInputs
          values={building.contamination}
          label="Заражение"
          onChange={(shift, value) => registry.setContaminationAction(building.id, shift, value)}
        />
        <span />
      </div>
    </div>
  );
};

export { ShiftTable };
