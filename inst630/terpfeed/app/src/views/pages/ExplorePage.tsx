import { useExploreController } from "../../controllers/useExploreController";
import { ChipGroup, EmptyState, JoinButton, LoadError } from "../components/common";
import { MeshBanner } from "../components/MeshBanner";
import { ClickableCard } from "../components/ClickableCard";

export function ExplorePage() {
  const c = useExploreController();
  const count = c.results.length;

  return (
    <div className="container">
      <h1>Explore groups</h1>
      <p className="muted">Find classes, clubs, teams and interest groups at UMD.</p>

      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="search-field">
          <span className="sr-only">Search groups</span>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            placeholder="Search by name or course code, e.g. INST630"
            autoComplete="off"
            value={c.input}
            onChange={(e) => c.setInput(e.target.value)}
          />
        </label>
      </form>

      <ChipGroup
        label="Category"
        options={c.categories.map((cat) => ({ value: cat, label: cat === "all" ? "All" : cat }))}
        value={c.category}
        onChange={c.setCategory}
      />

      <p className="results-count" aria-live="polite">
        {c.status === "ready" && `${count} ${count === 1 ? "group" : "groups"}${c.query ? ` for "${c.query}"` : ""}`}
      </p>

      <div className="group-grid">
        {c.status === "error" ? (
          <LoadError />
        ) : c.status === "ready" && count === 0 ? (
          <EmptyState title="No groups found" className="span-all">
            <p>Try a different name or course code, or clear the category filter.</p>
            <button className="btn btn--ghost btn--sm" onClick={c.clear}>
              Clear search
            </button>
          </EmptyState>
        ) : (
          c.results.map(({ group: g, membership }) => (
            <ClickableCard href={`group.html?id=${g.id}`} className="card group-card" key={g.id}>
              <MeshBanner seed={g.id} all={c.bannerIds} className="group-card__cover group-card__cover--mesh">
                {g.verified ? (
                  <span className="badge badge--verified">Verified class</span>
                ) : (
                  <span className="badge">{g.category}</span>
                )}
              </MeshBanner>
              <a className="group-card__name" href={`group.html?id=${g.id}`}>
                {g.name}
              </a>
              <span className="post__meta">
                {g.category} · {g.followers.toLocaleString()} followers
              </span>
              <p className="group-card__desc">{g.description}</p>
              <div className="group-card__foot">
                <JoinButton group={g} status={membership} onToggle={() => c.toggleMembership(g)} />
                <a className="link-btn" href={`group.html?id=${g.id}`}>
                  View
                </a>
              </div>
            </ClickableCard>
          ))
        )}
      </div>
    </div>
  );
}
