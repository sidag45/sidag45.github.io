import { useEffect, useRef, useState } from "react";
import { useNotificationsController } from "../../controllers/useNotificationsController";
import { initials, timeAgo } from "../format";

/** The bell in the header: a count of join requests to groups you run, and a dropdown to answer them. */
export function NotificationBell() {
  const c = useNotificationsController();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close on Escape (focus back on the bell) or on a click anywhere outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (!c.show) return null;
  const label = c.count
    ? `Notifications, ${c.count} join ${c.count === 1 ? "request" : "requests"}`
    : "Notifications, none new";

  return (
    <div className="notif" ref={rootRef}>
      <button
        ref={buttonRef}
        className="notif__bell"
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-controls="notif-panel"
        onClick={() => setOpen((o) => !o)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {c.count > 0 && (
          <span className="notif__count" aria-hidden="true">
            {c.count}
          </span>
        )}
      </button>

      {open && (
        <div className="notif__panel" id="notif-panel" role="region" aria-label="Notifications">
          <div className="notif__head">
            <strong>Notifications</strong>
            {c.count > 0 && (
              <span className="muted">
                {c.count} join {c.count === 1 ? "request" : "requests"}
              </span>
            )}
          </div>
          {c.notices.length === 0 ? (
            <p className="notif__empty">You're all caught up.</p>
          ) : (
            <ul className="notif__list">
              {c.notices.map((n) => (
                <li key={n.key} className="notif__item">
                  <span className="avatar" aria-hidden="true">
                    {initials(n.person.name)}
                  </span>
                  <div className="notif__text">
                    <p>
                      <a href={`person.html?id=${n.person.id}`}>{n.person.name}</a> asked to join{" "}
                      <a href={`group.html?id=${n.group.id}`}>{n.group.name}</a>
                    </p>
                    <span className="post__meta">{timeAgo(n.at)}</span>
                    <div className="notif__actions">
                      <button
                        className="btn btn--primary btn--sm"
                        onClick={() => c.approve(n)}
                        aria-label={`Approve ${n.person.name} for ${n.group.name}`}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => c.decline(n)}
                        aria-label={`Decline ${n.person.name} for ${n.group.name}`}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
