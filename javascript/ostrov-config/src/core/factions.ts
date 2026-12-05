import azureConcordatIcon from "../assets/factions/azure_concordat.png";
import childrenOfRootsIcon from "../assets/factions/children_of_roots.png";
import crimsonTideIcon from "../assets/factions/crimson_tide.png";
import heliosIcon from "../assets/factions/helios.png";
import ironFrontierIcon from "../assets/factions/iron_frontier.png";
import whiteSparkIcon from "../assets/factions/white_spark.png";
import azureConcordatBanner from "../assets/factions/large/azure_concordat.png";
import childrenOfRootsBanner from "../assets/factions/large/children_of_roots.png";
import crimsonTideBanner from "../assets/factions/large/crimson_tide.png";
import heliosBanner from "../assets/factions/large/helios.png";
import ironFrontierBanner from "../assets/factions/large/iron_frontier.png";
import whiteSparkBanner from "../assets/factions/large/white_spark.png";
import beastsIcon from "../assets/factions/beasts.png";
import beastsBanner from "../assets/factions/large/beasts.png";
import type { TFaction, TFactionId } from "./types";

/**
 * The factions of the island world. Three are in the design now: Игрок, Гелиос
 * and Твари. Дети Корней, Лазурный Конкордат, Алый Прилив, Белая Искра and
 * Железный Предел are TBD: they stay in the list, but no unit can join them.
 * The texts and the banners of the six old factions come from
 * `javascript/ostrov-prototype/src/core/factions.ts`. Игрок and Твари are new.
 * Игрок has no logo.
 * `lore` keeps the full text of the design map. The design has no slogans yet.
 */
