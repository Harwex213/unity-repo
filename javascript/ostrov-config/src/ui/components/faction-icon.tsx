import { Icon } from "./icon";
import type { FC } from "react";
import type { TFaction } from "../../core/types";
import type { TIconSize } from "./icon";

type TFactionIconProps = {
  faction: TFaction;
  label?: string;
  size?: TIconSize;
  className?: string;
};

/** The icon of a faction. A faction without a logo gets an empty slot of the same size. */
const FactionIcon: FC<TFactionIconProps> = ({ faction, label, size, className = "" }) => {
  if (faction.icon === null) {
    return (
      <span className={`icon icon--${size ?? "inline"} faction-icon--none ${className}`} title={label} aria-hidden />
    );
  }

  return <Icon src={faction.icon} label={label} size={size} className={className} />;
};

export { FactionIcon };
