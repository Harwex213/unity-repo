import assemblyArt from "../assets/technologies/assembly.jpg";
import generatorsArt from "../assets/technologies/generators.jpg";
import horticultureArt from "../assets/technologies/horticulture.jpg";
import marksmanshipArt from "../assets/technologies/marksmanship.jpg";
import psychiatryArt from "../assets/technologies/psychiatry.jpg";
import resonanceArt from "../assets/technologies/resonance.jpg";
import sawingArt from "../assets/technologies/sawing.jpg";
import stoneCrushingArt from "../assets/technologies/stone-crushing.jpg";
import trapsArt from "../assets/technologies/traps.jpg";
import agricultureArt from "../assets/technologies/agriculture.jpg";
import astronomyArt from "../assets/technologies/astronomy.jpg";
import ballisticsArt from "../assets/technologies/ballistics.jpg";
import educationArt from "../assets/technologies/education.jpg";
import electrificationArt from "../assets/technologies/electrification.jpg";
import fortificationArt from "../assets/technologies/fortification.jpg";
import irrigationArt from "../assets/technologies/irrigation.jpg";
import loggingArt from "../assets/technologies/logging.jpg";
import manaConversionArt from "../assets/technologies/mana-conversion.jpg";
import mechanicsArt from "../assets/technologies/mechanics.jpg";
import miningArt from "../assets/technologies/mining.jpg";
import quarantineArt from "../assets/technologies/quarantine.jpg";
import settlementArt from "../assets/technologies/settlement.jpg";
import smithingArt from "../assets/technologies/smithing.jpg";
import survivalArt from "../assets/technologies/survival.jpg";
import { getBuilding } from "./buildings";
import { getModule } from "./modules";
import type { TBuildingId, TModuleId, TTechnology, TTechnologyId, TTechnologyUnlock } from "./types";

type TTechnologyDraft = Omit<TTechnology, "icon">;

/** The building or the module that the technology opens: its label and icon. */
const unlockedCard = (unlock: TTechnologyUnlock) => {
  return unlock.kind === "building" ? getBuilding(unlock.id) : getModule(unlock.id);
};

/** The icon of a technology is the icon of the card it opens, until it gets its own. */
const withIcon = (draft: TTechnologyDraft): TTechnology => ({ ...draft, icon: unlockedCard(draft.unlocks).art });

/**
 * One technology per building and one per module of the buildings graph, sorted by the science they cost.
 * A module's technology costs a bit more than the technology of the card with an arrow into the module.
 * The costs are a draft.
 */
