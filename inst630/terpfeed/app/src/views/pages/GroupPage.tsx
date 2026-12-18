import { useGroupController } from "../../controllers/useGroupController";
import type { NotifLevel } from "../../models/types";
import { EmptyState, EventRow, GroupIcon, JoinButton, LoadError, Loading, SideNote } from "../components/common";
import { PendingRequests } from "../components/AdminPanel";
import { Composer } from "../components/Composer";
import { MembersCard } from "../components/MembersCard";
import { PostCard } from "../components/PostCard";
import { initials } from "../format";
import { MeshBanner } from "../components/MeshBanner";

export function GroupPage() {
  const c = useGroupController();

  if (c.status === "error")
    return (
      <div className="container">
        <LoadError level={1} />
      </div>
    );
  if (c.status !== "ready")
    return (
      <div className="container">
        <Loading what="group" />
      </div>
    );
  if (!c.group) {
    return (
      <div className="container">
        <EmptyState level={1} title="Group not found">
          <p>This group doesn't exist or may have been removed.</p>
          <a className="btn btn--primary" href="explore.html">
            Explore groups
          </a>
        </EmptyState>
      </div>
    );
  }

  const { group } = c;
  const postList = (list: typeof c.recent, empty: string) =>
    list.length ? (
      <div className="feed-list">
        {list.map((post) => (
          <PostCard key={post.id} post={post} group={group} showGroup={false} actions={c.postActions} />
        ))}
      </div>
    ) : (
      <p className="muted">{empty}</p>
    );

  return (
    <div className="container">
      <MeshBanner seed={group.id} all={c.bannerIds} className="group-cover" />
      <div className="group-header">
        <GroupIcon group={group} large />
        <div className="group-header__text">
          <h1>{group.name}</h1>
          <div className="muted">
            {group.fullName && `${group.fullName} · `}
            {group.category} · {c.followerCount.toLocaleString()}{" "}
            {group.joinPolicy === "request" ? "members" : "followers"} ·{" "}
            {group.admins.length + (c.membership === "admin" ? 1 : 0)}{" "}
            {group.admins.length + (c.membership === "admin" ? 1 : 0) === 1 ? "admin" : "admins"}
            {group.verified && (
              <>
                {" "}
                <span className="badge badge--verified">Verified class</span>
              </>
            )}
            {c.membership === "admin" && (
              <>
                {" "}
                <span className="badge badge--accent">You're an admin</span>
              </>
            )}
          </div>
          {group.joinPolicy === "request" && c.membership !== "admin" && c.membership !== "member" && (
            <p className="join-note">
              {c.membership === "requested"
                ? "Your request is waiting for an admin to approve it. "
                : "Joining needs an admin's approval. "}
              {group.joinNote}
            </p>
          )}
        </div>
        <div className="group-header__actions">
          <label>
            <span className="sr-only">Notifications for this group</span>
            <select
              value={c.notif}
              disabled={!c.isMember}
              title="Notifications"
              onChange={(e) => c.setNotif(e.target.value as NotifLevel)}
            >
              <option value="all">Notifications: All</option>
              <option value="important">Notifications: Important only</option>
              <option value="mute">Notifications: Mute</option>
            </select>
          </label>
          <JoinButton group={group} status={c.membership} onToggle={c.toggleMembership} className="" />
        </div>
      </div>

      <div className="two-col">
        <section aria-label="Posts">
          {c.admin && <PendingRequests group={group} admin={c.admin} />}
          <Composer groupId={group.id} />
          {c.pinned.length > 0 && (
            <>
              <p className="eyebrow section-label">Pinned</p>
              {postList(c.pinned, "")}
            </>
          )}
          <p className="eyebrow section-label">Recent</p>
          {postList(c.recent, "No posts yet.")}
        </section>

        <aside>
          <section className="card widget">
            <h3>About</h3>
            <p className="muted m-0">{group.description}</p>
          </section>
          <MembersCard total={c.members.total} you={c.members.you} people={c.members.people} />
          <section className="card widget">
            <h3>Upcoming events</h3>
            {c.upcoming.length ? (
              c.upcoming.map((p) => <EventRow key={p.id} post={p} subtitle="" />)
            ) : (
              <SideNote>No upcoming events.</SideNote>
            )}
          </section>
          <section className="card widget">
            <h3>Admins</h3>
            <ul className="admin-list">
              {c.membership === "admin" && c.user && (
                <li>
                  <span className="avatar" aria-hidden="true">
                    {initials(c.user)}
                  </span>
                  {c.user} (you)
                </li>
              )}
              {group.admins.map((a) => (
                <li key={a}>
                  <span className="avatar" aria-hidden="true">
                    {initials(a)}
                  </span>
                  {a}
                </li>
              ))}
            </ul>
          </section>
          <button className="link-btn report-link" onClick={c.report}>
            Report group
          </button>
        </aside>
      </div>
    </div>
  );
}
