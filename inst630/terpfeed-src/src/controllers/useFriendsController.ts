import { useEffect, useState } from "react";
import { content, friends, prefs } from "../models";
import type { FriendStatus, Person, Shared } from "../models/FriendsModel";
import { useToast } from "../views/layout/Toast";
import { useContent, useModel, useRequireUser } from "./shared";

export type FriendsTab = "find" | "requests" | "friends";

export interface PersonRow {
  person: Person;
  status: FriendStatus;
  shared: Shared;
  /** Group ids turned into names, for "Both in INST630" style summaries. */
  sharedGroupNames: string[];
}

/** Friends page: find students, send and answer requests, see your friends. */
export function useFriendsController() {
  const loggedIn = useRequireUser();
  const contentStatus = useContent();
  useModel(friends);
  useModel(prefs);
  const toast = useToast();
  const [tab, setTab] = useState<FriendsTab>("find");
  const [query, setQuery] = useState("");

  useEffect(() => {
    friends.load().catch(() => {});
  }, []);

  const status =
    friends.status === "error"
      ? "error"
      : friends.status === "ready" && contentStatus !== "loading" && contentStatus !== "idle"
        ? "ready"
        : "loading";

  const me = { picks: prefs.getInterests(), follows: prefs.getFollows() };
  const row = (person: Person): PersonRow => {
    const shared = friends.shared(person, me);
    return {
      person,
      status: friends.statusOf(person.id),
      shared,
      sharedGroupNames: shared.groups.map((id) => content.getGroup(id)?.name ?? id),
    };
  };
  const rows = (ids: string[]) =>
    ids
      .map((id) => friends.getPerson(id))
      .filter((p): p is Person => !!p)
      .map(row);

  const ready = status === "ready";
  const name = (id: string) => friends.getPerson(id)?.name.split(" ")[0] ?? "them";

  return {
    hidden: !loggedIn,
    status,
    tab,
    setTab,
    query,
    setQuery,
    counts: {
      requests: friends.ids("incoming").length,
      friends: friends.ids("friends").length,
    },
    results: ready && query.trim() ? friends.search(query).map(row) : [],
    suggestions: ready ? friends.suggestions(me, 6).map(({ person }) => row(person)) : [],
    incoming: ready ? rows(friends.ids("incoming")) : [],
    outgoing: ready ? rows(friends.ids("outgoing")) : [],
    friendsList: ready ? rows(friends.ids("friends")) : [],
    send(id: string) {
      const wasIncoming = friends.statusOf(id) === "incoming";
      friends.sendRequest(id);
      toast(wasIncoming ? `You and ${name(id)} are now friends` : `Friend request sent to ${name(id)}`);
    },
    cancel(id: string) {
      friends.cancelRequest(id);
      toast("Request canceled");
    },
    accept(id: string) {
      friends.accept(id);
      toast(`You and ${name(id)} are now friends`);
    },
    decline(id: string) {
      friends.decline(id);
      toast("Request declined");
    },
    unfriend(id: string) {
      friends.unfriend(id);
      toast(`Removed ${name(id)} from your friends`);
    },
  };
}
