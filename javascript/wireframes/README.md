# Остров: интерактивные вайрфреймы

Interactive wireframes of the game Ostrov: a graph of pages and every page of the game
as a clickable wireframe. Each page has a «? Гид» button: a step tour over its numbered elements.

The app replaces the static «Ostrov 11 - Карта страниц» document of `design-docs`.

## Commands

```sh
npm install
npm run dev         # dev server on a free port (see the console)
npm run build       # production bundle in dist/
npm run typecheck   # tsc --noEmit
npm run snapshot    # PNGs of the default set in .snapshots/
npm run snapshot -- --scheme=both "/phase-build?open=hex-card@build-card"
```

## Links

Hash routing: `#/` is the graph, `#/main`, `#/new-game`, `#/continue`, `#/network`, `#/settings`,
`#/game-start`, `#/phase-build`, `#/phase-resources`, `#/phase-movement`, `#/phase-battle`.

- `?guide=<n>` opens the guide at step n, e.g. `#/phase-build?guide=13`.
- `?open=<action>` opens an on-action part, e.g. `#/phase-build?open=hex-card` (an empty hex)
  or `#/phase-build?open=building-card` (a farm).

## Contamination

Every hex holds at most 20 points of contamination, the same for every biome.
A hex shows it as «☣ X/20», never in percent. A face of a building's die adds its points to the hex.
The island flask counts points of the whole island (0..1000, marks 250/500/800).
