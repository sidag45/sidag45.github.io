import { useEffect } from "react";
import { auth, content, friends, membership, prefs } from "../models";
import { sortPosts } from "../models/ContentModel";
import type { Person } from "../models/FriendsModel";
import type { NotifLevel } from "../models/types";
import { useToast } from "../views/layout/Toast";
import { param, setTitle } from "./browser";
import { useContent, useModel, usePostActions, useSessionActions } from "./shared";

const NOTIF_LABELS: Record<NotifLevel, string> = {
  all: "all posts",
  important: "Important posts only",
  mute: "nothing (muted)",
};

/** Group page: details, joining, notification level, posts, events, and admin tools for groups you run. */
export function useGroupController() {
  const status = useContent();
  const actions = useSessionActions();
  const postActions = usePostActions();
  useModel(membership);
  useModel(friends);
  useModel(auth);
  const toast = useToast();
  const group = status === "ready" ? content.getGroup(param("id")) : undefined;

  useEffect(() => {
    if (group) setTitle(`${group.name} · TerpFeed`);
  }, [group]);
  useEffect(() => {
    friends.load().catch(() => {}); // names for join requests
  }, []);

  if (!group) return { status, group: null } as const;

  const posts = content.postsForGroup(group.id);
  const state = actions.membership(group);
  const isMember = state === "member" || state === "admin";
  const isAdmin = state === "admin";
  const followerCount = group.followers + (isMember ? 1 : 0) + membership.approvedCount(group.id);
  // Members we can name: sample students in this group plus anyone you approved (newest first).
  // The total is the group's sample count, so most members aren't listed by name.
  const approved = membership.approvedIds(group.id);
  const named = [
    ...approved.slice().reverse(),
    ...friends.people.filter((p) => p.groups.includes(group.id) && !approved.includes(p.id)).map((p) => p.id),
  ]
    .map((id) => friends.getPerson(id))
    .filter((p): p is Person => !!p);

  return {
    status,
    group,
    membership: state,
    isMember,
    user: auth.getUser()?.name ?? null,
    bannerIds: content.groups.map((g) => g.id),
    // The sample member count, plus you if you're in, plus anyone you've approved as an admin.
    followerCount,
    members: {
      total: followerCount,
      you: isMember ? { name: auth.getUser()?.name ?? "You", role: isAdmin ? "Admin" : "Member" } : null,
      people: named.map((p) => ({ person: p, newlyApproved: approved.includes(p.id) })),
    },
    notif: prefs.getNotif(group.id),
    pinned: sortPosts(posts.filter((p) => p.pinned)),
    recent: sortPosts(posts.filter((p) => !p.pinned)),
    postActions,
    upcoming: content.upcomingEvents(new Set([group.id])),
    toggleMembership: () => actions.toggleMembership(group),
    setNotif(level: NotifLevel) {
      prefs.setNotif(group.id, level);
      toast(`You'll be notified about ${NOTIF_LABELS[level]}`);
    },
    report: () => toast("Thanks. A moderator will review this group."),

    /* Admin tools: only filled in for groups you run */
    admin: !isAdmin
      ? null
      : {
          /** Pending join requests, oldest first, so nobody waits longest. */
          requests: membership
            .incoming(group.id)
            .map((r) => ({ person: friends.getPerson(r.personId), at: r.at }))
            .filter((r): r is { person: Person; at: string } => !!r.person)
            .sort((a, b) => a.at.localeCompare(b.at)),
          approve(person: Person) {
            membership.approve(group.id, person.id);
            toast(`${person.name.split(" ")[0]} is now a member of ${group.name}`);
          },
          decline(person: Person) {
            membership.decline(group.id, person.id);
            toast("Request declined");
          },
        },
  } as const;
}
