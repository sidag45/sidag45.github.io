import { useState } from "react";
import { auth, content, membership, prefs } from "../models";
import { IMPORTANT_PER_WEEK } from "../models/ContentModel";
import type { Group } from "../models/types";
import { useToast } from "../views/layout/Toast";
import { useModel } from "./shared";

export interface Draft {
  groupId: string;
  title: string;
  body: string;
  important: boolean;
}

/** Writing a new post. On the feed you pick one of your groups; on a group page it's that group.
    Members can post; admins can also mark up to 2 posts a week Important (shown as Announcements). */
export function useComposer(fixedGroupId?: string) {
  useModel(content);
  useModel(membership);
  useModel(auth);
  const toast = useToast();
  const [open, setOpen] = useState(!!fixedGroupId);
  const [draft, setDraft] = useState<Draft>({ groupId: fixedGroupId ?? "", title: "", body: "", important: false });
  const [error, setError] = useState<string | null>(null);

  const ready = content.status === "ready";
  const inGroup = (g: Group) => ["member", "admin"].includes(membership.status(g));
  // Groups you can post to: ones you're in, the ones you run first.
  const groups = ready
    ? content.groups.filter(inGroup).sort((a, b) => Number(membership.isAdmin(b.id)) - Number(membership.isAdmin(a.id)))
    : [];
  const groupId = draft.groupId || groups[0]?.id || "";
  const group = content.getGroup(groupId);
  const isAdmin = !!group && membership.isAdmin(group.id);
  const importantLeft = group && isAdmin ? content.importantLeft(group.id) : 0;
  const user = auth.getUser();

  const fail = (message: string) => {
    setError(message);
    return false;
  };

  return {
    /** Hidden when logged out, or on a group page you haven't joined. */
    show: !!user && ready && (fixedGroupId ? !!group && inGroup(group) : groups.length > 0),
    userName: user?.name ?? "",
    open,
    setOpen(value: boolean) {
      setOpen(value);
      setError(null);
    },
    fixed: !!fixedGroupId,
    groups,
    draft: { ...draft, groupId },
    group,
    isAdmin,
    isAdminOf: (id: string) => membership.isAdmin(id),
    importantLeft,
    importantPerWeek: IMPORTANT_PER_WEEK,
    error,
    change<K extends keyof Draft>(field: K, value: Draft[K]) {
      setDraft((d) => ({ ...d, [field]: value, ...(field === "groupId" ? { important: false } : {}) }));
      setError(null);
    },
    publish(): boolean {
      if (!group) return fail("Pick a group to post to.");
      const title = draft.title.trim();
      const body = draft.body.trim();
      if (title.length < 3) return fail("Give the post a title (at least 3 characters).");
      if (body.length < 10) return fail("Write a little more (at least 10 characters).");
      const important = isAdmin && draft.important;
      if (important && importantLeft === 0)
        return fail(`You've used this week's ${IMPORTANT_PER_WEEK} Important posts for ${group.name}.`);
      const post = content.addPost({
        groupId: group.id,
        type: isAdmin ? "announcement" : "post",
        title,
        body,
        important,
        authorName: user?.name,
      });
      if (post.important) prefs.markAnnouncementsRead([post.id]); // you wrote it, so it isn't unread for you
      setDraft({ groupId: fixedGroupId ?? groupId, title: "", body: "", important: false });
      if (!fixedGroupId) setOpen(false);
      toast(important ? `Posted to ${group.name} and marked Important` : `Posted to ${group.name}`);
      return true;
    },
  };
}
