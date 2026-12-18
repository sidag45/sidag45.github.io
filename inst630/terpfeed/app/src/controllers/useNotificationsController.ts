import { useEffect } from "react";
import { auth, content, friends, membership } from "../models";
import type { Person } from "../models/FriendsModel";
import type { Group } from "../models/types";
import { useToast } from "../views/layout/Toast";
import { useModel } from "./shared";

export interface JoinNotice {
  key: string;
  person: Person;
  group: Group;
  at: string;
}

/** The header's notification bell: join requests to groups you run, newest first, with approve and decline. */
export function useNotificationsController() {
  useModel(auth);
  useModel(membership);
  useModel(friends);
  useModel(content);
  const toast = useToast();
  const loggedIn = auth.isLoggedIn();

  useEffect(() => {
    if (!loggedIn) return;
    friends.load().catch(() => {}); // requester names
    content.load().catch(() => {}); // group names
  }, [loggedIn]);

  const notices: JoinNotice[] = loggedIn
    ? membership
        .allIncoming()
        .map((r) => ({
          key: `${r.groupId}:${r.personId}`,
          person: friends.getPerson(r.personId)!,
          group: content.getGroup(r.groupId)!,
          at: r.at,
        }))
        .filter((n) => n.person && n.group)
    : [];

  return {
    show: loggedIn,
    notices,
    // Count from storage so the badge is right before names and groups finish loading.
    count: loggedIn ? membership.allIncoming().length : 0,
    approve(n: JoinNotice) {
      membership.approve(n.group.id, n.person.id);
      toast(`${n.person.name.split(" ")[0]} is now a member of ${n.group.name}`);
    },
    decline(n: JoinNotice) {
      membership.decline(n.group.id, n.person.id);
      toast("Request declined");
    },
  };
}
