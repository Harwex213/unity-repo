import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";

// A scroll area with a drawn scrollbar that is always visible.
// The native scrollbar is hidden: macOS hides it until a scroll, headless Chromium never draws it.

const TRACK_WIDTH = 14;
const MIN_THUMB = 36;

const STYLE = `
.scroll-frame-body { overflow-y: scroll; scrollbar-width: none; }
.scroll-frame-body::-webkit-scrollbar { display: none; }
.scroll-frame-thumb { background: var(--faint); }
.scroll-frame-thumb:hover, .scroll-frame-thumb[data-drag] { background: var(--muted); }
`;

type TMetrics = { top: number; height: number; scrollable: boolean };

const ScrollFrame = ({ height, children, guide }: { height: number; children: ReactNode; guide?: string }) => {
  const body = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; startScroll: number } | null>(null);
  const [metrics, setMetrics] = useState<TMetrics>({ top: 0, height, scrollable: false });
  const [dragging, setDragging] = useState(false);

  const measure = () => {
    const element = body.current;
    if (!element) return;
    const { scrollTop, scrollHeight, clientHeight } = element;
    const scrollable = scrollHeight > clientHeight + 1;
    const thumb = scrollable ? Math.max(MIN_THUMB, (clientHeight / scrollHeight) * clientHeight) : clientHeight;
    const range = scrollHeight - clientHeight;
    const top = range > 0 ? (scrollTop / range) * (clientHeight - thumb) : 0;
    setMetrics((old) => (old.top === top && old.height === thumb && old.scrollable === scrollable ? old : { top, height: thumb, scrollable }));
  };

  // Content changes (rows appear and disappear) change the thumb.
  useLayoutEffect(measure);

  useEffect(() => {
    const element = body.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Pixels of content per pixel of thumb movement.
  const ratio = () => {
    const element = body.current;
    if (!element) return 1;
    const free = element.clientHeight - metrics.height;
    return free > 0 ? (element.scrollHeight - element.clientHeight) / free : 1;
  };

  const onThumbDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startY: event.clientY, startScroll: body.current?.scrollTop ?? 0 };
    setDragging(true);
  };

  const onThumbMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = body.current;
    if (!drag.current || !element) return;
    // clientY is in screen pixels; the stage is scaled, so convert by the rendered height.
    const scale = element.getBoundingClientRect().height / element.clientHeight || 1;
    element.scrollTop = drag.current.startScroll + ((event.clientY - drag.current.startY) / scale) * ratio();
  };

  const onThumbUp = () => {
    drag.current = null;
    setDragging(false);
  };

  // A click on the track pages up or down.
  const onTrackDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = body.current;
    if (!element) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = rect.height / element.clientHeight || 1;
    const y = (event.clientY - rect.top) / scale;
    const page = element.clientHeight * 0.9;
    element.scrollBy({ top: y < metrics.top ? -page : page, behavior: "smooth" });
  };

  return (
    <div data-guide={guide} style={{ position: "relative", height }}>
      <style>{STYLE}</style>
      <div ref={body} className="scroll-frame-body" onScroll={measure} style={{ height, paddingRight: TRACK_WIDTH }}>
        {children}
      </div>
      <div
        onPointerDown={onTrackDown}
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: TRACK_WIDTH,
          height,
          background: "var(--soft)",
          borderLeft: "1px solid var(--line)",
        }}
      >
        {metrics.scrollable ? (
          <div
            className="scroll-frame-thumb"
            data-drag={dragging ? "" : undefined}
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={onThumbUp}
            onPointerCancel={onThumbUp}
            style={{
              position: "absolute",
              left: 3,
              right: 3,
              top: metrics.top,
              height: metrics.height,
              borderRadius: 4,
              cursor: "grab",
            }}
          />
        ) : null}
      </div>
    </div>
  );
};

export { ScrollFrame, TRACK_WIDTH };
