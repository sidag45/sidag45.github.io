/* Small building blocks used across pages. */
import type { ReactNode } from "react";
import type { EventPost, Group, Membership } from "../../models/types";
import { dayOfMonth, formatTime, initials, monthShort } from "../format";

export function GroupIcon({ group, large = false }: { group: Pick<Group, "name">; large?: boolean }) {
  return (
    <span className={`group-icon ${large ? "group-icon--lg" : ""}`} aria-hidden="true">
      {initials(group.name)}
    </span>
  );
}

export function FollowButton(props: { following: boolean; onToggle: () => void; className?: string }) {
  const { following, onToggle, className = "btn--sm" } = props;
  return (
    <button
      className={`btn ${following ? "btn--ghost" : "btn--primary"} ${className}`}
      aria-pressed={following}
      onClick={onToggle}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}

/** Join, follow, request or leave a group. The label says where you stand:
    open groups: Follow / Following; request-only groups: Request to join / Requested / Member; Admin. */
export function JoinButton(props: { group: Group; status: Membership; onToggle: () => void; className?: string }) {
  const { group, status, onToggle, className = "btn--sm" } = props;
  const request = group.joinPolicy === "request";
  const label =
    status === "admin"
      ? "Admin"
      : status === "member"
        ? request
          ? "Member"
          : "Following"
        : status === "requested"
          ? "Requested"
          : request
            ? "Request to join"
            : "Follow";
  const aria =
    status === "admin"
      ? `You're an admin of ${group.name}`
      : status === "member"
        ? `${label}. Leave ${group.name}`
        : status === "requested"
          ? `Request sent to ${group.name}. Cancel request`
          : `${label}: ${group.name}`;
  return (
    <button
      className={`btn ${status === "none" ? "btn--primary" : "btn--ghost"} ${status === "admin" ? "btn--admin" : ""} ${className}`}
      aria-pressed={status === "member" || status === "admin" || status === "requested"}
      aria-label={aria}
      title={status === "requested" ? "Waiting for an admin. Click to cancel." : undefined}
      onClick={onToggle}
    >
      {status === "admin" && <span aria-hidden="true">★</span>}
      {label}
    </button>
  );
}

/** A date pill and title linking to an event, used in "Upcoming events" lists. */
export function EventRow({ post, subtitle }: { post: EventPost; subtitle: string }) {
  return (
    <a className="event-row" href={`post.html?id=${post.id}`}>
      <span className="date-pill">
        {monthShort(post.eventStart)}
        <strong>{dayOfMonth(post.eventStart)}</strong>
      </span>
      <span>
        <strong className="event-row__title">{post.title}</strong>
        <span className="post__meta event-row__meta">{subtitle || formatTime(post.eventStart)}</span>
      </span>
    </a>
  );
}

export function EmptyState(props: { title: string; children?: ReactNode; role?: "alert"; className?: string }) {
  return (
    <div className={`empty ${props.className ?? ""}`} role={props.role}>
      <h3>{props.title}</h3>
      {props.children}
    </div>
  );
}

export function LoadError() {
  return (
    <EmptyState title="Couldn't load TerpFeed data" role="alert">
      <p>
        If you opened this file directly from your computer, run it through a local server (for example{" "}
        <code>npm run preview</code>) or the published site instead.
      </p>
    </EmptyState>
  );
}

export function Loading({ what }: { what: string }) {
  return <p className="muted">Loading {what}…</p>;
}

export function SideNote({ children }: { children: ReactNode }) {
  return <p className="muted m-0 text-sm">{children}</p>;
}

/** A row of toggle chips, e.g. filters or categories. */
export function ChipGroup<T extends string>(props: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="chips" role="group" aria-label={props.label}>
      {props.options.map((o) => (
        <button
          key={o.value}
          className="chip"
          aria-pressed={props.value === o.value}
          onClick={() => props.onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
