import { useMemo, useState } from "react";
import { usePageAction } from "../common/page-context";
import { Button } from "../common/ui";
import { PLAYER_NAMES, STARTING_POOL } from "./data";
import { HexTooltip } from "./hex-tooltip";
import { createPlayerIsland } from "./island";
import { IslandView, hexCenter } from "./island-view";
import type { TPoint } from "../common/geometry";

// A look at the island of another player: a click on a row of the players panel shows that island
// in the center, read-only. «Вы» or «Вернуться на свой остров» brings back the own island.
// A page wires it so:
//   const view = usePlayerView();
//   <PlayersPanel viewing={view.viewing} onSelect={(index) => { closeTransient(); view.select(index); }} />
//   {view.own ? <IslandView … own island … /> : <RivalIsland view={view} center={…} size={…} />}
// Every action of the page (the guide, `?open=`) returns to the own island;
// the action `player-<n>` (e.g. `?open=player-2`) shows the island of rival n.

const PLAYER_ACTION = /^player-([1-9])$/;

const usePlayerView = () => {
  const [viewing, setViewing] = useState(0);
  const islands = useMemo(() => PLAYER_NAMES.map((_, index) => createPlayerIsland(index)), []);
  usePageAction((action) => {
    const player = Number(PLAYER_ACTION.exec(action ?? "")?.[1] ?? 0);
    setViewing(player < PLAYER_NAMES.length ? player : 0);
  });
  return { viewing, own: viewing === 0, hexes: islands[viewing] ?? islands[0] ?? [], select: setViewing };
};

type TPlayerView = ReturnType<typeof usePlayerView>;

// The line over the island: whose island it is and the way back.
const RivalBanner = ({ view }: { view: TPlayerView }) =>
  view.own ? null : (
    <div
      className="panel row"
      data-guide="rival-banner"
      style={{ position: "absolute", left: "50%", top: 116, transform: "translateX(-50%)", padding: "8px 14px", zIndex: 25 }}
    >
      <span className="bold">Остров игрока «{PLAYER_NAMES[view.viewing]}» — только просмотр</span>
      <Button size="small" onClick={() => view.select(0)}>
        Вернуться на свой остров
      </Button>
    </div>
  );

// The island of a rival with its banner. A hover shows the tooltip of a hex; clicks change nothing.
const RivalIsland = ({ view, center, size, guide = "island" }: {
  view: TPlayerView;
  center: TPoint;
  size: number;
  guide?: string;
}) => {
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  if (view.own) {
    return null;
  }
  const hoverHex = hoverKey ? view.hexes.find((hex) => hex.key === hoverKey) : undefined;
  return (
    <>
      <IslandView hexes={view.hexes} center={center} size={size} hoverKey={hoverKey} onHover={setHoverKey} guide={guide} />
      {hoverHex ? <HexTooltip hex={hoverHex} at={hexCenter(hoverHex, center, size)} size={size} pool={STARTING_POOL} /> : null}
      <RivalBanner view={view} />
    </>
  );
};

export { RivalBanner, RivalIsland, usePlayerView };
export type { TPlayerView };
