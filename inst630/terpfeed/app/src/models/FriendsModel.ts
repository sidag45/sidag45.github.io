import { Observable } from "./Observable";
import { fetchJSON, read, write } from "./storage";
import type { LoadStatus } from "./types";

export interface Person {
  id: string;
  name: string;
  major: string;
  year: string;
  classes: string[];
  interests: string[];
  groups: string[];
}

export type FriendStatus = "none" | "outgoing" | "incoming" | "friend";

export interface Shared {
  classes: string[];
  groups: string[];
  interests: string[];
}

interface FriendState {
  friends: string[];
  outgoing: string[];
  incoming: string[];
  seeded: boolean;
}

const KEY = "tf_friends";
const EMPTY: FriendState = { friends: [], outgoing: [], incoming: [], seeded: false };
/** Two sample students who "send" a request the first time someone uses the app, so there's something to answer. */
const SAMPLE_INCOMING = ["priya-raman", "diego-santos"];

const lower = (s: string) => s.toLowerCase();

/** Sample students, friend requests and friends. Everything stays in this browser. */
export class FriendsModel extends Observable {
  status: LoadStatus = "idle";
  private list: Person[] = [];
  private byId = new Map<string, Person>();
  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    if (!this.loading) {
      this.status = "loading";
      this.loading = fetchJSON<{ people: Person[] }>("data/people.json")
        .then(({ people }) => {
          this.list = people;
          this.byId = new Map(people.map((p) => [p.id, p]));
          this.status = "ready";
          this.notify();
        })
        .catch((err: Error) => {
          console.error(err);
          this.status = "error";
          this.notify();
          throw err;
        });
    }
    return this.loading;
  }

  /** Adds the sample incoming requests once per browser. */
  seedSampleRequests(): void {
    const state = this.state();
    if (state.seeded) return;
    const incoming = SAMPLE_INCOMING.filter((id) => !state.friends.includes(id) && !state.outgoing.includes(id));
    this.save({ ...state, incoming: [...new Set([...state.incoming, ...incoming])], seeded: true });
  }

  get people(): Person[] {
    return this.list;
  }
  getPerson(id: string): Person | undefined {
    return this.byId.get(id);
  }

  statusOf(id: string): FriendStatus {
    const s = this.state();
    if (s.friends.includes(id)) return "friend";
    if (s.outgoing.includes(id)) return "outgoing";
    if (s.incoming.includes(id)) return "incoming";
    return "none";
  }
  ids(kind: "friends" | "outgoing" | "incoming"): string[] {
    return this.state()[kind];
  }
  /** Readable without loading people.json, so the header can show it on every page. */
  incomingCount(): number {
    return this.state().incoming.length;
  }

  sendRequest(id: string): void {
    const s = this.state();
    if (s.incoming.includes(id)) return this.accept(id); // they already asked you: just become friends
    this.save({ ...s, outgoing: addTo(s.outgoing, id) });
  }
  cancelRequest(id: string): void {
    const s = this.state();
    this.save({ ...s, outgoing: without(s.outgoing, id) });
  }
  accept(id: string): void {
    const s = this.state();
    this.save({
      ...s,
      incoming: without(s.incoming, id),
      outgoing: without(s.outgoing, id),
      friends: addTo(s.friends, id),
    });
  }
  decline(id: string): void {
    const s = this.state();
    this.save({ ...s, incoming: without(s.incoming, id) });
  }
  unfriend(id: string): void {
    const s = this.state();
    this.save({ ...s, friends: without(s.friends, id) });
  }

  /** What a student has in common with you: classes, followed groups and interests. */
  shared(person: Person, me: { picks: string[]; follows: string[] }): Shared {
    const picks = new Set(me.picks.map(lower));
    return {
      classes: person.classes.filter((c) => picks.has(lower(c))),
      groups: person.groups.filter((g) => me.follows.includes(g)),
      interests: person.interests.filter((i) => picks.has(lower(i))),
    };
  }

  /** Search by name, major, year, class or interest. */
  search(query: string): Person[] {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return this.list.filter((p) => {
      const haystack = [p.name, p.major, p.year, ...p.classes, ...p.interests].join(" ").toLowerCase();
      const squashed = haystack.replace(/\s+/g, "");
      return terms.every((t) => haystack.includes(t) || squashed.includes(t));
    });
  }

  /** People you may know: shared classes count most, then shared groups, then interests. */
  suggestions(me: { picks: string[]; follows: string[] }, limit: number): { person: Person; shared: Shared }[] {
    return this.list
      .filter((p) => this.statusOf(p.id) === "none")
      .map((person) => {
        const shared = this.shared(person, me);
        // Weighted sum: a shared class counts most, then a shared group, then an interest.
        const weights: [string[], number][] = [
          [shared.classes, 5],
          [shared.groups, 2],
          [shared.interests, 1],
        ];
        const score = weights.reduce((sum, [items, weight]) => sum + items.length * weight, 0);
        return { person, shared, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name))
      .slice(0, limit)
      .map(({ person, shared }) => ({ person, shared }));
  }

  private state(): FriendState {
    return { ...EMPTY, ...read<Partial<FriendState>>(KEY, {}) };
  }
  private save(state: FriendState): void {
    write(KEY, state);
    this.notify();
  }
}

const addTo = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);
const without = (list: string[], id: string) => list.filter((x) => x !== id);
