import { useSignals } from "@preact/signals-react/runtime";
import { artifactOfBoss } from "../../core/artifacts";
import { getEnemy, GROUP_LABELS, poolsOf } from "../../core/enemies";
import { useStore } from "../../store/store";
import { CombatStats } from "./combat-stats";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TOpenBoundsModalAction, TSelectArtifactAction, TSetCombatStatsAction } from "../../domain/registry";

type TEnemyViewProps = {
  registry: {
    openBoundsModalAction: TOpenBoundsModalAction;
    selectArtifactAction: TSelectArtifactAction;
    setCombatStatsAction: TSetCombatStatsAction;
  };
};

/** The panel of the selected enemy, right of the star: the picture, the stats and the fights it appears in. */
const EnemyView: FC<TEnemyViewProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const enemy = getEnemy(store.ui.selectedEnemyId.value);
  const stats = store.combat.combat.value.enemies[enemy.id];
  const artifact = artifactOfBoss(enemy.id);

  return (
    <div className="technology-panel">
      <img className="technology-art" src={enemy.art} alt="" draggable={false} />

      <header className="technology-panel-header">
        <Icon src={enemy.icon} size="l" />
        <div>
          <h1 className="editor-title">{enemy.label}</h1>
          <div className="muted">
            {enemy.difficulty ? `Босс · сложность ${enemy.difficulty} из 5` : GROUP_LABELS[enemy.group]} · id:{" "}
            {enemy.id}
          </div>
        </div>
      </header>

      <CombatStats roster="enemies" id={enemy.id} stats={stats} registry={registry} />

      {artifact ? (
        <section className="technology-block">
          <h2>Артефакт</h2>
          <button type="button" className="artifact-source" onClick={() => registry.selectArtifactAction(artifact.id)}>
            <Icon src={artifact.icon} size="m" />
            <span>{artifact.label}</span>
          </button>
        </section>
      ) : null}

      <section className="technology-block">
        <h2>Где встречается</h2>
        <ul className="rules-list">
          {poolsOf(enemy.id).map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export { EnemyView };
