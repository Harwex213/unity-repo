import { useRef, useState } from "react";
import { Glyph } from "../../common/glyphs";
import { MenuScreen } from "../../common/menu-screen";
import { usePageAction } from "../../common/page-context";
import { navigate } from "../../common/router";
import { Button, Field, Modal, Select, TextInput, useInterval } from "../../common/ui";
import { ScrollFrame, TRACK_WIDTH } from "./scroll-frame";
import { steps } from "./steps";
import type { TPage } from "../types";

// Сетевая Игра: the list of current games, the search, joining a game and creating a room.
// On mocks the list lives: players join and leave, games appear and close.

type TChange = "join" | "leave" | "full" | "new" | "close";

type TRoom = {
  id: number;
  name: string;
  players: number;
  seats: number;
  password: boolean;
  // The tick of the last change: a new value restarts the highlight of the row.
  flash?: number;
  change?: TChange;
  // The game closes: the row stays one tick, then disappears.
  closing?: boolean;
};

// [name, players, seats, password]
const INITIAL: [string, number, number, boolean][] = [
  ["Небесные бароны", 2, 4, false],
  ["Только для своих", 3, 4, true],
  ["Быстрая партия 1×1", 1, 2, false],
  ["Охота на Повелителя Мора", 4, 4, false],
  ["Клан Северного ветра", 1, 3, true],
  ["Новички, заходите!", 2, 4, false],
  ["Дуэль на рассвете", 2, 2, false],
  ["Острова и шахты", 1, 4, false],
  ["Ранкед, без ливов", 3, 4, true],
  ["Вечерняя катка", 2, 3, false],
  ["Алый Прилив против всех", 4, 4, true],
  ["Тихая гавань", 1, 2, false],
  ["Чистим заражение", 2, 4, false],
  ["Турнир Белой Искры · отбор", 3, 3, true],
  ["Без башен", 1, 4, false],
  ["Ферма или смерть", 2, 4, false],
  ["Лазурный флот", 1, 3, false],
  ["Кто последний — тот и прав", 3, 4, false],
  ["Только Железный Предел", 2, 2, true],
  ["Учимся играть", 1, 4, false],
  ["Мор наступает", 3, 4, false],
  ["Гелиос не спит", 1, 2, true],
  ["Пираты небес", 2, 4, false],
  ["Долгая партия, 30+ ходов", 1, 3, false],
  ["Друзья из Discord", 4, 4, true],
  ["Остров Утренней Росы", 2, 3, false],
  ["Тест новой тактики", 1, 2, false],
  ["Сражение у Дымных скал", 3, 4, false],
  ["Ищем четвёртого", 3, 4, false],
  ["Мирная стройка", 2, 4, true],
  ["Шторм над архипелагом", 1, 4, false],
  ["Дети Корней, сбор", 2, 3, false],
];

// Names of games that appear later on mocks.
const SPARE = [
  "Свежая комната",
  "Реванш!",
  "Ночной рейд",
  "Ещё одну партию",
  "Небесный базар",
  "Каменный щит",
  "Летучий остров",
  "Сбор клана Зари",
  "Тренировка с другом",
  "Последний бастион",
  "Туман над морем",
  "Золотая жила",
];

const INITIAL_ROOMS: TRoom[] = INITIAL.map(([name, players, seats, password], id) => ({ id, name, players, seats, password }));

const TICK_MS = 2600;
const ROW_HEIGHT = 48;
const LIST_HEIGHT = 432;
const MIN_ROOMS = 24;
const MAX_ROOMS = 40;
const COLUMNS = "1fr 190px 90px 120px";

const BADGE: Record<TChange, string> = {
  join: "+1",
  leave: "−1",
  full: "+1 · полна",
  new: "новая",
  close: "закрыта",
};

