import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { usePreview } from "./page-context";

// Wireframe controls shared by every page.

// A button keeps its box in every state (hover, focus, pressed, active, disabled): see `.btn` in styles.css.
// A button that switches its label passes every label in `reserve`; it then keeps the width of the longest one.

type TButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  variant?: "default" | "primary" | "danger";
  size?: "small" | "normal" | "big";
  active?: boolean;
  disabled?: boolean;
  title?: string;
  guide?: string;
  style?: CSSProperties;
  className?: string;
  reserve?: string[];
};

const Button = ({
  children,
  onClick,
  variant = "default",
  size = "normal",
  active,
  disabled,
  title,
  guide,
  style,
  className,
  reserve,
}: TButtonProps) => {
  const classes = ["btn"];
  if (variant === "primary") classes.push("btn-primary");
  if (variant === "danger") classes.push("btn-danger");
  if (size === "small") classes.push("btn-small");
  if (size === "big") classes.push("btn-big");
  if (active) classes.push("btn-active");
  if (className) classes.push(className);
  return (
    <button
      type="button"
      className={classes.join(" ")}
      onClick={onClick}
      disabled={disabled}
      title={title}
      data-guide={guide}
      style={style}
    >
      {reserve ? (
        <span className="btn-stack">
          <span>{children}</span>
          {reserve.map((label) => (
            <span key={label} className="btn-reserve" aria-hidden="true">
              {label}
            </span>
          ))}
        </span>
      ) : (
        children
      )}
    </button>
  );
};

const Field = ({ label, children, guide, style }: {
  label: string;
  children: ReactNode;
  guide?: string;
  style?: CSSProperties;
}) => (
  <label className="field" data-guide={guide} style={style}>
    <span className="field-label">{label}</span>
    {children}
  </label>
);

const TextInput = ({ value, onChange, placeholder, type = "text" }: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "password";
}) => (
  <input
    className="input"
    type={type}
    value={value}
    placeholder={placeholder}
    onChange={(event) => onChange(event.target.value)}
  />
);

type TOption = { value: string; label: string };

const Select = ({ value, onChange, options, style }: {
  value: string;
  onChange: (value: string) => void;
  options: TOption[];
  style?: CSSProperties;
}) => (
  <select className="select" value={value} onChange={(event) => onChange(event.target.value)} style={style}>
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

const Range = ({ value, onChange, min = 0, max = 100, unit = "%" }: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  unit?: string;
}) => (
  <div className="range-row">
    <input
      className="range"
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    />
    <span className="range-value">
      {value}
      {unit}
    </span>
  </div>
);

const Checkbox = ({ checked, onChange, children }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) => (
  <label className="checkbox">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    {children}
  </label>
);

const SectionTitle = ({ children }: { children: ReactNode }) => <div className="section-title">{children}</div>;

const CloseButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="close-x" onClick={onClick} aria-label="Закрыть">
    ✕
  </button>
);

// A modal window over the stage. It dims the stage and closes by ✕.
const Modal = ({ title, children, onClose, width = 520, guide }: {
  title?: string;
  children: ReactNode;
  onClose?: () => void;
  width?: number;
  guide?: string;
}) => (
  <div className="modal-scrim">
    <div className="modal" style={{ width }} data-guide={guide}>
      {onClose ? <CloseButton onClick={onClose} /> : null}
      {title ? <h2 className="modal-title">{title}</h2> : null}
      {children}
    </div>
  </div>
);

// A bar from 0 to `max`: green for HP, red for contamination.
const Bar = ({ value, max, kind, width }: { value: number; max: number; kind: "hp" | "contamination"; width?: number }) => (
  <div className={`bar bar-${kind}`} style={{ width }}>
    <div className="bar-fill" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
  </div>
);

// A small round «i» that shows `children` in a tooltip on hover and on keyboard focus.
// The tooltip is `position: fixed`. The scaled `.stage` has a transform, so it is the containing block of the tooltip:
// the tooltip is placed in stage units and is not clipped by a scroll area between the «i» and the stage
// (the body of a side panel). It opens below the «i» (above it near the bottom) and grows toward the middle of the stage.
const INFO_HINT_WIDTH = 260;
const INFO_HINT_GAP = 6;
const INFO_HINT_ROOM = 140;

const InfoHint = ({ children, label = "Подробнее", width = INFO_HINT_WIDTH }: {
  children: ReactNode;
  label?: string;
  width?: number;
}) => {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<CSSProperties | null>(null);
  useLayoutEffect(() => {
    const element = trigger.current;
    const stage = element?.closest<HTMLElement>(".stage");
    if (!open || !element || !stage) {
      setPlace(null);
      return;
    }
    const box = stage.getBoundingClientRect();
    const scale = box.width / stage.offsetWidth || 1;
    const rect = element.getBoundingClientRect();
    const left = (rect.left - box.left) / scale;
    const right = (rect.right - box.left) / scale;
    const below = (rect.bottom - box.top) / scale + INFO_HINT_GAP;
    const above = (rect.top - box.top) / scale - INFO_HINT_GAP;
    // Opens above the «i» when the space below is too small for a few lines.
    const vertical: CSSProperties =
      below + INFO_HINT_ROOM > stage.offsetHeight ? { top: above, transform: "translateY(-100%)" } : { top: below };
    const toLeft = right > stage.offsetWidth / 2;
    setPlace({ ...vertical, left: toLeft ? Math.max(8, right - width) : Math.min(left, stage.offsetWidth - width - 8) });
  }, [open, width]);
  return (
    <span className="info-hint">
      <button
        ref={trigger}
        type="button"
        className="info-hint-button"
        aria-label={label}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        i
      </button>
      {open ? (
        <span role="tooltip" className="tooltip info-hint-tip" style={place ? { position: "fixed", right: "auto", width, ...place } : { width }}>
          {children}
        </span>
      ) : null}
    </span>
  );
};

// One line over the field that says why a click did nothing. It fades by itself.
const useToast = () => {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(null), 2200);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const element = message ? <div className="toast">{message}</div> : null;
  return { show, element };
};

// Calls `tick` every `ms` milliseconds; a preview does not run timers.
const useInterval = (tick: () => void, ms: number | null) => {
  const preview = usePreview();
  const tickRef = useRef(tick);
  tickRef.current = tick;
  useEffect(() => {
    if (preview || ms === null) {
      return undefined;
    }
    const id = window.setInterval(() => tickRef.current(), ms);
    return () => window.clearInterval(id);
  }, [ms, preview]);
};

export { Bar, Button, Checkbox, CloseButton, Field, InfoHint, Modal, Range, SectionTitle, Select, TextInput, useInterval, useToast };
export type { TOption };
