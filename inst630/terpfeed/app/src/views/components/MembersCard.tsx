import { useState } from "react";
import type { Person } from "../../models/FriendsModel";
import { initials } from "../format";

interface Props {
  total: number;
  you: { name: string; role: string } | null;
  people: { person: Person; newlyApproved: boolean }[];
}

const PREVIEW = 6;

/** The group's member count and the members we can name, with you first. */
export function MembersCard({ total, you, people }: Props) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? people : people.slice(0, PREVIEW);
  const named = people.length + (you ? 1 : 0);
  const unnamed = Math.max(0, total - named);

  return (
    <section className="card widget members" aria-labelledby="members-heading">
      <h3 id="members-heading" className="members__h">
        Members <span className="members__total">{total.toLocaleString()}</span>
      </h3>
      <ul className="members__list">
        {you && (
          <li>
            <span className="avatar" aria-hidden="true">
              {initials(you.name)}
            </span>
            <span className="members__who">
              <strong>{you.name} (you)</strong>
              <span className="post__meta">{you.role}</span>
            </span>
          </li>
        )}
        {shown.map(({ person: p, newlyApproved }) => (
          <li key={p.id}>
            <span className="avatar" aria-hidden="true">
              {initials(p.name)}
            </span>
            <span className="members__who">
              <a href={`person.html?id=${p.id}`}>{p.name}</a>
              <span className="post__meta">
                {p.major} · {p.year}
              </span>
            </span>
            {newlyApproved && <span className="badge badge--accent">New</span>}
          </li>
        ))}
      </ul>
      {people.length > PREVIEW && (
        <button className="link-btn" onClick={() => setShowAll((s) => !s)} aria-expanded={showAll}>
          {showAll ? "Show fewer" : `Show all ${people.length}`}
        </button>
      )}
      {unnamed > 0 && (
        <p className="field__hint members__more">
          and {unnamed.toLocaleString()} more {unnamed === 1 ? "member" : "members"}. Only sample students are listed in
          this prototype.
        </p>
      )}
    </section>
  );
}
