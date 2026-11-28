import { createContext, useContext, useEffect, useRef } from "react";

// What the page shell tells a page.
// - `action`: the on-action element to show now. The guide sets it for a step about an on-action
//   element (it opens the hex card, shows the tooltip), and so does the `open` query of a link.
//   `key` changes with every request, so the same action can be asked twice.
// - `preview`: the page is a miniature on the home graph. It must not listen to the keyboard
//   or run timers.

type TPageContext = {
  action: string | null;
  key: number;
  preview: boolean;
};

const PageContext = createContext<TPageContext>({ action: null, key: 0, preview: false });

const usePreview = () => useContext(PageContext).preview;

// Calls `apply` with the requested action every time the shell sends a new request.
// A page closes its transient parts (cards, tooltips, modals) in `apply` and then opens
// the part the action names. `null` means: close everything transient.
const usePageAction = (apply: (action: string | null) => void) => {
  const { action, key } = useContext(PageContext);
  const applyRef = useRef(apply);
  applyRef.current = apply;
  useEffect(() => {
    if (key > 0) {
      applyRef.current(action);
    }
  }, [action, key]);
};

// A keydown listener on the window that a preview does not install.
const useKeydown = (handler: (event: KeyboardEvent) => void) => {
  const preview = usePreview();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(() => {
    if (preview) {
      return undefined;
    }
    const listener = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA")) {
        return;
      }
      handlerRef.current(event);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [preview]);
};

export { PageContext, useKeydown, usePageAction, usePreview };
export type { TPageContext };
