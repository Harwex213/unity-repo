import { useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Glyph } from "../common/glyphs";
import { PageContext } from "../common/page-context";
import { Box } from "../common/stage";
import { Bar, Button, CloseButton, InfoHint, Modal, SectionTitle } from "../common/ui";
import {
  BIOMES,
  BUILDINGS,
  CONTAMINATION_MAX,
  CONTAMINATION_NO_FOOD,
  RESOURCES,
  SHIFT_NAMES,
  buildingsForBiome,
  canAfford,
  facesOn,
} from "./data";
import { HUD } from "./hud";
import { BiomeHex } from "./island-view";
import { MODULE_SLOTS, VILLAGE_CAPACITY } from "./island";
import { MODULE_BY_ID, modulesFor, startingModules } from "./modules";
import type { TBuilding, TCost, TFace, TPool, TSectionId } from "./data";
import type { TIslandHex } from "./island";
import type { TModule, TModuleId } from "./modules";

// The hex card that slides in from the right: the biome window for an empty hex
// and the building window for a hex with a building.
// The building window is put together from sections (design-docs, ostrov-buildings/sections.ts):
// header, modules, launch of population growth, workers, population, resources, passive and active defense,
// plus the army and soil cleansing of the stronghold (population-and-units, the army section).

// ---------- Small parts ----------

const Contamination = ({ value, width = 150 }: { value: number; width?: number }) => (
  <div className="row" style={{ gap: 8 }}>
    <span className="biohazard danger bold" style={{ fontSize: 15 }}>
      ☣
    </span>
    <Bar value={value} max={CONTAMINATION_MAX} kind="contamination" width={width} />
    <span className="num bold danger small">
      {value}/{CONTAMINATION_MAX}
    </span>
  </div>
);

const ResourceValue = ({ face, size = "normal" }: { face: Pick<TFace, "resource" | "amount">; size?: "normal" | "small" }) => (
  <span className="row" style={{ gap: 3 }}>
    <Glyph name={RESOURCES[face.resource].glyph} size={size === "small" ? 14 : 18} />
    <span className={size === "small" ? "small bold num" : "bold num"}>{face.amount}</span>
  </span>
);

const ContaminationValue = ({ value, prefix = "", max }: { value: number; prefix?: string; max?: number }) => (
  <span className="bold num danger small" style={{ whiteSpace: "nowrap" }}>
    <span className="biohazard">☣</span> {prefix}
    {value}
    {max ? `/${max}` : ""}
  </span>
);

// A face of a die: what it pays and how much contamination it adds to the hex.
const FaceChip = ({ face }: { face: TFace }) => (
  <span
    className="row"
    style={{ gap: 3, padding: "1px 4px", border: "1px solid var(--line)", borderRadius: 5, background: "var(--paper)" }}
  >
    <ResourceValue face={face} size="small" />
    <ContaminationValue value={face.contamination} prefix="+" />
  </span>
);

const CostLine = ({ cost }: { cost: TCost }) => (
  <span className="row small" style={{ gap: 8 }}>
    <ResourceValue face={{ resource: "stone", amount: cost.stone }} size="small" />
    <ResourceValue face={{ resource: "wood", amount: cost.wood }} size="small" />
    <ResourceValue face={{ resource: "hammers", amount: cost.hammers }} size="small" />
  </span>
);

// `hint` goes to the right end of the title line (an InfoHint).
const Section = ({ title, children, guide, hint }: { title: string; children: ReactNode; guide?: string; hint?: ReactNode }) => (
  <div className="panel-soft" style={{ padding: "8px 10px 10px", background: "var(--panel)" }} data-guide={guide}>
    <SectionTitle>
      {title}
      {hint}
    </SectionTitle>
    <div style={{ marginTop: 8 }}>{children}</div>
  </div>
);

// ---------- Side panel ----------

