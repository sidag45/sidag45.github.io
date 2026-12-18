import { usePostController } from "../../controllers/usePostController";
import { EmptyState, GroupIcon, JoinButton, LoadError, Loading } from "../components/common";
import { POST_TYPE_LABEL } from "../../models/types";
import { PostActionBar } from "../components/PostActionBar";
import { PostMedia } from "../components/PostMedia";
import { formatEventRange, initials, timeAgo } from "../format";
import { ClickableCard } from "../components/ClickableCard";

function CommentItem({
  cm,
  onReply,
  onDelete,
}: {
  cm: { id: string; author: string; text: string; createdAt: string; mine?: boolean };
  onReply: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="comment">
      <span className="avatar" aria-hidden="true">
        {initials(cm.author)}
      </span>
      <div className="comment__body">
        <div className="comment__head">
          <strong>{cm.mine ? `${cm.author} (you)` : cm.author}</strong>
          <span className="post__meta">{timeAgo(cm.createdAt)}</span>
        </div>
        <p>{cm.text}</p>
        <div className="comment__actions">
          <button className="link-btn" onClick={onReply} aria-label={`Reply to ${cm.author}`}>
            Reply
          </button>
          {cm.mine && (
            <button className="link-btn" onClick={onDelete}>
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PostPage() {
  const c = usePostController();

  if (c.status === "error")
    return (
      <div className="container">
        <LoadError level={1} />
      </div>
    );
  if (c.status !== "ready")
    return (
      <div className="container">
        <Loading what="post" />
      </div>
    );
  if (!c.post) {
    return (
      <div className="container">
        <EmptyState level={1} title="Post not found">
          <p>This post doesn't exist or may have been removed.</p>
          <a className="btn btn--primary" href="feed.html">
            Back to your feed
          </a>
        </EmptyState>
      </div>
    );
  }

  const { post, group, event } = c;

  return (
    <div className="container">
      <a className="back-link" href={`group.html?id=${group.id}`}>
        ← {group.name}
      </a>
      <div className="two-col">
        <article className="post-detail">
          {event && <div className="post-detail__hero" aria-hidden="true" />}
          <p className="eyebrow">
            {group.name} · {POST_TYPE_LABEL[post.type]} · {timeAgo(post.createdAt)}
            {post.important && (
              <>
                {" "}
                <span className="badge badge--accent">Important</span>
              </>
            )}
          </p>
          <h1>{post.title}</h1>
          <p className="post-detail__body">{post.body}</p>
          {post.media && <PostMedia media={post.media} large />}
          <PostActionBar post={post} actions={c.postActions} commentHref="#comment-box">
            <button className="link-btn" onClick={c.report}>
              Report
            </button>
          </PostActionBar>

          <section className="comments" id="comments" aria-labelledby="comments-heading">
            <h2 id="comments-heading">
              Comments <span className="muted">({c.commentTotal})</span>
            </h2>
            {c.threads.length === 0 && <p className="muted">No comments yet. Start the conversation.</p>}
            <ul className="comment-list">
              {c.threads.map(({ comment, replies }) => (
                <li className="thread" key={comment.id}>
                  <CommentItem
                    cm={comment}
                    onReply={() => c.startReply(comment)}
                    onDelete={() => c.deleteComment(comment.id)}
                  />
                  {(replies.length > 0 ||
                    c.replyTo?.id === comment.id ||
                    replies.some((r) => r.id === c.replyTo?.id)) && (
                    <ul className="replies" aria-label={`Replies to ${comment.author}`}>
                      {replies.map((r) => (
                        <li key={r.id}>
                          <CommentItem cm={r} onReply={() => c.startReply(r)} onDelete={() => c.deleteComment(r.id)} />
                        </li>
                      ))}
                      {(c.replyTo?.id === comment.id || replies.some((r) => r.id === c.replyTo?.id)) && (
                        <li>
                          <form
                            className="comment-form reply-form"
                            noValidate
                            onSubmit={(e) => {
                              e.preventDefault();
                              c.addReply();
                            }}
                          >
                            <label htmlFor={`reply-${comment.id}`} className="reply-form__label">
                              Replying to <strong>{c.replyTo!.author}</strong>
                            </label>
                            <textarea
                              id={`reply-${comment.id}`}
                              rows={2}
                              autoFocus
                              placeholder="Write a reply"
                              value={c.replyDraft}
                              maxLength={c.maxComment}
                              aria-invalid={!!c.replyError}
                              aria-describedby={`reply-help-${comment.id}`}
                              onChange={(e) => c.setReplyDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") c.cancelReply();
                              }}
                            />
                            <div className="comment-form__foot">
                              <span
                                id={`reply-help-${comment.id}`}
                                className={`${c.replyError ? "field__error" : "field__hint"} m-0`}
                              >
                                {c.replyError ?? `${c.replyDraft.length} / ${c.maxComment}`}
                              </span>
                              <span className="btn-row">
                                <button type="button" className="btn btn--ghost btn--sm" onClick={c.cancelReply}>
                                  Cancel
                                </button>
                                <button type="submit" className="btn btn--primary btn--sm">
                                  Reply
                                </button>
                              </span>
                            </div>
                          </form>
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            {c.canComment ? (
              <form
                className="comment-form"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  c.addComment();
                }}
              >
                <label htmlFor="comment-box" className="sr-only">
                  Write a comment
                </label>
                <textarea
                  id="comment-box"
                  rows={3}
                  placeholder="Write a comment"
                  value={c.draft}
                  maxLength={c.maxComment}
                  aria-invalid={!!c.commentError}
                  aria-describedby="comment-help"
                  onChange={(e) => c.setDraft(e.target.value)}
                />
                <div className="comment-form__foot">
                  <span id="comment-help" className={`${c.commentError ? "field__error" : "field__hint"} m-0`}>
                    {c.commentError ?? `${c.draft.length} / ${c.maxComment}`}
                  </span>
                  <button type="submit" className="btn btn--primary btn--sm">
                    Post comment
                  </button>
                </div>
              </form>
            ) : (
              <p className="muted" id="comment-box">
                <a href={c.loginToCommentUrl}>Log in</a> to join the conversation.
              </p>
            )}
          </section>
        </article>

        {event ? (
          <aside className="card rsvp-card">
            <h3 className="rsvp-card__when">{formatEventRange(event.post)}</h3>
            <p className="muted rsvp-card__where">{event.post.location}</p>
            <p className="muted" aria-live="polite">
              {event.countLabel}
            </p>
            {event.past ? (
              <p className="muted">This event has ended.</p>
            ) : (
              <>
                <button
                  className={`btn btn--block ${event.rsvp === "going" ? "btn--ghost" : "btn--primary"}`}
                  aria-pressed={event.rsvp === "going"}
                  onClick={() => event.choose("going")}
                >
                  {event.rsvp === "going" ? "Going ✓ (tap to cancel)" : "RSVP: Going"}
                </button>
                <button
                  className="btn btn--ghost btn--block"
                  aria-pressed={event.rsvp === "interested"}
                  onClick={() => event.choose("interested")}
                >
                  {event.rsvp === "interested" ? "Interested ✓" : "Interested"}
                </button>
              </>
            )}
            <hr />
            <p className="eyebrow">Add to calendar</p>
            <div className="cal-buttons">
              <a className="btn btn--ghost btn--sm" href={event.googleUrl} target="_blank" rel="noopener">
                Google
              </a>
              <button className="btn btn--ghost btn--sm" onClick={event.downloadIcs}>
                Outlook (.ics)
              </button>
            </div>
          </aside>
        ) : (
          <aside className="card widget">
            <h3>Posted by</h3>
            <ClickableCard as="div" href={`group.html?id=${group.id}`} className="mini-group">
              <GroupIcon group={group} />
              <div className="mini-group__text">
                <a className="mini-group__name" href={`group.html?id=${group.id}`}>
                  {group.name}
                </a>
                <span className="post__meta">{group.category}</span>
              </div>
            </ClickableCard>
            <JoinButton
              group={group}
              status={c.membership}
              onToggle={c.toggleMembership}
              className="btn--sm btn--block"
            />
          </aside>
        )}
      </div>
    </div>
  );
}
