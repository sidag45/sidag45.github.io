import { Observable } from "./Observable";
import { fetchJSON, read, write } from "./storage";
import type { Category, EventPost, FeedFilter, FeedView, Group, LoadStatus, Post } from "./types";
import { isEvent } from "./types";

const WEEK_MS = 7 * 86_400_000;
const MY_POSTS = "tf_my_posts";
/** Admins can mark only this many posts Important per group per week, so the highlight keeps its meaning. */
export const IMPORTANT_PER_WEEK = 2;
const DATE_FIELDS = ["createdAt", "eventStart", "eventEnd"] as const;

/** Sample groups and posts, plus every rule about which posts and groups to show. */
export class ContentModel extends Observable {
  status: LoadStatus = "idle";
  error: Error | null = null;
  private groupList: Group[] = [];
  private postList: Post[] = [];
  private groupById = new Map<string, Group>();
  private loading: Promise<void> | null = null;

  /** Loads data/groups.json and data/posts.json once; later calls reuse the result. */
  load(): Promise<void> {
    if (!this.loading) {
      this.status = "loading";
      this.loading = Promise.all([fetchJSON<Group[]>("data/groups.json"), fetchJSON<Post[]>("data/posts.json")])
        .then(([groups, posts]) => {
          this.groupList = groups;
          // Posts you published as an admin are real dates already, so they skip the sample-date shift.
          this.postList = [...read<Post[]>(MY_POSTS, []), ...shiftDates(posts)];
          this.groupById = new Map(groups.map((g) => [g.id, g]));
          this.status = "ready";
          this.notify();
        })
        .catch((err: Error) => {
          console.error(err);
          this.error = err;
          this.status = "error";
          this.notify();
          throw err;
        });
    }
    return this.loading;
  }

  get groups(): Group[] {
    return this.groupList;
  }
  getGroup(id: string | null): Group | undefined {
    return id ? this.groupById.get(id) : undefined;
  }
  getPost(id: string | null): Post | undefined {
    return this.postList.find((p) => p.id === id);
  }
  postsForGroup(groupId: string): Post[] {
    return this.postList.filter((p) => p.groupId === groupId);
  }

  /** Followed groups' posts for the feed, with the view (All, Important, Saved) and filter applied. */
  feedPosts(opts: { follows: Set<string>; saved: Set<string>; view: FeedView; filter: FeedFilter }): Post[] {
    const { follows, saved, view, filter } = opts;
    const posts = this.postList.filter((p) => {
      const group = this.groupById.get(p.groupId);
      if (!group) return false;
      if (view === "saved") {
        if (!saved.has(p.id)) return false;
      } else {
        if (!follows.has(p.groupId)) return false;
        if (view === "important" && !p.important) return false;
      }
      return matchesFilter(p, group, filter);
    });
    return sortPosts(posts);
  }

