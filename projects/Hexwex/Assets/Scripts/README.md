# Hexwex scripts

Three production assemblies; the dev ones are in `Assets/Dev` (see `Assets/Dev/README.md`). Folders group files by feature, and namespaces follow the
folders under the assembly: `Core/Battle/Sim/CleanupSim.cs` is in
`Hexwex.Core.Battle.Sim`, `View/Ui/Hud.cs` in `Hexwex.View.Ui`. The editor
scripts are in `Hexwex.EditorTools`. Rider is told the same in the
`*.csproj.DotSettings` files next to the project: `Assets`, `Scripts` and the
assembly's own folder are not part of a namespace.

A folder is never named like a type it holds or a type its namespace sees
(`Globe` holds `World`, `Slot` holds `ToxicSlot`, `Cameras` keeps clear of
`UnityEngine.Camera`): C# would read the name as the namespace.

Every file holds one type, named like the file. A class too big for one file
is a `partial` class split by concern into `Class.Part.cs` files next to it,
for example `GameSession.Build.cs` or `CleanupSim.Combat.cs`. Fields and
shared state stay in the main file `Class.cs`.

## Core — the rules (`Hexwex.Core`, no UnityEngine)

| Folder | What is in it |
|---|---|
| `Common` | Seeded random (`Rng`, `JsMath`), noise, hex maths (`HexMath`, `Axial`), a small JSON reader (`Json`) |
| `Model` | The game state's data: `Player`, `HexTile`, `ResourcePool`, faces, costs, ids and enums |
| `Catalog` | Fixed tables of the spec: biomes, buildings (with the Ostrov config, `BuildingConfig`, and the bar's tree, `BuildingGroups`), resources, technologies, factions |
| `Island` | Island growth (`IslandGen`), population, stronghold and structure hp, build rules |
| `Island/Forge` | The island generator's engine (`IslandForge`) and its recipes |
| `Economy` | The tax phase: dice (`HexDie`), plans, payouts (`Tax`, `TaxPlan`) |
| `Economy/Slot` | The toxicity slot machine and its symbols, effects and spins |
| `Globe` | The globe (`WorldGen`, `World`, `WorldCell`), scouting and flight rules, trail events |
| `Battle` | Unit rosters (`Units`, `Unit`, `Enemy`) and the shatter skill |
| `Battle/Level` | Building a clear-phase level (`CleanupLevel`) and its specs |
| `Battle/Sim` | The real-time battle (`CleanupSim` and its partials), physics, fog, attaching islands, results |
| `Session` | `GameSession` (one game, split by phase), game over, rival AI, the guide |
| `Localization` | `Loc`, the text service, and `StringTable`, the CSV tables it reads |

## View — what is on screen (`Hexwex.View`)

| Folder | What is in it |
|---|---|
| `Root` | `GameRoot`, the scene's controller, split into tools, turn, world and battle parts |
| `Cameras` | `CameraRig` |
| `Island` | The island in 3D: `IslandView`, hex meshes, the generated-islands file format (`IslandSetFile`), `Props` (scenery and structures), building life, build and debris animations |
| `Battle` | The battle in 3D: `BattleView` (islands, units, shots, effects, fog) and `FigurePose` |
| `Globe` | The globe: `GlobeView` |
| `Ui` | The HUD (`Hud` and its partials), the main menu, the learning guide |
| `Localization` | `LocBoot`: loads the text tables before the first scene |
| `Catalog` | `BuildingConfigBoot`: lays the Ostrov config over the buildings, and `modules.json` over the modules, before the first scene |

## Editor (`Hexwex.EditorTools`)

Model import and scene setup helpers, `BuildingConfigEditorBoot` (the Ostrov config import), and `DevBoundary`, the build check that keeps dev scenes out of release builds.

## Dev — not the game

Dev scenes, sandboxes and tools (the island generator among them) live in
`Assets/Dev`, in the `Hexwex.Dev` and `Hexwex.Dev.Editor` assemblies. Production
never references them. The rules and the workflow are in `Assets/Dev/README.md`.

## Buildings, units and the Ostrov config

The numbers of the buildings and the units come from the Ostrov config editor
(`javascript/ostrov-config`, `data/configs/<n>.json`). The game reads a copy,
`Assets/Resources/Config/buildings.json`; the menu **Hexwex → Import Ostrov
Config** copies the newest version over it. `BuildingConfigBoot` lays it over
`Buildings` and `Units` before the first scene, and `BuildingConfigEditorBoot` does the same in
the Editor and whenever the copy changes.

- **A work shift is a die.** The five outcomes of a shift (terrible … excellent) are
  equally likely, so each outcome is a face: the row's amount, with the outcome's
  contamination as toxicity. A row with biomes works only on them; `null` is every
  biome of the building. Such a die has no biome face, so every face costs the same
  power to choose.
- **Resources.** `mechanisms` are the game's hammers. A resource the game does not
  have yet (`electricity`, `microprocessors`) is left out with a warning in the
  console.
- **What the code keeps.** The ids (`BuildingId`, `StructureKind` in the same
  order), the prices, the hit points and the trophy flag. The observatory has no shift
  in the config, so it keeps the prototype's scouting die. Before a config is
  installed, the prototype's dice stand.
- **Units** (`UnitConfig`, the `combat` part). Hit points, damage, range, speed, attack
  speed and movement come from the config: 100 is one hex step, and the attack speed is
  hits per minute. The class, the upkeep and the projectile stay in `Units`. The size,
  the faction and the status are not used yet. A unit the game does not have is left out
  with a warning.
- **A new building** of the config needs its id in `BuildingId` and `StructureKind`,
  a price in `Buildings`, a name in `building.csv`, a group and an icon in
  `Resources/Icons`. Until it has a model and rules it is a **mock**: a simple figure
  on a grey plinth (`Props.Structures`), a "mock" badge on its card, and the generated
  islands leave it out. A building without production stands and rolls nothing.
- **Groups.** The building bar is a tree: a row of tabs per level and the cards of the
  chosen group. The tree is `BuildingGroups.Default`, or `catalog.groups` of the config
  (`{ "id", "parent", "label", "buildings": [ids] }`). A building no group lists ends
  up in "Other". Group names are `building_group.<id>` in `building.csv`.

## Modules

A building has slots for modules (`BuildingModule`). A module pays an income every tax
phase, adds to the roll of a building beside a building with the same module, or defends
its building in battle. The rules are in `Island/ModuleRules`, the actions in
`GameSession.Modules.cs`, the panel in `Ui/Hud.Modules.cs`.

- **The numbers** are in `Assets/Resources/Config/modules.json`, edited by hand. It is not
  part of `buildings.json`: the Ostrov import overwrites that file, and the Ostrov config
  has no modules yet. `slotsPerBuilding`, `disperseCost` and `wildChance` are for the whole
  game. A module has a `cost`, the buildings it `requires` on the island, the buildings it
  does not fit (`notIn`), and what it gives: `income`, `contamination` (points, as on a face),
  `synergy`, `attack` or `mine` (100 of range is one hex step).
- **A module works while its building works**: without workers it gives nothing. A building
  holds one module of a kind. The modules live in `HexTile.Modules` and go with the building.
- **The mad** (`wild`) build the Hedonistic Paradise themselves when a build phase opens.
  The game does not house the mad yet, so they count as spread evenly over the buildings.
- **A mock module** gives nothing the game knows: the dynamo's electricity. It is listed as
  "coming soon", and works as soon as `BuildingConfig.ResourceOf` knows the resource.
- **A new module** needs its id in `ModuleId`, a row in `modules.json`, a name and a
  description in `module.csv` and an icon in `Resources/Icons`.

## Text and localization

No player-facing text lives in the code. Code asks for text by key through
`Hexwex.Core.Localization.Loc`, and the text is in the CSV tables of
`Assets/Resources/Localization`, one column per language:

```
key,ru,en
build.no_resources,"Не хватает ресурсов на «{0}»",
```

| Call | Use |
|---|---|
| `Loc.T("hud.to_globe")` | A plain text |
| `Loc.F("build.no_resources", building.Label)` | A text with `{0}`, `{1}`… filled in |
| `Loc.Count("battle.island_attached", hexes, label)` | A count with the noun in the right form: reads `key.one`, `key.few`, `key.many`; `{0}` is the number |
| `Loc.Lines("faction.helios.lore")` | A multi-line text as bullets |

- **Catalogs** (biomes, buildings, factions, techs, units, resources, slot and
  trail events, guide cards) keep their data in code; their texts are
  properties that read `<kind>.<key>.<field>`, e.g. `biome.forrest.name`.
- **Russian is the source language.** Every key has Russian text. Another
  language falls back to Russian for any cell it leaves empty, so a table can
  be translated a bit at a time. The `en` column is there and empty.
- **Adding a language** is a column: add `de` to the header of every table, give
  it a `language.name` (the language named in itself, e.g. "Deutsch") and fill in
  the rest. The main menu's language picker offers every column, even an empty
  one, and the choice is kept in `PlayerPrefs` (`hexwex.language`); without one,
  the system language is used. A switch rebuilds the menu and the HUD at once.
- **Editing text** needs no code change: edit the CSV in a spreadsheet or a text
  editor. The Editor reloads the tables when a CSV changes.
- **What may stay in code:** comments, debug logs, exception messages, GameObject
  names and USS class names. None of them reach the player.
- **Kept honest by tests** (`LocalizationTests`): no Russian string literal in
  `Assets/Scripts`, every key the code asks for has Russian text, every catalog
  text resolves, and a translation has the same keys and `{n}` placeholders as
  the Russian.
