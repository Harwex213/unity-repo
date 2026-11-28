import { canBuildOn, resourcesOn } from "../../core/links";
import { getResource } from "../../core/resources";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TBiome, TBuildingLinks } from "../../core/types";

type TBiomeCardProps = {
  biome: TBiome;
  building: TBuildingLinks;
  /** A building with a work shift shows the resources it gives on the biome. */
  hasShift: boolean;
  onToggle: (allowed: boolean) => void;
};

/** One biome for one building: the checkbox allows the building, the icons show what the shift gives there. */
const BiomeCard: FC<TBiomeCardProps> = ({ biome, building, hasShift, onToggle }) => {
  const isAllowed = canBuildOn(building, biome.id);
  const resources = isAllowed && hasShift ? resourcesOn(building, biome.id) : [];

  const summary = (() => {
    if (!isAllowed) {
      return <span className="muted">Строить нельзя</span>;
    }

    if (!hasShift) {
      return <span className="muted">Строить можно</span>;
    }

    if (resources.length === 0) {
      return <span className="shift-warning">Смена здесь ничего не даёт</span>;
    }

    return (
      <>
        <span className="muted">Даёт:</span>
        {resources.map((id) => {
          const resource = getResource(id);

          return <Icon key={id} src={resource.icon} label={resource.label} size="m" />;
        })}
      </>
    );
  })();

  return (
    <div
      className={isAllowed ? "biome-card biome-card--allowed" : "biome-card"}
      style={{ ["--biome-color" as string]: biome.color }}
    >
      <label className="biome-card-head" title={biome.description}>
        <img className="biome-art" src={biome.art} alt="" width={48} height={48} draggable={false} />
        <span className="biome-card-label">
          <span>{biome.label}</span>
          <span className="muted biome-id">{biome.id}</span>
        </span>
        <input type="checkbox" checked={isAllowed} onChange={(event) => onToggle(event.target.checked)} />
      </label>
      <div className="biome-card-summary">{summary}</div>
    </div>
  );
};

export { BiomeCard };