const TECHNOLOGIES: readonly TTechnology[] = (
  [
    {
      id: "survival",
      label: "Выживание",
      art: survivalArt,
      summary: "Первое укрытие для выживших.",
      description:
        "Выжившие собирают укрытие из досок и обломков. Форпост даёт немного ресурса того биома, на котором стоит. С этой технологии начинается игра.",
      science: 0,
      unlocks: { kind: "building", id: "survivors_outpost" },
    },
    {
      id: "horticulture",
      label: "Тепличное дело",
      art: horticultureArt,
      summary: "Еда под стеклом.",
      description:
        "Поселенцы ставят на здание теплицу из старых стёкол. Растения растут в тепле круглый год. Здание с теплицей дополнительно производит еду.",
      science: 5,
      unlocks: { kind: "module", id: "greenhouse" },
    },
    {
      id: "sawing",
      label: "Распиловка",
      art: sawingArt,
      summary: "Брёвна в доски.",
      description:
        "Рабочие ставят на здание пилораму с рядом пил. Пилорама режет брёвна на доски. Здание с пилорамой дополнительно производит дерево.",
      science: 5,
      unlocks: { kind: "module", id: "saw_frame" },
    },
    {
      id: "stone_crushing",
      label: "Дробление камня",
      art: stoneCrushingArt,
      summary: "Камень в щебень.",
      description:
        "Рабочие ставят на здание камнедробилку с железными валами. Дробилка ломает скалы на куски. Здание с камнедробилкой дополнительно производит камень.",
      science: 5,
      unlocks: { kind: "module", id: "stone_crusher" },
    },
    {
      id: "agriculture",
      label: "Земледелие",
      art: agricultureArt,
      summary: "Поля и урожай.",
      description: "Поселенцы распахивают землю и сеют зерно. Ферма производит еду. Еда даёт население.",
      science: 10,
      unlocks: { kind: "building", id: "farm" },
    },
    {
      id: "settlement",
      label: "Оседлость",
      art: settlementArt,
      summary: "Постоянные дома для людей.",
      description:
        "Люди перестают кочевать и строят дома. Деревня производит население. Население работает в зданиях и уходит в армию.",
      science: 10,
      unlocks: { kind: "building", id: "village" },
    },
    {
      id: "logging",
      label: "Лесозаготовка",
      art: loggingArt,
      summary: "Рубка леса.",
      description: "Лесорубы валят деревья и пилят брёвна. Лесопилка производит дерево. Дерево идёт на строительство.",
      science: 15,
      unlocks: { kind: "building", id: "sawmill" },
    },
    {
      id: "mining",
      label: "Горное дело",
      art: miningArt,
      summary: "Добыча камня.",
      description: "Шахтёры добывают камень в горах и холмах. Рудник производит камень. Камень идёт на строительство.",
      science: 15,
      unlocks: { kind: "building", id: "mine" },
    },
    {
      id: "assembly",
      label: "Сборка",
      art: assemblyArt,
      summary: "Детали в механизмы.",
      description:
        "Рабочие собирают механизмы на длинном столе, шаг за шагом. Сборочный цех встаёт в здание. Здание со сборочным цехом дополнительно производит механизмы.",
      science: 20,
      unlocks: { kind: "module", id: "assembly_shop" },
    },
    {
      id: "irrigation",
      label: "Ирригация",
      art: irrigationArt,
      summary: "Вода для полей.",
      description: "Каналы несут воду от башни к полям. Водонапорная башня усиливает производство еды у зданий рядом.",
      science: 25,
      unlocks: { kind: "building", id: "water_tower" },
    },
    {
      id: "mechanics",
      label: "Механика",
      art: mechanicsArt,
      summary: "Шестерни и механизмы.",
      description:
        "Инженеры собирают механизмы из шестерён и пружин. Гильдия масонов производит механизмы. Механизмы идут на строительство.",
      science: 30,
      unlocks: { kind: "building", id: "masons_guild" },
    },
    {
      id: "smithing",
      label: "Кузнечное дело",
      art: smithingArt,
      summary: "Инструменты для мастеров.",
      description:
        "Кузнецы куют инструменты для лесорубов, шахтёров и механиков. Кузница усиливает производство дерева, камня и механизмов у зданий рядом.",
      science: 35,
      unlocks: { kind: "building", id: "forge" },
    },
    {
      id: "education",
      label: "Образование",
      art: educationArt,
      summary: "Школы и учёные.",
      description: "Учёные передают знания ученикам. Университет производит науку. Наука открывает технологии.",
      science: 40,
      unlocks: { kind: "building", id: "university" },
    },
    {
      id: "fortification",
      label: "Фортификация",
      art: fortificationArt,
      summary: "Препятствия для врага.",
      description:
        "Солдаты ставят ежи, натягивают колючую проволоку и закапывают мины. Заграждения мешают врагам двигаться.",
      science: 40,
      unlocks: { kind: "building", id: "barricades" },
    },
    {
      id: "marksmanship",
      label: "Стрелковое дело",
      art: marksmanshipArt,
      summary: "Пушка на крыше.",
      description:
        "Солдаты ставят на крышу здания турель и учатся из неё стрелять. Турель бьёт врагов издалека. Здание с турелью защищает себя само.",
      science: 40,
      unlocks: { kind: "module", id: "turret" },
    },
    {
      id: "traps",
      label: "Ловушки",
      art: trapsArt,
      summary: "Мина у порога.",
      description:
        "Сапёры натягивают проволоку у здания и прячут под ней заряд. Когда враг входит в гекс, растяжка один раз бьёт его, как мина.",
      science: 40,
      unlocks: { kind: "module", id: "tripwire" },
    },
    {
      id: "resonance",
      label: "Резонанс",
      art: resonanceArt,
      summary: "Здания звучат вместе.",
      description:
        "Учёные настраивают резонатор на одну ноту с соседними. Здания рядом с таким же резонатором работают вместе. Резонатор создаёт синергию между ними.",
      science: 45,
      unlocks: { kind: "module", id: "resonator" },
    },
    {
      id: "generators",
      label: "Генераторы",
      art: generatorsArt,
      summary: "Свой ток в каждом здании.",
      description:
        "Инженеры ставят в здание динамо-машину с медными катушками. Машина крутится и даёт ток. Здание с динамо-машиной дополнительно производит электричество.",
      science: 45,
      unlocks: { kind: "module", id: "dynamo" },
    },
    {
      id: "electrification",
      label: "Электрификация",
      art: electrificationArt,
      summary: "Ток в проводах.",
      description:
        "Турбины вырабатывают ток, провода несут его к зданиям. Электростанция производит электричество. Электричество даёт разведку, работу зданиям и активные скиллы.",
      science: 50,
      unlocks: { kind: "building", id: "electric_station" },
    },
    {
      id: "psychiatry",
      label: "Психиатрия",
      art: psychiatryArt,
      summary: "Наблюдение за сумасшедшими.",
      description:
        "Врачи изучают сумасшедших и их притоны. Сумасшедшие сами строят «Гедонистический рай» в зданиях, где живут. Рай всегда даёт гексу токсичность.",
      science: 50,
      unlocks: { kind: "module", id: "hedonistic_paradise" },
    },
    {
      id: "ballistics",
      label: "Баллистика",
      art: ballisticsArt,
      summary: "Стрельба на дальность.",
      description: "Артиллеристы учатся стрелять далеко и точно. Артиллерийская башня бьёт врагов на расстоянии.",
      science: 55,
      unlocks: { kind: "building", id: "artillery_tower" },
    },
    {
      id: "quarantine",
      label: "Карантин",
      art: quarantineArt,
      summary: "Отдельное жильё для сумасшедших.",
      description:
        "Сумасшедших отделяют от остальных за забором. В гетто киберпсихов живут только сумасшедшие. Там они не строят «Гедонистический рай» и дают меньше токсичности.",
      science: 60,
      unlocks: { kind: "building", id: "cyberpsycho_ghetto" },
    },
    {
      id: "astronomy",
      label: "Астрономия",
      art: astronomyArt,
      summary: "Наблюдение за звёздами.",
      description:
        "Телескоп показывает звёзды и потоки маны. Обсерватория усиливает производство науки и маны у зданий рядом.",
      science: 70,
      unlocks: { kind: "building", id: "observatory" },
    },
    {
      id: "mana_conversion",
      label: "Преобразование маны",
      art: manaConversionArt,
      summary: "Мана из недр.",
      description:
        "Машина вытягивает ману из кристаллов в земле. Центральный конвертер производит ману. Мана даёт активные скиллы.",
      science: 80,
      unlocks: { kind: "building", id: "converter" },
    },
  ] satisfies readonly TTechnologyDraft[]
).map(withIcon);

const TECHNOLOGY_BY_ID = new Map(TECHNOLOGIES.map((technology) => [technology.id, technology]));

const getTechnology = (id: TTechnologyId) => {
  const technology = TECHNOLOGY_BY_ID.get(id);
  if (!technology) {
    throw new Error(`Unknown technology: ${id}`);
  }

  return technology;
};

/** The technology that opens the building. Every building has exactly one. */
const technologyFor = (buildingId: TBuildingId) => {
  return TECHNOLOGIES.find(({ unlocks }) => unlocks.kind === "building" && unlocks.id === buildingId);
};

/** The technology that opens the module. Every module has exactly one. */
const technologyForModule = (moduleId: TModuleId) => {
  return TECHNOLOGIES.find(({ unlocks }) => unlocks.kind === "module" && unlocks.id === moduleId);
};

const isTechnologyId = (value: unknown): value is TTechnologyId => {
  return typeof value === "string" && TECHNOLOGY_BY_ID.has(value as TTechnologyId);
};

export { getTechnology, isTechnologyId, technologyFor, technologyForModule, TECHNOLOGIES, unlockedCard };
