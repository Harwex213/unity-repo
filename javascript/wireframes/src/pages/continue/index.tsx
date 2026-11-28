import { useMemo, useState } from "react";
import { MenuScreen } from "../../common/menu-screen";
import { navigate } from "../../common/router";
import { Button } from "../../common/ui";
import { createIsland } from "../../game/island";
import { MiniIsland } from "../../game/mini-island";
import { steps } from "./steps";
import type { TBuildingId } from "../../game/data";
import type { TPage } from "../types";

// Продолжить игру: the list of saved games with an island preview.

type TSave = { island: string; turn: number; phase: string; players: number; date: string; buildings: Record<string, TBuildingId> };

const SAVES: TSave[] = [
  {
    island: "Остров Утренней Росы",
    turn: 7,
    phase: "Фаза строительства",
    players: 4,
    date: "27.11.2026, 22:41",
    buildings: { "0,0": "stronghold", "-1,0": "farm", "-1,1": "village", "1,-2": "mine", "2,-1": "sawmill", "1,1": "observatory" },
  },
  {
    island: "Скала Ветров",
    turn: 3,
    phase: "Фаза разведки",
    players: 2,
    date: "25.11.2026, 19:05",
    buildings: { "0,0": "stronghold", "-1,0": "farm", "2,-1": "sawmill" },
  },
  {
    island: "Северный Приют",
    turn: 12,
    phase: "Фаза боя",
    players: 3,
    date: "20.11.2026, 13:17",
    buildings: {
      "0,0": "stronghold",
      "-1,0": "farm",
      "-1,1": "village",
      "1,-2": "mine",
      "0,-2": "mine",
      "2,-1": "sawmill",
      "1,1": "university",
      "0,1": "masons_guild",
    },
  },
  {
    island: "Тихая Гавань",
    turn: 1,
    phase: "Начало игры",
    players: 4,
    date: "18.11.2026, 09:30",
    buildings: { "0,0": "stronghold" },
  },
];

// Fixed boxes, so a change of the selection moves nothing:
// a card keeps one border width (the selection adds an inset shadow), the button keeps one width,
// the thumbnail and the preview island sit in boxes of a fixed size (MiniIsland sizes itself by its hexes).
const CARD_BORDER = 1.5;
const SELECT_WIDTH = 104;
const THUMB = { width: 96, height: 92 };
const PREVIEW_ISLAND = { width: 320, height: 300 };

const islandOf = (save: TSave) =>
  createIsland(Object.fromEntries(Object.entries(save.buildings).map(([key, building]) => [key, { building }])));

const ContinuePage = () => {
  const [selected, setSelected] = useState<number | null>(null);
  const islands = useMemo(() => SAVES.map(islandOf), []);
  const save = selected === null ? null : SAVES[selected];
  const selectedIsland = selected === null ? null : islands[selected];

  return (
    <MenuScreen
      title="Продолжить игру"
      subtitle="Сохранённые партии"
      width={1100}
      footer={
        <>
          <Button size="big" guide="back" onClick={() => navigate("/main")}>
            Назад
          </Button>
          <Button size="big" variant="primary" guide="continue" disabled={selected === null} onClick={() => navigate("/phase-build")}>
            Продолжить
          </Button>
        </>
      }
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 24 }}>
        <div className="col" data-guide="saves" style={{ gap: 10 }}>
          {SAVES.map((item, index) => (
            <div
              key={item.island}
              className="row"
              style={{
                padding: 10,
                gap: 16,
                borderRadius: 8,
                border: `${CARD_BORDER}px solid ${index === selected ? "var(--ink)" : "var(--line)"}`,
                boxShadow: index === selected ? `inset 0 0 0 ${CARD_BORDER}px var(--ink)` : "none",
                background: index === selected ? "var(--soft)" : "var(--paper)",
              }}
            >
              <div
                data-guide={`save-preview-${index}`} style={{ ...THUMB, flex: "none", display: "grid", placeItems: "center", overflow: "hidden" }}
              >
                <MiniIsland hexes={islands[index] ?? []} size={8} glyphs={false} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="bold" style={{ fontSize: 16 }}>
                  {item.island}
                </div>
                <div className="small muted">
                  Ход {item.turn} · {item.phase} · игроков: {item.players}
                </div>
                <div className="tiny muted">{item.date}</div>
              </div>
              <Button
                guide={`select-${index}`}
                active={index === selected}
                style={{ width: SELECT_WIDTH, flex: "none" }}
                onClick={() => setSelected(index)}
              >
                {index === selected ? "Выбрано" : "Выбрать"}
              </Button>
            </div>
          ))}
        </div>
        {/* contain: size: the panel takes the height of the list row, its content never resizes the grid. */}
        <div
          className="panel-soft col"
          data-guide="details"
          style={{ contain: "size", overflow: "hidden", padding: 16, alignItems: "center", justifyContent: "center", gap: 12 }}
        >
          {save && selectedIsland ? (
            <>
              <div style={{ ...PREVIEW_ISLAND, flex: "none", display: "grid", placeItems: "center", overflow: "hidden" }}>
                <MiniIsland hexes={selectedIsland} size={26} />
              </div>
              <div className="bold" style={{ fontSize: 18, maxWidth: "100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {save.island}
              </div>
              <div className="small muted" style={{ textAlign: "center" }}>
                Ход {save.turn}, {save.phase.toLowerCase()}
                <br />
                Зданий: {Object.keys(save.buildings).length} · гексов: {selectedIsland.length}
              </div>
            </>
          ) : (
            <div className="muted" style={{ textAlign: "center" }}>
              Выберите сохранение,
              <br />
              чтобы увидеть превью острова
            </div>
          )}
        </div>
      </div>
    </MenuScreen>
  );
};

const page: TPage = {
  id: "continue",
  path: "/continue",
  title: "Продолжить игру",
  Component: ContinuePage,
  steps,
  alwaysTag: "на экране",
};

export { page };
