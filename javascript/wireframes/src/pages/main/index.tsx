import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { STAGE } from "../../common/geometry";
import { useKeydown, usePageAction } from "../../common/page-context";
import { navigate } from "../../common/router";
import { Box, useStageFrame } from "../../common/stage";
import { Button, Modal } from "../../common/ui";
import { steps } from "./steps";
import type { TRect } from "../../common/geometry";
import type { TPage } from "../types";

// Главная Страница: the wireframe of the main menu of the prototype ostrov-prototypes/prototypes/main-menu.
// - The left column: the sigil, «Кампания управляющего», the logo «Остров», «Бремя отходов», a rule with
//   a diamond and the entries (a title and a small label). The chosen entry has a diamond mark.
// - The bottom line: the difficulty switch on the left, the key hints on the right.
// - The background is the 3D scene of the prototype: here a sketch of the island over the planet shards.
// - The intro of the prototype is only a caption here, no animation.

type TEntry = { id: string; label: string; title: string; path: string | null };

// `id` is also the guide target of the entry; the exit has no path and opens the exit window.
const ENTRIES: TEntry[] = [
  { id: "new-game", label: "Глава первая", title: "Новая игра", path: "/new-game" },
  { id: "continue", label: "Летопись", title: "Продолжить", path: "/continue" },
  { id: "network", label: "Союз островов", title: "Сетевая игра", path: "/network" },
  { id: "settings", label: "Устав", title: "Настройки", path: "/settings" },
  { id: "exit", label: "Покинуть", title: "Выход", path: null },
];

const DIFFICULTIES = ["Лёгкая", "Средняя", "Сложная"];

const COLUMN: TRect = { x: 104, y: 150, w: 420, h: 600, anchor: "left" };
const FOOTER: TRect = { x: 104, y: 836, w: 1450, h: 36, anchor: "stretch" };
const SCENE_TAG: TRect = { x: 1170, y: 24, w: 406, h: 76, anchor: "right" };
const INTRO_NOTE: TRect = { x: 1170, y: 112, w: 406, h: 64, anchor: "right" };
const ISLAND: TRect = { x: 760, y: 250, w: 600, h: 470 };
// The shade under the column: the scene fades out to the left so the text stays readable.
const SHADE_WIDTH = 760;

const SPACED: CSSProperties = { letterSpacing: "0.38em", textIndent: "0.38em", textTransform: "uppercase" };

const Kbd = ({ children }: { children: ReactNode }) => (
  <span
    style={{
      display: "inline-block",
      minWidth: 22,
      padding: "0 6px",
      border: "1.5px solid var(--line)",
      borderRadius: 4,
      background: "var(--panel)",
      fontSize: 12,
      fontWeight: 700,
      textAlign: "center",
    }}
  >
    {children}
  </span>
);

const Diamond = ({ size, filled = true }: { size: number; filled?: boolean }) => (
  <span
    style={{
      display: "inline-block",
      width: size,
      height: size,
      border: "1.5px solid var(--ink)",
      background: filled ? "var(--ink)" : "var(--paper)",
      transform: "rotate(45deg)",
    }}
  />
);

