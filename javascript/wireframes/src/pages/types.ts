import type { ComponentType } from "react";
import type { TGuideStep } from "../common/guide/types";

type TPage = {
  id: string;
  // The hash path, e.g. "/phase-build".
  path: string;
  title: string;
  Component: ComponentType;
  steps: TGuideStep[];
  // The tag of an "always" step in the guide popover: "всю фазу" on phase pages, "на экране" elsewhere.
  alwaysTag: string;
};

export type { TPage };
