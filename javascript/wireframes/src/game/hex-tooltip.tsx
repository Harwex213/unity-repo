import type { ReactNode } from "react";
import { BIOMES, BUILDINGS, CONTAMINATION_MAX, CONTAMINATION_NO_FOOD, canAfford, canBuildOn, facesOn } from "./data";
import { ContaminationValue, FaceChip } from "./cards";
import type { TPoint } from "../common/geometry";
import type { TBuildingId, TPool } from "./data";
import type { TIslandHex } from "./island";

// Why the selected building can not stand on the hex, or null when it can.
const placementProblem = (hex: TIslandHex, buildingId: TBuildingId, pool: TPool): string | null => {
  const building = BUILDINGS[buildingId];
  if (hex.building) return "Гекс занят";
  if (hex.contamination >= CONTAMINATION_MAX) return "Гекс мёртв";
  if (!canBuildOn(building, hex.biome)) return `${building.label}: нельзя на биом «${BIOMES[hex.biome].label}»`;
  if (!canAfford(pool, building.cost)) return "Не хватает ресурсов";
  return null;
};

// The hint over a hex under the cursor: the building and its faces,
// with a selected building also its price and why it can not stand here.
const HexTooltip = ({ hex, at, size, selected, pool, extra }: {
  hex: TIslandHex;
  at: TPoint;
  size: number;
  selected?: TBuildingId | null;
  pool: TPool;
  extra?: ReactNode;
}) => {
  const building = hex.building ? BUILDINGS[hex.building] : null;
  const problem = selected ? placementProblem(hex, selected, pool) : null;
  const shown = selected && !hex.building ? BUILDINGS[selected] : building;
  return (
    <div
      className="tooltip"
      data-guide="hex-tooltip"
      style={{ left: at.x, top: at.y - size - 6, transform: "translate(-50%, -100%)", width: 260 }}
    >
      <div className="row">
        <span className="bold">{building ? building.label : BIOMES[hex.biome].label}</span>
        <span className="spacer" />
        <ContaminationValue value={hex.contamination} max={CONTAMINATION_MAX} />
      </div>
      <div className="tiny muted">
        {building ? BIOMES[hex.biome].label : "Пустой гекс"} · клик открывает {building ? "окно здания" : "окно биома"}
      </div>
      {shown && canBuildOn(shown, hex.biome) ? (
        <div className="row" style={{ flexWrap: "wrap", gap: 3, marginTop: 6 }}>
          {facesOn(shown, hex.biome).map((face, index) => (
            <FaceChip key={index} face={face} />
          ))}
        </div>
      ) : null}
      {selected && !hex.building ? (
        <div className="small" style={{ marginTop: 6 }}>
          Цена: {BUILDINGS[selected].cost.stone} камня, {BUILDINGS[selected].cost.wood} дерева,{" "}
          {BUILDINGS[selected].cost.hammers} молотка
        </div>
      ) : null}
      {problem ? <div className="small bold danger">Нельзя: {problem}</div> : null}
      {hex.contamination >= CONTAMINATION_MAX ? (
        <div className="small bold danger">Гекс мёртв</div>
      ) : hex.contamination > CONTAMINATION_NO_FOOD ? (
        <div className="small bold danger">
          Заражение выше {CONTAMINATION_NO_FOOD}/{CONTAMINATION_MAX}: еду здесь не вырастить
        </div>
      ) : null}
      {extra}
    </div>
  );
};

export { HexTooltip, placementProblem };
