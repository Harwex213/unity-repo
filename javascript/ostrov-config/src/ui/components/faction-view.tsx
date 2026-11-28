import { useSignals } from "@preact/signals-react/runtime";
import { getFaction } from "../../core/factions";
import { useStore } from "../../store/store";
import type { FC } from "react";

/** The card of one faction: the banner, the name, the slogan and the short description. Below it, the full design text. */
const FactionView: FC = () => {
  useSignals();
  const store = useStore();
  const faction = getFaction(store.ui.selectedFactionId.value);

  const { lore } = faction;

  return (
    <div className="faction-screen">
      <article className="faction-card">
        <img
          className="faction-banner"
          src={faction.banner}
          alt={`Стяг: ${faction.label}`}
          width={256}
          height={256}
          draggable={false}
        />
        <div className="faction-body">
          <h1 className="faction-title">{faction.label}</h1>
          <div className="muted">id: {faction.id}</div>
          {faction.slogan ? (
            <p className="faction-slogan">«{faction.slogan}»</p>
          ) : (
            <p className="faction-slogan faction-slogan--empty muted">Слогана нет</p>
          )}
          <p className="faction-description">{faction.description}</p>
        </div>
      </article>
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
    </div>
  );
};

export { FactionView };