// Scoped styles of the page: the highlight of a changed row.
const STYLE = `
.net-row:hover .net-row-bg { background: var(--soft); }
.net-flash { animation: net-flash 1.8s ease-out forwards; }
@keyframes net-flash {
  0% { background: var(--soft-2); box-shadow: inset 4px 0 0 var(--ink); }
  60% { background: var(--soft-2); box-shadow: inset 4px 0 0 var(--ink); }
  100% { background: transparent; box-shadow: inset 4px 0 0 transparent; }
}
.net-badge { animation: net-badge 2.2s ease-out forwards; }
@keyframes net-badge {
  0% { opacity: 0; transform: translateY(4px); }
  12% { opacity: 1; transform: none; }
  75% { opacity: 1; }
  100% { opacity: 0; }
}
`;

const randomIndex = (length: number) => Math.floor(Math.random() * length);

// One step of the mock: one or two games change their player count, sometimes a game appears or closes.
const mockStep = (list: TRoom[], tick: number, nextId: () => number): TRoom[] => {
  const next = list.filter((room) => !room.closing);
  const changes = Math.random() < 0.4 ? 2 : 1;
  for (let count = 0; count < changes; count++) {
    // Most changes hit the top rows, so they are seen without a scroll.
    const index = randomIndex(Math.random() < 0.65 ? Math.min(9, next.length) : next.length);
    const room = next[index];
    if (!room || room.closing) continue;
    let delta = Math.random() < 0.55 ? 1 : -1;
    if (room.players >= room.seats) delta = -1;
    if (room.players <= 1) delta = 1;
    const players = room.players + delta;
    const change: TChange = delta < 0 ? "leave" : players >= room.seats ? "full" : "join";
    next[index] = { ...room, players, flash: tick, change };
  }
  const spare = SPARE.filter((name) => !next.some((room) => room.name === name));
  if (next.length < MAX_ROOMS && spare.length > 0 && Math.random() < 0.18) {
    const name = spare[randomIndex(spare.length)] ?? "Новая комната";
    const seats = 2 + randomIndex(3);
    const room: TRoom = { id: nextId(), name, players: 1, seats, password: Math.random() < 0.25, flash: tick, change: "new" };
    next.splice(randomIndex(Math.min(6, next.length)), 0, room);
  } else if (next.length > MIN_ROOMS && Math.random() < 0.12) {
    const index = randomIndex(next.length);
    const room = next[index];
    if (room) {
      next[index] = { ...room, closing: true, flash: tick, change: "close" };
    }
  }
  return next;
};

// The lobby link of a room: the lobby reads the room settings from the query.
const lobbyLink = (query: Record<string, string>) => `/lobby?${new URLSearchParams(query).toString()}`;

// Filled squares are players, empty squares are free seats.
const Seats = ({ players, seats }: { players: number; seats: number }) => (
  <span className="row" style={{ gap: 3 }}>
    {Array.from({ length: seats }, (_, index) => (
      <span
        key={index}
        style={{
          width: 10,
          height: 10,
          borderRadius: 2,
          border: "1.5px solid currentColor",
          background: index < players ? "currentColor" : "transparent",
        }}
      />
    ))}
  </span>
);

