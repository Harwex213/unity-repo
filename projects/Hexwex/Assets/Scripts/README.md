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
| `Common` | Seeded random (`Rng`, `JsMath`), noise, hex maths (`HexMath`, `Axial`) |
| `Model` | The game state's data: `Player`, `HexTile`, `ResourcePool`, faces, costs, ids and enums |
| `Catalog` | Fixed tables of the spec: biomes, buildings, resources, technologies, factions |
| `Island` | Island growth (`IslandGen`), population, stronghold and structure hp, build rules |
| `Island/Forge` | The island generator's engine (`IslandForge`) and its recipes |
| `Economy` | The tax phase: dice (`HexDie`), plans, payouts (`Tax`, `TaxPlan`) |
| `Economy/Slot` | The toxicity slot machine and its symbols, effects and spins |
| `Globe` | The globe (`WorldGen`, `World`, `WorldCell`), scouting and flight rules, trail events |
| `Battle` | Unit rosters (`Units`, `Unit`, `Enemy`) and the shatter skill |
| `Battle/Level` | Building a clear-phase level (`CleanupLevel`) and its specs |
| `Battle/Sim` | The real-time battle (`CleanupSim` and its partials), physics, fog, attaching islands, results |
| `Session` | `GameSession` (one game, split by phase), game over, rival AI, the guide |

## View — what is on screen (`Hexwex.View`)

| Folder | What is in it |
|---|---|
| `Root` | `GameRoot`, the scene's controller, split into tools, turn, world and battle parts |
| `Cameras` | `CameraRig` |
| `Island` | The island in 3D: `IslandView`, hex meshes, the generated-islands file format (`IslandSetFile`), `Props` (scenery and structures), building life, build and debris animations |
| `Battle` | The battle in 3D: `BattleView` (islands, units, shots, effects, fog) and `FigurePose` |
| `Globe` | The globe: `GlobeView` |
| `Ui` | The HUD (`Hud` and its partials), the main menu, the learning guide |

## Editor (`Hexwex.EditorTools`)

Model import and scene setup helpers, and `DevBoundary`, the build check that keeps dev scenes out of release builds.

## Dev — not the game

Dev scenes, sandboxes and tools (the island generator among them) live in
`Assets/Dev`, in the `Hexwex.Dev` and `Hexwex.Dev.Editor` assemblies. Production
never references them. The rules and the workflow are in `Assets/Dev/README.md`.
