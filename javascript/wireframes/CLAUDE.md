# wireframes

Interactive wireframes of the game Ostrov: TypeScript + React 19, bundled with rspack.
A home page shows the graph of pages; every page is a clickable wireframe with a guide tour.
UI texts are in Russian; code, comments and identifiers are in English.

## Structure

| path | what |
| --- | --- |
| `src/app.tsx`, `src/main.tsx` | hash router: `#/<page>` opens a page, unknown paths show the graph |
| `src/pages/<id>/index.tsx` | one page: its layout and state; exports `page: TPage` |
| `src/pages/<id>/steps.ts` | the guide steps of the page (data, not code of the guide) |
| `src/pages/<id>/*.tsx` | parts used only by this page (modals, panels) |
| `src/pages/registry.ts` | the list of pages; the home graph is the first |
| `src/pages/home/graph.ts` | nodes and arrows of the home graph |
| `src/common/` | shared wireframe primitives: stage, controls, glyphs, guide, page shell, router, theme |
| `src/game/` | shared game parts: data (biomes, buildings, factions), hex math, island, HUD, hex cards |
| `scripts/snapshot.mjs` | renders hash routes to PNG with headless Chromium |

- A page imports from `src/common/`, `src/game/` and its own folder. It never imports another page.
  (The home page imports `registry.ts` to draw live miniatures of the pages.)
- A part used by two pages moves into `src/game/` (game HUD) or `src/common/` (generic).
- Every page is designed on 1600 × 900 stage units (`STAGE`), scaled to fit the window height.
  Coordinates are named constants in stage units.
- On a wide window the stage grows in width (up to `STAGE.maxWidth`); the 1600-wide design area stays centered.
  A rect with `anchor: "left" | "right"` sticks to that edge of the window, `"stretch"` grows with the width
  (`Box` applies it; the HUD rects in `src/game/hud.tsx` set it). A layer over the whole stage uses `.stage-fill`.

## Look

Wireframe style: light fills, dark ink outlines, one plain sans font, grayscale.
Color only with meaning: `--danger` (contamination, danger), `--good` (HP, good), `--guide` (the guide).
Colors are CSS variables in `src/styles.css`, redefined for the dark scheme.
Glyphs are inline SVG in `src/common/glyphs.tsx`; no game sprites.
Contamination of a hex is «☣ X/20» (`CONTAMINATION_MAX`), never percent.

## How to add a page

1. Create `src/pages/<id>/index.tsx` with a component and
   `const page: TPage = { id, path: "/<id>", title, Component, steps, alwaysTag }`.
   `alwaysTag` is «всю фазу» on phase pages and «на экране» elsewhere.
2. Add it to `PAGES` in `src/pages/registry.ts`.
3. Add a node to `NODES` and its arrows to `EDGES` in `src/pages/home/graph.ts`.
4. Add the page to `DEFAULT_SHOTS` in `scripts/snapshot.mjs`.

## How to add guide steps

- Mark the element with `data-guide="<name>"` (`Box`, `Button` and `Field` take a `guide` prop).
- Add a step to `steps.ts`: `{ target: "<name>", name, text, kind: "always" | "action", action? }`.
  Texts come from `docs/spec/ui-phase-*.html`, 1–3 sentences.
- An on-action element (tooltip, card, modal) needs `action`. The page handles it in
  `usePageAction((action) => { close transient parts; open the one the action names })`.
  The same action works as a link: `#/<page>?open=<action>`.
- Keyboard listeners use `useKeydown`, timers use `useInterval`: both are off in the miniatures of the graph.

## Commands

```sh
npm run dev
npm run typecheck
npm run build
npm run snapshot                                   # the default set → .snapshots/*.png
npm run snapshot -- [--scheme=light|dark|both] "<route>[@name]" ...
npm run snapshot -- --size=2560x1300 --suffix=-wide  # the default set in a wide window
```

After a change, run `npm run typecheck`, `npm run build` and a snapshot of the changed pages, and look at the PNGs.
