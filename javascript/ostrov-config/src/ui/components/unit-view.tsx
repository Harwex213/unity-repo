import { useSignals } from "@preact/signals-react/runtime";
import { artifactOfBoss } from "../../core/artifacts";
import { CLASS_LABELS, getUnit, poolsOf, RAID_GROUP_LABELS } from "../../core/units";
import { useStore } from "../../store/store";
import { CombatStats } from "./combat-stats";
import { Icon } from "./icon";
import { UnitFaction } from "./unit-faction";
import { UnitStatus } from "./unit-status";
import type { FC } from "react";
import type {
  TOpenBoundsModalAction,
  TSelectArtifactAction,
  TSelectFactionAction,
  TSetCombatStatsAction,
  TSetStarOverrideAction,
  TSetUnitFactionAction,
  TSetUnitBossAction,
  TSetUnitStatusAction,
} from "../../domain/registry";

type TUnitViewProps = {
  registry: {
    openBoundsModalAction: TOpenBoundsModalAction;
    selectArtifactAction: TSelectArtifactAction;
    selectFactionAction: TSelectFactionAction;
    setCombatStatsAction: TSetCombatStatsAction;
    setStarOverrideAction: TSetStarOverrideAction;
    setUnitFactionAction: TSetUnitFactionAction;
    setUnitBossAction: TSetUnitBossAction;
    setUnitStatusAction: TSetUnitStatusAction;
  };
};

/**
 * The panel of the selected unit, right of the star: the picture, the status, the faction and
 * the stats with sliders. A boss shows its artifact. A creature of the raids shows
 * the fights it appears in.
 */
const UnitView: FC<TUnitViewProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const unit = getUnit(store.ui.selectedUnitId.value);
  const stats = store.combat.combat.value.units[unit.id];
  const artifact = artifactOfBoss(unit.id);
  const pools = poolsOf(unit.id);
  const isBoss = store.combat.combat.value.bosses[unit.id];
  const boss = isBoss ? (unit.difficulty ? `Босс · сложность ${unit.difficulty} из 5` : "Босс") : null;
  const raidGroup = unit.raidGroup && unit.raidGroup !== "boss" ? RAID_GROUP_LABELS[unit.raidGroup] : null;
  const raid = [boss, raidGroup].filter(Boolean).join(" · ");

  return (
    <div className="technology-panel">
      <img className="technology-art" src={unit.art} alt="" draggable={false} />

      <header className="technology-panel-header">
        <Icon src={unit.icon} size="l" />
        <div>
          <h1 className="editor-title">{unit.label}</h1>
          <div className="muted">
            {CLASS_LABELS[unit.unitClass]}
            {raid ? ` · ${raid}` : ""} · id: {unit.id}
          </div>
        </div>
      </header>

      <UnitStatus id={unit.id} registry={registry} />

      <UnitFaction id={unit.id} registry={registry} />

      <CombatStats id={unit.id} stats={stats} registry={registry} />

      {artifact ? (
        <section className="technology-block">
          <h2>Артефакт</h2>
          <button type="button" className="artifact-source" onClick={() => registry.selectArtifactAction(artifact.id)}>
            <Icon src={artifact.icon} size="m" />
            <span>{artifact.label}</span>
          </button>
        </section>
      ) : null}

      {pools.length > 0 ? (
        <section className="technology-block">
          <h2>Где встречается</h2>
          <ul className="rules-list">
            {pools.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
};

export { UnitView };
