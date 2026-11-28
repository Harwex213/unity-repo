import acidRainIcon from "../assets/events/acid-rain.png";
import barracksFeverIcon from "../assets/events/barracks-fever.png";
import batSwarmIcon from "../assets/events/bat-swarm.png";
import blackoutIcon from "../assets/events/blackout.png";
import boilerBurstIcon from "../assets/events/boiler-burst.png";
import buildersStrikeIcon from "../assets/events/builders-strike.png";
import cursedHexIcon from "../assets/events/cursed-hex.png";
import dampPowderIcon from "../assets/events/damp-powder.png";
import deadCalmIcon from "../assets/events/dead-calm.png";
import deadWaterIcon from "../assets/events/dead-water.png";
import falseTheoryIcon from "../assets/events/false-theory.png";
import fortuneSlotIcon from "../assets/events/fortune-slot.png";
import horsePlagueIcon from "../assets/events/horse-plague.png";
import jammedEngineIcon from "../assets/events/jammed-engine.png";
import libraryFireIcon from "../assets/events/library-fire.png";
import mothMigrationIcon from "../assets/events/moth-migration.png";
import nightOfNightmaresIcon from "../assets/events/night-of-nightmares.png";
import powerSurgeIcon from "../assets/events/power-surge.png";
import ratPlagueIcon from "../assets/events/rat-plague.png";
import rustBloomIcon from "../assets/events/rust-bloom.png";
import sporeBloomIcon from "../assets/events/spore-bloom.png";
import toolShortageIcon from "../assets/events/tool-shortage.png";
import toxicStormIcon from "../assets/events/toxic-storm.png";
import toxicVeinIcon from "../assets/events/toxic-vein.png";
import warehouseCollapseIcon from "../assets/events/warehouse-collapse.png";
import windShiftIcon from "../assets/events/wind-shift.png";
import workersRiotIcon from "../assets/events/workers-riot.png";
import type { TNegativeEvent, TNegativeEventCategory, TNegativeEventId, TNegativeEventScope } from "./types";

/**
 * 27 negative events. The kinds come from the design map: an event hits the resources,
 * the cost of buildings or technologies, the units, makes madmen, contaminates hexes,
 * stops buildings, paralyses the island or calls flying creatures. A global event hits
 * every player through the world map or the global hexes. The numbers are not set yet: N.
 */

const CATEGORY_LABELS: Readonly<Record<TNegativeEventCategory, string>> = {
  resources: "Ресурсы",
  build_cost: "Стоимость построек",
  tech_cost: "Стоимость технологий",
  units: "Ослабление юнитов",
  madness: "Сумасшедшие",
  contamination: "Заражение гексов",
  shutdown: "Остановка зданий",
  paralysis: "Паралич острова",
  air_raid: "Налёт воздушных тварей",
  global: "Глобальные эффекты",
};

const EVENT_CATEGORIES = Object.keys(CATEGORY_LABELS) as TNegativeEventCategory[];

const SCOPE_LABELS: Readonly<Record<TNegativeEventScope, string>> = {
  player: "Бьёт по одному игроку",
  map: "Бьёт по всем игрокам через местоположение на карте",
  global_hexes: "Бьёт по всем игрокам через глобальные гексы",
};

