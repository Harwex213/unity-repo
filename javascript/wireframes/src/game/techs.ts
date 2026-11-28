// ---------- Technologies ----------
// The tech tree is a "snowflake": one root, one branch per theme, deeper techs further out.
// - `requires[0]` is the parent on the branch; the tech sits on the spoke of that parent.
//   Every other required tech is a cross-link: one more edge, no effect on the layout.
// - The order of the techs sets the order of the branches around the root (clockwise from the top)
//   and the order of the forks inside a branch.
// - `learned`: the techs the player has at the start of the wireframe.

type TTechGlyph =
  | "root"
  | "spear"
  | "sword"
  | "halberd"
  | "helmet"
  | "sling"
  | "bow"
  | "arrow"
  | "horseshoe"
  | "horse"
  | "brick"
  | "tower"
  | "catapult"
  | "arch"
  | "wheat"
  | "drop"
  | "mill"
  | "cow"
  | "filter"
  | "cross"
  | "flag"
  | "scroll"
  | "book"
  | "star"
  | "flask";

type TTech = {
  id: string;
  label: string;
  cost: number;
  requires: string[];
  glyph: TTechGlyph;
  // What the tech gives, 1–2 plain sentences for the side panel.
  description: string;
  learned?: boolean;
};

const TECH_ROOT = "survival";

const TECHS: TTech[] = [
  { id: TECH_ROOT, label: "Выживание", cost: 0, requires: [], glyph: "root", learned: true, description: "Начало дерева, изучено с первого хода. Даёт деревню, ферму и лесопилку." },
  // Military: melee.
  { id: "spears", label: "Копья", cost: 8, requires: [TECH_ROOT], glyph: "spear", learned: true, description: "Копейщики в твердыне. Дёшево и надёжно против конницы." },
  { id: "swords", label: "Мечи", cost: 18, requires: ["spears"], glyph: "sword", description: "Мечники: больше урона в ближнем бою, чем у копейщиков." },
  { id: "halberds", label: "Алебарды", cost: 30, requires: ["swords"], glyph: "halberd", description: "Алебардщики. Сильны против тяжёлой кавалерии." },
  { id: "knighthood", label: "Рыцарство", cost: 48, requires: ["halberds"], glyph: "helmet", description: "Рыцари — лучшие бойцы ближнего боя. Нужны 2 солдата на рыцаря." },
  // Military: ranged, with the fork to cavalry.
  { id: "slings", label: "Пращи", cost: 8, requires: [TECH_ROOT], glyph: "sling", description: "Пращники: первые бойцы дальнего боя. Бьют до того, как враг подойдёт." },
  { id: "archery", label: "Стрельба из лука", cost: 20, requires: ["slings"], glyph: "bow", description: "Лучники: дальность 2 гекса. Открывает здание «Стрельбище»." },
  { id: "longbow", label: "Длинный лук", cost: 34, requires: ["archery"], glyph: "arrow", description: "Длинный лук: дальность лучников +1 гекс." },
  { id: "stables", label: "Конюшни", cost: 24, requires: ["slings"], glyph: "horseshoe", description: "Здание «Конюшни». Даёт лёгкую кавалерию для разведки." },
  { id: "heavy_cavalry", label: "Тяжёлая кавалерия", cost: 44, requires: ["stables", "longbow"], glyph: "horse", description: "Тяжёлая кавалерия: быстрый прорыв обороны. Нужны конюшни и длинный лук." },
  // Construction.
  { id: "masonry", label: "Каменная кладка", cost: 14, requires: [TECH_ROOT], glyph: "brick", learned: true, description: "Каменные здания и стены. Здания получают +1 HP." },
  { id: "fortification", label: "Фортификация", cost: 28, requires: ["masonry"], glyph: "tower", description: "Здание «Башня» и стены вокруг твердыни. Оборона +2." },
  { id: "ballistics", label: "Баллистика", cost: 42, requires: ["fortification"], glyph: "catapult", description: "Катапульты: урон по зданиям соперника издалека." },
  { id: "aqueduct", label: "Акведуки", cost: 32, requires: ["masonry", "irrigation"], glyph: "arch", description: "Акведук несёт воду к фермам без реки. Еда фермы +1." },
  // Economy.
  { id: "agriculture", label: "Земледелие", cost: 6, requires: [TECH_ROOT], glyph: "wheat", learned: true, description: "Ферма даёт еду. Изучено с начала." },
  { id: "irrigation", label: "Ирригация", cost: 16, requires: ["agriculture"], glyph: "drop", description: "Фермы у воды дают +1 еды." },
  { id: "mills", label: "Мельницы", cost: 26, requires: ["irrigation"], glyph: "mill", description: "Здание «Мельница»: +1 еды у каждой соседней фермы." },
  { id: "husbandry", label: "Скотоводство", cost: 14, requires: ["agriculture"], glyph: "cow", description: "Пастбище на лугах: еда без пашни, нужен 1 рабочий." },
  // Health.
  { id: "filters", label: "Фильтры", cost: 22, requires: [TECH_ROOT], glyph: "filter", description: "Фильтры: заражение гекса растёт на 1 медленнее." },
  { id: "infirmary", label: "Лечебницы", cost: 30, requires: ["filters"], glyph: "cross", description: "Здание «Лечебница»: лечит 1 HP юнита за ход." },
  { id: "quarantine", label: "Карантин", cost: 40, requires: ["infirmary"], glyph: "flag", description: "Карантин: заражение не переходит на соседние гексы." },
  // Science.
  { id: "writing", label: "Письменность", cost: 10, requires: [TECH_ROOT], glyph: "scroll", description: "Письменность: +1 науки за ход с каждой деревни." },
  { id: "alchemy", label: "Алхимия", cost: 28, requires: ["writing", "filters"], glyph: "flask", description: "Алхимия: мана из заражённых гексов. Нужны фильтры." },
  { id: "education", label: "Образование", cost: 20, requires: ["writing"], glyph: "book", description: "Здание «Университет»: +2 науки за ход." },
  { id: "astronomy", label: "Астрономия", cost: 36, requires: ["education"], glyph: "star", description: "Здание «Обсерватория»: наука и разведка дальних гексов." },
];

export { TECHS, TECH_ROOT };
export type { TTech, TTechGlyph };
