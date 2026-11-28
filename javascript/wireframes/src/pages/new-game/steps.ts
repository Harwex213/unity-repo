import type { TGuideStep } from "../../common/guide/types";

const steps: TGuideStep[] = [
  { target: "flag", name: "Выбор флага", text: "Кнопки «Вперёд» и «Назад» листают гербы флага.", kind: "always" },
  {
    target: "color",
    name: "Цвет флага и цвет в игре",
    text: "Color picker задаёт фон флага. Этим же цветом игрок отмечен в игре: в панели игроков и на карте мира.",
    kind: "always",
  },
  { target: "faction-name", name: "Название фракции", text: "Имя игрока в панели игроков и в итогах боя.", kind: "always" },
  { target: "island-name", name: "Название острова", text: "Имя острова на карте мира и в сохранениях.", kind: "always" },
  {
    target: "add-ai",
    name: "Добавить ИИ",
    text: "Добавляет соперника под управлением ИИ. В партии до четырёх игроков, значит до трёх ИИ.",
    kind: "always",
  },
  {
    target: "ai-list",
    name: "Выбрать фракцию ИИ",
    text: "У каждого ИИ свой select фракции. Фракция задаёт его сильные и слабые стороны. ✕ убирает соперника.",
    kind: "always",
  },
  { target: "back", name: "Назад", text: "Возвращает на главную страницу.", kind: "always" },
  {
    target: "start",
    name: "Начать",
    text: "Создаёт партию и открывает страницу «Начало Игры». Кнопка закрыта, пока не заполнены названия.",
    kind: "always",
  },
];

export { steps };
