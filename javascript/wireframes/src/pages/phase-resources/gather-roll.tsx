import { useEffect, useState } from "react";
import { GlyphAt } from "../../common/glyphs";
import { usePreview } from "../../common/page-context";
import { RESOURCES } from "../../game/data";
import type { TPoint } from "../../common/geometry";
import type { TFace, TResourceId } from "../../game/data";

// The roll of the dice after «Собрать».
// 1. Every building with a die rolls it: the die hops and flips through its faces, slows down
//    and lands on the chosen face. The dice start one after another, from left to right.
// 2. A landed die sends its payout: a resource token flies to its icon in the resource panel,
//    a contamination token flies to the flask.
// 3. A token that arrives adds its amount: the counter grows and «+N» floats up over it.
// The page reads the timeline to show the counters; a click on the stage skips to the end.

const DIE_SIZE = 46;
// The die stands above the building glyph, where the payout plaque was.
const DIE_LIFT = 52;
const ROLL_MS = 1300;
const ROLL_EXTRA_MS = 160;
const STAGGER_MS = 260;
const HOLD_MS = 250;
const FLY_MS = 800;
const TAIL_MS = 500;
const FLOAT_MS = 700;
// How many faces the die shows before it lands, at least.
const MIN_FLIPS = 9;
const HOP_HEIGHT = 30;

type TDie = {
  key: string;
  at: TPoint;
  faces: TFace[];
  result: number;
  face: TFace;
  start: number;
  land: number;
  fly: number;
  arrive: number;
};

type TGather = { dice: TDie[]; end: number };

type TGatherInput = { key: string; at: TPoint; faces: TFace[]; result: number };

const createGather = (items: TGatherInput[]): TGather => {
  const dice = items
    .flatMap((item) => {
      const face = item.faces[item.result];
      return face ? [{ ...item, face }] : [];
    })
    .sort((a, b) => a.at.x - b.at.x || a.at.y - b.at.y)
    .map((item, index): TDie => {
      const start = index * STAGGER_MS;
      const land = start + ROLL_MS + (index % 2) * ROLL_EXTRA_MS;
      const fly = land + HOLD_MS;
      return { ...item, start, land, fly, arrive: fly + FLY_MS };
    });
  const end = Math.max(0, ...dice.map((die) => die.arrive)) + TAIL_MS;
  return { dice, end };
};

// Milliseconds since `running` became true, updated every frame. A preview does not run it.
const useElapsed = (running: boolean) => {
  const preview = usePreview();
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    setElapsed(0);
    if (!running || preview) {
      return undefined;
    }
    const begin = performance.now();
    let id = 0;
    const tick = (now: number) => {
      setElapsed(now - begin);
      id = window.requestAnimationFrame(tick);
    };
    id = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(id);
  }, [running, preview]);
  return elapsed;
};

// The dice whose payout has arrived by `elapsed`.
const arrivedDice = (gather: TGather, elapsed: number) => gather.dice.filter((die) => elapsed >= die.arrive);

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const easeOutCubic = (value: number) => 1 - (1 - value) ** 3;
const easeInOut = (value: number) => (value < 0.5 ? 2 * value * value : 1 - (-2 * value + 2) ** 2 / 2);
const modulo = (value: number, base: number) => ((value % base) + base) % base;

const arcControl = (from: TPoint, to: TPoint): TPoint => ({
  x: (from.x + to.x) / 2,
  y: Math.min(from.y, to.y) - 220,
});

const arcPoint = (from: TPoint, to: TPoint, u: number): TPoint => {
  const control = arcControl(from, to);
  const v = 1 - u;
  return {
    x: v * v * from.x + 2 * v * u * control.x + u * u * to.x,
    y: v * v * from.y + 2 * v * u * control.y + u * u * to.y,
  };
};

const arcD = (from: TPoint, to: TPoint) => {
  const control = arcControl(from, to);
  return `M ${from.x} ${from.y} Q ${control.x} ${control.y} ${to.x} ${to.y}`;
};

const dieCenter = (die: TDie): TPoint => ({ x: die.at.x, y: die.at.y - DIE_LIFT });

// One face of the die: the resource and its amount on top, the contamination below.
const DieFace = ({ face }: { face: TFace | null }) => {
  const half = DIE_SIZE / 2;
  if (!face) {
    return (
      <text x={0} y={7} textAnchor="middle" fontSize={20} fontWeight={800} fill="var(--muted)">
        ?
      </text>
    );
  }
  return (
    <>
      <GlyphAt name={RESOURCES[face.resource].glyph} x={-8} y={-half + 14} size={16} />
      <text x={3} y={-half + 19} fontSize={14} fontWeight={800} fill="var(--ink)">
        {face.amount}
      </text>
      <text x={0} y={half - 8} textAnchor="middle" fontSize={11} fontWeight={800} fill="var(--danger)">
        ☣+{face.contamination}
      </text>
    </>
  );
};

