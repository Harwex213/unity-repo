import type { CSSProperties, ReactNode } from "react";

// A menu screen of the game: a heading on top and a centered panel with the controls.
const MenuScreen = ({ title, subtitle, children, footer, width = 560, panelStyle }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  panelStyle?: CSSProperties;
}) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
    <div style={{ marginTop: 56, textAlign: "center" }}>
      <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: "0.02em" }}>{title}</div>
      {subtitle ? <div className="muted" style={{ fontSize: 16, marginTop: 4 }}>{subtitle}</div> : null}
    </div>
    <div className="panel" style={{ width, marginTop: 32, padding: 28, ...panelStyle }}>
      {children}
    </div>
    {footer ? (
      <div className="row" style={{ width, marginTop: 20, justifyContent: "space-between" }}>
        {footer}
      </div>
    ) : null}
  </div>
);

export { MenuScreen };
