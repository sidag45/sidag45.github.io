import { Observable } from "./Observable";
import { deleteFile, getFile, putFile } from "./fileStore";
import { fetchJSON, read, write } from "./storage";
import type { LoadStatus } from "./types";

export interface Game {
  id: string;
  title: string;
  author: string;
  description: string;
  genre: string;
  controls: string[];
  usesCamera: boolean;
  /** Bundled games: a URL on this site. Uploaded games are loaded from IndexedDB instead. */
  src?: string;
  cover?: string;
  added: string;
  /** True for games this student uploaded in this browser. */
  mine?: boolean;
  /** Bundled games are reviewed by TerpFeed and run without the sandbox; uploads never are. */
  reviewed?: boolean;
  sizeKb?: number;
}

export interface Submission {
  title: string;
  description: string;
  genre: string;
  controls: string[];
  usesCamera: boolean;
  file: File | null;
}
export type SubmissionErrors = Partial<Record<"title" | "description" | "file", string>>;

export const GENRES = ["Arcade", "Puzzle", "Action", "Strategy", "Word", "Sports", "Educational", "Other"];
export const CONTROL_OPTIONS = ["Keyboard", "Mouse or touch", "Hand tracking (camera)", "Gamepad"];
export const MAX_GAME_MB = 5;

const MINE_KEY = "tf_my_games";
const PLAYS_KEY = "tf_game_plays";

/** Games on TerpFeed: bundled ones from data/games.json plus games uploaded in this browser. */
export class GamesModel extends Observable {
  status: LoadStatus = "idle";
  private bundled: Game[] = [];
  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    if (!this.loading) {
      this.status = "loading";
      this.loading = fetchJSON<{ games: Game[] }>("data/games.json")
        .then(({ games }) => {
          this.bundled = games.map((g) => ({ ...g, reviewed: true }));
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

  /** Your uploads first (newest first), then the bundled games. */
  all(): Game[] {
    const mine = [...read<Game[]>(MINE_KEY, [])].reverse().map((g) => ({ ...g, mine: true, reviewed: false }));
    return [...mine, ...this.bundled];
  }
  get(id: string | null): Game | undefined {
    return this.all().find((g) => g.id === id);
  }

  plays(id: string): number {
    return read<Record<string, number>>(PLAYS_KEY, {})[id] ?? 0;
  }
  countPlay(id: string): void {
    const all = read<Record<string, number>>(PLAYS_KEY, {});
    all[id] = (all[id] ?? 0) + 1;
    write(PLAYS_KEY, all);
    this.notify();
  }

  validate(s: Submission): SubmissionErrors {
    const errors: SubmissionErrors = {};
    const title = s.title.trim();
    if (!title) errors.title = "Give your game a title.";
    else if (title.length > 60) errors.title = "Keep the title under 60 characters.";
    if (s.description.trim().length < 20)
      errors.description = "Describe the game and how to play in at least 20 characters.";
    if (!s.file) errors.file = "Choose your game's HTML file.";
    else if (!/\.html?$/i.test(s.file.name))
      errors.file = "Upload a single .html file with its scripts and styles inside it.";
    else if (s.file.size > MAX_GAME_MB * 1024 * 1024) errors.file = `The file is over ${MAX_GAME_MB} MB.`;
    return errors;
  }

  /** Saves the game file to IndexedDB and its details to localStorage. Returns the new game's id. */
  async submit(s: Submission, author: string): Promise<string> {
    const file = s.file!;
    const html = await file.text();
    if (!/<(html|body|script|canvas|div)\b/i.test(html)) throw new Error("That file doesn't look like an HTML game.");
    const slug =
      s.title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || "game";
    const id = `my-${slug}-${Date.now().toString(36)}`;
    await putFile(`game:${id}`, html);
    const game: Game = {
      id,
      title: s.title.trim(),
      author,
      description: s.description.trim(),
      genre: s.genre,
      controls: s.controls,
      usesCamera: s.usesCamera || s.controls.includes("Hand tracking (camera)"),
      added: new Date().toISOString().slice(0, 10),
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    };
    write(MINE_KEY, [...read<Game[]>(MINE_KEY, []), game]);
    this.notify();
    return id;
  }

  async remove(id: string): Promise<void> {
    write(
      MINE_KEY,
      read<Game[]>(MINE_KEY, []).filter((g) => g.id !== id),
    );
    await deleteFile(`game:${id}`);
    this.notify();
  }

  /** The URL to load in the player frame. Uploaded games become a temporary blob URL. */
  async playUrl(game: Game): Promise<string> {
    if (game.src) return game.src;
    const html = await getFile(`game:${game.id}`);
    if (html === undefined) throw new Error("This game's file is missing from this browser.");
    return URL.createObjectURL(new Blob([html], { type: "text/html" }));
  }
}