const Die = ({ die, elapsed, done }: { die: TDie; elapsed: number; done: boolean }) => {
  const center = dieCenter(die);
  const local = done ? Number.POSITIVE_INFINITY : elapsed - die.start;
  const rollMs = die.land - die.start;
  const waiting = local < 0;
  const rolling = local >= 0 && local < rollMs;
  const landed = local >= rollMs;
  const sent = done || elapsed >= die.fly;

  let face: TFace | null = null;
  let hop = 0;
  let flip = 1;
  let turn = 0;
  let pop = 1;
  if (rolling) {
    // The face index runs fast at first and slows down: it reaches the result exactly at the landing.
    const progress = local / rollMs;
    const flips = MIN_FLIPS + die.faces.length;
    const run = easeOutCubic(progress) * flips;
    face = die.faces[modulo(die.result - flips + Math.round(run), die.faces.length)] ?? null;
    // The die turns edge-on between two faces, as a cube that rolls over.
    flip = Math.max(0.12, Math.abs(Math.cos(Math.PI * run)));
    hop = HOP_HEIGHT * Math.abs(Math.sin(Math.PI * progress * 3)) * (1 - progress);
    turn = Math.sin(Math.PI * run) * 16 * (1 - progress);
  } else if (landed) {
    face = die.face;
    pop = done ? 1 : 1 + 0.2 * (1 - clamp01((local - rollMs) / 220));
  }

  const half = DIE_SIZE / 2;
  const shadow = 1 - hop / (HOP_HEIGHT * 1.6);
  return (
    <g opacity={sent ? 0.6 : 1}>
      <ellipse
        cx={center.x}
        cy={center.y + half + 4}
        rx={(half - 4) * shadow}
        ry={4 * shadow}
        fill="var(--ink)"
        opacity={waiting ? 0.08 : 0.16}
      />
      <g transform={`translate(${center.x} ${center.y - hop}) rotate(${turn}) scale(${pop} ${pop * flip})`}>
        <rect
          x={-half}
          y={-half}
          width={DIE_SIZE}
          height={DIE_SIZE}
          rx={9}
          fill={waiting ? "var(--soft)" : "var(--paper)"}
          stroke="var(--ink)"
          strokeWidth={landed && !sent ? 3 : 1.75}
          strokeDasharray={waiting ? "4 3" : undefined}
        />
        <DieFace face={face} />
      </g>
    </g>
  );
};

// A token on its way from a die to the resource panel or to the flask.
const Token = ({ from, to, u, face, danger }: { from: TPoint; to: TPoint; u: number; face: TFace; danger: boolean }) => {
  const point = arcPoint(from, to, easeInOut(u));
  return (
    <g>
      <path d={arcD(from, to)} fill="none" stroke={danger ? "var(--danger)" : "var(--ink)"} strokeWidth={1.25} strokeDasharray="5 6" opacity={0.45} />
      <circle
        cx={point.x}
        cy={point.y}
        r={13}
        fill={danger ? "var(--danger-soft)" : "var(--paper)"}
        stroke={danger ? "var(--danger)" : "var(--ink)"}
        strokeWidth={2}
      />
      {danger ? (
        <text x={point.x} y={point.y + 5} textAnchor="middle" fontSize={14} fontWeight={800} fill="var(--danger)">
          ☣
        </text>
      ) : (
        <GlyphAt name={RESOURCES[face.resource].glyph} x={point.x} y={point.y} size={16} />
      )}
    </g>
  );
};

// «+N» that floats up over the counter that has just grown.
const Floater = ({ at, text, age, danger }: { at: TPoint; text: string; age: number; danger: boolean }) => {
  const share = clamp01(age / FLOAT_MS);
  return (
    <text
      // The contamination floater stands left of the flask tube, the resource one right of the icon.
      x={danger ? at.x - 22 : at.x + 14}
      y={at.y - 20 - share * 26}
      textAnchor={danger ? "end" : "start"}
      fontSize={16}
      fontWeight={800}
      fill={danger ? "var(--danger)" : "var(--ink)"}
      stroke="var(--paper)"
      strokeWidth={4}
      paintOrder="stroke"
      opacity={1 - share}
    >
      {text}
    </text>
  );
};

const GatherLayer = ({ gather, elapsed, done, resourcePoints, flaskPoint }: {
  gather: TGather;
  elapsed: number;
  done: boolean;
  resourcePoints: Record<TResourceId, TPoint>;
  flaskPoint: TPoint;
}) => (
  <svg
    className="box"
    style={{ left: 0, top: 0, width: 1600, height: 900, pointerEvents: "none", zIndex: 29 }}
    viewBox="0 0 1600 900"
    data-guide="roll"
  >
    {gather.dice.map((die) => (
      <Die key={die.key} die={die} elapsed={elapsed} done={done} />
    ))}
    {done
      ? null
      : gather.dice.map((die) => {
          const from = dieCenter(die);
          const flying = elapsed >= die.fly && elapsed < die.arrive;
          const age = elapsed - die.arrive;
          const u = (elapsed - die.fly) / FLY_MS;
          const toResource = resourcePoints[die.face.resource];
          const hasContamination = die.face.contamination > 0;
          return (
            <g key={`t-${die.key}`}>
              {flying ? <Token from={from} to={toResource} u={u} face={die.face} danger={false} /> : null}
              {flying && hasContamination ? <Token from={from} to={flaskPoint} u={u} face={die.face} danger /> : null}
              {age >= 0 && age < FLOAT_MS ? (
                <>
                  <Floater at={toResource} text={`+${die.face.amount}`} age={age} danger={false} />
                  {hasContamination ? (
                    <Floater at={flaskPoint} text={`+${die.face.contamination} ☣`} age={age} danger />
                  ) : null}
                </>
              ) : null}
            </g>
          );
        })}
  </svg>
);

export { GatherLayer, arrivedDice, createGather, useElapsed };
export type { TGather };
