import { useAnnouncementsController } from "../../controllers/useAnnouncementsController";
import type { AnnouncementScope } from "../../controllers/useAnnouncementsController";
import { ChipGroup, EmptyState, GroupIcon, LoadError, Loading } from "../components/common";
import { timeAgo } from "../format";
import { ClickableCard } from "../components/ClickableCard";

const SCOPES: { value: AnnouncementScope; label: string }[] = [
  { value: "all", label: "All of TerpFeed" },
  { value: "following", label: "Groups you follow" },
];

export function AnnouncementsPage() {
  const c = useAnnouncementsController();

  return (
    <div className="container announcements">
      <p className="eyebrow eyebrow--accent">Important only</p>
      <h1>Announcements</h1>
      <p className="muted">
        Posts that group admins marked as Important. Admins can mark only two posts a week, so this list stays short.
      </p>

      {c.loggedIn && (
        <div className="scope-row">
          <ChipGroup label="Show announcements from" options={SCOPES} value={c.scope} onChange={c.setScope} />
        </div>
      )}

      <p className="results-count" aria-live="polite">
        {c.status === "ready" && `${c.items.length} ${c.items.length === 1 ? "announcement" : "announcements"}`}
      </p>

      {c.status === "error" ? (
        <LoadError />
      ) : c.status !== "ready" ? (
        <Loading what="announcements" />
      ) : c.items.length === 0 ? (
        <EmptyState title="No announcements">
          <p>None of the groups you follow have marked a post as Important.</p>
          <a className="btn btn--ghost btn--sm" href="explore.html">
            Find groups
          </a>
        </EmptyState>
      ) : (
        <ul className="announce-list">
          {c.items.map(({ post, group, postedBy, isNew }) => (
            <ClickableCard as="li" href={`post.html?id=${post.id}`} className="announce" key={post.id}>
              <GroupIcon group={group} />
              <div className="announce__text">
                <a className="announce__title" href={`post.html?id=${post.id}`}>
                  {isNew && <span className="badge badge--accent announce__new">New</span>}
                  {post.title}
                </a>
                <span className="announce__by">
                  Posted by {postedBy} of <a href={`group.html?id=${group.id}`}>{group.name}</a>
                  <span aria-hidden="true"> · </span>
                  <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
                </span>
                <p className="announce__body">{post.body}</p>
              </div>
              <a className="announce__open link-btn" href={`post.html?id=${post.id}`} aria-label={`Open ${post.title}`}>
                Open
              </a>
            </ClickableCard>
          ))}
        </ul>
      )}
    </div>
  );
}