const NetworkPage = () => {
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("Моя комната");
  const [password, setPassword] = useState("");
  const [seats, setSeats] = useState("4");
  const [timer, setTimer] = useState("90");
  const [asking, setAsking] = useState<TRoom | null>(null);
  const [typed, setTyped] = useState("");
  const tick = useRef(0);
  const lastId = useRef(INITIAL_ROOMS.length);

  useInterval(() => {
    tick.current += 1;
    const stamp = tick.current;
    setRooms((list) => mockStep(list, stamp, () => lastId.current++));
  }, TICK_MS);

  const askPassword = (room: TRoom) => {
    setTyped("");
    setAsking(room);
  };

  usePageAction((action) => {
    setCreating(action === "create");
    const locked = rooms.find((room) => room.password && room.players < room.seats);
    setAsking(action === "password" && locked ? locked : null);
    setTyped("");
  });

  const enter = (room: TRoom) =>
    navigate(
      lobbyLink({
        room: room.name,
        seats: String(room.seats),
        players: String(room.players),
        lock: room.password ? "1" : "0",
        join: "1",
      }),
    );

  const join = (room: TRoom) => {
    if (room.players >= room.seats || room.closing) return;
    if (room.password) {
      askPassword(room);
      return;
    }
    enter(room);
  };

  const create = () =>
    navigate(
      lobbyLink({
        room: name.trim() || "Без названия",
        seats,
        lock: password !== "" ? "1" : "0",
        timer,
      }),
    );

  const needle = query.trim().toLowerCase();
  const visible = needle === "" ? rooms : rooms.filter((room) => room.name.toLowerCase().includes(needle));
  const open = rooms.filter((room) => !room.closing && room.players < room.seats).length;

  return (
    <MenuScreen
      title="Сетевая Игра"
      subtitle="Текущие игры"
      width={1000}
      footer={
        <>
          <Button size="big" guide="back" onClick={() => navigate("/main")}>
            Назад
          </Button>
          <Button size="big" variant="primary" guide="create" onClick={() => setCreating(true)}>
            Создать Комнату
          </Button>
        </>
      }
    >
      <style>{STYLE}</style>
      <div className="row" style={{ gap: 12, marginBottom: 14 }}>
        <div data-guide="search" className="row" style={{ flex: 1, position: "relative" }}>
          <input
            className="input"
            value={query}
            placeholder="Поиск по названию игры…"
            onChange={(event) => setQuery(event.target.value)}
            style={{ flex: 1, paddingLeft: 34 }}
          />
          <span className="muted" style={{ position: "absolute", left: 12, fontSize: 16, pointerEvents: "none" }}>
            ⌕
          </span>
          {query ? (
            <Button size="small" onClick={() => setQuery("")} title="Очистить" style={{ position: "absolute", right: 5 }}>
              ✕
            </Button>
          ) : null}
        </div>
        <span data-guide="counter" className="small muted num" style={{ width: 230, textAlign: "right" }}>
          {needle ? `Найдено: ${visible.length} из ${rooms.length}` : `Игр: ${rooms.length}`} · можно войти: {open}
        </span>
      </div>
      <div data-guide="rooms" style={{ border: "1.5px solid var(--ink)", borderRadius: 6, overflow: "hidden", background: "var(--paper)" }}>
        <div
          className="field-label"
          style={{
            display: "grid",
            gridTemplateColumns: COLUMNS,
            alignItems: "center",
            height: 34,
            padding: `0 ${12 + TRACK_WIDTH}px 0 12px`,
            borderBottom: "1.5px solid var(--ink)",
            background: "var(--soft)",
          }}
        >
          <span>Название игры</span>
          <span>Игроки</span>
          <span>Пароль</span>
          <span />
        </div>
        <ScrollFrame height={LIST_HEIGHT} guide="scroll">
          {visible.length === 0 ? (
            <div
              className="col"
              style={{ height: ROW_HEIGHT * 2, alignItems: "center", justifyContent: "center", gap: 6, borderBottom: "1px solid var(--line)" }}
            >
              <span className="muted">Нет игр с «{query.trim()}» в названии</span>
              <Button size="small" onClick={() => setQuery("")}>
                Сбросить поиск
              </Button>
            </div>
          ) : null}
          {visible.map((room, index) => {
            const full = room.players >= room.seats;
            const dim = full || room.closing;
            return (
              <div
                key={room.id}
                className="net-row"
                onDoubleClick={() => join(room)}
                title={dim ? undefined : "Двойной клик: войти"}
                style={{
                  position: "relative",
                  display: "grid",
                  gridTemplateColumns: COLUMNS,
                  alignItems: "center",
                  height: ROW_HEIGHT,
                  padding: "0 12px",
                  borderBottom: "1px solid var(--line)",
                  color: dim ? "var(--faint)" : undefined,
                  cursor: dim ? "default" : "pointer",
                  userSelect: "none",
                }}
              >
                <div className="net-row-bg" style={{ position: "absolute", inset: 0, zIndex: 0 }} />
                {room.flash !== undefined ? (
                  <div key={room.flash} className="net-flash" style={{ position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none" }} />
                ) : null}
                <span
                  className="bold"
                  style={{ position: "relative", textDecoration: room.closing ? "line-through" : undefined }}
                >
                  {room.name}
                  {room.flash !== undefined && room.change ? (
                    <span
                      key={room.flash}
                      className="net-badge tiny"
                      style={{
                        marginLeft: 10,
                        padding: "1px 6px",
                        border: "1px solid var(--ink)",
                        borderRadius: 4,
                        color: "var(--ink)",
                        background: "var(--paper)",
                        fontWeight: 700,
                      }}
                    >
                      {BADGE[room.change]}
                    </span>
                  ) : null}
                </span>
                <span
                  className="row num"
                  data-guide={index === 0 ? "room-players" : undefined}
                  style={{ position: "relative", gap: 10 }}
                >
                  <span style={{ width: 44 }}>
                    {room.players} / {room.seats}
                  </span>
                  <Seats players={room.players} seats={room.seats} />
                </span>
                <span data-guide={index === 0 ? "room-lock" : undefined} style={{ position: "relative" }}>
                  {room.password ? <Glyph name="lock" size={20} /> : "—"}
                </span>
                <span style={{ position: "relative", justifySelf: "end" }}>
                  {room.closing ? (
                    <span className="small">закрыта</span>
                  ) : full ? (
                    <span className="small">полна</span>
                  ) : (
                    <Button size="small" onClick={() => join(room)} guide={index === 0 ? "room-join" : undefined}>
                      Войти
                    </Button>
                  )}
                </span>
              </div>
            );
          })}
        </ScrollFrame>
      </div>
      <div className="tiny muted" style={{ marginTop: 8 }}>
        Двойной клик по строке или «Войти» открывает лобби комнаты. Список обновляется сам.
      </div>
      {creating ? (
        <Modal title="Создать комнату" onClose={() => setCreating(false)} width={440} guide="create-modal">
          <div className="col" style={{ gap: 14, marginTop: 12 }}>
            <Field label="Название игры">
              <TextInput value={name} onChange={setName} />
            </Field>
            <Field label="Пароль (необязательно)">
              <TextInput value={password} onChange={setPassword} type="password" placeholder="Без пароля" />
            </Field>
            <Field label="Мест">
              <Select
                value={seats}
                onChange={setSeats}
                options={[
                  { value: "2", label: "2 игрока" },
                  { value: "3", label: "3 игрока" },
                  { value: "4", label: "4 игрока" },
                ]}
              />
            </Field>
            <Field label="Время на фазу">
              <Select
                value={timer}
                onChange={setTimer}
                options={[
                  { value: "60", label: "60 секунд" },
                  { value: "90", label: "90 секунд" },
                  { value: "120", label: "120 секунд" },
                  { value: "0", label: "Без ограничения" },
                ]}
              />
            </Field>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <Button onClick={() => setCreating(false)}>Отмена</Button>
              <Button variant="primary" guide="create-confirm" onClick={create}>
                Создать и открыть лобби
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
      {asking ? (
        <Modal title="Вход по паролю" onClose={() => setAsking(null)} width={420} guide="password-modal">
          <form
            className="col"
            style={{ gap: 14, marginTop: 12 }}
            onSubmit={(event) => {
              event.preventDefault();
              if (typed !== "") enter(asking);
            }}
          >
            <span className="muted">
              Комната «<span className="bold">{asking.name}</span>» закрыта паролем.
            </span>
            <Field label="Пароль">
              <TextInput value={typed} onChange={setTyped} type="password" placeholder="Пароль комнаты" />
            </Field>
            <span className="tiny muted">В макете подходит любой непустой пароль.</span>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <Button onClick={() => setAsking(null)}>Отмена</Button>
              <Button variant="primary" disabled={typed === ""} onClick={() => enter(asking)}>
                Войти
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </MenuScreen>
  );
};

const page: TPage = {
  id: "network",
  path: "/network",
  title: "Сетевая Игра",
  Component: NetworkPage,
  steps,
  alwaysTag: "на экране",
};

export { page };
