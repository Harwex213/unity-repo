import { useEffect, useRef, useState } from "react";
import { Glyph } from "../../common/glyphs";
import { MenuScreen } from "../../common/menu-screen";
import { usePageAction } from "../../common/page-context";
import { navigate, parseHash } from "../../common/router";
import { Button, SectionTitle, Select, useInterval } from "../../common/ui";
import { FACTIONS } from "../../game/data";
import { steps } from "./steps";
import type { TPage } from "../types";

// Лобби: the room before the game. Players take seats, pick factions and press «Готов».
// The room settings come from the query: ?room=<name>&seats=2..4&lock=0|1&timer=<s>&join=1&players=<n>.
// `join=1` means the player came from the list of games and is not the host.
// On mocks other players join, pick factions, get ready, talk in the chat and sometimes leave.

type TPlayer = {
  id: number;
  name: string;
  faction: string;
  ready: boolean;
  you?: boolean;
  host?: boolean;
  // The tick of the last change: a new value restarts the highlight of the slot.
  flash?: number;
};

type TSlot = TPlayer | null;

type TMessage = { id: number; author: string | null; text: string };

type TRoomSettings = { name: string; seats: number; lock: boolean; timer: number; join: boolean; players: number };

const TICK_MS = 3000;
const SLOT_HEIGHT = 64;
const CHAT_HEIGHT = 250;
const COLUMNS = "40px 1fr 250px 130px 34px";

const NAMES = ["Капитан Ветров", "Мира_Остров", "Железный_Ян", "Sky_Baron", "Лиса Туманов", "Гром", "Аэронавт42", "Тихий Шторм"];

const CHAT_LINES = [
  "Всем привет!",
  "Давайте быстрее, через час ухожу",
  "Кто за Алый Прилив?",
  "Я новичок, не бейте сразу :)",
  "Таймер норм",
  "Готовлюсь…",
  "gl hf",
  "Мор в этот раз будет злой",
];

const TIMER_LABEL = (seconds: number) => (seconds > 0 ? `${seconds} секунд` : "Без ограничения");

const readSettings = (): TRoomSettings => {
  const { params } = parseHash(window.location.hash);
  const seats = Math.min(4, Math.max(2, Number(params.get("seats")) || 4));
  const timer = params.get("timer");
  return {
    name: params.get("room") || "Моя комната",
    seats,
    lock: params.get("lock") === "1",
    timer: timer === null ? 90 : Number(timer) || 0,
    join: params.get("join") === "1",
    players: Math.min(seats - 1, Math.max(1, Number(params.get("players")) || 1)),
  };
};

const factionName = (id: string) => FACTIONS.find((faction) => faction.id === id)?.name ?? "—";
const factionLetter = (id: string) => FACTIONS.find((faction) => faction.id === id)?.letter ?? "?";
const randomOf = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

const freeFaction = (slots: TSlot[]) =>
  FACTIONS.find((faction) => !slots.some((slot) => slot?.faction === faction.id))?.id ?? FACTIONS[0]?.id ?? "";

const freeName = (slots: TSlot[]) => NAMES.find((name) => !slots.some((slot) => slot?.name === name)) ?? "Гость";

// The first slots of the room: the host and the players already in it, then empty seats.
const initialSlots = (settings: TRoomSettings): TSlot[] => {
  const slots: TSlot[] = Array.from({ length: settings.seats }, () => null);
  if (!settings.join) {
    slots[0] = { id: 0, name: "Вы", faction: FACTIONS[0]?.id ?? "", ready: false, you: true, host: true };
    return slots;
  }
  for (let index = 0; index < settings.players; index++) {
    slots[index] = {
      id: index + 1,
      name: freeName(slots),
      faction: freeFaction(slots),
      ready: index > 0 && index % 2 === 1,
      host: index === 0,
    };
  }
  slots[settings.players] = { id: 0, name: "Вы", faction: freeFaction(slots), ready: false, you: true };
  return slots;
};