const SidePanel = ({ children, guide, onClose }: { children: ReactNode; guide: string; onClose: () => void }) => (
  <Box rect={HUD.card} className="panel slide-in" guide={guide} style={{ zIndex: 20, boxShadow: "var(--shadow)" }}>
    <CloseButton onClick={onClose} />
    <div style={{ position: "absolute", inset: 0, overflowY: "auto", padding: "14px 14px 14px" }}>
      <div className="col" style={{ gap: 8 }}>
        {children}
      </div>
    </div>
  </Box>
);

const CardHeader = ({ hex, title, subtitle, hp }: {
  hex: TIslandHex;
  title: string;
  subtitle: string;
  hp?: { value: number; max: number };
}) => (
  <div className="row" style={{ alignItems: "flex-start", gap: 12, paddingRight: 34 }} data-guide="card-header">
    <BiomeHex biome={hex.biome} size={40} building={hex.building} />
    <div className="col" style={{ gap: 5, flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
      <div className="small muted">{subtitle}</div>
      {hp ? (
        <div className="row" style={{ gap: 8 }}>
          <span className="tiny bold" style={{ width: 15 }}>
            HP
          </span>
          <Bar value={hp.value} max={hp.max} kind="hp" width={150} />
          <span className="num bold small good">
            {hp.value}/{hp.max}
          </span>
        </div>
      ) : null}
      <Contamination value={hex.contamination} />
    </div>
  </div>
);

// ---------- Empty hex: the biome window ----------

const EmptyHexCard = ({ hex, pool, onBuild, onClose }: {
  hex: TIslandHex;
  pool: TPool;
  onBuild?: (building: TBuilding) => void;
  onClose: () => void;
}) => {
  const biome = BIOMES[hex.biome];
  const options = buildingsForBiome(hex.biome);
  const dead = hex.contamination >= CONTAMINATION_MAX;
  return (
    <SidePanel guide="hex-card" onClose={onClose}>
      <CardHeader hex={hex} title={biome.label} subtitle={`Пустой гекс · ${hex.q}, ${hex.r}`} />
      <div className="small">{biome.description}</div>
      {dead ? (
        <div className="small bold danger">Гекс мёртв: заражение достигло {CONTAMINATION_MAX}/{CONTAMINATION_MAX}.</div>
      ) : hex.contamination > CONTAMINATION_NO_FOOD ? (
        <div className="small bold danger">
          Заражение выше {CONTAMINATION_NO_FOOD}/{CONTAMINATION_MAX}: еду здесь не вырастить.
        </div>
      ) : null}
      <Section title="ЧТО ПОСТРОИТЬ" guide="what-to-build">
        <div className="tiny muted" style={{ marginBottom: 6 }}>
          Здания для этого биома, лучшие первыми. Грани кубика: ресурс и сколько заражения грань добавит гексу.
        </div>
        {options.length === 0 ? <div className="small muted">На этом биоме ничего не построить.</div> : null}
        <div className="col" style={{ gap: 8 }}>
          {options.map((building) => {
            const affordable = canAfford(pool, building.cost);
            const noFood = building.yields === "food" && hex.contamination > CONTAMINATION_NO_FOOD;
            return (
              <div key={building.id} style={{ borderTop: "1px solid var(--line)", paddingTop: 7 }}>
                <div className="row">
                  <Glyph name={building.glyph} size={24} />
                  <span className="bold">{building.label}</span>
                  <span className="spacer" />
                  <CostLine cost={building.cost} />
                  <Button
                    size="small"
                    disabled={!onBuild || !affordable || dead || noFood}
                    title={onBuild ? undefined : "Строить можно в фазе строительства"}
                    onClick={() => onBuild?.(building)}
                  >
                    Построить
                  </Button>
                </div>
                <div className="row" style={{ flexWrap: "wrap", gap: 3, marginTop: 5 }}>
                  {facesOn(building, hex.biome).map((face, index) => (
                    <FaceChip key={index} face={face} />
                  ))}
                </div>
                {noFood ? <div className="tiny danger">Еда здесь не вырастет: заражение выше {CONTAMINATION_NO_FOOD}/{CONTAMINATION_MAX}</div> : null}
                {affordable ? null : <div className="tiny danger">Не хватает ресурсов</div>}
              </div>
            );
          })}
        </div>
      </Section>
    </SidePanel>
  );
};

// ---------- Building window ----------

type TBuildingHandlers = {
  freePeople: number;
  canLaunch?: boolean;
  launched?: boolean;
  soilCleanseUsed?: boolean;
  onWorkers?: (workers: number) => void;
  onSoldiers?: (soldiers: number) => void;
  // The resources of the player: the module window checks the cost against them. Without it every module is affordable.
  pool?: TPool;
  // A module was built in a free slot; the page takes its cost from the pool.
  onModule?: (module: TModule) => void;
  onLaunch?: () => void;
  onSoilCleanse?: () => void;
};

const MODULE_TILE = 56;

const moduleTileStyle = {
  width: MODULE_TILE,
  height: MODULE_TILE,
  borderRadius: 8,
  cursor: "pointer",
  padding: 0,
  display: "grid",
  placeItems: "center",
} as const;

// Built modules are tiles that open the module window; a free slot is a dashed «+» that opens the list to build.
const ModulesSection = ({ built, onOpen, onAdd }: {
  built: TModuleId[];
  onOpen: (slot: number) => void;
  onAdd: () => void;
}) => (
  <Section title="МОДУЛИ" guide="modules-section">
    <div className="row" style={{ gap: 10 }}>
      {Array.from({ length: MODULE_SLOTS }, (_, index) => {
        const id = built[index];
        return id ? (
          <button
            key={index}
            type="button"
            className="module-tile"
            onClick={() => onOpen(index)}
            title={MODULE_BY_ID[id].label}
            style={{ ...moduleTileStyle, border: "1.5px solid var(--ink)" }}
          >
            <Glyph name="module" size={32} />
          </button>
        ) : (
          <button
            key={index}
            type="button"
            className="module-tile"
            onClick={onAdd}
            title="Добавить модуль"
            style={{ ...moduleTileStyle, border: "1.5px dashed var(--ink)", fontSize: 26 }}
          >
            +
          </button>
        );
      })}
    </div>
  </Section>
);

// The lines of what a module does, from its fields.
const moduleEffects = (module: TModule, building: TBuilding) => {
  const lines: ReactNode[] = [];
  if (module.shiftBonus) {
    lines.push(
      <span className="row" style={{ gap: 4 }}>
        каждая смена: +<ResourceValue face={{ resource: building.yields, amount: module.shiftBonus }} size="small" />
      </span>,
    );
  }
  if (module.everyTurn) {
    lines.push(
      <span className="row" style={{ gap: 4 }}>
        каждый ход: +<ResourceValue face={{ resource: module.everyTurn.resource, amount: module.everyTurn.amount }} size="small" />
      </span>,
    );
  }
  if (module.mineAttack) {
    lines.push(
      <span className="row" style={{ gap: 4 }}>
        <Glyph name="mine-trap" size={14} /> уровень атаки мин +{module.mineAttack}
      </span>,
    );
  }
  if (module.contamination) {
    lines.push(
      <span className="row" style={{ gap: 4 }}>
        заражение каждый ход: <ContaminationValue value={module.contamination} prefix="+" />
      </span>,
    );
  }
  return lines;
};

const ModuleInfoModal = ({ module, building, slot, onClose }: {
  module: TModule;
  building: TBuilding;
  slot: number;
  onClose: () => void;
}) => (
  <Modal title={module.label} onClose={onClose} width={440} guide="module-modal">
    <div className="row" style={{ alignItems: "flex-start", gap: 14, marginTop: 10 }}>
      <div className="panel" style={{ ...moduleTileStyle, cursor: "default", flex: "none" }}>
        <Glyph name="module" size={32} />
      </div>
      <div className="col" style={{ gap: 6 }}>
        <div className="small muted">
          {module.auto ? "Появился сам" : "Построен"} · слот {slot + 1} из {MODULE_SLOTS} · здание «{building.label}»
        </div>
        <div>{module.description}</div>
      </div>
    </div>
    <div className="panel-soft col" style={{ gap: 6, padding: "8px 10px", marginTop: 12 }}>
      <SectionTitle>ЧТО ДАЁТ</SectionTitle>
      {moduleEffects(module, building).map((line, index) => (
        <div key={index} className="small">
          {line}
        </div>
      ))}
    </div>
    {module.auto ? null : (
      <div className="row small muted" style={{ marginTop: 10 }}>
        <span>Цена постройки:</span>
        <CostLine cost={module.cost} />
      </div>
    )}
    <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
      <Button onClick={onClose}>Закрыть</Button>
    </div>
  </Modal>
);

// Why a module cannot be built now, or null.
const moduleProblem = (module: TModule, built: TModuleId[], pool?: TPool) => {
  if (built.includes(module.id)) return "Уже построен";
  if (built.length >= MODULE_SLOTS) return "Нет свободных слотов";
  if (pool && !canAfford(pool, module.cost)) return "Не хватает ресурсов";
  return null;
};

const ModuleAddModal = ({ building, built, pool, onBuild, onClose }: {
  building: TBuilding;
  built: TModuleId[];
  pool?: TPool;
  onBuild?: (module: TModule) => void;
  onClose: () => void;
}) => {
  const options = modulesFor(building.id).filter((module) => !module.auto);
  return (
    <Modal title="Новый модуль" onClose={onClose} width={520} guide="module-add-modal">
      <div className="small muted">
        Здание «{building.label}» · свободно слотов: {MODULE_SLOTS - built.length} из {MODULE_SLOTS}
      </div>
      {options.length === 0 ? <div className="small muted" style={{ marginTop: 10 }}>Для этого здания модулей нет.</div> : null}
      <div className="col" style={{ gap: 8, marginTop: 10 }}>
        {options.map((module) => {
          const problem = onBuild ? moduleProblem(module, built, pool) : "Строить можно в фазе строительства";
          return (
            <div key={module.id} style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
              <div className="row" style={{ alignItems: "flex-start" }}>
                <Glyph name="module" size={24} />
                <div className="col" style={{ gap: 2, flex: 1, minWidth: 0 }}>
                  <span className="bold">{module.label}</span>
                  <span className="tiny muted">{module.effect}</span>
                </div>
                <CostLine cost={module.cost} />
                <Button size="small" disabled={problem !== null} onClick={() => onBuild?.(module)}>
                  Построить
                </Button>
              </div>
              {problem ? (
                <div className={problem === "Не хватает ресурсов" ? "tiny danger" : "tiny muted"} style={{ textAlign: "right", marginTop: 2 }}>
                  {problem}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
        <Button onClick={onClose}>Закрыть</Button>
      </div>
    </Modal>
  );
};

const LaunchSection = ({ canLaunch, launched, onLaunch }: { canLaunch?: boolean; launched?: boolean; onLaunch?: () => void }) => (
  <Section title="ДЕРЕВНЯ" guide="launch-section">
    <Button variant="primary" disabled={!canLaunch || launched} onClick={onLaunch} style={{ width: "100%" }}>
      {launched ? "✓ Запущена" : "▶ Запустить"}
    </Button>
    <div className="small muted" style={{ marginTop: 6 }}>
      {canLaunch
        ? "Сама кубик не бросает. Без запуска не даёт жителей"
        : "Сама кубик не бросает. Запуск — в фазе сбора ресурсов, раз в фазу"}
    </div>
  </Section>
);

// The workers button switches its label; it keeps the width of the longer label.
const WORKER_LABELS = ["Снять", "Назначить"];

const WorkersSection = ({ hex, freePeople, onWorkers }: {
  hex: TIslandHex;
  freePeople: number;
  onWorkers?: (workers: number) => void;
}) => (
  <Section title="РАБОЧИЕ" guide="workers-section">
    <div className="row">
      <Glyph name="population" size={22} />
      <span className="num" style={{ fontSize: 17 }}>
        {hex.workers}/1 —{" "}
        {hex.workers > 0 ? <b className="good">работает</b> : <b className="danger">не работает</b>}
      </span>
      <span className="spacer" />
      <Button
        size="small"
        reserve={WORKER_LABELS}
        disabled={hex.workers === 0 && freePeople === 0}
        onClick={() => onWorkers?.(hex.workers > 0 ? 0 : 1)}
      >
        {hex.workers > 0 ? "Снять" : "Назначить"}
      </Button>
    </div>
    <div className="tiny muted" style={{ marginTop: 4 }}>Здание работает только с полным штатом.</div>
  </Section>
);

const PopulationSection = ({ hex }: { hex: TIslandHex }) => (
  <Section title="НАСЕЛЕНИЕ" guide="population-section">
    <div className="row">
      <Glyph name="population" size={22} />
      <span style={{ fontSize: 17 }}>
        живёт {hex.residents} / вмещает {VILLAGE_CAPACITY}
      </span>
    </div>
    <div className="row" style={{ gap: 6, marginTop: 8 }}>
      {Array.from({ length: VILLAGE_CAPACITY }, (_, index) => (
        <div
          key={index}
          style={{
            flex: 1,
            height: 12,
            borderRadius: 3,
            border: "1px solid var(--ink)",
            background: index < hex.residents ? "var(--muted)" : "var(--paper)",
          }}
        />
      ))}
    </div>
  </Section>
);

const ArmySection = ({ hex, freePeople, onSoldiers }: {
  hex: TIslandHex;
  freePeople: number;
  onSoldiers?: (soldiers: number) => void;
}) => (
  <Section title="АРМИЯ" guide="army-section">
    <div className="row">
      <Glyph name="soldier" size={24} />
      <span className="bold good num" style={{ fontSize: 19 }}>
        {hex.soldiers}
      </span>
      <span className="muted">· свободны: {freePeople}</span>
    </div>
    <div className="row" style={{ marginTop: 8 }}>
      <Button size="small" disabled={hex.soldiers === 0} onClick={() => onSoldiers?.(hex.soldiers - 1)}>
        − Распустить
      </Button>
      <Button size="small" disabled={freePeople === 0} onClick={() => onSoldiers?.(hex.soldiers + 1)}>
        + Призвать
      </Button>
    </div>
    <div className="small muted" style={{ marginTop: 6 }}>
      Вся армия идёт в бой в фазе зачистки. Солдат ест 2 еды за ход.
    </div>
  </Section>
);

// The shift outcomes from the best to the worst, with the biome already counted,
// and under a line what the building pays every turn without a roll.
const ResourcesSection = ({ building, hex }: { building: TBuilding; hex: TIslandHex }) => {
  const tone = (index: number) => {
    if (index < 2) return { fill: "var(--good-soft)", color: "var(--good)" };
    if (index > 2) return { fill: "var(--danger-soft)", color: "var(--danger)" };
    return { fill: "var(--paper)", color: "var(--ink)" };
  };
  return (
    <Section title="РЕСУРСЫ" guide="resources-section">
      {building.shifts.length > 0 ? (
        <>
          <div className="tiny muted" style={{ marginBottom: 6 }}>
            Смены с учётом биома «{BIOMES[hex.biome].label}»
          </div>
          <div className="col" style={{ gap: 4 }}>
            {building.shifts.map((shift, index) => {
              const { fill, color } = tone(index);
              return (
                <div
                  key={index}
                  className="row"
                  style={{
                    height: 25,
                    padding: "0 8px",
                    borderRadius: 4,
                    border: `1.25px solid ${color}`,
                    background: fill,
                  }}
                >
                  <span style={{ color, fontWeight: index === 0 || index === 4 ? 800 : 500 }} className="small">
                    {SHIFT_NAMES[index]}
                  </span>
                  <span className="spacer" />
                  <span style={{ width: 46 }}>
                    <ResourceValue face={{ resource: building.yields, amount: shift.amount }} size="small" />
                  </span>
                  <span style={{ width: 38, textAlign: "right" }}>
                    <ContaminationValue value={shift.contamination} />
                  </span>
                </div>
              );
            })}
          </div>
        </>
      ) : building.id === "stronghold" ? (
        <>
          <div className="tiny muted" style={{ marginBottom: 6 }}>
            Кубик твердыни одинаков на любом биоме: грань добавляет гексу столько заражения, сколько платит.
          </div>
          <div className="row" style={{ flexWrap: "wrap", gap: 4 }}>
            {building.baseFaces.map((face, index) => (
              <FaceChip key={index} face={face} />
            ))}
          </div>
        </>
      ) : null}
      <div style={{ borderTop: "1px solid var(--line)", marginTop: 8, paddingTop: 8 }} className="row">
        <span className="bold">каждый ход:</span>
        <span className="spacer" />
        <span className="row panel-soft" style={{ gap: 12, padding: "4px 10px", background: "var(--paper)" }}>
          <ResourceValue face={{ resource: building.everyTurn.resource, amount: building.everyTurn.amount }} />
          <ContaminationValue value={building.everyTurn.contamination} prefix="+" />
        </span>
      </div>
    </Section>
  );
};

const MINE_ATTACK = 2;

const PassiveDefenseSection = ({ level }: { level: number }) => (
  <Section
    title="ПАССИВНАЯ ОБОРОНА"
    guide="passive-defense-section"
    hint={
      <InfoHint label="Что такое пассивная оборона">
        <b>Мины гекса.</b> Вражеский юнит, который оказался на территории этого гекса, получает урон. Урон равен
        уровню атаки мин: сейчас {level}.
      </InfoHint>
    }
  >
    <div className="row">
      <Glyph name="mine-trap" size={22} />
      <span style={{ fontSize: 16 }}>уровень атаки мин</span>
      <span className="spacer" />
      <span className="panel bold" style={{ padding: "3px 16px", fontSize: 17 }}>
        {level}
      </span>
    </div>
  </Section>
);

const ACTIVE_DEFENSE = [
  { label: "уровень атаки", value: 3 },
  { label: "скорость атаки", value: 1 },
  { label: "дальность атаки", value: 2 },
];

const ActiveDefenseSection = () => (
  <Section title="АКТИВНАЯ ОБОРОНА">
    <div className="row" style={{ gap: 8 }}>
      {ACTIVE_DEFENSE.map((stat) => (
        <div key={stat.label} className="panel" style={{ flex: 1, textAlign: "center", padding: "4px 0" }}>
          <div className="tiny muted">{stat.label}</div>
          <div className="bold" style={{ fontSize: 19 }}>
            {stat.value}
          </div>
        </div>
      ))}
    </div>
  </Section>
);

const SoilCleanseSection = ({ used, onStart }: { used?: boolean; onStart?: () => void }) => (
  <Section title="ОЧИСТКА ПОЧВЫ">
    <div className="small" style={{ marginBottom: 6 }}>
      Раз в ход. Шаг 1: уничтожить один гекс. Шаг 2: выбрать гекс, заражение которого упадёт до 0/{CONTAMINATION_MAX}.
    </div>
    <Button size="small" disabled={used} onClick={onStart}>
      {used ? "Уже чистили в этот ход" : "Очистить почву"}
    </Button>
  </Section>
);

type TModuleModal = { kind: "info"; slot: number } | { kind: "add" } | null;

// The links `?open=module` and `?open=module-add` open a module window over the building card.
// The page opens the card for these actions; the card opens the window once per request.
const MODULE_ACTIONS = ["module", "module-add"];
const handledModuleRequests = new WeakSet<object>();

const BuildingCard = ({ hex, handlers, onClose }: { hex: TIslandHex; handlers: TBuildingHandlers; onClose: () => void }) => {
  // The ids of the built modules by hex. The island keeps only their count, so a mock list stands in until a build.
  const [builtByHex, setBuiltByHex] = useState<Record<string, TModuleId[]>>({});
  const [modal, setModal] = useState<TModuleModal>(null);
  const request = useContext(PageContext);
  const built = builtByHex[hex.key] ?? (hex.building ? startingModules(hex.building, hex.modules) : []);

  // A module window belongs to one hex. This effect runs before the request below, so a link still opens the window.
  useEffect(() => setModal(null), [hex.key]);

  useEffect(() => {
    if (request.preview || !request.action || !MODULE_ACTIONS.includes(request.action) || handledModuleRequests.has(request)) {
      return;
    }
    handledModuleRequests.add(request);
    setModal(request.action === "module" && built.length > 0 ? { kind: "info", slot: 0 } : { kind: "add" });
  }, [request, built.length]);

  if (!hex.building) {
    return null;
  }
  const building = BUILDINGS[hex.building];
  const mineAttack = MINE_ATTACK + built.reduce((sum, id) => sum + (MODULE_BY_ID[id].mineAttack ?? 0), 0);
  const buildModule = (module: TModule) => {
    setBuiltByHex((current) => ({ ...current, [hex.key]: [...built, module.id] }));
    handlers.onModule?.(module);
    setModal(null);
  };
  const section = (id: TSectionId) => {
    switch (id) {
      case "modules":
        return (
          <ModulesSection
            key={id}
            built={built}
            onOpen={(slot) => setModal({ kind: "info", slot })}
            onAdd={() => setModal({ kind: "add" })}
          />
        );
      case "launch":
        return <LaunchSection key={id} canLaunch={handlers.canLaunch} launched={handlers.launched} onLaunch={handlers.onLaunch} />;
      case "workers":
        return <WorkersSection key={id} hex={hex} freePeople={handlers.freePeople} onWorkers={handlers.onWorkers} />;
      case "population":
        return <PopulationSection key={id} hex={hex} />;
      case "army":
        return <ArmySection key={id} hex={hex} freePeople={handlers.freePeople} onSoldiers={handlers.onSoldiers} />;
      case "resources":
        return <ResourcesSection key={id} building={building} hex={hex} />;
      case "passiveDefense":
        return <PassiveDefenseSection key={id} level={mineAttack} />;
      case "activeDefense":
        return <ActiveDefenseSection key={id} />;
      case "soilCleanse":
        return <SoilCleanseSection key={id} used={handlers.soilCleanseUsed} onStart={handlers.onSoilCleanse} />;
    }
  };
  const openModule = modal?.kind === "info" ? built[modal.slot] : undefined;
  return (
    <>
      <SidePanel guide="building-card" onClose={onClose}>
        <CardHeader
          hex={hex}
          title={building.label}
          subtitle={BIOMES[hex.biome].label}
          hp={{ value: hex.hp || building.hp, max: building.hp }}
        />
        {building.sections.map(section)}
      </SidePanel>
      {modal?.kind === "info" && openModule ? (
        <ModuleInfoModal module={MODULE_BY_ID[openModule]} building={building} slot={modal.slot} onClose={() => setModal(null)} />
      ) : null}
      {modal?.kind === "add" ? (
        <ModuleAddModal
          building={building}
          built={built}
          pool={handlers.pool}
          onBuild={handlers.onModule ? buildModule : undefined}
          onClose={() => setModal(null)}
        />
      ) : null}
    </>
  );
};

export { BuildingCard, ContaminationValue, EmptyHexCard, FaceChip, ResourceValue, SidePanel };
export type { TBuildingHandlers };
