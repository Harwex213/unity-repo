import { useSignals } from "@preact/signals-react/runtime";
import { useStore } from "../../store/store";
import type { FC } from "react";
import type { TCreateConfigVersionAction, TSelectConfigVersionAction, TSetSectionAction } from "../../domain/registry";
import type { TConfigStatus } from "../../store/config-state";
import type { TSection } from "../../store/ui-state";

type TToolbarProps = {
  registry: {
    createConfigVersionAction: TCreateConfigVersionAction;
    selectConfigVersionAction: TSelectConfigVersionAction;
    setSectionAction: TSetSectionAction;
  };
};

const SECTIONS: readonly { id: TSection; label: string }[] = [
  { id: "buildings", label: "Здания" },
  { id: "technologies", label: "Технологии" },
  { id: "negative-events", label: "Негативные ивенты" },
  { id: "units", label: "Юниты" },
  { id: "factions", label: "Фракции" },
  { id: "artifacts", label: "Артефакты" },
];

const STATUS_LABELS: Readonly<Record<TConfigStatus, string>> = {
  loading: "Загрузка…",
  saved: "Сохранено",
  saving: "Сохраняю…",
  readonly: "Только чтение",
  error: "Ошибка",
};

/** The longest label keeps the width of the status, so the controls stay in place. */
const LONGEST_STATUS = Object.values(STATUS_LABELS).reduce((a, b) => (b.length > a.length ? b : a));

const Toolbar: FC<TToolbarProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const section = store.ui.section.value;
  const notice = store.ui.notice.value;
  const versions = store.config.versions.value;
  const current = store.config.current.value;
  const status = store.config.status.value;
  const isBusy = status === "loading" || status === "saving";

  return (
    <header className="toolbar">
      <div className="toolbar-title">Ostrov · связи</div>

      <div className="tabs" role="tablist">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === section}
            className={item.id === section ? "tab tab--active" : "tab"}
            onClick={() => registry.setSectionAction(item.id)}
          >
            <span className="tab-label" data-label={item.label}>
              {item.label}
            </span>
          </button>
        ))}
      </div>

      <div className="toolbar-actions">
        <span className="muted toolbar-status" data-label={LONGEST_STATUS}>
          {STATUS_LABELS[status]}
        </span>
        <label className="config-select">
          <span className="muted">Конфиг</span>
          <select
            className="select"
            value={current ?? ""}
            disabled={versions.length === 0 || isBusy}
            onChange={(event) => void registry.selectConfigVersionAction(Number(event.target.value))}
          >
            {current === null ? <option value="">—</option> : null}
            {[...versions].reverse().map((version) => (
              <option key={version} value={version}>
                v{version}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="button"
          disabled={current === null || isBusy || status === "readonly"}
          title="Копирует выбранную версию в новую"
          onClick={() => void registry.createConfigVersionAction()}
        >
          + Новая версия
        </button>
      </div>

      {notice ? (
        <div className={`notice notice--${notice.kind}`} role="status">
          {notice.text}
        </div>
      ) : null}
    </header>
  );
};

export { Toolbar };