// The 3D scene of the prototype as a sketch: hatched sky, planet shards, the floating island.
// The sky covers the whole stage; the shade follows the column at the left edge.
const ScenePlaceholder = () => {
  const { width, extra } = useStageFrame();
  return (
  <svg
    width={width}
    height={STAGE.height}
    viewBox={`${-extra} 0 ${width} ${STAGE.height}`}
    style={{ position: "absolute", left: -extra, top: 0 }}
    aria-hidden="true"
  >
    <defs>
      <pattern id="main-scene-hatch" width={14} height={14} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={14} height={14} fill="var(--soft)" />
        <path d="M0 0 V14" stroke="var(--line)" strokeWidth={1.2} />
      </pattern>
      <linearGradient id="main-scene-shade" x1={-extra} x2={SHADE_WIDTH - extra} y1={0} y2={0} gradientUnits="userSpaceOnUse">
        <stop offset="0" style={{ stopColor: "var(--paper)", stopOpacity: 1 }} />
        <stop offset="0.55" style={{ stopColor: "var(--paper)", stopOpacity: 0.92 }} />
        <stop offset="1" style={{ stopColor: "var(--paper)", stopOpacity: 0 }} />
      </linearGradient>
    </defs>
    <rect x={-extra} width={width} height={STAGE.height} fill="url(#main-scene-hatch)" />
    {/* The planet, broken: a big dashed arc low on the right and a few shards. */}
    <circle cx={1220} cy={1240} r={520} fill="var(--soft-2)" stroke="var(--pattern)" strokeWidth={1.5} strokeDasharray="10 8" />
    {[
      "M640 640 l26 -14 l16 22 l-24 16 z",
      "M1420 560 l34 -10 l10 30 l-30 14 z",
      "M1460 300 l20 -8 l8 20 l-22 6 z",
      "M700 230 l18 -10 l12 16 l-18 12 z",
      "M1380 760 l28 -6 l6 24 l-26 8 z",
    ].map((d) => (
      <path key={d} d={d} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.4} strokeLinejoin="round" />
    ))}
    {/* The island: a flat top with a rock cone under it. */}
    <path
      d="M800 420 C 840 520, 960 690, 1070 700 C 1170 690, 1290 520, 1320 420 Z"
      fill="var(--soft-2)"
      stroke="var(--ink)"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <path d="M930 520 L 1000 640 M1180 520 L 1120 640 M1060 470 L 1070 690" stroke="var(--pattern)" strokeWidth={1.2} fill="none" />
    <ellipse cx={1060} cy={415} rx={262} ry={74} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.8} />
    {/* Buildings on the island: plain blocks. */}
    {[
      { x: 960, y: 380, w: 34, h: 30 },
      { x: 1030, y: 360, w: 44, h: 44 },
      { x: 1110, y: 388, w: 30, h: 26 },
      { x: 1180, y: 402, w: 26, h: 22 },
    ].map((block) => (
      <rect
        key={block.x}
        x={block.x}
        y={block.y}
        width={block.w}
        height={block.h}
        fill="var(--panel)"
        stroke="var(--ink)"
        strokeWidth={1.4}
      />
    ))}
    <rect x={-extra} width={SHADE_WIDTH} height={STAGE.height} fill="url(#main-scene-shade)" />
  </svg>
  );
};

