# ostrov-links-prototype

An editor of the links between biomes, buildings and resources of Ostrov.
It answers two questions:

- On which biome can a building stand?
- What does the work shift of a building give?

Stack: React + Rspack + TypeScript + `@preact/signals-react`.
The data and the architecture come from `javascript/ostrov-prototype`.

## Model

In the resource phase the workers of every building work one shift ("рабочая смена").
The shift ends with one of five outcomes, each with the same chance: крайне плохая, плохая, обычная, хорошая, отличная.
Power can raise the worst outcome.

A building with a shift (`hasShift: true`) has:

- `validBiomesForBuilding`: the biomes that can host the building.
- `production`: one row for every resource. A row has `resourceId`, a number for every outcome and a condition `biomes`: the resource comes only on these biomes. `null` means any biome of the building.
- `contamination`: a number for every outcome.

A building without a shift raises the production of the buildings nearby or fights enemies; its design intention says which. It has only `validBiomesForBuilding`.

The resources: food, stone, wood, population, mechanisms, microprocessors, science, electricity, mana.
The first numbers are drafts: the old dice of the prototype (four base faces and the middle biome face), sorted from the smallest to the biggest.

## Screens

The toolbar has six top-level tabs: Здания, Технологии, Негативные ивенты, Юниты, Фракции, Артефакты.
The URL hash keeps the tab and the selected item, so a reload opens the same screen:
`#/buildings/building/farm`, `#/buildings/module/greenhouse`, `#/technologies/mining`, `#/negative-events`, `#/units/knight`, `#/units/wolf`, `#/factions/helios`, `#/artifacts/bone_crown`.

**Здания**. Three columns, like Технологии:

- On the left, the buildings by name, then the modules by name. A building shows the icons of the resources it gives.
- In the middle, the graph: a board with a card for every building (green) and every module (blue). A card shows the name and the design intention. Drag a card to move it. Click a card to select it. An arrow from one card to another sets the order. Every card has two pins: the in pin on the left side and the out pin on the right side. Drag from the out pin to another card to draw an arrow to that card; drag from the in pin to draw an arrow from that card. While you drag, the arrow snaps to the pin of the card under the pointer. An arrow is a Bézier curve from an out pin to an in pin. A link lights up under the pointer; a double click removes it. The ✕ in the panel removes it too.
- On the right, the selected item. A building shows the technology, the design intention, the work shift and 16 biome cards. The shift is a table: a row for every resource and a row of contamination, a column for every outcome and the average. Under a resource row, the chips set the condition: "Любой биом" or the chosen biomes. A biome card has the checkbox "can build here" and the icons of the resources the shift gives on that biome. A building without a shift shows only the biome cards. A module shows the design intention and its rules. The data lives in `src/core/buildings.ts` and `src/core/modules.ts`.

Every building and every module has a design intention: one sentence on why it exists. The sentences come from the hand-drawn design map.

**Технологии**. Three columns: the list of technologies (sorted by science), the technology tree, and the panel of the selected technology. The tree is a board, like the passive tree of Path of Exile: drag a node to move it, click to select, Shift + click to link the selected technology with another one or to remove the link. The panel shows the picture, the short and the full description, the science cost, the building or the module the technology opens and the linked technologies. Every building and every module of the graph needs exactly one technology: 24 technologies, 15 for the buildings and 9 for the modules. A module's technology costs a bit more than the technology of the card with an arrow into the module. The data lives in `src/core/technologies.ts`, the pictures in `src/assets/technologies/` (720×480 JPEG), the layout of the tree in `data/tech-tree.json`. The icon of a technology is the icon of its building or module for now.

**Артефакты**. One page without a list, like "Негативные ивенты": all seven artifacts are cards in a grid, grouped by source. Five come from the bosses, one each, and two from special enemy buildings (Вражеский маяк, Вражеская кузня). Each card shows the icon, the effect and where the player takes the artifact; a click on the boss opens it in "Юниты". A link `#/artifacts/<id>` highlights that card and scrolls to it. The data lives in `src/core/artifacts.ts`.

**Фракции**. Two columns: the list of the factions and the card of the selected one. Three factions are in the design: Игрок (the units of the player, no logo), Гелиос (hostile from the start; six units of the arcology Нексус: Дрон-страж, Штурмовой андроид, Импульсный стрелок, Страж Эгиды, Скиммер, Солнечный перехватчик) and Твари (the creatures of the wild islands, hostile to everyone). Дети Корней, Лазурный Конкордат, Алый Прилив, Белая Искра and Железный Предел are TBD: they sit at the end of the list with a badge and take no units. The card shows the banner, the name, the attitude to the player, the slogan (none yet) and a short description. Under the card are all units with a checkbox: a checked unit is in this faction. A check moves the unit from its old faction. A config row with a faction in TBD keeps the default faction of the unit. Every unit is in exactly one faction, so to remove a unit, choose another faction for it. The unit card has the same choice; both places show the same data. The config version keeps it as `faction` of every row. The data and the banners come from `ostrov-prototype`, except Игрок (no data yet) and Твари (generated with Codex); they live in `src/core/factions.ts`.

**Негативные ивенты**. One page without a list: 27 event cards in a grid, grouped by what they hit. A card shows the icon, the name, the effect and whom the event reaches. The kinds come from the design map: resources, the cost of buildings, the cost of technologies, weaker units, madmen, contaminated hexes, stopped buildings, a paralysed island and a raid of flying creatures. Three global events hit every player: two through the place on the world map, one through the global hexes. N marks a number the design has not set yet. The data lives in `src/core/negative-events.ts`; the icons were generated with Codex.