// Every seat is taken and everyone is ready: the state of `?open=full`.
const fullSlots = (slots: TSlot[]): TSlot[] => {
  const next = [...slots];
  next.forEach((slot, index) => {
    if (slot === null) {
      next[index] = { id: 100 + index, name: freeName(next), faction: freeFaction(next), ready: true };
    }
  });
  return next.map((slot) => (slot ? { ...slot, ready: true } : slot));
};

// Scoped styles: the highlight of a changed slot and a chat scrollbar that is always visible.
const STYLE = `
.lobby-flash { animation: lobby-flash 1.8s ease-out forwards; }
@keyframes lobby-flash {
  0% { background: var(--soft-2); }
  60% { background: var(--soft-2); }
  100% { background: transparent; }
}
.lobby-scroll { overflow-y: scroll; }
.lobby-scroll::-webkit-scrollbar { width: 12px; }
.lobby-scroll::-webkit-scrollbar-track { background: var(--soft); border-left: 1px solid var(--line); }
.lobby-scroll::-webkit-scrollbar-thumb { background: var(--faint); border-radius: 6px; border: 3px solid var(--soft); }
`;

const FactionBadge = ({ id }: { id: string }) => (
  <span
    style={{
      width: 28,
      height: 28,
      borderRadius: "50%",
      border: "1.5px solid var(--ink)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      fontWeight: 800,
      fontSize: 13,
      background: "var(--paper)",
      flex: "none",
    }}
  >
    {factionLetter(id)}
  </span>
);

const ReadyMark = ({ ready }: { ready: boolean }) => (
  <span className="small bold" style={{ color: ready ? "var(--good)" : "var(--muted)" }}>
    {ready ? "✓ Готов" : "Не готов"}
  </span>
);