const MainPage = () => {
  const [active, setActive] = useState(0);
  const [difficulty, setDifficulty] = useState(1);
  const [isSoundOn, setSoundOn] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);

  usePageAction((action) => setExitOpen(action === "exit"));

  const choose = (entry: TEntry) => {
    if (entry.path) {
      navigate(entry.path);
    } else {
      setExitOpen(true);
    }
  };

  const shiftDifficulty = (step: number) =>
    setDifficulty((current) => (current + step + DIFFICULTIES.length) % DIFFICULTIES.length);

  useKeydown((event) => {
    if (exitOpen) {
      if (event.key === "Escape") {
        setExitOpen(false);
      }
      return;
    }
    const count = ENTRIES.length;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((active + 1) % count);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((active - 1 + count) % count);
    } else if (event.key === "ArrowLeft") {
      shiftDifficulty(-1);
    } else if (event.key === "ArrowRight") {
      shiftDifficulty(1);
    } else if (event.key === "Enter") {
      const entry = ENTRIES[active];
      if (entry) {
        choose(entry);
      }
    } else if (event.key === "m" || event.key === "M" || event.key === "ь" || event.key === "Ь") {
      setSoundOn(!isSoundOn);
    }
  });

  return (
    <>
      <ScenePlaceholder />

      <Box rect={ISLAND} guide="scene" style={{ pointerEvents: "none" }} />
      <Box rect={SCENE_TAG} className="panel" style={{ padding: "10px 14px" }}>
        <div className="bold">Фон — 3D-сцена</div>
        <div className="small muted">Летающий остров над осколками планеты, камера слегка следует за мышью</div>
      </Box>
      <Box rect={INTRO_NOTE} guide="intro" className="panel-soft" style={{ padding: "10px 14px", borderStyle: "dashed" }}>
        <div className="bold">Интро (1 раз за сессию)</div>
        <div className="small muted">логотип → планета раскалывается → остров → меню</div>
      </Box>

      {/* The column: title block, rule, entries. */}
      <Box rect={COLUMN} style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div data-guide="title" style={{ textAlign: "center" }}>
          <div
            style={{
              width: 64,
              height: 64,
              margin: "0 auto 14px",
              border: "1.5px solid var(--ink)",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Diamond size={22} filled={false} />
          </div>
          <div className="muted" style={{ ...SPACED, fontSize: 14, fontWeight: 600 }}>
            Кампания управляющего
          </div>
          <div style={{ ...SPACED, fontSize: 64, fontWeight: 800, lineHeight: 1.1, margin: "8px 0" }}>Остров</div>
          <div style={{ ...SPACED, fontSize: 18, fontWeight: 600 }}>Бремя отходов</div>
        </div>

        <div style={{ position: "relative", height: 1.5, background: "var(--ink)", margin: "30px 0 18px" }}>
          <span style={{ position: "absolute", left: "50%", top: -5, marginLeft: -5 }}>
            <Diamond size={10} />
          </span>
        </div>

        <div className="col" style={{ gap: 2 }}>
          {ENTRIES.map((entry, index) => {
            const isActive = index === active;
            return (
              <button
                key={entry.id}
                type="button"
                data-guide={entry.id}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onClick={() => choose(entry)}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "baseline",
                  padding: "6px 14px 6px 34px",
                  border: 0,
                  borderBottom: `1.5px solid ${isActive ? "var(--ink)" : "transparent"}`,
                  background: isActive ? "var(--soft)" : "transparent",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                {isActive ? (
                  <span style={{ position: "absolute", left: 12, top: "50%", marginTop: -5, lineHeight: 0 }}>
                    <Diamond size={9} />
                  </span>
                ) : null}
                {/* A hidden bold copy reserves the width of the bold title, so the weight change moves nothing. */}
                <span className="btn-stack" style={{ justifyItems: "start", fontSize: 26 }}>
                  <span style={{ fontWeight: isActive ? 700 : 400, color: isActive ? "var(--ink)" : "var(--muted)" }}>{entry.title}</span>
                  <span className="btn-reserve" aria-hidden="true" style={{ fontWeight: 700 }}>
                    {entry.title}
                  </span>
                </span>
                <span
                  className="small"
                  style={{ marginLeft: "auto", ...SPACED, letterSpacing: "0.16em", color: isActive ? "var(--ink)" : "var(--faint)" }}
                >
                  {entry.label}
                </span>
              </button>
            );
          })}
        </div>
      </Box>

      {/* The bottom line: difficulty on the left, key hints on the right. */}
      <Box rect={FOOTER} className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <div data-guide="difficulty" className="row" style={{ alignItems: "center", gap: 8 }}>
          <span className="muted" style={{ ...SPACED, letterSpacing: "0.2em", marginRight: 8 }}>
            Сложность
          </span>
          <Button size="small" onClick={() => shiftDifficulty(-1)}>
            ‹
          </Button>
          <span className="bold" style={{ minWidth: 90, textAlign: "center" }}>
            {DIFFICULTIES[difficulty]}
          </span>
          <Button size="small" onClick={() => shiftDifficulty(1)}>
            ›
          </Button>
        </div>
        <div data-guide="hints" className="row muted" style={{ alignItems: "center", gap: 20 }}>
          <span className="row" style={{ gap: 6 }}>
            <Kbd>↑↓</Kbd> выбор
          </span>
          <span className="row" style={{ gap: 6 }}>
            <Kbd>Enter</Kbd> принять
          </span>
          <span className="row" style={{ gap: 6 }}>
            <Kbd>R</Kbd> заставка
          </span>
          <span className="row" style={{ gap: 6, cursor: "pointer" }} onClick={() => setSoundOn(!isSoundOn)}>
            <Kbd>M</Kbd> {isSoundOn ? "звук вкл." : "звук выкл."}
          </span>
        </div>
      </Box>

      {exitOpen ? (
        <Modal title="Выйти из игры?" guide="exit-modal" width={460} onClose={() => setExitOpen(false)}>
          <div className="muted" style={{ marginBottom: 20 }}>
            Несохранённый прогресс партии пропадёт.
          </div>
          <div className="row" style={{ justifyContent: "flex-end", gap: 10 }}>
            <Button onClick={() => setExitOpen(false)}>Отмена</Button>
            <Button variant="danger" onClick={() => navigate("/")}>
              Выйти
            </Button>
          </div>
        </Modal>
      ) : null}
    </>
  );
};

const page: TPage = {
  id: "main",
  path: "/main",
  title: "Главная Страница",
  Component: MainPage,
  steps,
  alwaysTag: "на экране",
};

export { page };
