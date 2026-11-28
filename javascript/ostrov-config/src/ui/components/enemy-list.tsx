import { useSignals } from "@preact/signals-react/runtime";
import { enemyNodeId } from "../../core/unit-star";
import { ENEMIES, ENEMY_GROUPS, GROUP_LABELS } from "../../core/enemies";
import { useStore } from "../../store/store";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TFocusBoardNodeAction, TSelectEnemyAction } from "../../domain/registry";

type TEnemyListProps = {
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    selectEnemyAction: TSelectEnemyAction;
  };
};

/** Every enemy, grouped by the first raid it appears in. A click selects the enemy and shows it on the star. */
const EnemyList: FC<TEnemyListProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const selectedId = store.ui.selectedEnemyId.value;
  const allStats = store.combat.combat.value.enemies;

  return (
    <nav className="building-list" aria-label="Враги">
      {ENEMY_GROUPS.map((group) => (
        <div key={group}>
          <div className="sidebar-title">{GROUP_LABELS[group]}</div>
          {ENEMIES.filter((enemy) => enemy.group === group).map((enemy) => {
            const isActive = enemy.id === selectedId;
            const stats = allStats[enemy.id];

            return (
              <button
                key={enemy.id}
                type="button"
                className={isActive ? "building-item building-item--active" : "building-item"}
                aria-current={isActive ? "true" : undefined}
                onClick={() => {
                  registry.selectEnemyAction(enemy.id);
                  registry.focusBoardNodeAction("units", enemyNodeId(enemy.id));
                }}
              >
                <Icon src={enemy.icon} size="l" />
                <span className="building-item-text">
                  <span className="building-item-label">{enemy.label}</span>
                  <span className="building-item-meta muted">
                    ХП {stats.hp} · урон {stats.damage} · дальность {stats.range}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
};

export { EnemyList };
