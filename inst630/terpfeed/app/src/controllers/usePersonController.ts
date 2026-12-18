import { useEffect } from "react";
import { auth, content, friends, membership, prefs } from "../models";
import type { Group } from "../models/types";
import { useToast } from "../views/layout/Toast";
import { param, setTitle } from "./browser";
import { useContent, useModel, useSessionActions } from "./shared";

/** A student's profile: who they are, what you share, their groups, and the friend action. */
export function usePersonController() {
  const contentStatus = useContent();
  useModel(friends);
  useModel(prefs);
  useModel(auth);
  const actions = useSessionActions();
  const toast = useToast();

  useEffect(() => {
    friends.load().catch(() => {});
  }, []);

  const status =
    friends.status === "error" || contentStatus === "error"
      ? "error"
      : friends.status === "ready" && contentStatus === "ready"
        ? "ready"
        : "loading";
  const person = status === "ready" ? friends.getPerson(param("id") ?? "") : undefined;

  useEffect(() => {
    if (person) setTitle(`${person.name} · TerpFeed`);
  }, [person]);

  if (!person) return { status, person: null } as const;

  const shared = friends.shared(person, { picks: prefs.getInterests(), follows: prefs.getFollows() });
  const first = person.name.split(" ")[0];
  const act = (message: string, run: () => void) => () => {
    if (!actions.requireLogin("Log in to add friends")) return;
    run();
    toast(message);
  };

  return {
    status,
    person,
    first,
    friendStatus: friends.statusOf(person.id),
    shared,
    // Their sample groups plus any you've approved them into.
    groups: [...new Set([...person.groups, ...membership.approvedGroupsFor(person.id)])]
      .map((id) => content.getGroup(id))
      .filter((g): g is Group => !!g),
    membership: actions.membership,
    toggleMembership: actions.toggleMembership,
    send: act(`Friend request sent to ${first}`, () => friends.sendRequest(person.id)),
    cancel: act("Request canceled", () => friends.cancelRequest(person.id)),
    accept: act(`You and ${first} are now friends`, () => friends.accept(person.id)),
    decline: act("Request declined", () => friends.decline(person.id)),
    unfriend: act(`Removed ${first} from your friends`, () => friends.unfriend(person.id)),
  } as const;
}
