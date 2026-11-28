import { useEffect, useRef, useState } from "react";
import { navigate } from "../common/router";
import { Button } from "../common/ui";

// «Готов» on the phase wheel: the screen darkens at the edges and shows «Ожидание игроков… N / 4».
// The rivals are bots of the wireframe: after a short wait the next phase opens.
// «Отменить» takes the readiness back while the wait lasts.

const WAIT_MS = 1600;

const useReady = (nextPath: string, cancellable = true) => {
  const [waiting, setWaiting] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const press = () => {
    setWaiting(true);
    timer.current = window.setTimeout(() => navigate(nextPath), WAIT_MS);
  };
  const cancel = () => {
    window.clearTimeout(timer.current);
    setWaiting(false);
  };

  const overlay = waiting ? (
    <div
      className="stage-fill"
      style={{
        zIndex: 60,
        pointerEvents: "none",
        background: "radial-gradient(ellipse at center, transparent 45%, var(--modal-scrim) 100%)",
      }}
    >
      <div
        className="panel"
        style={{
          position: "absolute",
          left: "50%",
          top: 130,
          transform: "translateX(-50%)",
          padding: "10px 18px",
          display: "flex",
          alignItems: "center",
          gap: 14,
          pointerEvents: "auto",
          boxShadow: "var(--shadow)",
        }}
      >
        <span className="bold pulse">Ожидание игроков… 3 / 4</span>
        {cancellable ? (
          <Button size="small" onClick={cancel}>
            Отменить
          </Button>
        ) : null}
      </div>
    </div>
  ) : null;

  return { waiting, press, cancel, overlay };
};

export { useReady };
