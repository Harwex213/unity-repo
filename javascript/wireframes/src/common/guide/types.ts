// A step of the guide tour. The steps of a page live next to the page, in its `steps.ts`.

type TGuideStep = {
  // The value of the `data-guide` attribute of the element the step highlights.
  target: string;
  name: string;
  // 1–3 sentences.
  text: string;
  // "always": the element is on screen all the time; "action": it appears after an action.
  kind: "always" | "action";
  // The action the page runs before the step is shown (see usePageAction), e.g. "hex-card".
  action?: string;
};

export type { TGuideStep };
