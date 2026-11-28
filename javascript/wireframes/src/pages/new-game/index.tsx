import { useState } from "react";
import { MenuScreen } from "../../common/menu-screen";
import { navigate } from "../../common/router";
import { Button, Field, Select, TextInput } from "../../common/ui";
import { FACTIONS } from "../../game/data";
import { steps } from "./steps";
import type { ReactNode } from "react";
import type { TPage } from "../types";

// Новая Игра: the setup of a new game.

const EMBLEMS: { name: string; draw: ReactNode }[] = [
  { name: "Круг", draw: <circle cx={60} cy={40} r={20} /> },
  { name: "Крест", draw: <path d="M60 14 V66 M34 40 H86" strokeWidth={9} /> },
  { name: "Полоса", draw: <path d="M0 40 H120" strokeWidth={16} /> },
  { name: "Треугольник", draw: <path d="M60 16 L84 62 H36 Z" /> },
  { name: "Ромб", draw: <path d="M60 14 L84 40 L60 66 L36 40 Z" /> },
  { name: "Звезда", draw: <path d="M60 14 L66 33 L86 33 L70 45 L76 64 L60 52 L44 64 L50 45 L34 33 L54 33 Z" /> },
];

const SWATCHES = ["#c94a3f", "#d98a2b", "#d6c13a", "#4f9a55", "#3c7fc4", "#7a55b8", "#3a3a3a", "#e8e8e8"];

const MAX_AI = 3;

const NewGamePage = () => {
  const [emblem, setEmblem] = useState(0);
  const [color, setColor] = useState("#3c7fc4");
  const [factionName, setFactionName] = useState("Вольные небесники");
  const [islandName, setIslandName] = useState("Остров Утренней Росы");
  const [ais, setAis] = useState<string[]>([FACTIONS[2]?.id ?? "", FACTIONS[4]?.id ?? ""]);
  const current = EMBLEMS[emblem] ?? EMBLEMS[0];
  const ready = factionName.trim() !== "" && islandName.trim() !== "";
  const step = (delta: number) => setEmblem((value) => (value + delta + EMBLEMS.length) % EMBLEMS.length);

  return (
    <MenuScreen
      title="Новая Игра"
      subtitle="Настройка партии"
      width={1040}
      footer={
        <>
          <Button size="big" guide="back" onClick={() => navigate("/main")}>
            Назад
          </Button>
          <Button size="big" variant="primary" guide="start" disabled={!ready} onClick={() => navigate("/game-start")}>
            Начать
          </Button>
        </>
      }
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
        <div className="col" style={{ gap: 18 }}>
          <div data-guide="flag" className="col" style={{ gap: 8 }}>
            <span className="field-label">Флаг</span>
            <div className="row" style={{ gap: 16 }}>
              <Button onClick={() => step(-1)} title="Назад">
                ◀ Назад
              </Button>
              <svg width={150} height={100} viewBox="0 0 120 80" style={{ border: "2px solid var(--ink)", borderRadius: 4 }}>
                <rect width={120} height={80} fill={color} />
                <g fill="#ffffff" stroke="#ffffff" strokeWidth={3} strokeLinejoin="round">
                  {current?.draw}
                </g>
              </svg>
              <Button onClick={() => step(1)} title="Вперёд">
                Вперёд ▶
              </Button>
            </div>
            <span className="small muted">
              Герб {emblem + 1} из {EMBLEMS.length}: {current?.name}
            </span>
          </div>
          <div data-guide="color" className="col" style={{ gap: 8 }}>
            <span className="field-label">Цвет флага и цвет в игре</span>
            <div className="row" style={{ gap: 8 }}>
              {SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  title={swatch}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 6,
                    background: swatch,
                    // A constant 1.5px border; the chosen colour gets an inset ring instead of a thicker border.
                    border: `1.5px solid ${swatch === color ? "var(--ink)" : "var(--line)"}`,
                    boxShadow: swatch === color ? "inset 0 0 0 2px var(--ink)" : "none",
                    cursor: "pointer",
                  }}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                style={{ width: 44, height: 32, border: "1.5px solid var(--ink)", borderRadius: 6, background: "var(--paper)" }}
                title="Свой цвет"
              />
            </div>
          </div>
          <Field label="Название фракции" guide="faction-name">
            <TextInput value={factionName} onChange={setFactionName} placeholder="Например, Вольные небесники" />
          </Field>
          <Field label="Название острова" guide="island-name">
            <TextInput value={islandName} onChange={setIslandName} placeholder="Например, Остров Утренней Росы" />
          </Field>
        </div>
        <div className="col" style={{ gap: 12 }}>
          <span className="field-label">Соперники</span>
          <div className="col" data-guide="ai-list" style={{ gap: 8, minHeight: 60 }}>
            {ais.length === 0 ? <div className="muted small">Соперников нет: игра один на один с миром.</div> : null}
            {ais.map((faction, index) => (
              <div key={index} className="row panel-soft" style={{ padding: 8 }}>
                <span className="bold" style={{ width: 54 }}>
                  ИИ {index + 1}
                </span>
                <Select
                  value={faction}
                  onChange={(value) => setAis((list) => list.map((item, i) => (i === index ? value : item)))}
                  options={FACTIONS.map((item) => ({ value: item.id, label: item.name }))}
                  style={{ flex: 1 }}
                />
                <Button size="small" onClick={() => setAis((list) => list.filter((_, i) => i !== index))} title="Убрать">
                  ✕
                </Button>
              </div>
            ))}
          </div>
          <Button
            guide="add-ai"
            disabled={ais.length >= MAX_AI}
            onClick={() => setAis((list) => [...list, FACTIONS[list.length % FACTIONS.length]?.id ?? ""])}
          >
            + Добавить ИИ
          </Button>
          <span className="small muted">
            Игроков: {ais.length + 1} из 4. {ais.length >= MAX_AI ? "Больше ИИ не добавить." : ""}
          </span>
        </div>
      </div>
    </MenuScreen>
  );
};

const page: TPage = {
  id: "new-game",
  path: "/new-game",
  title: "Новая Игра",
  Component: NewGamePage,
  steps,
  alwaysTag: "на экране",
};

export { page };
