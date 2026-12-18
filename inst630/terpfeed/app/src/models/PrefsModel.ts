import { Observable } from "./Observable";
import { read, write } from "./storage";
import type { NotifLevel, RsvpStatus } from "./types";

const KEYS = {
  follows: "tf_follows",
  saved: "tf_saved",
  rsvps: "tf_rsvps",
  notif: "tf_notif",
  interests: "tf_interests",
  readAnnouncements: "tf_read_announcements",
} as const;

/** The student's follows, saved posts, RSVPs, notification levels and onboarding picks. */
export class PrefsModel extends Observable {
  /* Follows */
  getFollows(): string[] {
    return read<string[]>(KEYS.follows, []);
  }
  isFollowing(groupId: string): boolean {
    return this.getFollows().includes(groupId);
  }
  setFollow(groupId: string, follow: boolean): void {
    const set = new Set(this.getFollows());
    if (follow) set.add(groupId);
    else set.delete(groupId);
    write(KEYS.follows, [...set]);
    this.notify();
  }
  /** Returns true if the group is now followed. */
  toggleFollow(groupId: string): boolean {
    const next = !this.isFollowing(groupId);
    this.setFollow(groupId, next);
    return next;
  }

  /* Saved posts */
  getSaved(): string[] {
    return read<string[]>(KEYS.saved, []);
  }
  isSaved(postId: string): boolean {
    return this.getSaved().includes(postId);
  }
  /** Returns true if the post is now saved. */
  toggleSaved(postId: string): boolean {
    const set = new Set(this.getSaved());
    const next = !set.has(postId);
    if (next) set.add(postId);
    else set.delete(postId);
    write(KEYS.saved, [...set]);
    this.notify();
    return next;
  }

  /* RSVPs */
  getRsvp(postId: string): RsvpStatus | null {
    return read<Record<string, RsvpStatus>>(KEYS.rsvps, {})[postId] ?? null;
  }
  setRsvp(postId: string, status: RsvpStatus | null): void {
    const all = read<Record<string, RsvpStatus>>(KEYS.rsvps, {});
    if (status) all[postId] = status;
    else delete all[postId];
    write(KEYS.rsvps, all);
    this.notify();
  }

  /* Notification level per group */
  getNotif(groupId: string): NotifLevel {
    return read<Record<string, NotifLevel>>(KEYS.notif, {})[groupId] ?? "all";
  }
  setNotif(groupId: string, level: NotifLevel): void {
    const all = read<Record<string, NotifLevel>>(KEYS.notif, {});
    all[groupId] = level;
    write(KEYS.notif, all);
    this.notify();
  }

  /* Announcements the student has seen (on the Announcements page or by opening the post) */
  readAnnouncements(): Set<string> {
    return new Set(read<string[]>(KEYS.readAnnouncements, []));
  }
  markAnnouncementsRead(postIds: string[]): void {
    const current = this.readAnnouncements();
    if (postIds.every((id) => current.has(id))) return; // nothing new, so no re-render
    write(KEYS.readAnnouncements, [...new Set([...current, ...postIds])]);
    this.notify();
  }

  /* Onboarding picks: course codes, sports and interests */
  getInterests(): string[] {
    return read<string[]>(KEYS.interests, []);
  }
  setInterests(list: string[]): void {
    write(KEYS.interests, list);
    this.notify();
  }
}
