import { useState } from "react";
import { auth, content, prefs } from "../models";
import { useContent, useModel } from "./shared";

export type AnnouncementScope = "all" | "following";

/** Announcements: every post an admin marked Important, across TerpFeed or just groups you follow. */
export function useAnnouncementsController() {
  const status = useContent();
  useModel(auth);
  const loggedIn = auth.isLoggedIn();
  const [scope, setScope] = useState<AnnouncementScope>("all");
  const effectiveScope = loggedIn ? scope : "all";

  useModel(prefs);
  // An announcement counts as read only once its post is opened (see usePostController).
  const read = prefs.readAnnouncements();

  const posts =
    status === "ready"
      ? content.announcements(effectiveScope === "following" ? new Set(prefs.getFollows()) : undefined)
      : [];

  return {
    status,
    loggedIn,
    scope: effectiveScope,
    setScope,
    items: posts.map((post) => {
      const group = content.getGroup(post.groupId)!;
      // Your own posts name you; sample posts don't record an author, so the group's first admin role stands in.
      return { post, group, postedBy: post.authorName ?? group.admins[0] ?? "Group admin", isNew: !read.has(post.id) };
    }),
  };
}
