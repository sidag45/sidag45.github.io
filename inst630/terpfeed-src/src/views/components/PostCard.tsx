import type { PostActions } from "../../controllers/shared";
import type { Group, Post } from "../../models/types";
import { isEvent, POST_TYPE_LABEL } from "../../models/types";
import { formatEventRange, timeAgo } from "../format";
import { ClickableCard } from "./ClickableCard";
import { GroupIcon } from "./common";
import { PostActionBar } from "./PostActionBar";
import { PostMedia } from "./PostMedia";

interface Props {
  post: Post;
  group: Group;
  actions: PostActions;
  showGroup?: boolean;
}

/** A post in a list: group, title, body, media, event details, and like / comment / share / save. */
export function PostCard({ post, group, actions, showGroup = true }: Props) {
  return (
    <ClickableCard href={`post.html?id=${post.id}`} className={`card post ${post.important ? "post--important" : ""}`}>
      <div className="post__head">
        {showGroup && <GroupIcon group={group} />}
        <div>
          {showGroup && (
            <a className="post__group" href={`group.html?id=${group.id}`}>
              {group.name}
            </a>
          )}
          <div className="post__meta">
            {POST_TYPE_LABEL[post.type]} · {timeAgo(post.createdAt)}
          </div>
        </div>
        <div className="post__badges">
          {post.important && <span className="badge badge--accent">Important</span>}
          {post.pinned && <span className="badge">Pinned</span>}
        </div>
      </div>
      <h2 className="post__title">
        <a href={`post.html?id=${post.id}`}>{post.title}</a>
      </h2>
      <p className="post__body">{post.body}</p>
      {post.media && <PostMedia media={post.media} />}
      {isEvent(post) && (
        <div className="post__event">
          <span>
            <strong>{formatEventRange(post)}</strong>
          </span>
          <span className="muted">{post.location}</span>
        </div>
      )}
      <PostActionBar post={post} actions={actions} commentHref={`post.html?id=${post.id}#comments`}>
        {isEvent(post) && (
          <a className="link-btn" href={`post.html?id=${post.id}`}>
            RSVP
          </a>
        )}
      </PostActionBar>
    </ClickableCard>
  );
}
