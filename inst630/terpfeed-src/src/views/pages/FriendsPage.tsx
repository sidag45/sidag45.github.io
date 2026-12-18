import type { PersonRow, FriendsTab } from "../../controllers/useFriendsController";
import { useFriendsController } from "../../controllers/useFriendsController";
import { EmptyState, LoadError, Loading } from "../components/common";
import { initials } from "../format";
import { ClickableCard } from "../components/ClickableCard";

type Controller = ReturnType<typeof useFriendsController>;

/** "Both in INST630 · Terp Tennis Club" — what you have in common, in one line. */
function sharedLine(r: PersonRow): string | null {
  // A class and its course group share a name (INST630), so list each name once.
  const parts = [...new Set([...r.shared.classes, ...r.sharedGroupNames, ...r.shared.interests])];
  if (!parts.length) return null;
  const shown = parts.slice(0, 3).join(", ");
  return `In common: ${shown}${parts.length > 3 ? ` +${parts.length - 3} more` : ""}`;
}

function PersonCard({ r, c }: { r: PersonRow; c: Controller }) {
  const { person: p } = r;
  const first = p.name.split(" ")[0];
  const common = sharedLine(r);
  return (
    <ClickableCard href={`person.html?id=${p.id}`} className="card person-card">
      <span className="avatar avatar--lg" aria-hidden="true">
        {initials(p.name)}
      </span>
      <div className="person-card__text">
        <a className="group-title group-title--link" href={`person.html?id=${p.id}`}>
          {p.name}
        </a>
        <span className="post__meta">
          {p.major} · {p.year}
        </span>
        {common && <span className="person-card__common">{common}</span>}
      </div>
      <div className="person-card__actions">
        {r.status === "none" && (
          <button className="btn btn--primary btn--sm" onClick={() => c.send(p.id)}>
            Add friend
          </button>
        )}
        {r.status === "outgoing" && (
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => c.cancel(p.id)}
            aria-label={`Cancel friend request to ${p.name}`}
          >
            Requested · Cancel
          </button>
        )}
        {r.status === "incoming" && (
          <>
            <button
              className="btn btn--primary btn--sm"
              onClick={() => c.accept(p.id)}
              aria-label={`Accept ${first}'s request`}
            >
              Accept
            </button>
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => c.decline(p.id)}
              aria-label={`Decline ${first}'s request`}
            >
              Decline
            </button>
          </>
        )}
        {r.status === "friend" && (
          <button className="btn btn--ghost btn--sm" onClick={() => c.unfriend(p.id)} aria-label={`Unfriend ${p.name}`}>
            Friends ✓
          </button>
        )}
      </div>
    </ClickableCard>
  );
}

function PeopleList({ rows, c, empty }: { rows: PersonRow[]; c: Controller; empty?: string }) {
  if (!rows.length) return empty ? <p className="muted">{empty}</p> : null;
  return (
    <div className="people-list">
      {rows.map((r) => (
        <PersonCard key={r.person.id} r={r} c={c} />
      ))}
    </div>
  );
}

const TABS: { key: FriendsTab; label: string }[] = [
  { key: "find", label: "Find people" },
  { key: "requests", label: "Requests" },
  { key: "friends", label: "Your friends" },
];

export function FriendsPage() {
  const c = useFriendsController();
  if (c.hidden) return null;

  const badge = (key: FriendsTab) =>
    key === "requests" && c.counts.requests
      ? c.counts.requests
      : key === "friends" && c.counts.friends
        ? c.counts.friends
        : null;

  return (
    <div className="container friends">
      <h1>Friends</h1>
      <p className="muted">Find classmates and teammates, and see who's in your classes.</p>

      <div className="tabs tabs--wide" role="tablist" aria-label="Friends">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={c.tab === t.key}
            aria-controls={`panel-${t.key}`}
            onClick={() => c.setTab(t.key)}
          >
            {t.label}
            {badge(t.key) !== null && <span className="tab-count">{badge(t.key)}</span>}
          </button>
        ))}
      </div>

      {c.status === "error" ? (
        <LoadError />
      ) : c.status !== "ready" ? (
        <Loading what="people" />
      ) : (
        <>
          <section id="panel-find" role="tabpanel" aria-labelledby="tab-find" hidden={c.tab !== "find"}>
            <form role="search" onSubmit={(e) => e.preventDefault()}>
              <label className="search-field">
                <span className="sr-only">Search people</span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  placeholder="Search by name, major, class or interest, e.g. INST630"
                  autoComplete="off"
                  value={c.query}
                  onChange={(e) => c.setQuery(e.target.value)}
                />
              </label>
            </form>

            {c.query.trim() ? (
              <>
                <p className="results-count" aria-live="polite">
                  {c.results.length} {c.results.length === 1 ? "person" : "people"} for "{c.query.trim()}"
                </p>
                {c.results.length ? (
                  <PeopleList rows={c.results} c={c} />
                ) : (
                  <EmptyState title="No one found">
                    <p>Try a first name, a major or a course code.</p>
                  </EmptyState>
                )}
              </>
            ) : (
              <>
                <p className="eyebrow section-label">People you may know</p>
                <PeopleList
                  rows={c.suggestions}
                  c={c}
                  empty="Add classes and interests in onboarding, or follow a few groups, to see people you have in common."
                />
              </>
            )}
          </section>

          <section id="panel-requests" role="tabpanel" aria-labelledby="tab-requests" hidden={c.tab !== "requests"}>
            <p className="eyebrow section-label">Received</p>
            <PeopleList rows={c.incoming} c={c} empty="No new friend requests." />
            <p className="eyebrow section-label">Sent</p>
            <PeopleList rows={c.outgoing} c={c} empty="You haven't sent any requests." />
          </section>

          <section id="panel-friends" role="tabpanel" aria-labelledby="tab-friends" hidden={c.tab !== "friends"}>
            <PeopleList rows={c.friendsList} c={c} empty="No friends yet. Find people you share classes with." />
          </section>

          <p className="field__hint prototype-note">
            Prototype: these are sample students, and requests are saved only in this browser. Sent requests stay
            pending until TerpFeed has a server to deliver them.
          </p>
        </>
      )}
    </div>
  );
}
