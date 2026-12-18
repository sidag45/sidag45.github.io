import { useRef } from "react";
import { useGameController } from "../../controllers/useGamesController";
import { EmptyState, LoadError, Loading } from "../components/common";

/* Uploaded games run in a sandboxed frame: scripts work, but without allow-same-origin the game
   can't read TerpFeed's storage (your account, follows) or navigate this page. Games bundled with
   TerpFeed are reviewed first, so they run unsandboxed and can keep their own saves (high scores). */
const SANDBOX = "allow-scripts allow-pointer-lock allow-forms allow-popups allow-modals";
const ALLOW = "camera; microphone; fullscreen; gamepad; autoplay; accelerometer; gyroscope";

export function GamePage() {
  const c = useGameController();
  const stageRef = useRef<HTMLDivElement>(null);

  if (c.status === "error")
    return (
      <div className="container">
        <LoadError level={1} />
      </div>
    );
  if (c.status !== "ready")
    return (
      <div className="container">
        <Loading what="game" />
      </div>
    );
  if (!c.game) {
    return (
      <div className="container">
        <EmptyState level={1} title="Game not found">
          <p>It may have been deleted, or it was uploaded in a different browser.</p>
          <a className="btn btn--primary" href="games.html">
            Browse games
          </a>
        </EmptyState>
      </div>
    );
  }
  const g = c.game;

  return (
    <div className="container">
      <a className="back-link" href="games.html">
        ← All games
      </a>
      <div className="page-head">
        <div>
          <h1 className="title-fluid">{g.title}</h1>
          <p className="muted m-0">
            {g.genre} · by {g.author} · {c.plays} {c.plays === 1 ? "play" : "plays"} in this browser
          </p>
        </div>
        <div className="page-head__actions">
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => stageRef.current?.requestFullscreen?.()}
            disabled={!c.url}
          >
            Full screen
          </button>
          {g.mine && (
            <button className="btn btn--ghost btn--sm" onClick={c.remove}>
              Delete game
            </button>
          )}
        </div>
      </div>

      <div className="game-stage" ref={stageRef}>
        {c.error ? (
          <EmptyState title="Couldn't load this game">
            <p>{c.error}</p>
          </EmptyState>
        ) : c.url ? (
          <iframe src={c.url} title={`${g.title} (game)`} sandbox={g.reviewed ? undefined : SANDBOX} allow={ALLOW} />
        ) : (
          <Loading what="game" />
        )}
      </div>

      <div className="two-col section-gap">
        <section>
          <h2 className="subsection-title">How to play</h2>
          <p>{g.description}</p>
        </section>
        <aside className="card widget">
          <h3>Controls</h3>
          <ul className="admin-list">
            {g.controls.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {g.usesCamera && (
            <p className="field__hint">
              This game asks for your camera. Your browser shows a permission prompt, and the video stays on your
              device.
            </p>
          )}
          {g.mine && g.sizeKb && <p className="field__hint">Your upload · {g.sizeKb} KB · stored in this browser</p>}
          {!g.reviewed && (
            <p className="field__hint">
              Student uploads run in a sandbox: the game can't see your TerpFeed account, and its own saves may not
              persist.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
