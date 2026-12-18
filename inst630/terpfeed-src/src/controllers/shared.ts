/* Hooks every page controller uses. */
import { useEffect, useSyncExternalStore } from "react";
import { auth, content, interactions, membership, prefs } from "../models";
import type { Group, Membership, Post } from "../models/types";
import type { Observable } from "../models/Observable";
import { useToast } from "../views/layout/Toast";
import { loginUrl, postUrl, replace, shareLink } from "./browser";
import { useConfirm } from "../views/layout/Confirm";

/** Re-renders the calling component whenever the model notifies. */
export function useModel(model: Observable): void {
  useSyncExternalStore(model.subscribe, model.getVersion);
}

/** Starts loading groups and posts and returns the load status. */
export function useContent() {
  useModel(content);
  useEffect(() => {
    content.load().catch(() => {}); // the error is kept on the model and shown by the view
  }, []);
  return content.status;
}

/** Sends logged-out visitors to the login page. Returns whether someone is logged in. */
export function useRequireUser(): boolean {
  useModel(auth);
  const loggedIn = auth.isLoggedIn();
  useEffect(() => {
    if (!loggedIn) replace(loginUrl());
  }, [loggedIn]);
  return loggedIn;
}

/** Follow and Save actions, with the "log in first" check and the confirmation toast. */
export function useSessionActions() {
  useModel(prefs);
  useModel(membership);
  const toast = useToast();
  const confirm = useConfirm();

  function requireLogin(message: string): boolean {
    if (auth.isLoggedIn()) return true;
    toast(message);
    setTimeout(() => replace(loginUrl()), 700);
    return false;
  }

  return {
    requireLogin,
    toggleFollow(groupId: string): boolean | null {
      if (!requireLogin("Log in to follow groups")) return null;
      const following = prefs.toggleFollow(groupId);
      toast(following ? "Following. Posts will show in your feed." : "Unfollowed");
      return following;
    },
    toggleSave(postId: string): boolean | null {
      if (!requireLogin("Log in to save posts")) return null;
      const saved = prefs.toggleSaved(postId);
      toast(saved ? "Post saved" : "Removed from saved");
      return saved;
    },
    isFollowing: (groupId: string) => prefs.isFollowing(groupId),
    membership: (group: Group): Membership => membership.status(group),
    /** The join button: follow or request to join, cancel a request, or leave. */
    async toggleMembership(group: Group): Promise<void> {
      if (!requireLogin("Log in to join groups")) return;
      const request = group.joinPolicy === "request";
      switch (membership.status(group)) {
        case "admin":
          toast(`You're an admin of ${group.name}. Hand admin to someone else before leaving.`);
          return;
        case "member":
          if (request) {
            const ok = await confirm({
              title: `Leave ${group.name}?`,
              message: "You'd need to request to join again.",
              confirmLabel: "Leave group",
            });
            if (!ok) return;
          }
          membership.leave(group.id);
          toast(request ? `You left ${group.name}` : "Unfollowed");
          return;
        case "requested":
          membership.cancelRequest(group.id);
          toast("Request canceled");
          return;
        case "none": {
          const result = membership.join(group);
          toast(
            result === "requested"
              ? `Request sent. ${group.name}'s admins will review it.`
              : request
                ? `You're in: ${group.courseCode ?? group.name} is one of your classes.`
                : "Following. Posts will show in your feed.",
          );
        }
      }
    },
    isSaved: (postId: string) => prefs.isSaved(postId),
  };
}

export interface PostState {
  saved: boolean;
  liked: boolean;
  likeCount: number;
  commentCount: number;
}
export type PostActions = ReturnType<typeof usePostActions>;

/** Like, comment count, share and save for any list of post cards. */
export function usePostActions() {
  useModel(interactions);
  const session = useSessionActions();
  const toast = useToast();
  useEffect(() => {
    interactions.load().catch(() => {}); // counts fall back to sample likes and your own comments
  }, []);

  return {
    state(post: Post): PostState {
      return {
        saved: session.isSaved(post.id),
        liked: interactions.isLiked(post.id),
        likeCount: interactions.likeCount(post),
        commentCount: interactions.commentCount(post.id),
      };
    },
    toggleSave: session.toggleSave,
    toggleLike(postId: string) {
      if (!session.requireLogin("Log in to like posts")) return;
      interactions.toggleLike(postId);
    },
    async share(post: Post) {
      const result = await shareLink(post.title, postUrl(post.id));
      if (result === "copied") toast("Link copied");
      else if (result === "failed") toast("Couldn't share. Copy the address from the post page instead.");
    },
  };
}
