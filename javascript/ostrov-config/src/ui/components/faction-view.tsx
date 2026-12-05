import { useSignals } from "@preact/signals-react/runtime";
import { getFaction } from "../../core/factions";
import { UNITS } from "../../core/units";
import { useStore } from "../../store/store";
import { FactionIcon } from "./faction-icon";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TCombatData } from "../../core/combat";
import type { TFaction } from "../../core/types";
import type { TSelectUnitAction, TSetUnitFactionAction } from "../../domain/registry";

type TFactionViewProps = {
  registry: {
    selectUnitAction: TSelectUnitAction;
    setUnitFactionAction: TSetUnitFactionAction;
  };
};

type TFactionUnitsProps = TFactionViewProps & { faction: TFaction; combat: TCombatData };

/**
 * Every unit, with a checkbox. A checked unit is in this faction. A check moves
 * the unit here from its old faction. A unit is always in one faction, so a
 * checked box cannot be cleared here: choose another faction instead.
 */
const FactionUnits: FC<TFactionUnitsProps> = ({ faction, combat, registry }) => {
  if (faction.isTbd) {
    return <p className="muted">Фракция в TBD: юниты в неё не входят.</p>;
  }

  const count = UNITS.filter((unit) => combat.factions[unit.id] === faction.id).length;

  return (
    <div className="faction-units">
      <h3 className="muted">
        В фракции {count} из {UNITS.length}
      </h3>
      <div className="faction-unit-grid">
        {UNITS.map((unit) => {
          const current = getFaction(combat.factions[unit.id]);
          const isMember = current.id === faction.id;

          return (
            <div key={unit.id} className={isMember ? "faction-unit faction-unit--member" : "faction-unit"}>
              <label
                title={
                  isMember
                    ? "В этой фракции. Чтобы убрать, выберите юниту другую фракцию"
                    : `Сейчас: ${current.label}. Отметьте, чтобы перенести сюда`
                }
              >
                <input
                  type="checkbox"
                  checked={isMember}
                  disabled={isMember}
                  onChange={() => registry.setUnitFactionAction(unit.id, faction.id)}
                />
                <Icon src={unit.icon} size="m" />
                <span className="faction-unit-label">{unit.label}</span>
                {isMember ? null : (
                  <FactionIcon faction={current} label={current.label} className="faction-unit-other" />
                )}
              </label>
              <button
                type="button"
                className="faction-unit-open"
                title="Открыть карточку"
                onClick={() => registry.selectUnitAction(unit.id)}
              >
                ↗
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * The card of one faction: the banner, the name, the attitude to the player and the
 * short description. Below it, the units of the faction and the full design text.
 */
const FactionView: FC<TFactionViewProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const faction = getFaction(store.ui.selectedFactionId.value);
  const combat = store.combat.combat.value;

  const { lore } = faction;

  return (
    <div className="faction-screen">
      <article className="faction-card">
        {faction.banner === null ? (
          <div className="faction-banner faction-banner--none muted">Без лого</div>
        ) : (
          <img
            className="faction-banner"
            src={faction.banner}
            alt={`Стяг: ${faction.label}`}
            width={256}
            height={256}
            draggable={false}
          />
        )}
        <div className="faction-body">
          <h1 className="faction-title">
            {faction.label}
            {faction.isTbd ? <span className="tbd-badge">TBD</span> : null}
          </h1>
          <div className="muted">id: {faction.id}</div>
          {faction.slogan ? (
            <p className="faction-slogan">«{faction.slogan}»</p>
          ) : (
            <p className="faction-slogan faction-slogan--empty muted">Слогана нет</p>
          )}
          {faction.attitude ? (
            <p className="faction-attitude">
              <strong>К игроку:</strong> {faction.attitude}
            </p>
          ) : null}
          <p className="faction-description">{faction.description}</p>
        </div>
      </article>
      <section className="faction-lore">
        <h2>Юниты</h2>
        <FactionUnits faction={faction} combat={combat} registry={registry} />
      </section>
      {lore === null ? null : (
        <section className="faction-lore">
          <h2>Из дизайн-карты</h2>
          {lore.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <ul className="rules-list">
            {lore.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
          <p>
            <strong>Сильная сторона:</strong> {lore.strength}
            <br />
            <strong>Слабость:</strong> {lore.weakness}
          </p>
        </section>
      )}
    </div>
  );
};

export { FactionView };