**Юниты**. Three columns: the list, the star and the panel of the selected unit. There is one list of units: the old enemies are units of the faction Твари now. The list is grouped by faction; a unit moves to another group when its faction changes. The star is a board with two triangles. Five corners carry a stat: Скорость атаки, ХП, Дальность атаки, Урон, Скорость передвижения. The sixth corner has no name. Drag a unit toward the stats it is good at. Experiment: the place sets these five stats. A stat is at the max of its bounds at its corner and at the min at the farthest corner of the star. The toggle left of a stat name turns on the override: the stat is then set by hand, and the config keeps it in `override` of the unit. A unit cannot leave the star: the middle of its circle stays inside the two triangles. The panel shows the picture, the status, the faction and the stats. The status is ГОТОВ or НЕ ГОТОВ; a new unit is НЕ ГОТОВ. The list shows the status as a badge, and the config keeps it as `status` of the unit (`ready` or `not_ready`). The checkbox "Босс" next to the status marks any unit as a boss. The list shows a boss with the badge БОСС. The config keeps the flag as `boss` of the unit (`true` or `false`). The five bosses of Твари are bosses by default. A creature of the raids also shows where it appears, and a boss shows its artifact. The data lives in `src/core/units.ts`, the star in `src/core/unit-star.ts`.

There are five bosses, from difficulty 1 to 5: Матка роя, Болотный левиафан, Костяной король, Мать ночи, Повелитель Мора. The prototype has only the last one; the other four are new. Each boss has its own lair and keeps one artifact.

Every stat of a unit is a whole number, edited with a slider and a number field:

| stat | unit |
| --- | --- |
| Урон | damage of one hit |
| Дальность атаки | 100 is one hex step; 100 is melee |
| Скорость атаки | hits per minute |
| ХП | hit points |
| Скорость передвижения | per second; 100 is one hex step |
| Размер | a building is 100 |

Способ передвижения is a choice: пешком, верхом, по воздуху. "МИН / МАКС" opens a modal with the ends of every slider. All units share one set of bounds. A value outside the bounds stays as it is, and the card warns about it. The combat numbers come from `ostrov-prototype/src/core/units.ts` (seconds between hits and hex steps, turned into whole numbers). Size and movement are new. The config version keeps them under `combat`.

## Boards

A board is a canvas with zoom and pan: the wheel or a trackpad pinch zooms around the cursor, dragging the background pans, a double click on the background or "Вписать" shows everything.
The layout of a board is a file in git: `data/buildings-graph.json`, `data/tech-tree.json` and `data/units-star.json`.
So the layout survives a restart of the dev server and reaches other machines through git.

- `npm run dev` serves `/data/<board>.json` from disk. A drag or a new link or arrow sends the layout back with POST, and the dev server writes the file (`scripts/boards.mjs`). One node and one link per line keeps the git diff short.
- The build copies `data/` into `dist/`. There the boards are read-only.
- The middleware reads `scripts/boards.mjs` once, when the dev server starts. Restart `npm run dev` after a change in that file.
- A building, module, technology or unit missing from the file appears in a column right of the other nodes.

## Config versions

The editable numbers live in config versions: the work shifts and biomes of the buildings and, under `combat`, the stats and the factions of the units and the slider bounds. An old version with `combat.enemies` still opens: its enemies become units.
A version is a file `data/configs/<n>.json` in git. `n` is a whole number from 1. `data/configs/index.json` lists the versions.

- The select "Конфиг" in the toolbar picks the version. The browser remembers the choice; without it the newest version opens.
- Every edit is written to the selected version: the dev server saves the file 0.4 s after the last change. The status left of the select shows "Сохранено", "Сохраняю…", "Только чтение" or "Ошибка".
- "+ Новая версия" copies the selected version into the next number and selects the copy.
- The first start creates version 1. The old editor kept the edits in `localStorage`; the first start moves them into version 1, or into a new version when versions already exist, and clears the old keys. Without old edits, version 1 gets the values of the prototype.
- The build copies `data/configs/` into `dist/`. There the versions are read-only.
- The middleware is `scripts/configs.mjs`. Restart `npm run dev` after a change in that file.

A version file:

```json
{
  "format": "ostrov-links",
  "configTemplateVersion": 1,
  "buildings": [
    {
      "id": "farm",
      "validBiomesForBuilding": ["grassland", "plains"],
      "production": [
        { "resourceId": "food", "biomes": null, "values": { "terrible": 1, "bad": 3, "normal": 3, "good": 3, "excellent": 5 } }
      ],
      "contamination": { "terrible": 0, "bad": 0, "normal": 0, "good": 0, "excellent": 1 }
    }
  ]
}
```

`format` marks the file as a config of this editor: the editor and the dev server refuse a file without it. `configTemplateVersion` repeats the number of the file. The file also has `combat`. A building or a unit missing from the file keeps the value of the prototype.

Each item of `buildings` has the shape of `buildings[]` in the game config of `javascript/ostrov-config`.

## Commands

Run every command in `javascript/ostrov-links-prototype/`.

```bash
npm install         # install dependencies
npm run dev         # rspack dev server on a free port
npm run build       # bundle into dist/
npm run typecheck   # tsc --noEmit
```

## Layers

| path | role |
| --- | --- |
| `src/core/` | pure data and logic: catalogs, link operations, export and import |
| `src/store/` | signal slices; the only mutable state |
| `src/domain/` | actions written as `(store, ...args)`, bound in `registry-creator.ts` |
| `src/ui/` | React components; they read signals and call registry actions |
| `data/` | board layouts and config versions, written by the dev server, kept in git |
| `scripts/` | the dev-server middleware that reads and writes `data/` |
