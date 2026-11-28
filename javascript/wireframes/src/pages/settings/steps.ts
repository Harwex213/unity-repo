import type { TGuideStep } from "../../common/guide/types";

const steps: TGuideStep[] = [
  { target: "language", name: "Язык", text: "Select языка интерфейса.", kind: "always" },
  { target: "sound", name: "Громкость звука", text: "Range громкости звуков игры, от 0 до 100%.", kind: "always" },
  { target: "music", name: "Громкость музыки", text: "Range громкости музыки, от 0 до 100%.", kind: "always" },
  {
    target: "graphics",
    name: "Настройки графики",
    text: "Разрешение, качество текстур, теней и спецэффектов. Каждая настройка — свой select.",
    kind: "always",
  },
  { target: "back", name: "Назад", text: "Возвращает на главную страницу. Настройки применяются сразу.", kind: "always" },
];

export { steps };