const NEGATIVE_EVENTS: readonly TNegativeEvent[] = [
  {
    id: "rat_plague",
    label: "Крысиное нашествие",
    category: "resources",
    scope: "player",
    description: "Крысы съедают N% еды на складе.",
    icon: ratPlagueIcon,
  },
  {
    id: "warehouse_collapse",
    label: "Обвал склада",
    category: "resources",
    scope: "player",
    description: "Склад рушится: игрок теряет N камня и N дерева.",
    icon: warehouseCollapseIcon,
  },
  {
    id: "rust_bloom",
    label: "Ржавая плесень",
    category: "resources",
    scope: "player",
    description: "Ржавчина портит N механизмов на складе.",
    icon: rustBloomIcon,
  },
  {
    id: "power_surge",
    label: "Скачок напряжения",
    category: "resources",
    scope: "player",
    description: "Сгорают N микропроцессоров и весь запас электричества.",
    icon: powerSurgeIcon,
  },
  {
    id: "tool_shortage",
    label: "Нехватка инструментов",
    category: "build_cost",
    scope: "player",
    description: "N ходов постройка зданий стоит на N% дороже.",
    icon: toolShortageIcon,
  },
  {
    id: "builders_strike",
    label: "Забастовка строителей",
    category: "build_cost",
    scope: "player",
    description: "N ходов здания и модули стоят на N% дороже: строители требуют доплату.",
    icon: buildersStrikeIcon,
  },
  {
    id: "library_fire",
    label: "Пожар в библиотеке",
    category: "tech_cost",
    scope: "player",
    description: "Сгорают записи учёных: N ходов технологии стоят на N% больше науки.",
    icon: libraryFireIcon,
  },
  {
    id: "false_theory",
    label: "Ложная теория",
    category: "tech_cost",
    scope: "player",
    description: "Учёные ушли по ложному пути: следующая технология стоит на N науки больше.",
    icon: falseTheoryIcon,
  },
  {
    id: "barracks_fever",
    label: "Лихорадка в казармах",
    category: "units",
    scope: "player",
    description: "N ходов у юнитов на N% меньше ХП.",
    icon: barracksFeverIcon,
  },
  {
    id: "damp_powder",
    label: "Отсыревший порох",
    category: "units",
    scope: "player",
    description: "N ходов стрелки наносят на N% меньше урона.",
    icon: dampPowderIcon,
  },
  {
    id: "horse_plague",
    label: "Падёж лошадей",
    category: "units",
    scope: "player",
    description: "N ходов конница движется на N% медленнее.",
    icon: horsePlagueIcon,
  },
  {
    id: "fortune_slot",
    label: "Прокрут слота фортуны",
    category: "madness",
    scope: "player",
    description: "Слот фортуны срывается: N жителей становятся сумасшедшими.",
    icon: fortuneSlotIcon,
  },
  {
    id: "night_of_nightmares",
    label: "Ночь кошмаров",
    category: "madness",
    scope: "player",
    description: "После ночи кошмаров N жителей сходят с ума.",
    icon: nightOfNightmaresIcon,
  },
  {
    id: "spore_bloom",
    label: "Безумные споры",
    category: "madness",
    scope: "player",
    description: "Грибные споры летят по острову: каждый житель с шансом N% становится сумасшедшим.",
    icon: sporeBloomIcon,
  },
  {
    id: "acid_rain",
    label: "Кислотный дождь",
    category: "contamination",
    scope: "player",
    description: "На N случайных гексов острова падает N заражения.",
    icon: acidRainIcon,
  },
  {
    id: "toxic_vein",
    label: "Прорыв токсичной жилы",
    category: "contamination",
    scope: "player",
    description: "Под зданием прорывается жила: гекс и его соседи получают N заражения.",
    icon: toxicVeinIcon,
  },
  {
    id: "dead_water",
    label: "Мёртвая вода",
    category: "contamination",
    scope: "player",
    description: "Вода отравлена: гексы с фермами и водонапорными башнями получают N заражения.",
    icon: deadWaterIcon,
  },
  {
    id: "workers_riot",
    label: "Бунт рабочих",
    category: "shutdown",
    scope: "player",
    description: "Рабочие бастуют: N случайных зданий не работают N ходов.",
    icon: workersRiotIcon,
  },
  {
    id: "boiler_burst",
    label: "Взрыв котла",
    category: "shutdown",
    scope: "player",
    description: "Котёл взрывается: здание с самой большой сменой не работает N ходов.",
    icon: boilerBurstIcon,
  },
  {
    id: "blackout",
    label: "Обесточка",
    category: "shutdown",
    scope: "player",
    description: "Сеть падает: здания, которым нужно электричество, не работают N ход.",
    icon: blackoutIcon,
  },
  {
    id: "dead_calm",
    label: "Мёртвый штиль",
    category: "paralysis",
    scope: "player",
    description: "Ветер стих: остров не двигается N ходов.",
    icon: deadCalmIcon,
  },
  {
    id: "jammed_engine",
    label: "Заклинивший двигатель",
    category: "paralysis",
    scope: "player",
    description: "Двигатель острова заклинило: остров стоит, пока игрок не заплатит N механизмов.",
    icon: jammedEngineIcon,
  },
  {
    id: "bat_swarm",
    label: "Стая летучих мышей",
    category: "air_raid",
    scope: "player",
    description: "Огни острова приманили стаю: на остров нападают N летучих мышей.",
    icon: batSwarmIcon,
  },
  {
    id: "moth_migration",
    label: "Миграция моли",
    category: "air_raid",
    scope: "player",
    description: "Моль летит на свет: на остров нападают N моли.",
    icon: mothMigrationIcon,
  },
  {
    id: "toxic_storm",
    label: "Токсичный шторм",
    category: "global",
    scope: "map",
    description: "Шторм идёт по карте: все острова в его клетке и в соседних клетках получают N заражения.",
    icon: toxicStormIcon,
  },
  {
    id: "wind_shift",
    label: "Смена воздушных течений",
    category: "global",
    scope: "map",
    description: "Течения меняются: все острова сдвигаются на N клеток карты в одну сторону.",
    icon: windShiftIcon,
  },
  {
    id: "cursed_hex",
    label: "Порча глобального гекса",
    category: "global",
    scope: "global_hexes",
    description: "Глобальный гекс проклят: все игроки, которые на нём стоят, получают на N% меньше ресурсов.",
    icon: cursedHexIcon,
  },
];

const EVENT_BY_ID = new Map(NEGATIVE_EVENTS.map((event) => [event.id, event]));

const getNegativeEvent = (id: TNegativeEventId) => {
  const event = EVENT_BY_ID.get(id);
  if (!event) {
    throw new Error(`Unknown negative event: ${id}`);
  }

  return event;
};

const isNegativeEventId = (value: unknown): value is TNegativeEventId => {
  return typeof value === "string" && EVENT_BY_ID.has(value as TNegativeEventId);
};

export { CATEGORY_LABELS, EVENT_CATEGORIES, getNegativeEvent, isNegativeEventId, NEGATIVE_EVENTS, SCOPE_LABELS };
