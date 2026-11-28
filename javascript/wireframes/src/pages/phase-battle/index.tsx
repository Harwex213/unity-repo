import { useState } from "react";
import { Glyph, GlyphAt } from "../../common/glyphs";
import { useKeydown, usePageAction } from "../../common/page-context";
import { navigate } from "../../common/router";
import { Box } from "../../common/stage";
import { Button, useInterval, useToast } from "../../common/ui";
import { axialToPoint, hexPoints, keyOf } from "../../game/hex";
import { PhaseWheel, TurnBox } from "../../game/hud";
import { steps } from "./steps";
import type { TPoint, TRect } from "../../common/geometry";
import type { TAxial } from "../../game/hex";
import type { TPage } from "../types";

// Фаза Боя: docs/spec/ui-phase-4-battle.html. The battle runs in real time:
// the player leads the whole island, the troops fight by themselves.

const OWN_START: TPoint = { x: 690, y: 440 };
const OWN_SIZE = 50;
const OWN_CELLS: TAxial[] = [
  { q: 0, r: 0 },
  { q: 1, r: 0 },
  { q: -1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
  { q: -1, r: 2 },
  { q: 0, r: 2 },
  { q: 1, r: 1 },
  { q: -2, r: 1 },
  { q: 2, r: -1 },
];
const FORTRESS_CELL = "0,1";
const OWN_UNIT_CELLS = ["0,0", "1,0", "-1,1", "0,-1", "1,-1", "-1,0"];

const ENEMY_CENTER: TPoint = { x: 330, y: 330 };
const ENEMY_SIZE = 42;
const ENEMY_CELLS: TAxial[] = [
  { q: 0, r: 0 },
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
  { q: -1, r: 0 },
  { q: 1, r: 1 },
];
const ENEMY_UNIT_CELLS = ["0,0", "1,-1", "-1,1"];

// Poison clouds close the right and the bottom edge. The gap of the right column is the window.
const CLOUD_COLUMN = { x: 1300, firstY: 70, step: 62, radius: 60, shift: 16, count: 13 };
const WINDOW_CLOUDS = [4, 5];
const WINDOW_BAND = { top: 300, bottom: 400 };
const CLOUD_ROW = { firstX: 420, step: 95, upperY: 742, lowerY: 756, radius: 54, count: 10 };

const ROCKS: TPoint[][] = [
  [
    { x: 1090, y: 470 },
    { x: 1190, y: 450 },
    { x: 1240, y: 540 },
    { x: 1190, y: 630 },
    { x: 1100, y: 590 },
  ],
  [
    { x: 880, y: 660 },
    { x: 960, y: 620 },
    { x: 1020, y: 680 },
    { x: 990, y: 740 },
    { x: 900, y: 740 },
  ],
];

const SKILL_RANGE = 330;
const SKILL_COST = 2;
const SKILL_COOLDOWN = 6;
const MOVE_STEP = 14;

const ARMY: TRect = { x: 13, y: 13, w: 300, h: 200, anchor: "left" };
const ENEMY_ISLANDS: TRect = { x: 1378, y: 13, w: 208, h: 110, anchor: "right" };
const BATTLE_CONTROL: TRect = { x: 13, y: 665, w: 317, h: 222, anchor: "left" };
const SKILLS: TRect = { x: 667, y: 775, w: 267, h: 112 };

type TWindow = { state: "open" | "closing" | "closed"; left: number };
const WINDOW_DURATION = { open: 12, closing: 4, closed: 8 };
const nextWindow = (window: TWindow): TWindow => {
  if (window.left > 1) return { ...window, left: window.left - 1 };
  if (window.state === "open") return { state: "closing", left: WINDOW_DURATION.closing };
  if (window.state === "closing") return { state: "closed", left: WINDOW_DURATION.closed };
  return { state: "open", left: WINDOW_DURATION.open };
};

type TOutcome = "cleared" | "retreat";

const cellPoint = (center: TPoint, size: number, cell: TAxial): TPoint => {
  const offset = axialToPoint(cell, size);
  return { x: center.x + offset.x, y: center.y + offset.y };
};

const PhaseBattlePage = () => {
  const [own, setOwn] = useState<TPoint>(OWN_START);
  const [enemyCells, setEnemyCells] = useState<string[]>(() => ENEMY_CELLS.map(keyOf));
  const [mana, setMana] = useState(6);
  const [manaSpent, setManaSpent] = useState(0);
  const [skill, setSkill] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [paused, setPaused] = useState(false);
  const [window_, setWindow] = useState<TWindow>({ state: "open", left: WINDOW_DURATION.open });
  const [outcome, setOutcome] = useState<TOutcome | null>(null);
  const toast = useToast();

  const running = !paused && outcome === null;
  useInterval(
    () => {
      setWindow(nextWindow);
      setCooldown((value) => Math.max(0, value - 1));
    },
    running ? 1000 / speed : null,
  );

  const enemyAlive = ENEMY_CELLS.filter((cell) => enemyCells.includes(keyOf(cell)));
  const unitsAlive = ENEMY_UNIT_CELLS.filter((key) => enemyCells.includes(key)).length;

  usePageAction((action) => {
    setSkill(false);
    setOutcome(null);
    if (action === "skill") setSkill(true);
    else if (action === "results") setOutcome("cleared");
    else if (action === "retreat") setOutcome("retreat");
  });

  const toggleSkill = () => {
    if (skill) {
      setSkill(false);
    } else if (cooldown > 0) {
      toast.show(`Перезарядка: ещё ${cooldown} с`);
    } else if (mana < SKILL_COST) {
      toast.show("Не хватает маны");
    } else {
      setSkill(true);
    }
  };

  const move = (dx: number, dy: number) => {
    if (outcome) return;
    setOwn((current) => {
      const y = Math.max(150, Math.min(640, current.y + dy));
      const inBand = y > WINDOW_BAND.top && y < WINDOW_BAND.bottom;
      const maxX = inBand && window_.state !== "closed" ? 1500 : 1150;
      const x = Math.max(260, Math.min(maxX, current.x + dx));
      if (x > 1320) {
        setOutcome("retreat");
      }
      return { x, y };
    });
  };

  useKeydown((event) => {
    const key = event.key.toLowerCase();
    if (key === "w" || key === "arrowup" || key === "ц") move(0, -MOVE_STEP);
    else if (key === "s" || key === "arrowdown" || key === "ы") move(0, MOVE_STEP);
    else if (key === "a" || key === "arrowleft" || key === "ф") move(-MOVE_STEP, 0);
    else if (key === "d" || key === "arrowright" || key === "в") move(MOVE_STEP, 0);
    else if (key === "q" || key === "й") toggleSkill();
    else if (key === " ") setPaused((value) => !value);
    else if (key === "1") setSpeed(1);
    else if (key === "2") setSpeed(2);
    else if (key === "escape") setSkill(false);
    else return;
    event.preventDefault();
  });

  const strike = (key: string, at: TPoint) => {
    if (!skill) return;
    if (Math.hypot(at.x - own.x, at.y - own.y) > SKILL_RANGE) {
      toast.show("Цель вне круга навыка");
      return;
    }
    const left = enemyCells.filter((item) => item !== key);
    setEnemyCells(left);
    setMana((value) => value - SKILL_COST);
    setManaSpent((value) => value + SKILL_COST);
    setCooldown(SKILL_COOLDOWN);
    setSkill(false);
    if (left.length === 0) {
      setOutcome("cleared");
    }
  };

  const windowLabel =
    window_.state === "open" ? `Окно · ${window_.left} с` : window_.state === "closing" ? `Закрывается · ${window_.left} с` : `Закрыто · ${window_.left} с`;
  const windowCenter = { x: CLOUD_COLUMN.x + 16, y: (WINDOW_BAND.top + WINDOW_BAND.bottom) / 2 };

  return (
    <>
      <svg className="box" style={{ left: 0, top: 0, width: 1600, height: 900 }} viewBox="0 0 1600 900">
        <defs>
          <marker id="battle-arrow" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="var(--ink)" />
          </marker>
        </defs>
        {/* Clouds */}
        <g>
          {Array.from({ length: CLOUD_COLUMN.count }, (_, index) =>
            WINDOW_CLOUDS.includes(index) ? null : (
              <circle
                key={`c-${index}`}
                cx={CLOUD_COLUMN.x + (index % 3) * CLOUD_COLUMN.shift + 40}
                cy={CLOUD_COLUMN.firstY + index * CLOUD_COLUMN.step}
                r={CLOUD_COLUMN.radius}
                fill="var(--soft)"
                stroke="var(--muted)"
                strokeWidth={1.5}
                strokeDasharray="6 5"
              />
            ),
          )}
          {Array.from({ length: CLOUD_ROW.count }, (_, index) => (
            <circle
              key={`r-${index}`}
              cx={CLOUD_ROW.firstX + index * CLOUD_ROW.step}
              cy={(index % 2 === 0 ? CLOUD_ROW.upperY : CLOUD_ROW.lowerY) + 40}
              r={CLOUD_ROW.radius}
              fill="var(--soft)"
              stroke="var(--muted)"
              strokeWidth={1.5}
              strokeDasharray="6 5"
            />
          ))}
        </g>
        {/* The window in the clouds */}
        <g data-guide="window">
          <rect
            x={windowCenter.x - 10}
            y={WINDOW_BAND.top}
            width={140}
            height={WINDOW_BAND.bottom - WINDOW_BAND.top}
            fill="none"
            stroke={window_.state === "closed" ? "var(--danger)" : "var(--ink)"}
            strokeWidth={2}
            strokeDasharray={window_.state === "open" ? "0" : "8 6"}
            rx={10}
          />
          <text
            x={windowCenter.x + 60}
            y={WINDOW_BAND.top - 10}
            textAnchor="middle"
            fontSize={14}
            fontWeight={800}
            fill={window_.state === "open" ? "var(--ink)" : "var(--danger)"}
          >
            {windowLabel}
          </text>
        </g>
        {/* Rocks */}
        <g data-guide="rocks">
          {ROCKS.map((rock, index) => (
            <polygon
              key={index}
              points={rock.map((point) => `${point.x},${point.y}`).join(" ")}
              fill="var(--soft-2)"
              stroke="var(--ink)"
              strokeWidth={2}
            />
          ))}
        </g>
        {/* Enemy island */}
        <g data-guide="enemy-island">
          {enemyAlive.map((cell) => {
            const key = keyOf(cell);
            const at = cellPoint(ENEMY_CENTER, ENEMY_SIZE, cell);
            const inRange = skill && Math.hypot(at.x - own.x, at.y - own.y) <= SKILL_RANGE;
            return (
              <g key={key} onClick={() => strike(key, at)} style={{ cursor: skill ? "crosshair" : "default" }}>
                <polygon
                  points={hexPoints(ENEMY_SIZE, at)}
                  fill={inRange ? "var(--danger-soft)" : "var(--soft)"}
                  stroke={inRange ? "var(--danger)" : "var(--ink)"}
                  strokeWidth={inRange ? 2.5 : 1.6}
                />
                {ENEMY_UNIT_CELLS.includes(key) ? (
                  <path
                    d={`M${at.x} ${at.y - 15} L${at.x + 14} ${at.y + 11} L${at.x - 14} ${at.y + 11} Z`}
                    fill="var(--ink)"
                  />
                ) : null}
              </g>
            );
          })}
        </g>
        {/* Own island */}
        <g data-guide="own-island">
          {OWN_CELLS.map((cell) => {
            const key = keyOf(cell);
            const at = cellPoint(own, OWN_SIZE, cell);
            return (
              <g key={key}>
                <polygon points={hexPoints(OWN_SIZE, at)} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.8} />
                {key === FORTRESS_CELL ? <GlyphAt name="stronghold" x={at.x} y={at.y} size={40} /> : null}
                {OWN_UNIT_CELLS.includes(key) ? (
                  <circle cx={at.x} cy={at.y} r={13} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2.5} />
                ) : null}
              </g>
            );
          })}
        </g>
        {skill ? (
          <circle
            data-guide="skill-circle"
            cx={own.x}
            cy={own.y}
            r={SKILL_RANGE}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={2}
            strokeDasharray="10 8"
            style={{ pointerEvents: "none" }}
          />
        ) : null}
        {/* Arrows at the edge: to an enemy beyond the screen and to the window */}
        <g data-guide="edge-arrows">
          <path d="M520 92 L470 40" stroke="var(--ink)" strokeWidth={3} markerEnd="url(#battle-arrow)" />
          <text x={540} y={100} fontSize={13} fontWeight={700} fill="var(--ink)">
            враг · 2 острова
          </text>
          <path
            d={`M${windowCenter.x - 110} ${windowCenter.y} L${windowCenter.x - 24} ${windowCenter.y}`}
            stroke={window_.state === "open" ? "var(--ink)" : "var(--danger)"}
            strokeWidth={3}
            markerEnd="url(#battle-arrow)"
          />
          <text x={windowCenter.x - 110} y={windowCenter.y - 10} fontSize={13} fontWeight={700} fill="var(--ink)">
            окно
          </text>
        </g>
      </svg>

      <Box rect={ARMY} className="panel" guide="army" style={{ padding: 14 }}>
        <div className="row">
          <span className="bold" style={{ fontSize: 18 }}>
            Армия
          </span>
          <span className="spacer" />
          <span className="bold num good" style={{ fontSize: 18 }}>
            6 / 6
          </span>
        </div>
        <div className="small" style={{ marginTop: 6 }}>
          Постройки 5 · твердыня <b className="good">400/400</b>
        </div>
        <div className="row" style={{ marginTop: 14, gap: 12 }}>
          <div className="panel-soft" style={{ width: 52, height: 52, display: "grid", placeItems: "center" }}>
            <Glyph name="soldier" size={32} />
          </div>
          <div>
            <div className="bold">Ополченец × 6</div>
            <div className="tiny muted">сражаются сами, когда остров рядом с врагом</div>
          </div>
        </div>
      </Box>
      <TurnBox phase="Фаза зачистки" />
      <Box rect={ENEMY_ISLANDS} className="panel" guide="enemy-islands" style={{ padding: "10px 12px" }}>
        <div className="small muted">Острова врага {enemyAlive.length > 0 ? "1/1" : "0/1"}</div>
        <div className="row" style={{ marginTop: 4 }}>
          <span className="bold">Остров 1</span>
          <span className="spacer" />
          <span className="num">{unitsAlive}/3</span>
        </div>
        <div className="row small">
          <span className="muted">{enemyAlive.length > 0 ? "враги" : "пристыкуйте · 9 с"}</span>
          <span className="spacer" />
          <span className="num">{enemyAlive.length} гекс.</span>
        </div>
      </Box>
      <Box rect={BATTLE_CONTROL} className="panel" guide="battle-control" style={{ padding: 14 }}>
        <div className="row">
          <Button size="small" active={speed === 1 && !paused} onClick={() => (setSpeed(1), setPaused(false))}>
            1×
          </Button>
          <Button size="small" active={speed === 2 && !paused} onClick={() => (setSpeed(2), setPaused(false))}>
            2×
          </Button>
          <Button size="small" active={paused} onClick={() => setPaused((value) => !value)}>
            Пауза
          </Button>
        </div>
        <div className="small col" style={{ gap: 3, marginTop: 12 }}>
          <span>
            <b>W A S D</b> / стрелки — вести остров
          </span>
          <span>
            <b>Q</b> — навык, клик по гексу в круге
          </span>
          <span>
            <b>Пробел</b> — пауза, <b>1</b> и <b>2</b> — скорость
          </span>
          <span>Окон в облаках: 1. Через окно — отступить</span>
        </div>
      </Box>
      <Box rect={SKILLS} className="panel" guide="skills" style={{ display: "flex", alignItems: "center", gap: 16, padding: "0 16px" }}>
        <div style={{ textAlign: "center" }}>
          <Glyph name="mana" size={30} />
          <div className="bold num">{mana}</div>
          <div className="tiny muted">мана</div>
        </div>
        <button
          type="button"
          onClick={toggleSkill}
          className="btn"
          style={{
            position: "relative",
            width: 66,
            height: 66,
            // `.btn` keeps a constant border; the armed skill gets an inset ring that takes no space.
            boxShadow: skill ? "inset 0 0 0 2px var(--ink)" : undefined,
            background: skill ? "var(--soft-2)" : "var(--paper)",
            fontSize: 22,
            overflow: "hidden",
          }}
          title="Разрушить землю: Q, 2 маны, перезарядка 6 с"
        >
          Q
          {cooldown > 0 ? (
            <span
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: `${(cooldown / SKILL_COOLDOWN) * 100}%`,
                background: "var(--modal-scrim)",
                display: "grid",
                placeItems: "center",
                fontSize: 14,
              }}
            >
              {cooldown}
            </span>
          ) : null}
        </button>
        <div className="small">
          <div className="bold">Разрушить землю</div>
          <div className="muted">2 маны · 6 с</div>
          {skill ? <div className="tiny bold">Кликните по гексу в круге</div> : null}
        </div>
      </Box>
      <PhaseWheel phase={3} button="Готов" disabled tooltip="Бой идёт. Найдите окно в облаках, чтобы отступить" />
      {paused && !outcome ? (
        <div className="toast" style={{ top: 120 }}>
          ПАУЗА
        </div>
      ) : null}

      {outcome ? (
        <div className="modal-scrim">
          <div className="modal" style={{ width: 420 }} data-guide="results">
            <h2 className="modal-title">{outcome === "cleared" ? "Уровень зачищен" : "Отступление"}</h2>
            <div className="muted small" style={{ marginBottom: 12 }}>
              {outcome === "cleared"
                ? "Вражеский остров разрушен. Пристыкуйте остатки, пока идёт таймер."
                : "Остров ушёл через окно в облаках. Пристыкованное остаётся."}
            </div>
            {[
              ["Присоединено островов", outcome === "cleared" ? "1" : "0"],
              ["Убито врагов", String(3 - unitsAlive)],
              ["Новых гексов", outcome === "cleared" ? "2" : "0"],
              ["Разрушено построек", "0"],
              ["Потрачено маны", String(manaSpent)],
              ["Вернулись / погибли", "6 / 0"],
            ].map(([label, value]) => (
              <div key={label} className="row" style={{ borderBottom: "1px solid var(--line)", padding: "6px 0" }}>
                <span>{label}</span>
                <span className="spacer" />
                <b className="num">{value}</b>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}>
              <Button variant="primary" onClick={() => navigate("/phase-build")}>
                Следующий ход
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      {toast.element}
    </>
  );
};

const page: TPage = {
  id: "phase-battle",
  path: "/phase-battle",
  title: "Фаза Боя",
  Component: PhaseBattlePage,
  steps,
  alwaysTag: "всю фазу",
};

export { page };