const FACTIONS: readonly TFaction[] = [
  {
    id: "player",
    label: "Игрок",
    attitude: null,
    isTbd: false,
    description: "Юниты, которых нанимает и водит в бой игрок.",
    lore: null,
    icon: null,
    banner: null,
  },
  {
    id: "children_of_roots",
    label: "Дети Корней",
    attitude: null,
    isTbd: true,
    description:
      "Союз независимых племён, живущих на разных островах. По уровню развития ближе всего к стартовой позиции игрока. Между племенами нет полного единства: с одними можно дружить, пока другие нападают.",
    lore: {
      paragraphs: [
        "Союз независимых племён, живущих на разных островах. По уровню развития ближе всего к стартовой позиции игрока.",
      ],
      bullets: [
        "Селятся в grassland, forrest, rainforest и swamp.",
        "Хорошо добывают еду и быстро увеличивают население.",
        "Используют охотников, копейщиков, шаманов и приручённых животных.",
        "Могут передвигаться по лесам без штрафов.",
        "Строят деревни, святилища, фермы и лесные мастерские.",
        "Не любят шахты, вырубку лесов и промышленное загрязнение.",
        "Между их племенами нет полного единства: с одними можно дружить, пока другие будут нападать.",
      ],
      strength: "численность.",
      weakness: "примитивное оружие и отсутствие тяжёлых укреплений.",
    },
    icon: childrenOfRootsIcon,
    banner: childrenOfRootsBanner,
  },
  {
    id: "azure_concordat",
    label: "Лазурный Конкордат",
    attitude: null,
    isTbd: true,
    description:
      "Богатая федерация портовых городов, которая контролирует торговлю между островами. Конкордат предпочитает покупать территории и союзников, а не захватывать их.",
    lore: {
      paragraphs: ["Богатая федерация портовых городов, контролирующая торговлю между островами."],
      bullets: [
        "Селится на побережьях, равнинах и возле утёсов.",
        "Строит порты, рынки, склады, верфи и торговые фактории.",
        "Получает бонусы от небесных маршрутов и торговли ресурсами.",
        "Использует быстрые корабли, морскую пехоту и наёмников.",
        "Предпочитает покупать территории и союзников, а не захватывать их.",
        "Может вводить торговую блокаду и перекупать нейтральные поселения.",
        "Продаёт игроку редкие ресурсы и информацию о мире.",
      ],
      strength: "деньги, флот и дипломатия.",
      weakness: "слабая сухопутная армия и зависимость от портов.",
    },
    icon: azureConcordatIcon,
    banner: azureConcordatBanner,
  },
  {
    id: "iron_frontier",
    label: "Железный Предел",
    attitude: null,
    isTbd: true,
    description:
      "Суровое государство шахтёров, инженеров и заводских городов. Для него остров — это прежде всего залежи ресурсов. Предел загрязняет соседние гексы и портит отношения с туземцами.",
    lore: {
      paragraphs: [
        "Суровое государство шахтёров, инженеров и заводских городов. Для него остров — это прежде всего залежи ресурсов.",
      ],
      bullets: [
        "Селится в hills, mountains, badlands и возле volcano.",
        "Быстро добывает уголь, железо, медь и другие металлы.",
        "Строит шахты, карьеры, литейные заводы и железные крепости.",
        "Использует тяжёлую пехоту, артиллерию и бронированные машины.",
        "Может истощать месторождения ради временного ускорения производства.",
        "Загрязняет соседние гексы и портит отношения с туземцами.",
        "Охотно покупает еду, но почти никогда не продаёт оружие.",
      ],
      strength: "производство, укрепления и тяжёлая армия.",
      weakness: "нехватка еды, медленное перемещение и загрязнение земель",
    },
    icon: ironFrontierIcon,
    banner: ironFrontierBanner,
  },
  {
    id: "white_spark",
    label: "Белая Искра",
    attitude: null,
    isTbd: true,
    description:
      "Союз учёных, исследователей и изгнанных инженеров. Они пытаются понять древние технологии и происхождение островного мира.",
    lore: {
      paragraphs: [
        "Союз учёных, исследователей и изгнанных инженеров. Они пытаются понять древние технологии и происхождение островного мира.",
      ],
      bullets: [
        "Ищут crater, polar_desert, руины и редкие минералы.",
        "Строят лаборатории, обсерватории и исследовательские станции.",
        "Получают много очков науки от уникальных месторождений.",
        "Используют небольшие армии с экспериментальным оружием.",
        "Могут исследовать гексы на большом расстоянии.",
        "Быстро развиваются, если получают уран, литий и редкоземельные металлы.",
        "Знают больше остальных о сверхразвитом острове-городе.",
      ],
      strength: "технологии, разведка и особые устройства.",
      weakness: "малое население и дорогое производство.",
    },
    icon: whiteSparkIcon,
    banner: whiteSparkBanner,
  },
  {
    id: "crimson_tide",
    label: "Алый Прилив",
    attitude: null,
    isTbd: true,
    description:
      "Объединение пиратских капитанов, беглых рабов, контрабандистов и военных вождей. Единой власти нет: фракцией управляет совет капитанов.",
    lore: {
      paragraphs: ["Объединение пиратских капитанов, беглых рабов, контрабандистов и военных вождей."],
      bullets: [
        "Занимает небольшие острова, бухты и скрытые базы возле cliffs.",
        "Грабит торговые маршруты и прибрежные поселения.",
        "Строит пиратские гавани, тайники, таверны и рынки контрабанды.",
        "Использует дешёвые корабли, налётчиков и диверсантов.",
        "Может захватывать вражеские корабли и воровать ресурсы.",
        "Иногда заключает временные союзы, но легко нарушает договоры.",
        "Единой власти нет: фракцией управляет совет капитанов.",
      ],
      strength: "мобильность, грабежи и внезапные атаки.",
      weakness: "плохая дисциплина, слабые города и внутренние конфликты.",
    },
    icon: crimsonTideIcon,
    banner: crimsonTideBanner,
  },
  {
    id: "helios",
    label: "Гелиос",
    attitude: "Враждебен к игроку с первого хода.",
    isTbd: false,
    description:
      "Один огромный технологический остров-город — Аркология Нексус. Городом управляет древний искусственный интеллект. Жители не вмешиваются в чужие войны, пока остальные фракции не становятся угрозой.",
    lore: {
      paragraphs: [
        "Гелиос представлен одним огромным технологическим островом-городом — Аркологией Нексус (nexus_arcology). Весь остров покрыт зданиями, энергетическими сетями, заводами и оборонительными системами.",
        "Город управляется древним искусственным интеллектом. Его жители считают остальные фракции примитивными и не вмешиваются в их войны, пока те не становятся угрозой.",
      ],
      bullets: [
        "Не основывает новые поселения и не захватывает обычные острова.",
        "Начинает с открытыми технологиями высшего уровня.",
        "Имеет энергетические щиты, дронов, боевых роботов и авиацию.",
        "Получает ресурсы из автоматических производственных комплексов.",
        "Может уничтожить обычную армию прямым столкновением.",
        "Контролирует спутники и видит почти всю карту.",
        "Периодически требует дань или забирает редкие ископаемые.",
        "Атакует только нарушителей своей территории и слишком развитые державы.",
      ],
      strength: "абсолютно всё — технологии, оборона и армия.",
      weakness: "зависимость от единого энергетического ядра и центрального ИИ.",
    },
    icon: heliosIcon,
    banner: heliosBanner,
  },
  {
    id: "beasts",
    label: "Твари",
    attitude: "Враждебны ко всем, и к игроку тоже. С Тварями нельзя договориться: только драться.",
    isTbd: false,
    description:
      "Чудовища диких островов: стаи хищников, нежить и порченые создания. У Тварей нет городов и вождей. Они живут в логовах и нападают на соседей набегами, а логово держит один из пяти боссов.",
    lore: {
      paragraphs: [
        "Твари — не народ, а сама дикая и порченая природа островов. Они не строят поселений и не торгуют. Они плодятся в логовах и выходят набегами на ближайшие острова.",
      ],
      bullets: [
        "Живут в логовах на диких островах: в болотах, пещерах, руинах и мёртвых лесах.",
        "Нападают набегами. Сила набега растёт с ходом игры и с токсичностью вокруг.",
        "Каждым логовом правит босс: Матка роя, Болотный левиафан, Костяной король, Мать ночи или Повелитель Мора.",
        "Используют стаи зверей, нежить, летучих тварей и чудовищ.",
        "Не ведут переговоров и не держат союзов ни с кем.",
        "Убитый босс оставляет артефакт.",
      ],
      strength: "число, натиск и разнообразие чудовищ.",
      weakness: "нет экономики и тактики: без босса стая рассыпается.",
    },
    icon: beastsIcon,
    banner: beastsBanner,
  },
];

const FACTION_BY_ID = new Map(FACTIONS.map((faction) => [faction.id, faction]));

const getFaction = (id: TFactionId) => {
  const faction = FACTION_BY_ID.get(id);
  if (!faction) {
    throw new Error(`Unknown faction: ${id}`);
  }

  return faction;
};

const isFactionId = (value: unknown): value is TFactionId => {
  return typeof value === "string" && FACTION_BY_ID.has(value as TFactionId);
};

/** The factions a unit can join. */
const ACTIVE_FACTIONS = FACTIONS.filter((faction) => !faction.isTbd);

const isActiveFactionId = (value: unknown): value is TFactionId => {
  return isFactionId(value) && !getFaction(value).isTbd;
};

export { ACTIVE_FACTIONS, FACTIONS, getFaction, isActiveFactionId, isFactionId };
