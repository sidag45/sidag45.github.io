import { useEffect, useState } from "react";
import { auth, content, interactions, prefs } from "../models";
import { googleCalendarUrl, icsFile } from "../models/calendar";
import { isUpcoming } from "../models/ContentModel";
import { isEvent } from "../models/types";
import type { RsvpStatus } from "../models/types";
import { useConfirm } from "../views/layout/Confirm";
import { useToast } from "../views/layout/Toast";
import { MAX_COMMENT } from "../models/InteractionsModel";
import { downloadFile, loginUrl, param, setTitle } from "./browser";
import { useContent, useModel, usePostActions, useSessionActions } from "./shared";

/** Post page: the full post, save/share/report, and for events RSVP and add-to-calendar. */
export function usePostController() {
  const status = useContent();
  const actions = useSessionActions();
  const postActions = usePostActions();
  useModel(auth);
  const toast = useToast();
  const confirm = useConfirm();
  const [draft, setDraft] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<{ id: string; author: string } | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const post = status === "ready" ? content.getPost(param("id")) : undefined;
  const group = post ? content.getGroup(post.groupId) : undefined;

  useEffect(() => {
    if (post) setTitle(`${post.title} · TerpFeed`);
    if (post?.important) prefs.markAnnouncementsRead([post.id]);
  }, [post]);

  if (!post || !group) return { status, post: null } as const;

  const shared = {
    status,
    post,
    group,
    membership: actions.membership(group),
    toggleMembership: () => actions.toggleMembership(group),
    postActions,
    threads: interactions.threads(post),
    commentTotal: interactions.commentCount(post.id),
    canComment: auth.isLoggedIn(),
    loginToCommentUrl: loginUrl(),
    draft,
    maxComment: MAX_COMMENT,
    commentError,
    setDraft(text: string) {
      setDraft(text);
      setCommentError(null);
    },
    addComment() {
      if (!actions.requireLogin("Log in to comment")) return false;
      const error = interactions.validateComment(draft);
      setCommentError(error);
      if (error) return false;
      interactions.addComment(post.id, draft, auth.getUser()!.name);
      setDraft("");
      toast("Comment posted");
      return true;
    },
    replyTo,
    replyDraft,
    replyError,
    /** Opens the reply box under a comment's thread. Replying to a reply answers that thread. */
    startReply(comment: { id: string; author: string }) {
      if (!actions.requireLogin("Log in to reply")) return;
      setReplyTo({ id: comment.id, author: comment.author });
      setReplyDraft("");
      setReplyError(null);
    },
    cancelReply() {
      setReplyTo(null);
      setReplyDraft("");
      setReplyError(null);
    },
    setReplyDraft(text: string) {
      setReplyDraft(text);
      setReplyError(null);
    },
    addReply() {
      if (!replyTo || !actions.requireLogin("Log in to reply")) return;
      const error = interactions.validateComment(replyDraft);
      setReplyError(error);
      if (error) return;
      interactions.addComment(post.id, replyDraft, auth.getUser()!.name, replyTo.id);
      setReplyTo(null);
      setReplyDraft("");
      toast(`Replied to ${replyTo.author.split(" ")[0]}`);
    },
    async deleteComment(id: string) {
      const ok = await confirm({
        title: "Delete your comment?",
        message: "Your replies under it are deleted too.",
        confirmLabel: "Delete",
      });
      if (!ok) return;
      interactions.deleteComment(id);
      toast("Comment deleted");
    },
    report: () => toast("Thanks. A moderator will review this post."),
  };

  if (!isEvent(post)) return { ...shared, event: null } as const;

  const rsvp = prefs.getRsvp(post.id);
  const past = !isUpcoming(post);
  return {
    ...shared,
    event: {
      post,
      past,
      rsvp,
      // Sample RSVP count, plus you if you're going.
      countLabel: past ? `${post.rsvpCount} went` : `${post.rsvpCount + (rsvp === "going" ? 1 : 0)} going`,
      googleUrl: googleCalendarUrl(post, group),
      downloadIcs() {
        const file = icsFile(post, group);
        downloadFile(file.filename, file.text, "text/calendar");
        toast("Calendar file downloaded");
      },
      choose(value: RsvpStatus) {
        if (!actions.requireLogin("Log in to RSVP")) return;
        const nextStatus = rsvp === value ? null : value;
        prefs.setRsvp(post.id, nextStatus);
        toast(
          nextStatus === "going"
            ? "You're going. Add it to your calendar below."
            : nextStatus === "interested"
              ? "Marked as interested"
              : "RSVP removed",
        );
      },
    },
  } as const;
}
