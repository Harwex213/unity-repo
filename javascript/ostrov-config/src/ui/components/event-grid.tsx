import { CATEGORY_LABELS, EVENT_CATEGORIES, NEGATIVE_EVENTS, SCOPE_LABELS } from "../../core/negative-events";
import type { FC } from "react";

/**
 * Every negative event on one page.
 * The events are grouped by category.
 * Each category is a heading and a grid of cards.
 * The data is static, so the component reads no signals.
 */
const EventGrid: FC = () => (
  <div className="event-page">
    {EVENT_CATEGORIES.map((category) => {
      const events = NEGATIVE_EVENTS.filter((event) => event.category === category);

      return (
        <section key={category} className="event-section">
          <h2 className="event-section-title">
            {CATEGORY_LABELS[category]} <span className="muted">· {events.length}</span>
          </h2>
          <div className="event-grid">
            {events.map((event) => (
              <article key={event.id} className="event-card">
                <img className="event-card-icon" src={event.icon} alt="" width={96} height={96} draggable={false} />
                <h3 className="event-card-title">{event.label}</h3>
                <div className="event-card-id muted">id: {event.id}</div>
                <p className="event-card-description">{event.description}</p>
                <p className={event.scope === "player" ? "event-scope" : "event-scope event-scope--global"}>
                  {SCOPE_LABELS[event.scope]}
                </p>
              </article>
            ))}
          </div>
        </section>
      );
    })}
  </div>
);

export { EventGrid };
