import { useCallback, useEffect, useMemo, useState } from "react";
import { Guide } from "./guide/guide";
import { PageContext } from "./page-context";
import { replaceQuery } from "./router";
import { Stage } from "./stage";
import { useTheme } from "./theme";
import type { TPage } from "../pages/types";
import type { TPageContext } from "./page-context";

// The frame of every page: the top bar (back to the graph, title, color scheme, «Гид»),
// the stage with the page, and the guide over it.
// Query of the hash: `guide=<n>` opens the guide at step n, `open=<action>` opens an on-action part.

type TRequest = { action: string | null; key: number };

const PageShell = ({ page, params, isHome }: { page: TPage; params: URLSearchParams; isHome: boolean }) => {
  const { label: themeLabel, next: nextTheme } = useTheme();
  const initialGuide = Number(params.get("guide"));
  const [guideIndex, setGuideIndex] = useState<number | null>(
    Number.isInteger(initialGuide) && initialGuide >= 1 && initialGuide <= page.steps.length ? initialGuide - 1 : null,
  );
  const [request, setRequest] = useState<TRequest>(() => {
    const open = params.get("open");
    return open ? { action: open, key: 1 } : { action: null, key: 0 };
  });

  // Every step asks the page to show its on-action element, or to close the transient ones.
  useEffect(() => {
    if (guideIndex === null) {
      return;
    }
    const step = page.steps[guideIndex];
    setRequest((current) => ({ action: step?.action ?? null, key: current.key + 1 }));
    replaceQuery(page.path, { guide: String(guideIndex + 1) });
  }, [guideIndex, page]);

  const closeGuide = useCallback(() => {
    setGuideIndex(null);
    setRequest((current) => ({ action: null, key: current.key + 1 }));
    replaceQuery(page.path, {});
  }, [page.path]);

  const context = useMemo<TPageContext>(() => ({ ...request, preview: false }), [request]);
  const { Component } = page;

  return (
    <div className="app">
      <header className="topbar">
        {isHome ? null : (
          <a className="topbar-link" href="#/">
            ← Граф страниц
          </a>
        )}
        <div className="topbar-title">{page.title}</div>
        <button type="button" className="topbar-link theme-button" onClick={nextTheme} title="Цветовая схема">
          {themeLabel}
        </button>
        <button
          type="button"
          className="topbar-link guide-button"
          data-guide="guide-button"
          onClick={() => setGuideIndex(0)}
          disabled={page.steps.length === 0}
        >
          ? Гид
        </button>
      </header>
      <main className="content">
        <PageContext.Provider value={context}>
          <Stage>
            <Component />
          </Stage>
        </PageContext.Provider>
      </main>
      {guideIndex !== null ? (
        <Guide
          steps={page.steps}
          index={guideIndex}
          alwaysTag={page.alwaysTag}
          onIndex={setGuideIndex}
          onClose={closeGuide}
        />
      ) : null}
    </div>
  );
};

export { PageShell };
