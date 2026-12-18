import { useFeedController } from "../../controllers/useFeedController";
import type { FeedFilter, FeedView } from "../../models/types";
import { ChipGroup, EmptyState, EventRow, GroupIcon, JoinButton, LoadError, SideNote } from "../components/common";
import { Composer } from "../components/Composer";
import { PostCard } from "../components/PostCard";
import { formatTime } from "../format";
import { ClickableCard } from "../components/ClickableCard";

const VIEWS: { value: FeedView; label: string }[] = [
  { value: "all", label: "All updates" },
  { value: "important", label: "Important" },
  { value: "saved", label: "Saved" },
];
const FILTERS: { value: FeedFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "Classes", label: "Classes" },
  { value: "Clubs", label: "Clubs" },
  { value: "Sports/Rec", label: "Sports/Rec" },
  { value: "Interests", label: "Interests" },
  { value: "announcement", label: "Announcements" },
  { value: "event", label: "Events" },
];

export function FeedPage() {
  const c = useFeedController();
  if (c.hidden) return null;

  return (
    <div className="container feed-layout">
      <aside className="sidebar" aria-label="Feed views">
        <p className="eyebrow">Feed</p>
        <ul className="side-nav">
          {VIEWS.map((v) => (
            <li key={v.value}>
              <button aria-pressed={c.view === v.value} onClick={() => c.setView(v.value)}>
                {v.label}
              </button>
            </li>
          ))}
        </ul>
        <div className="following">
          <p className="eyebrow">Following</p>
          <ul className="side-nav">
            {c.following.length ? (
              c.following.map((g) => (
                <li key={g.id}>
                  <a href={`group.html?id=${g.id}`}>
                    <GroupIcon group={g} />
                    {g.name}
                  </a>
                </li>
              ))
            ) : (
              <li className="muted text-sm side-nav__note">Not following any groups yet.</li>
            )}
          </ul>
          <a className="btn btn--ghost btn--sm btn--block" href="explore.html">
            + Find groups
          </a>
        </div>
      </aside>

      <section aria-labelledby="feed-heading">
        <h1 id="feed-heading" className="sr-only">
          Your feed
        </h1>
        <Composer />
        <a
          className="announce-banner"
          href="announcements.html"
          aria-label={`Announcements, ${c.unreadAnnouncements ? `${c.unreadAnnouncements} unread` : "all caught up"}`}
        >
          <svg
            className="announce-banner__icon"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M3 10v4h4l6 4V6L7 10H3zM16 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
          </svg>
          <span className="announce-banner__title">Announcements</span>
          <span className={`announce-banner__count ${c.unreadAnnouncements ? "has-unread" : ""}`}>
            {c.unreadAnnouncements ? `${c.unreadAnnouncements} unread` : "All caught up"}
          </span>
          <span className="announce-banner__chevron" aria-hidden="true">
            ›
          </span>
        </a>
        <div className="feed-toolbar">
          <ChipGroup label="Filter posts" options={FILTERS} value={c.filter} onChange={c.setFilter} />
        </div>
        <p className="results-count results-count--flush" aria-live="polite">
          {c.status === "ready" && !c.empty ? `${c.posts.length} ${c.posts.length === 1 ? "post" : "posts"}` : ""}
        </p>
        <div className="feed-list">
          {c.status === "error" ? (
            <LoadError />
          ) : c.status !== "ready" ? null : c.empty === "no-follows" ? (
            <EmptyState title="Your feed is empty">
              <p>Follow a few classes, clubs or teams and their updates will show up here.</p>
              <a className="btn btn--primary" href="explore.html">
                Explore groups
              </a>
            </EmptyState>
          ) : c.empty ? (
            <EmptyState title="Nothing here">
              <p>{c.empty === "no-saved" ? "You haven't saved any posts yet." : "No posts match this filter."}</p>
            </EmptyState>
          ) : (
            c.posts.map(({ post, group }) => (
              <PostCard key={post.id} post={post} group={group} actions={c.postActions} />
            ))
          )}
        </div>
      </section>

      <aside className="rightbar" aria-label="Upcoming and suggested">
        <section className="card widget">
          <h3>Upcoming events</h3>
          {c.upcoming.length ? (
            c.upcoming.map(({ post, group }) => (
              <EventRow key={post.id} post={post} subtitle={`${group.name} · ${formatTime(post.eventStart)}`} />
            ))
          ) : (
            <SideNote>No upcoming events from groups you follow.</SideNote>
          )}
        </section>
        <section className="card widget">
          <h3>Suggested groups</h3>
          {c.suggestions.length ? (
            c.suggestions.map(({ group, membership }) => (
              <ClickableCard as="div" href={`group.html?id=${group.id}`} className="mini-group" key={group.id}>
                <GroupIcon group={group} />
                <div className="mini-group__text">
                  <a className="mini-group__name" href={`group.html?id=${group.id}`}>
                    {group.name}
                  </a>
                  <span className="post__meta">{group.category}</span>
                </div>
                <JoinButton group={group} status={membership} onToggle={() => c.toggleMembership(group)} />
              </ClickableCard>
            ))
          ) : (
            <SideNote>You follow every group. Nice.</SideNote>
          )}
        </section>
      </aside>
    </div>
  );
}
