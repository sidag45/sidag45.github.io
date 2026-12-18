import type { useGroupController } from "../../controllers/useGroupController";
import type { Group } from "../../models/types";
import { initials, timeAgo } from "../format";

type Admin = NonNullable<Extract<ReturnType<typeof useGroupController>, { admin: unknown }>["admin"]>;

/** Pending join requests for a group you run, shown at the top of its page. */
export function PendingRequests({ group, admin }: { group: Group; admin: Admin }) {
  return (
    <section className="card pending-requests" aria-labelledby="pending-heading">
      <h2 id="pending-heading" className="admin-panel__h">
        Pending join requests
        {admin.requests.length > 0 && <span className="tab-count">{admin.requests.length}</span>}
      </h2>
      {admin.requests.length === 0 ? (
        <p className="muted m-0">No one is waiting to join {group.name}.</p>
      ) : (
        <ul className="admin-requests">
          {admin.requests.map(({ person: p, at }) => (
            <li key={p.id}>
              <span className="avatar" aria-hidden="true">
                {initials(p.name)}
              </span>
              <span className="admin-requests__who">
                <a href={`person.html?id=${p.id}`}>{p.name}</a>
                <span className="post__meta">
                  {p.major} · {p.year} · asked {timeAgo(at)}
                </span>
              </span>
              <button
                className="btn btn--primary btn--sm"
                onClick={() => admin.approve(p)}
                aria-label={`Approve ${p.name}`}
              >
                Approve
              </button>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => admin.decline(p)}
                aria-label={`Decline ${p.name}`}
              >
                Decline
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
