import type { TGuideStep } from "../../common/guide/types";

const steps: TGuideStep[] = [
  {
    target: "saves",
    name: "Список сохранённых игр",
    text: "Каждая строка — сохранённая партия: остров, ход, фаза, число игроков и дата.",
    kind: "always",
  },
  {
    target: "save-preview-0",
    name: "Превью острова",
    text: "Маленькая карта острова в строке сохранения: видно, сколько гексов и зданий у острова.",
    kind: "always",
  },
  { target: "select-0", name: "Кнопка «Выбрать»", text: "Выбирает сохранение. Выбранная строка обведена.", kind: "always" },
  {
    target: "details",
    name: "Выбранное сохранение",
    text: "Крупное превью и подробности выбранной партии. Без выбора здесь подсказка.",
    kind: "always",
  },
  { target: "back", name: "Назад", text: "Возвращает на главную страницу.", kind: "always" },
  {
    target: "continue",
    name: "Продолжить",
    text: "Загружает выбранную партию и открывает её фазу. Кнопка закрыта, пока ничего не выбрано.",
    kind: "always",
  },
];

export { steps };
