import { useEffect, useState } from "react";

// Hash routing: "#/phase-build?guide=3&open=hex-card" is the path "/phase-build"
// with the query "guide=3&open=hex-card". A link with a hash opens the page directly.

type TRoute = {
  path: string;
  params: URLSearchParams;
};

const parseHash = (hash: string): TRoute => {
  const raw = hash.replace(/^#/, "") || "/";
  const [path = "/", query = ""] = raw.split("?");
  return { path: path || "/", params: new URLSearchParams(query) };
};

const useRoute = (): TRoute => {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
};

const navigate = (path: string) => {
  window.location.hash = path;
};

// Changes the query of the current hash without a new history entry and without a re-render.
const replaceQuery = (path: string, params: Record<string, string | null>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null) {
      query.set(key, value);
    }
  });
  const text = query.toString();
  window.history.replaceState(null, "", `#${path}${text ? `?${text}` : ""}`);
};

export { navigate, parseHash, replaceQuery, useRoute };
export type { TRoute };
