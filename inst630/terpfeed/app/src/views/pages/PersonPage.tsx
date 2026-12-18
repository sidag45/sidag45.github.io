import { usePersonController } from "../../controllers/usePersonController";
import { ClickableCard } from "../components/ClickableCard";
import { EmptyState, GroupIcon, JoinButton, LoadError, Loading } from "../components/common";
import { initials } from "../format";

export function PersonPage() {
  const c = usePersonController();

  if (c.status === "error")
    return (
      <div className="container">
        <LoadError level={1} />
      </div>
    );
  if (c.status !== "ready")
    return (
      <div className="container">
        <Loading what="profile" />
      </div>
    );
  if (!c.person) {
    return (
      <div className="container">
        <EmptyState level={1} title="Student not found">
          <p>This profile doesn't exist.</p>
          <a className="btn btn--primary" href="friends.html">
            Find people
          </a>
        </EmptyState>
      </div>
    );
  }
  const p = c.person;
  const sharedClasses = new Set(c.shared.classes);
  const sharedInterests = new Set(c.shared.interests);

  return (
    <div className="container profile">
      <a className="back-link" href="friends.html">
        ← Friends
      </a>
      <div className="profile__head">
        <span className="avatar profile__avatar" aria-hidden="true">
          {initials(p.name)}
        </span>
        <div className="profile__who">
          <h1>{p.name}</h1>
          <p className="muted">
            {p.major} · {p.year}
          </p>
        </div>
        <div className="profile__actions">
          {c.friendStatus === "none" && (
            <button className="btn btn--primary" onClick={c.send}>
              Add friend
            </button>
          )}
          {c.friendStatus === "outgoing" && (
            <button className="btn btn--ghost" onClick={c.cancel}>
              Requested · Cancel
            </button>
          )}
          {c.friendStatus === "incoming" && (
            <>
              <button className="btn btn--primary" onClick={c.accept}>
                Accept request
              </button>
              <button className="btn btn--ghost" onClick={c.decline}>
                Decline
              </button>
            </>
          )}
          {c.friendStatus === "friend" && (
            <button className="btn btn--ghost" onClick={c.unfriend} aria-label={`Unfriend ${p.name}`}>
              Friends ✓
            </button>
          )}
        </div>
      </div>

      <section className="profile__section" aria-labelledby="classes-h">
        <h2 id="classes-h">Spring 2027 classes</h2>
        <div className="chips">
          {p.classes.map((cl) => (
            <span key={cl} className={`chip chip--static ${sharedClasses.has(cl) ? "chip--shared" : ""}`}>
              {cl}
              {sharedClasses.has(cl) && <span className="sr-only"> (you're in this class too)</span>}
            </span>
          ))}
        </div>
      </section>

      <section className="profile__section" aria-labelledby="interests-h">
        <h2 id="interests-h">Interests</h2>
        <div className="chips">
          {p.interests.map((it) => (
            <span key={it} className={`chip chip--static ${sharedInterests.has(it) ? "chip--shared" : ""}`}>
              {it}
              {sharedInterests.has(it) && <span className="sr-only"> (shared interest)</span>}
            </span>
          ))}
        </div>
        {(sharedClasses.size > 0 || sharedInterests.size > 0) && (
          <p className="field__hint">Highlighted ones are classes and interests you share with {c.first}.</p>
        )}
      </section>

      <section className="profile__section" aria-labelledby="groups-h">
        <h2 id="groups-h">Groups</h2>
        <div className="profile__groups">
          {c.groups.map((g) => (
            <ClickableCard
              as="div"
              key={g.id}
              href={`group.html?id=${g.id}`}
              className="card mini-group profile__group"
            >
              <GroupIcon group={g} />
              <div className="mini-group__text">
                <a className="mini-group__name" href={`group.html?id=${g.id}`}>
                  {g.name}
                </a>
                <span className="post__meta">{g.category}</span>
              </div>
              <JoinButton group={g} status={c.membership(g)} onToggle={() => c.toggleMembership(g)} />
            </ClickableCard>
          ))}
        </div>
      </section>

      <p className="field__hint prototype-note">Prototype: this is a sample student.</p>
    </div>
  );
}