const LobbyPage = () => {
  const [settings] = useState(readSettings);
  const [slots, setSlots] = useState(() => initialSlots(settings));
  const [chat, setChat] = useState<TMessage[]>(() => [
    { id: 0, author: null, text: settings.join ? "Вы вошли в комнату" : "Вы создали комнату. Ждём игроков." },
  ]);
  const [draft, setDraft] = useState("");
  const tick = useRef(0);
  const lastId = useRef(200);
  const chatBox = useRef<HTMLDivElement>(null);

  const you = slots.find((slot) => slot?.you) ?? null;
  const isHost = Boolean(you?.host);
  const present = slots.filter((slot): slot is TPlayer => slot !== null);
  const notReady = present.filter((player) => !player.ready).length;
  const canStart = isHost && present.length >= 2 && notReady === 0;

  const say = (author: string | null, text: string) =>
    setChat((list) => [...list.slice(-40), { id: lastId.current++, author, text }]);

  useEffect(() => {
    const box = chatBox.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [chat]);

  usePageAction((action) => {
    if (action === "full") setSlots((list) => fullSlots(list));
  });

  // One step of the mock: a player joins, gets ready, changes the faction, talks or leaves.
  useInterval(() => {
    tick.current += 1;
    const stamp = tick.current;
    const others = slots.map((slot, index) => ({ slot, index })).filter(({ slot }) => slot && !slot.you);
    const empty = slots.findIndex((slot) => slot === null);
    const roll = Math.random();
    const update = (index: number, slot: TSlot) =>
      setSlots((list) => list.map((item, i) => (i === index ? slot : item)));

    if (empty >= 0 && roll < 0.45) {
      const name = freeName(slots);
      update(empty, { id: lastId.current++, name, faction: freeFaction(slots), ready: false, flash: stamp });
      say(null, `${name} вошёл в комнату`);
      return;
    }
    const waiting = others.filter(({ slot }) => slot && !slot.ready);
    if (waiting.length > 0 && roll < 0.8) {
      const pick = randomOf(waiting);
      if (pick?.slot) {
        if (Math.random() < 0.3) {
          const faction = freeFaction(slots);
          update(pick.index, { ...pick.slot, faction, flash: stamp });
          say(null, `${pick.slot.name} выбрал фракцию «${factionName(faction)}»`);
        } else {
          update(pick.index, { ...pick.slot, ready: true, flash: stamp });
          say(null, `${pick.slot.name} готов`);
        }
      }
      return;
    }
    const guests = others.filter(({ slot }) => slot && !slot.host);
    if (guests.length > 0 && roll > 0.94) {
      const pick = randomOf(guests);
      if (pick?.slot) {
        update(pick.index, null);
        say(null, `${pick.slot.name} покинул комнату`);
      }
      return;
    }
    const speaker = randomOf(others);
    if (speaker?.slot && Math.random() < 0.6) {
      say(speaker.slot.name, randomOf(CHAT_LINES) ?? "…");
    }
  }, TICK_MS);

  const updateYou = (change: Partial<TPlayer>) =>
    setSlots((list) => list.map((slot) => (slot?.you ? { ...slot, ...change } : slot)));

  const kick = (index: number) => {
    const slot = slots[index];
    if (!slot) return;
    setSlots((list) => list.map((item, i) => (i === index ? null : item)));
    say(null, `${slot.name} удалён из комнаты`);
  };

  const send = () => {
    const text = draft.trim();
    if (text === "") return;
    say("Вы", text);
    setDraft("");
  };

  const status = isHost
    ? present.length < 2
      ? "Нужен хотя бы ещё один игрок"
      : notReady > 0
        ? `Не готовы: ${notReady}`
        : "Все готовы — можно начинать"
    : notReady > 0
      ? `Не готовы: ${notReady}. Игру начинает хозяин.`
      : "Все готовы. Ждём, когда хозяин начнёт игру.";

  const host = present.find((player) => player.host);

  return (
    <MenuScreen
      title={settings.name}
      subtitle={`Лобби комнаты · ${isHost ? "вы хозяин" : `хозяин ${host?.name ?? "—"}`}`}
      width={1240}
      footer={
        <>
          <Button size="big" guide="leave" onClick={() => navigate("/network")}>
            Покинуть
          </Button>
          <Button
            size="big"
            variant="primary"
            guide="start"
            disabled={!canStart}
            title={isHost ? undefined : "Начать игру может только хозяин комнаты"}
            onClick={() => navigate("/game-start")}
          >
            Начать игру
          </Button>
        </>
      }
    >
      <style>{STYLE}</style>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 28 }}>
        <div className="col" style={{ gap: 10 }}>
          <SectionTitle>
            Игроки {present.length} / {settings.seats}
          </SectionTitle>
          <div
            className="field-label"
            style={{ display: "grid", gridTemplateColumns: COLUMNS, gap: 12, padding: "0 12px" }}
          >
            <span>№</span>
            <span>Игрок</span>
            <span>Фракция</span>
            <span>Готовность</span>
            <span />
          </div>
          <div className="col" data-guide="slots" style={{ gap: 8 }}>
            {slots.map((slot, index) => (
              <div
                key={slot ? `p-${slot.id}` : `e-${index}`}
                data-guide={slot?.you ? "you" : undefined}
                style={{
                  position: "relative",
                  display: "grid",
                  gridTemplateColumns: COLUMNS,
                  gap: 12,
                  alignItems: "center",
                  height: SLOT_HEIGHT,
                  padding: "0 12px",
                  borderRadius: 8,
                  // A constant 1.5px border; the own slot gets an inset ring, so the rows keep their content in place.
                  border: slot === null ? "1.5px dashed var(--line)" : "1.5px solid var(--ink)",
                  boxShadow: slot?.you ? "inset 0 0 0 1px var(--ink)" : "none",
                  background: slot === null ? "transparent" : "var(--paper)",
                  overflow: "hidden",
                }}
              >
                {slot?.flash !== undefined ? (
                  <div key={slot.flash} className="lobby-flash" style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
                ) : null}
                <span className="bold num muted" style={{ position: "relative", fontSize: 20 }}>
                  {index + 1}
                </span>
                {slot === null ? (
                  <span className="muted" style={{ position: "relative", gridColumn: "2 / 6" }}>
                    Ожидание…
                  </span>
                ) : (
                  <>
                    <span className="row" style={{ position: "relative", gap: 8 }}>
                      <span className="bold" style={{ fontSize: 16 }}>
                        {slot.name}
                      </span>
                      {slot.host ? (
                        <span className="tiny" style={{ border: "1px solid var(--ink)", borderRadius: 4, padding: "1px 6px" }}>
                          хозяин
                        </span>
                      ) : null}
                    </span>
                    <span className="row" style={{ position: "relative", gap: 8 }} data-guide={slot.you ? "faction" : undefined}>
                      <FactionBadge id={slot.faction} />
                      {slot.you ? (
                        <Select
                          value={slot.faction}
                          onChange={(faction) => updateYou({ faction, ready: false })}
                          options={FACTIONS.map((faction) => ({ value: faction.id, label: faction.name }))}
                          style={{ flex: 1, minWidth: 0 }}
                        />
                      ) : (
                        <span>{factionName(slot.faction)}</span>
                      )}
                    </span>
                    <span style={{ position: "relative" }} data-guide={slot.you ? "ready" : undefined}>
                      {slot.you ? (
                        <Button active={slot.ready} onClick={() => updateYou({ ready: !slot.ready })} style={{ width: 120 }}>
                          {slot.ready ? "✓ Готов" : "Готов?"}
                        </Button>
                      ) : (
                        <ReadyMark ready={slot.ready} />
                      )}
                    </span>
                    <span style={{ position: "relative" }}>
                      {isHost && !slot.you ? (
                        <Button size="small" title="Удалить из комнаты" onClick={() => kick(index)}>
                          ✕
                        </Button>
                      ) : null}
                    </span>
                  </>
                )}
              </div>
            ))}
          </div>
          <div data-guide="status" className="row" style={{ marginTop: 4, gap: 8 }}>
            <span className="bold">{status}</span>
          </div>
          <span className="tiny muted">
            Смена фракции снимает отметку «Готов». Фракции соперников видны всем до начала игры.
          </span>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div data-guide="settings" className="col" style={{ gap: 6 }}>
            <SectionTitle>Настройки комнаты</SectionTitle>
            {[
              ["Название", settings.name],
              ["Мест", String(settings.seats)],
              ["Пароль", settings.lock ? "есть" : "нет"],
              ["Время на фазу", TIMER_LABEL(settings.timer)],
              ["Хозяин", isHost ? "Вы" : (host?.name ?? "—")],
            ].map(([label, value]) => (
              <div key={label} className="row" style={{ justifyContent: "space-between", borderBottom: "1px solid var(--line)", paddingBottom: 4 }}>
                <span className="muted">{label}</span>
                <span className="bold row" style={{ gap: 6 }}>
                  {label === "Пароль" && settings.lock ? <Glyph name="lock" size={16} /> : null}
                  {value}
                </span>
              </div>
            ))}
          </div>
          <div data-guide="chat" className="col" style={{ gap: 8 }}>
            <SectionTitle>Чат</SectionTitle>
            <div
              ref={chatBox}
              className="lobby-scroll panel-soft col"
              style={{ height: CHAT_HEIGHT, padding: "8px 10px", gap: 4, background: "var(--paper)" }}
            >
              {chat.map((message) =>
                message.author === null ? (
                  <span key={message.id} className="small muted" style={{ fontStyle: "italic" }}>
                    {message.text}
                  </span>
                ) : (
                  <span key={message.id} className="small">
                    <span className="bold">{message.author}:</span> {message.text}
                  </span>
                ),
              )}
            </div>
            <form
              className="row"
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
            >
              <input
                className="input"
                value={draft}
                placeholder="Сообщение…"
                onChange={(event) => setDraft(event.target.value)}
                style={{ flex: 1, minWidth: 0 }}
              />
              <Button onClick={send} disabled={draft.trim() === ""}>
                Отправить
              </Button>
            </form>
          </div>
        </div>
      </div>
    </MenuScreen>
  );
};

const page: TPage = {
  id: "lobby",
  path: "/lobby",
  title: "Лобби",
  Component: LobbyPage,
  steps,
  alwaysTag: "на экране",
};

export { page };
