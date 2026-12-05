# Dev: everything made to build the game, not the game

The project has two stages side by side on every branch, `main` included:

| | Production | Dev |
|---|---|---|
| What | The game | Sandboxes, generators, debug tools |
| Scenes | `Assets/Scenes` — the build list holds only these | `Assets/Dev/Scenes` — never in a release build |
| Runtime code | `Assets/Scripts/Core`, `Assets/Scripts/View` (`Hexwex.Core`, `Hexwex.View`) | `Assets/Dev/Scripts` (`Hexwex.Dev`) |
| Editor code | `Assets/Scripts/Editor` (`Hexwex.Editor`): the asset pipeline | `Assets/Dev/Editor` (`Hexwex.Dev.Editor`) |
| Assets | `Assets/Art`, `Assets/Resources`, `Assets/UI`… | `Assets/Dev/UI`, `Assets/Dev/<anything>` |
| Ships in a release build | yes | no |

Dev may use production. Production never uses dev.

## What keeps the line

These are checked automatically, not by memory:

- **The compiler.** `Hexwex.Dev` compiles only in the Editor, or in a player build
  when `HEXWEX_DEV` is defined (`defineConstraints`). No production assembly
  references it, so production code that names a dev type does not compile.
- **The build.** `DevBoundary` (in `Assets/Scripts/Editor`) fails a build that
  lists a dev scene unless the build defines `HEXWEX_DEV`. Every build logs whether
  it is a dev or a release build.
- **The tests** (`DevBoundaryTests`):
  - no production assembly references a dev assembly;
  - no production script uses `Hexwex.Dev`;
  - the dev assembly keeps its define constraint;
  - no dev scene is in the build list;
  - `Assets/Dev` has no `Resources` or `StreamingAssets` folder, which Unity ships wherever they are;
  - every script belongs to an assembly, so none escapes into `Assembly-CSharp`.

## Day to day

**A new dev scene.** Use **Hexwex → Dev → New Dev Scene…**. It creates a scene in
`Assets/Dev/Scenes` with the game's camera rig, the island sun and a `DevSceneNote`.
Do not add it to the build list.

**Code for a dev scene.**
- **Runtime code:** put it in `Assets/Dev/Scripts/<Topic>/`, namespace `Hexwex.Dev.<Topic>`.
  Example: `Tools/IslandGeneratorWindow.cs` is `Hexwex.Dev.Tools`.
- **Editor-only code:** put it in `Assets/Dev/Editor/`, namespace `Hexwex.Dev.EditorTools`.
- **Assets:** put style sheets and data in `Assets/Dev/` too, for example `Assets/Dev/UI/IslandGenerator.uss`.

**A dev hook inside a production file.** Sometimes a cheat key or a debug overlay
has to live in production code. Wrap it:

```csharp
#if UNITY_EDITOR || HEXWEX_DEV
    if (Keyboard.current.f9Key.wasPressedThisFrame) { GiveResources(); }
#endif
```

A release build compiles it out, and the code report counts it as dev code. Keep
such blocks small. Anything bigger belongs in `Hexwex.Dev`, reaching the game
through its public API.

**Promoting dev code to production.** When a dev tool turns into a game feature,
for example the game loading generated islands:
1. Move the file from `Assets/Dev/Scripts/…` to `Assets/Scripts/Core|View/…`.
2. Change its namespace to the new folder.
3. Run the tests: `DevBoundaryTests` fails if the promoted code still leans on dev code.

## A dev build

A player with the dev scenes and code, for testers:
1. Add `HEXWEX_DEV` to **Project Settings → Player → Scripting Define Symbols**,
   or better, to a separate Build Profile, so the release profile stays clean.
2. Add the dev scenes you want to that profile's scene list.

The build log states "dev build". A release build, without `HEXWEX_DEV`, refuses
dev scenes and contains no dev code.

## How much dev code there is

**Hexwex → Dev → Code Report** counts lines of code by kind and by assembly, and
lists the scenes. It logs a one-line summary and writes `Docs/code-report.md`.
The kinds:
- production;
- dev, including `#if UNITY_EDITOR / HEXWEX_DEV / DEVELOPMENT_BUILD` blocks in production files;
- editor tooling;
- tests.

To run it with the Editor closed, for CI:

```bash
Unity -batchmode -quit -projectPath projects/Hexwex -executeMethod Hexwex.Dev.EditorTools.CodeReport.WriteFromCommandLine
```

Use it to plan as well as to measure. When a feature is planned, estimate its dev
code next to its production code, such as a sandbox scene or a generator; the report
then shows what was really written. A dev share that keeps growing while
production stands still is the signal to promote a tool, or to delete it.
