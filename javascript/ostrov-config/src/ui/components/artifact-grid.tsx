import { useSignals } from "@preact/signals-react/runtime";
import { useEffect, useRef } from "react";
import { ARTIFACTS } from "../../core/artifacts";
import { getEnemy } from "../../core/enemies";
import { useStore } from "../../store/store";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TArtifact } from "../../core/types";
import type { TSelectEnemyAction } from "../../domain/registry";

type TArtifactGridProps = {
  registry: {
    selectEnemyAction: TSelectEnemyAction;
  };
};

type TArtifactSourceProps = TArtifactGridProps & {
  artifact: TArtifact;
};

const GROUPS = [
  { title: "С боссов", items: ARTIFACTS.filter((artifact) => artifact.source.kind === "boss") },
  { title: "С особых зданий", items: ARTIFACTS.filter((artifact) => artifact.source.kind === "building") },
];

/** Where the player takes the artifact. A boss is a button: it opens the boss in "Юниты". */
const ArtifactSource: FC<TArtifactSourceProps> = ({ artifact, registry }) => {
  const { source } = artifact;

  if (source.kind === "building") {
    return <p className="artifact-source">Падает с особого вражеского здания «{source.label}»</p>;
  }

  const boss = getEnemy(source.enemyId);

  return (
    <button type="button" className="artifact-source" onClick={() => registry.selectEnemyAction(source.enemyId)}>
      <Icon src={boss.icon} size="m" />
      <span>
        Падает с босса «{boss.label}» · сложность {boss.difficulty} из 5
      </span>
    </button>
  );
};

/**
 * Every artifact on one page, like the negative events.
 * The artifacts are grouped by source: the bosses, then the special enemy buildings.
 * A link #/artifacts/<id> highlights that card and scrolls to it.
 */
const ArtifactGrid: FC<TArtifactGridProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const selectedId = store.ui.selectedArtifactId.value;
  const selectedRef = useRef<HTMLElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "center" });
  }, [selectedId]);

  return (
    <div className="event-page">
      {GROUPS.map((group) => (
        <section key={group.title} className="event-section">
          <h2 className="event-section-title">
            {group.title} <span className="muted">· {group.items.length}</span>
          </h2>
          <div className="event-grid">
            {group.items.map((artifact) => {
              const isSelected = artifact.id === selectedId;

              return (
                <article
                  key={artifact.id}
                  ref={isSelected ? selectedRef : undefined}
                  className={isSelected ? "event-card event-card--selected" : "event-card"}
                  aria-current={isSelected ? "true" : undefined}
                >
                  <img
                    className="event-card-icon"
                    src={artifact.icon}
                    alt=""
                    width={96}
                    height={96}
                    draggable={false}
                  />
                  <h3 className="event-card-title">{artifact.label}</h3>
                  <div className="event-card-id muted">id: {artifact.id}</div>
                  <p className="event-card-description">{artifact.description}</p>
                  <ArtifactSource artifact={artifact} registry={registry} />
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};

export { ArtifactGrid };
