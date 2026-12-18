import { useGamesController } from "../../controllers/useGamesController";
import type { Game } from "../../models/GamesModel";
import { ChipGroup, EmptyState, LoadError, Loading } from "../components/common";
import { initials } from "../format";
import { ClickableCard } from "../components/ClickableCard";

export function GameCover({ game }: { game: Game }) {
  return game.cover ? (
    <img className="game-cover" src={game.cover} alt="" loading="lazy" />
  ) : (
    <div className="game-cover game-cover--generated" aria-hidden="true">
      <span>{initials(game.title)}</span>
    </div>
  );
}

export function GamesPage() {
  const c = useGamesController();

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Games</h1>
          <p className="muted">Play games made by UMD students, or share one you made.</p>
        </div>
        {!c.formOpen && (
          <button className="btn btn--primary" onClick={c.openForm}>
            Submit a game
          </button>
        )}
      </div>

      {c.formOpen && (
        <form
          className="card submit-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void c.submit();
          }}
          aria-labelledby="submit-heading"
        >
          <h2 id="submit-heading" className="section-title">
            Submit a game
          </h2>
          <p className="field__hint form-intro">
            Upload one .html file with its scripts and styles inside it (up to {c.maxMb} MB). Assets loaded from public
            URLs, like a CDN, work too. Prototype: your game is saved in this browser only; TerpFeed servers will host
            it later.
          </p>

          <div className="field">
            <label htmlFor="g-title">Title</label>
            <input
              id="g-title"
              value={c.form.title}
              maxLength={60}
              aria-invalid={!!c.errors.title}
              aria-describedby="g-title-error"
              onChange={(e) => c.change("title", e.target.value)}
            />
            <div className="field__error" id="g-title-error">
              {c.errors.title}
            </div>
          </div>

          <div className="field">
            <label htmlFor="g-desc">Description and how to play</label>
            <textarea
              id="g-desc"
              rows={3}
              value={c.form.description}
              aria-invalid={!!c.errors.description}
              aria-describedby="g-desc-error"
              onChange={(e) => c.change("description", e.target.value)}
            />
            <div className="field__error" id="g-desc-error">
              {c.errors.description}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="g-genre">Genre</label>
              <select id="g-genre" value={c.form.genre} onChange={(e) => c.change("genre", e.target.value)}>
                {c.genreOptions.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
            <fieldset className="field">
              <legend>Controls</legend>
              <div className="chips">
                {c.controlOptions.map((ctl) => (
                  <button
                    type="button"
                    key={ctl}
                    className="chip"
                    aria-pressed={c.form.controls.includes(ctl)}
                    onClick={() => c.toggleControl(ctl)}
                  >
                    {ctl}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="field">
            <label htmlFor="g-file">Game file (.html)</label>
            <input
              id="g-file"
              type="file"
              accept=".html,.htm,text/html"
              aria-invalid={!!c.errors.file}
              aria-describedby="g-file-error"
              onChange={(e) => c.change("file", e.target.files?.[0] ?? null)}
            />
            <div className="field__error" id="g-file-error">
              {c.errors.file}
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={c.closeForm}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={c.submitting}>
              {c.submitting ? "Publishing…" : "Publish game"}
            </button>
          </div>
        </form>
      )}

      {c.status === "error" ? (
        <LoadError />
      ) : c.status !== "ready" ? (
        <Loading what="games" />
      ) : (
        <>
          {c.genres.length > 2 && (
            <div className="filter-row">
              <ChipGroup
                label="Genre"
                options={c.genres.map((g) => ({ value: g, label: g }))}
                value={c.genre}
                onChange={c.setGenre}
              />
            </div>
          )}
          {c.games.length === 0 ? (
            <EmptyState title="No games here yet">
              <p>Be the first to submit one.</p>
            </EmptyState>
          ) : (
            <div className="group-grid">
              {c.games.map(({ game: g, plays }) => (
                <ClickableCard href={`game.html?id=${g.id}`} className="card game-card" key={g.id}>
                  <a href={`game.html?id=${g.id}`} className="game-card__link" aria-label={`Play ${g.title}`}>
                    <GameCover game={g} />
                  </a>
                  <div>
                    <a className="group-card__name" href={`game.html?id=${g.id}`}>
                      {g.title}
                    </a>
                    <span className="post__meta block">
                      {g.genre} · by {g.author}
                      {plays ? ` · ${plays} ${plays === 1 ? "play" : "plays"}` : ""}
                    </span>
                  </div>
                  <p className="group-card__desc">{g.description}</p>
                  <div className="game-card__tags">
                    {g.mine && <span className="badge badge--accent">Your game</span>}
                    {g.usesCamera && <span className="badge">Uses camera</span>}
                    {g.controls
                      .filter((x) => !x.includes("camera"))
                      .map((x) => (
                        <span className="badge" key={x}>
                          {x}
                        </span>
                      ))}
                  </div>
                  <a className="btn btn--primary btn--sm" href={`game.html?id=${g.id}`}>
                    Play
                  </a>
                </ClickableCard>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
