import { Observable } from "./Observable";
import { fetchJSON, read, write } from "./storage";
import type { LoadStatus, Post } from "./types";

export interface Comment {
  id: string;
  postId: string;
  author: string;
  text: string;
  createdAt: string;
  /** Set on replies: the top-level comment this answers. Replies are one level deep. */
  parentId?: string;
  mine?: boolean;
}

export interface Thread {
  comment: Comment;
  replies: Comment[];
}

interface SampleComment {
  id: string;
  postId: string;
  author: string;
  hoursAgo: number;
  text: string;
  parentId?: string;
}

const LIKES_KEY = "tf_likes";
const COMMENTS_KEY = "tf_comments";
export const MAX_COMMENT = 500;
const HOUR = 3_600_000;

/** Likes and comments on posts: sample ones from data/comments.json plus the student's own. */
export class InteractionsModel extends Observable {
  status: LoadStatus = "idle";
  private sample: SampleComment[] = [];
  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    if (!this.loading) {
      this.status = "loading";
      this.loading = fetchJSON<{ comments: SampleComment[] }>("data/comments.json")
        .then(({ comments }) => {
          this.sample = comments;
          this.status = "ready";
          this.notify();
        })
        .catch((err: Error) => {
          console.error(err);
          this.status = "error";
          this.notify();
          throw err;
        });
    }
    return this.loading;
  }

  /* Likes */
  isLiked(postId: string): boolean {
    return read<string[]>(LIKES_KEY, []).includes(postId);
  }
  likeCount(post: Post): number {
    return (post.likes ?? 0) + (this.isLiked(post.id) ? 1 : 0);
  }
  /** Returns true if the post is now liked. */
  toggleLike(postId: string): boolean {
    const list = read<string[]>(LIKES_KEY, []);
    const liked = !list.includes(postId);
    write(LIKES_KEY, liked ? [...list, postId] : list.filter((id) => id !== postId));
    this.notify();
    return liked;
  }

  /* Comments */
  /** Oldest first. Sample comments are never shown as older than the post they're on. */
  comments(post: Post): Comment[] {
    const postTime = new Date(post.createdAt).getTime();
    const now = Date.now();
    const sample = this.sample
      .filter((c) => c.postId === post.id)
      .map((c, i) => ({
        id: c.id,
        postId: c.postId,
        author: c.author,
        text: c.text,
        parentId: c.parentId,
        // Never before the post, never in the future, and replies stay after what they answer.
        createdAt: new Date(
          Math.min(now, Math.max(now - c.hoursAgo * HOUR, postTime + (i + 1) * 10 * 60_000)),
        ).toISOString(),
      }));
    const mine = read<Comment[]>(COMMENTS_KEY, [])
      .filter((c) => c.postId === post.id)
      .map((c) => ({ ...c, mine: true }));
    return [...sample, ...mine].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  /** Top-level comments, oldest first, each with its replies, oldest first. */
  threads(post: Post): Thread[] {
    const all = this.comments(post);
    const ids = new Set(all.map((c) => c.id));
    // A reply whose parent is gone (deleted) is shown as a top-level comment.
    const top = all.filter((c) => !c.parentId || !ids.has(c.parentId));
    return top.map((comment) => ({ comment, replies: all.filter((r) => r.parentId === comment.id) }));
  }

  commentCount(postId: string): number {
    // Sample comments and your own, counted in a single pass.
    return [...this.sample, ...read<Comment[]>(COMMENTS_KEY, [])].reduce(
      (count, c) => (c.postId === postId ? count + 1 : count),
      0,
    );
  }

  validateComment(text: string): string | null {
    const t = text.trim();
    if (!t) return "Write something first.";
    if (t.length > MAX_COMMENT) return `Keep comments under ${MAX_COMMENT} characters.`;
    return null;
  }
  /** Pass parentId to reply. Replying to a reply joins the same thread (its parent). */
  addComment(postId: string, text: string, author: string, parentId?: string): Comment {
    const parent = parentId ? this.findComment(parentId) : undefined;
    const comment: Comment = {
      id: `my-${Date.now().toString(36)}`,
      postId,
      author,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      ...(parent ? { parentId: parent.parentId ?? parent.id } : {}),
    };
    write(COMMENTS_KEY, [...read<Comment[]>(COMMENTS_KEY, []), comment]);
    this.notify();
    return comment;
  }
  /** Deletes your comment and your replies under it. Other people's replies stay, shown on their own. */
  deleteComment(id: string): void {
    write(
      COMMENTS_KEY,
      read<Comment[]>(COMMENTS_KEY, []).filter((c) => c.id !== id && c.parentId !== id),
    );
    this.notify();
  }

  private findComment(id: string): { id: string; parentId?: string } | undefined {
    return this.sample.find((c) => c.id === id) ?? read<Comment[]>(COMMENTS_KEY, []).find((c) => c.id === id);
  }
}
