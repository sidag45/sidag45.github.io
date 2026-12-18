import { Observable } from "./Observable";
import type { PrefsModel } from "./PrefsModel";
import { read, write } from "./storage";
import type { Group, Membership } from "./types";

const KEYS = {
  requests: "tf_join_requests", // groups you've asked to join
  adminOf: "tf_admin_of",
  incoming: "tf_group_requests", // { groupId: JoinRequest[] } waiting for you, as an admin
  approved: "tf_group_approved", // { groupId: personId[] } people you've let in
  seeded: "tf_groups_seeded_v3", // bump the version to re-apply changed defaults once
} as const;

/** Someone asking to join a group you run. */
export interface JoinRequest {
  personId: string;
  at: string; // when they asked (ISO)
}

/** Every new account starts in these groups... */
const DEFAULT_MEMBER = ["inst630", "inst711", "ux-club", "hackers", "xr-lab", "startup-shell"];
/** ...and runs these. All four approve members, so each has join requests to review. */
const DEFAULT_ADMIN = ["ux-club", "hackers", "xr-lab", "startup-shell"];
/** Sample students waiting to join request-only groups you run, and how many hours ago they asked. */
const SAMPLE_INCOMING: Record<string, [string, number][]> = {
  "ux-club": [
    ["hana-kim", 3],
    ["emma-johnson", 30],
  ],
  hackers: [
    ["ethan-brooks", 4],
    ["grace-liu", 9],
  ],
  "xr-lab": [
    ["kwame-mensah", 2],
    ["omar-haddad", 7],
  ],
  "startup-shell": [
    ["liam-oconnor", 1],
    ["sofia-martinez", 5],
    ["arjun-mehta", 26],
  ],
};
const HOUR = 3_600_000;

/** Who's in which group: following open groups, asking to join request-only ones, and running some.
    "Member" is the same as following (PrefsModel keeps that list); this adds requests and admin roles. */
export class MembershipModel extends Observable {
  constructor(private prefs: PrefsModel) {
    super();
    prefs.subscribe(() => this.notify()); // following changes membership too
  }

  /** Gives an account its default groups, admin roles and sample join requests, once per browser. */
  seedDefaults(): void {
    if (read<boolean>(KEYS.seeded, false)) return;
    DEFAULT_MEMBER.forEach((id) => this.prefs.setFollow(id, true));
    write(KEYS.adminOf, DEFAULT_ADMIN);
    const now = Date.now();
    write(
      KEYS.incoming,
      Object.fromEntries(
        Object.entries(SAMPLE_INCOMING).map(([groupId, list]) => [
          groupId,
          list.map(([personId, hours]) => ({ personId, at: new Date(now - hours * HOUR).toISOString() })),
        ]),
      ),
    );
    write(KEYS.seeded, true);
    this.notify();
  }

  status(group: Group): Membership {
    if (this.isAdmin(group.id)) return "admin";
    if (this.prefs.isFollowing(group.id)) return "member";
    if (read<string[]>(KEYS.requests, []).includes(group.id)) return "requested";
    return "none";
  }
  isAdmin(groupId: string): boolean {
    return read<string[]>(KEYS.adminOf, []).includes(groupId);
  }
  adminGroupIds(): string[] {
    return read<string[]>(KEYS.adminOf, []);
  }

  /** Follow an open group, or ask to join a request-only one. Students enrolled in a class
      (it's one of their onboarding classes) are let into its group right away. */
  join(group: Group): "member" | "requested" {
    const enrolled = !!group.courseCode && this.prefs.getInterests().some((p) => p.toUpperCase() === group.courseCode);
    if (group.joinPolicy !== "request" || enrolled) {
      this.prefs.setFollow(group.id, true);
      this.setRequested(group.id, false);
      return "member";
    }
    this.setRequested(group.id, true);
    return "requested";
  }
  cancelRequest(groupId: string): void {
    this.setRequested(groupId, false);
  }
  leave(groupId: string): void {
    this.prefs.setFollow(groupId, false);
  }

  /* As an admin: people waiting to join groups you run */
  incoming(groupId: string): JoinRequest[] {
    return this.allIncomingMap()[groupId] ?? [];
  }
  /** Every pending request across all groups you run, newest first (for the notification bell). */
  allIncoming(): (JoinRequest & { groupId: string })[] {
    const map = this.allIncomingMap();
    return this.adminGroupIds()
      .flatMap((groupId) => (map[groupId] ?? []).map((r) => ({ ...r, groupId })))
      .sort((a, b) => b.at.localeCompare(a.at));
  }
  approve(groupId: string, personId: string): void {
    this.resolve(groupId, personId);
    const approved = read<Record<string, string[]>>(KEYS.approved, {});
    approved[groupId] = [...new Set([...(approved[groupId] ?? []), personId])];
    write(KEYS.approved, approved);
    this.notify();
  }
  decline(groupId: string, personId: string): void {
    this.resolve(groupId, personId);
    this.notify();
  }
  /** People you've let into a group, as an admin. */
  approvedIds(groupId: string): string[] {
    return read<Record<string, string[]>>(KEYS.approved, {})[groupId] ?? [];
  }
  /** Groups a student joined because you approved them (so their profile lists them). */
  approvedGroupsFor(personId: string): string[] {
    return Object.entries(read<Record<string, string[]>>(KEYS.approved, {}))
      .filter(([, ids]) => ids.includes(personId))
      .map(([groupId]) => groupId);
  }
  /** Members you've let in, added to the sample member count. */
  approvedCount(groupId: string): number {
    return (read<Record<string, string[]>>(KEYS.approved, {})[groupId] ?? []).length;
  }

  /** Reads requests, accepting the older format (a plain list of person ids). */
  private allIncomingMap(): Record<string, JoinRequest[]> {
    const raw = read<Record<string, (JoinRequest | string)[]>>(KEYS.incoming, {});
    return Object.fromEntries(
      Object.entries(raw).map(([g, list]) => [
        g,
        list.map((r) => (typeof r === "string" ? { personId: r, at: new Date().toISOString() } : r)),
      ]),
    );
  }
  private resolve(groupId: string, personId: string): void {
    const all = this.allIncomingMap();
    all[groupId] = (all[groupId] ?? []).filter((r) => r.personId !== personId);
    write(KEYS.incoming, all);
  }
  private setRequested(groupId: string, on: boolean): void {
    const list = read<string[]>(KEYS.requests, []).filter((id) => id !== groupId);
    write(KEYS.requests, on ? [...list, groupId] : list);
    this.notify();
  }
}
