import { useEffect, useState } from "react";
import { auth, games } from "../models";
import type { Submission, SubmissionErrors } from "../models/GamesModel";
import { CONTROL_OPTIONS, GENRES, MAX_GAME_MB } from "../models/GamesModel";
import { useConfirm } from "../views/layout/Confirm";
import { useToast } from "../views/layout/Toast";
import { go, loginUrl, param, replace, setTitle } from "./browser";
import { useModel } from "./shared";

const EMPTY: Submission = { title: "", description: "", genre: "Arcade", controls: [], usesCamera: false, file: null };

/** Games page: browse games, and upload your own (stored in this browser). */
export function useGamesController() {
  useModel(games);
  useModel(auth);
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Submission>(EMPTY);
  const [errors, setErrors] = useState<SubmissionErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [genre, setGenre] = useState("All");

  useEffect(() => {
    games.load().catch(() => {});
  }, []);

  const list = games.status === "ready" ? games.all() : [];
  const genres = ["All", ...GENRES.filter((g) => list.some((x) => x.genre === g))];

  return {
    status: games.status,
    games: list.filter((g) => genre === "All" || g.genre === genre).map((g) => ({ game: g, plays: games.plays(g.id) })),
    genres,
    genre,
    setGenre,
    genreOptions: GENRES,
    controlOptions: CONTROL_OPTIONS,
    maxMb: MAX_GAME_MB,
    formOpen,
    form,
    errors,
    submitting,
    openForm() {
      if (!auth.isLoggedIn()) {
        toast("Log in to submit a game");
        setTimeout(() => replace(loginUrl()), 700);
        return;
      }
      setFormOpen(true);
    },
    closeForm() {
      setFormOpen(false);
      setForm(EMPTY);
      setErrors({});
    },
    change<K extends keyof Submission>(field: K, value: Submission[K]) {
      setForm((f) => ({ ...f, [field]: value }));
    },
    toggleControl(control: string) {
      setForm((f) => ({
        ...f,
        controls: f.controls.includes(control) ? f.controls.filter((c) => c !== control) : [...f.controls, control],
      }));
    },
    async submit() {
      const check = games.validate(form);
      setErrors(check);
      if (Object.keys(check).length) return false;
      setSubmitting(true);
      try {
        const id = await games.submit(form, auth.getUser()?.name ?? "A student");
        toast("Game published. It's playable in this browser.");
        go(`game.html?id=${id}`);
        return true;
      } catch (err) {
        setErrors({ file: (err as Error).message });
        return false;
      } finally {
        setSubmitting(false);
      }
    },
  };
}

/** Game player page: loads the game into a sandboxed frame. */
export function useGameController() {
  useModel(games);
  const toast = useToast();
  const confirm = useConfirm();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const id = param("id");

  useEffect(() => {
    games.load().catch(() => {});
  }, []);

  const game = games.status === "ready" ? games.get(id) : undefined;

  useEffect(() => {
    if (!game) return;
    setTitle(`${game.title} · TerpFeed Games`);
    let blobUrl: string | null = null;
    games
      .playUrl(game)
      .then((u) => {
        if (u.startsWith("blob:")) blobUrl = u;
        setUrl(u);
        games.countPlay(game.id);
      })
      .catch((err: Error) => setError(err.message));
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
    // Depends on the game's id only: reloading the game whenever its play count changes would restart it.
  }, [game?.id]);

  return {
    status: games.status,
    game: game ?? null,
    plays: game ? games.plays(game.id) : 0,
    url,
    error,
    async remove() {
      if (!game?.mine) return;
      const ok = await confirm({
        title: `Delete "${game.title}"?`,
        message: "It's removed from this browser and can't be undone.",
        confirmLabel: "Delete game",
      });
      if (!ok) return;
      await games.remove(game.id);
      toast("Game deleted");
      go("games.html");
    },
  };
}
