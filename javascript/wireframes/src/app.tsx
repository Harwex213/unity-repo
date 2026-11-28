import { PageShell } from "./common/page-shell";
import { useRoute } from "./common/router";
import { PAGES, findPage } from "./pages/registry";

// Hash routing: "#/" is the graph of pages, "#/<page>" opens a page.
// An unknown path shows the graph.
const App = () => {
  const route = useRoute();
  const page = findPage(route.path) ?? PAGES[0];
  if (!page) {
    return null;
  }
  // The key resets the guide and the page state when the path changes.
  return <PageShell key={page.path} page={page} params={route.params} isHome={page.path === "/"} />;
};

export { App };