  /** Posts an admin marked Important, newest first; only from the given groups if a set is passed. */
  announcements(groupIds?: Set<string>): Post[] {
    return this.postList
      .filter((p) => p.important && this.groupById.has(p.groupId) && (!groupIds || groupIds.has(p.groupId)))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /** Events that haven't ended, soonest first; only from the given groups if a set is passed. */
  upcomingEvents(groupIds?: Set<string>, limit = Infinity): EventPost[] {
    return this.postList
      .filter((p): p is EventPost => isEvent(p) && isUpcoming(p) && (!groupIds || groupIds.has(p.groupId)))
      .sort((a, b) => new Date(a.eventStart).getTime() - new Date(b.eventStart).getTime())
      .slice(0, limit);
  }

  /** Explore search: name, full name, course code, category or tag; spaces ignored ("inst 630"). */
  searchGroups(query: string, category: Category | "all"): Group[] {
    const q = squash(query.trim());
    return this.groupList
      .filter((g) => {
        if (category !== "all" && g.category !== category) return false;
        if (!q) return true;
        const haystack = [g.name, g.fullName ?? "", g.courseCode ?? "", g.category, ...g.tags].map(squash).join("|");
        return haystack.includes(q);
      })
      .sort((a, b) => b.followers - a.followers);
  }

  /** Groups that best fit the student's picks, then the most popular. */
  suggestGroups(picks: string[], opts: { exclude?: Set<string>; limit: number }): Group[] {
    return this.groupList
      .filter((g) => !opts.exclude?.has(g.id))
      .map((g) => ({ g, score: interestScore(g, picks) * 1000 + g.followers }))
      .sort((a, b) => b.score - a.score)
      .slice(0, opts.limit)
      .map(({ g }) => g);
  }

  /** Publishes a post to a group you run (saved in this browser). */
  addPost(post: Omit<Post, "id" | "createdAt" | "pinned">): Post {
    const created: Post = {
      ...post,
      id: `my-${Date.now().toString(36)}`,
      createdAt: localStamp(new Date()),
      pinned: false,
      likes: 0,
    };
    write(MY_POSTS, [created, ...read<Post[]>(MY_POSTS, [])]);
    this.postList = [created, ...this.postList];
    this.notify();
    return created;
  }
  /** How many more posts can be marked Important in this group this week. */
  importantLeft(groupId: string): number {
    const since = Date.now() - WEEK_MS;
    const used = read<Post[]>(MY_POSTS, []).filter(
      (p) => p.groupId === groupId && p.important && new Date(p.createdAt).getTime() > since,
    ).length;
    return Math.max(0, IMPORTANT_PER_WEEK - used);
  }

  /** Groups whose course code is in the list (used to auto-follow a student's classes). */
  groupsForCourses(codes: Set<string>): Group[] {
    return this.groupList.filter((g) => g.courseCode && codes.has(g.courseCode));
  }
}

/* ---------- Rules shared by the model's methods ---------- */

export const isUpcoming = (post: Post): boolean => isEvent(post) && new Date(post.eventEnd).getTime() > Date.now();

/** Important posts first, then newest. */
export function sortPosts(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => {
    if (a.important !== b.important) return a.important ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function matchesFilter(post: Post, group: Group, filter: FeedFilter): boolean {
  if (filter === "all") return true;
  if (filter === "announcement" || filter === "event") return post.type === filter;
  return group.category === filter;
}

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/* How well a group fits the student's picks. Picks are course codes ("INST630")
   or labels ("Tennis", "UX Research"); group tags are short words ("tennis", "ux").
   A tag matches when all its words are in the pick, or all the pick's words are in
   the tag, so "Table Tennis" matches "tennis" but "Martial Arts" doesn't match "ar". */
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
const coversAll = (big: string[], small: string[]) => small.length > 0 && small.every((w) => big.includes(w));

export function interestScore(group: Group, picks: string[]): number {
  let score = 0;
  const code = (group.courseCode ?? "").toUpperCase();
  const pickWords = picks.map(words);
  picks.forEach((p) => {
    if (code && p.toUpperCase() === code) score += 10;
  });
  group.tags.forEach((tag) => {
    const t = words(tag);
    if (pickWords.some((p) => coversAll(p, t) || coversAll(t, p))) score += 3;
  });
  return score;
}

function localStamp(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/* Keep the sample data current. Every date moves forward by the same number of
   whole weeks, so the newest post is always from the past 7 days and weekdays
   ("Friday", "Tuesday") in post text still match their dates. */
function shiftDates(posts: Post[]): Post[] {
  const newest = Math.max(...posts.map((p) => new Date(p.createdAt).getTime()));
  const weeks = Math.floor((Date.now() - newest) / WEEK_MS);
  if (!weeks) return posts;
  const pad = (n: number) => String(n).padStart(2, "0");
  return posts.map((p) => {
    const out: Post = { ...p };
    DATE_FIELDS.forEach((field) => {
      const value = p[field];
      if (!value) return;
      if (p.fixedDates && field !== "createdAt") return; // keep dates that appear on a poster
      const d = new Date(value);
      d.setDate(d.getDate() + weeks * 7); // calendar days, so DST changes don't move the time
      // Same local "YYYY-MM-DDTHH:MM:SS" format as the JSON; calendar export relies on it.
      out[field] =
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    });
    return out;
  });
}
