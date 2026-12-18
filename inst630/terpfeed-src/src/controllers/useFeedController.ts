import { useEffect, useState } from "react";
import { content, prefs } from "../models";
import type { FeedFilter, FeedView, Group, Post } from "../models/types";
import { useContent, usePostActions, useRequireUser, useSessionActions } from "./shared";

export type FeedEmpty = "no-follows" | "no-saved" | "no-match" | null;

/** Home feed: posts from followed groups, with views, filters and the side widgets. */
export function useFeedController() {
  const loggedIn = useRequireUser();
  const status = useContent();
  const actions = useSessionActions();
  const postActions = usePostActions();
  const [view, setView] = useState<FeedView>("all");
  const [filter, setFilter] = useState<FeedFilter>("all");

  const follows = prefs.getFollows();
  const followsKey = follows.join(",");
  // Suggestions update a moment after a follow, so the button can show "Following" first.
  const [suggestionFollows, setSuggestionFollows] = useState(followsKey);
  useEffect(() => {
    const t = setTimeout(() => setSuggestionFollows(followsKey), 300);
    return () => clearTimeout(t);
  }, [followsKey]);

  const ready = loggedIn && status === "ready";
  const followSet = new Set(follows);
  const withGroup = <P extends Post>(posts: P[]) =>
    posts.map((post) => ({ post, group: content.getGroup(post.groupId)! }));

  const posts = ready ? content.feedPosts({ follows: followSet, saved: new Set(prefs.getSaved()), view, filter }) : [];
  const empty: FeedEmpty =
    followSet.size === 0 && view !== "saved"
      ? "no-follows"
      : posts.length === 0
        ? view === "saved"
          ? "no-saved"
          : "no-match"
        : null;

  return {
    hidden: !loggedIn,
    status,
    view,
    filter,
    setView,
    setFilter,
    posts: withGroup(posts),
    postActions,
    unreadAnnouncements: ready ? content.announcements().filter((p) => !prefs.readAnnouncements().has(p.id)).length : 0,
    empty,
    following: ready ? follows.map((id) => content.getGroup(id)).filter((g): g is Group => !!g) : [],
    upcoming: ready ? withGroup(content.upcomingEvents(followSet, 4)) : [],
    suggestions: ready
      ? content
          .suggestGroups(prefs.getInterests(), { exclude: new Set(suggestionFollows.split(",")), limit: 3 })
          .map((group) => ({ group, membership: actions.membership(group) }))
      : [],
    toggleMembership: actions.toggleMembership,
  };
}
