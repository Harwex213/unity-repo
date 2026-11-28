import { useSignals } from "@preact/signals-react/runtime";
import { useStore } from "../store/store";
import { BuildingEditor } from "./components/building-editor";
import { BuildingList } from "./components/building-list";
import { ArtifactGrid } from "./components/artifact-grid";
import { BoundsModal } from "./components/bounds-modal";
import { BuildingsGraph } from "./components/buildings-graph";
import { EnemyView } from "./components/enemy-view";
import { EventGrid } from "./components/event-grid";
import { FactionList } from "./components/faction-list";
import { FactionView } from "./components/faction-view";
import { ModuleView } from "./components/module-view";
import { TechTree } from "./components/tech-tree";
import { TechnologyList } from "./components/technology-list";
import { TechnologyView } from "./components/technology-view";
import { Toolbar } from "./components/toolbar";
import { UnitView } from "./components/unit-view";
import { UnitsSidebar } from "./components/units-sidebar";
import { UnitsStar } from "./components/units-star";
import type { FC, ReactNode } from "react";
import type { TAppRegistry } from "../domain/registry";
import "./app.css";

type TAppProps = {
  registry: TAppRegistry;
};

type TScreen = {
  /** Null for a section without a list: the content takes the whole width. */
  readonly sidebar: ReactNode | null;
  readonly content: ReactNode;
  /** A board fills the content area edge to edge. */
  readonly isBoard?: boolean;
  /** A panel right of the content: the selected building, module, technology or unit. */
  readonly panel?: ReactNode;
  /** The building editor needs a wider panel than the other cards. */
  readonly isPanelWide?: boolean;
};

const layoutClass = (screen: TScreen) => {
  if (screen.sidebar === null) {
    return "layout layout--no-sidebar";
  }

  if (!screen.panel) {
    return "layout";
  }

  return screen.isPanelWide ? "layout layout--panel layout--panel-wide" : "layout layout--panel";
};

/**
 * Every section has the same frame: a sidebar, the content and maybe a panel.
 * A section without a list has no sidebar: its content takes the whole width.
 */
const App: FC<TAppProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const section = store.ui.section.value;
  const buildingsSelection = store.ui.buildingsSelection.value;

  const screen = ((): TScreen => {
    if (section === "buildings") {
      return {
        sidebar: <BuildingList registry={registry} />,
        content: <BuildingsGraph registry={registry} />,
        isBoard: true,
        panel:
          buildingsSelection === "module" ? <ModuleView registry={registry} /> : <BuildingEditor registry={registry} />,
        isPanelWide: true,
      };
    }

    if (section === "technologies") {
      return {
        sidebar: <TechnologyList registry={registry} />,
        content: <TechTree registry={registry} />,
        isBoard: true,
        panel: <TechnologyView registry={registry} />,
      };
    }

    if (section === "units") {
      return {
        sidebar: <UnitsSidebar registry={registry} />,
        content: <UnitsStar registry={registry} />,
        isBoard: true,
        panel:
          store.ui.unitsRoster.value === "enemies" ? (
            <EnemyView registry={registry} />
          ) : (
            <UnitView registry={registry} />
          ),
      };
    }

    if (section === "negative-events") {
      return { sidebar: null, content: <EventGrid /> };
    }

    if (section === "factions") {
      return { sidebar: <FactionList registry={registry} />, content: <FactionView /> };
    }

    return { sidebar: null, content: <ArtifactGrid registry={registry} /> };
  })();

  return (
    <div className="app">
      <Toolbar registry={registry} />
      <div className={layoutClass(screen)}>
        {screen.sidebar === null ? null : <aside className="sidebar">{screen.sidebar}</aside>}
        <main className={screen.isBoard ? "content content--board" : "content"}>{screen.content}</main>
        {screen.panel ? <aside className="panel">{screen.panel}</aside> : null}
      </div>
      <BoundsModal registry={registry} />
    </div>
  );
};

export { App };
