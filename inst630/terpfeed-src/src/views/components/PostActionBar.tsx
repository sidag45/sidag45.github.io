import type { ReactNode } from "react";
import type { PostActions } from "../../controllers/shared";
import type { Post } from "../../models/types";

const Icon = {
  heart: (filled: boolean) => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  ),
  comment: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M5 5h14v10H10l-5 4z" />
    </svg>
  ),
  share: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" />
    </svg>
  ),
  bookmark: (filled: boolean) => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M6 4h12v16l-6-4-6 4z" />
    </svg>
  ),
};

interface Props {
  post: Post;
  actions: PostActions;
  /** Where "Comment" goes: the post page's comments in lists, or the comment box on the post page. */
  commentHref: string;
  children?: ReactNode;
}

/** Like, comment, share and save, with counts. Extra links (RSVP) can be passed as children. */
export function PostActionBar({ post, actions, commentHref, children }: Props) {
  const s = actions.state(post);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  return (
    <div className="post__actions action-bar">
      <button
        className={`action ${s.liked ? "is-on" : ""}`}
        aria-pressed={s.liked}
        aria-label={`${s.liked ? "Unlike" : "Like"}. ${plural(s.likeCount, "like")}`}
        onClick={() => actions.toggleLike(post.id)}
      >
        {Icon.heart(s.liked)}
        <span aria-hidden="true">{s.likeCount}</span>
      </button>
      <a className="action" href={commentHref} aria-label={`Comment. ${plural(s.commentCount, "comment")}`}>
        {Icon.comment}
        <span aria-hidden="true">{s.commentCount}</span>
      </a>
      <button className="action" onClick={() => actions.share(post)} aria-label="Share">
        {Icon.share}
        <span className="action__label">Share</span>
      </button>
      <button
        className={`action ${s.saved ? "is-on" : ""}`}
        aria-pressed={s.saved}
        onClick={() => actions.toggleSave(post.id)}
      >
        {Icon.bookmark(s.saved)}
        <span className="action__label">{s.saved ? "Saved" : "Save"}</span>
      </button>
      {children && <span className="action-bar__extra">{children}</span>}
    </div>
  );
}
