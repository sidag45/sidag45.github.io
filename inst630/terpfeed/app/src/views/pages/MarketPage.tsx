import { useMarketController } from "../../controllers/useMarketController";
import type { Condition, SortOrder } from "../../models/MarketModel";
import { ChipGroup, EmptyState, LoadError, Loading } from "../components/common";
import { timeAgo } from "../format";
import { ClickableCard } from "../components/ClickableCard";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});
export const formatPrice = (n: number) => (n === 0 ? "Free" : money.format(n));

export function MarketPage() {
  const c = useMarketController();

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Buy &amp; Sell</h1>
          <p className="muted">
            Textbooks, dorm gear, furniture and bikes from other UMD students. Meet on campus to trade.
          </p>
        </div>
        {!c.formOpen && (
          <button className="btn btn--primary" onClick={c.openForm}>
            Sell something
          </button>
        )}
      </div>

      {c.formOpen && (
        <form
          className="card submit-form"
          noValidate
          aria-labelledby="sell-heading"
          onSubmit={(e) => {
            e.preventDefault();
            void c.submit();
          }}
        >
          <h2 id="sell-heading" className="section-title">
            Sell something
          </h2>

          <div className="field">
            <label htmlFor="l-title">What are you selling?</label>
            <input
              id="l-title"
              value={c.form.title}
              placeholder="e.g. Mini fridge, CMSC216 textbook"
              aria-invalid={!!c.errors.title}
              aria-describedby="l-title-error"
              onChange={(e) => c.change("title", e.target.value)}
            />
            <div className="field__error" id="l-title-error">
              {c.errors.title}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="l-price">Price (USD)</label>
              <input
                id="l-price"
                inputMode="decimal"
                value={c.form.price}
                placeholder="0 for free"
                aria-invalid={!!c.errors.price}
                aria-describedby="l-price-error"
                onChange={(e) => c.change("price", e.target.value)}
              />
              <div className="field__error" id="l-price-error">
                {c.errors.price}
              </div>
            </div>
            <div className="field">
              <label htmlFor="l-cat">Category</label>
              <select id="l-cat" value={c.form.category} onChange={(e) => c.change("category", e.target.value)}>
                {c.categories
                  .filter((x) => x !== "All")
                  .map((x) => (
                    <option key={x}>{x}</option>
                  ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="l-cond">Condition</label>
              <select
                id="l-cond"
                value={c.form.condition}
                onChange={(e) => c.change("condition", e.target.value as Condition)}
              >
                {c.conditions.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="l-pickup">Pickup spot</label>
            <input
              id="l-pickup"
              value={c.form.pickup}
              placeholder="e.g. Stamp Student Union, South Campus Commons"
              aria-invalid={!!c.errors.pickup}
              aria-describedby="l-pickup-hint l-pickup-error"
              onChange={(e) => c.change("pickup", e.target.value)}
            />
            <div className="field__hint" id="l-pickup-hint">
              Pick a busy public place on campus.
            </div>
            <div className="field__error" id="l-pickup-error">
              {c.errors.pickup}
            </div>
          </div>

          <div className="field">
            <label htmlFor="l-desc">Description</label>
            <textarea
              id="l-desc"
              rows={3}
              value={c.form.description}
              aria-invalid={!!c.errors.description}
              aria-describedby="l-desc-error"
              onChange={(e) => c.change("description", e.target.value)}
            />
            <div className="field__error" id="l-desc-error">
              {c.errors.description}
            </div>
          </div>

          <div className="field">
            <label htmlFor="l-photo">Photo (optional)</label>
            <input
              id="l-photo"
              type="file"
              accept="image/*"
              aria-invalid={!!c.errors.photo}
              aria-describedby="l-photo-error"
              onChange={(e) => c.change("photo", e.target.files?.[0] ?? null)}
            />
            <div className="field__error" id="l-photo-error">
              {c.errors.photo}
            </div>
          </div>

          <p className="field__hint">
            Prototype: your listing is saved in this browser only. TerpFeed never handles payments.
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={c.closeForm}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={c.saving}>
              {c.saving ? "Posting…" : "Post listing"}
            </button>
          </div>
        </form>
      )}

      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="search-field">
          <span className="sr-only">Search listings</span>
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
            placeholder="Search listings, e.g. calculator, desk, CMSC"
            autoComplete="off"
            value={c.query}
            onChange={(e) => c.setQuery(e.target.value)}
          />
        </label>
      </form>

      <div className="market-filters">
        <ChipGroup
          label="Category"
          options={c.categories.map((x) => ({ value: x, label: x }))}
          value={c.category}
          onChange={c.setCategory}
        />
        <div className="market-filters__right">
          <label className="check">
            <input type="checkbox" checked={c.freeOnly} onChange={(e) => c.setFreeOnly(e.target.checked)} /> Free only
          </label>
          <label>
            <span className="sr-only">Sort listings</span>
            <select value={c.sort} onChange={(e) => c.setSort(e.target.value as SortOrder)}>
              <option value="newest">Newest first</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      <p className="results-count" aria-live="polite">
        {c.status === "ready" && `${c.listings.length} ${c.listings.length === 1 ? "listing" : "listings"}`}
        {c.interestedCount > 0 && ` · you're interested in ${c.interestedCount}`}
      </p>

      {c.status === "error" ? (
        <LoadError />
      ) : c.status !== "ready" ? (
        <Loading what="listings" />
      ) : c.listings.length === 0 ? (
        <EmptyState title="Nothing matches">
          <p>Try another search or category.</p>
        </EmptyState>
      ) : (
        <div className="listing-grid">
          {c.listings.map(({ listing: l, image, seller, interested }) => (
            <ClickableCard
              href={`listing.html?id=${l.id}`}
              className={`card listing ${l.sold ? "listing--sold" : ""}`}
              key={l.id}
            >
              <a className="listing__image" href={`listing.html?id=${l.id}`} tabIndex={-1} aria-hidden="true">
                {image ? <img src={image} alt="" loading="lazy" /> : null}
                <span className={`listing__price ${l.price === 0 ? "is-free" : ""}`}>
                  {l.sold ? "Sold" : formatPrice(l.price)}
                </span>
              </a>
              <div className="listing__body">
                <h2 className="listing__title">
                  <a href={`listing.html?id=${l.id}`}>{l.title}</a>
                </h2>
                <span className="post__meta block">
                  {l.condition} · {l.category} · {l.postedAt ? timeAgo(l.postedAt) : ""}
                </span>
                <p className="group-card__desc">{l.description}</p>
                <p className="listing__meta">
                  <span>Pickup: {l.pickup}</span>
                  <span>Seller: {seller}</span>
                </p>
              </div>
              <div className="listing__actions">
                {l.mine ? (
                  <>
                    <a className="btn btn--ghost btn--sm" href={`listing.html?id=${l.id}`}>
                      View
                    </a>
                    <button className="btn btn--ghost btn--sm" onClick={() => c.toggleSold(l)}>
                      {l.sold ? "Mark available" : "Mark sold"}
                    </button>
                    <button className="btn btn--ghost btn--sm" onClick={() => c.remove(l)}>
                      Delete
                    </button>
                  </>
                ) : (
                  <>
                    <a className="btn btn--ghost btn--sm" href={`listing.html?id=${l.id}`}>
                      View details
                    </a>
                    <button
                      className={`btn btn--sm ${interested ? "btn--ghost" : "btn--primary"}`}
                      aria-pressed={interested}
                      disabled={l.sold}
                      onClick={() => c.toggleInterest(l.id)}
                    >
                      {interested ? "Interested ✓" : "I'm interested"}
                    </button>
                  </>
                )}
              </div>
            </ClickableCard>
          ))}
        </div>
      )}
    </div>
  );
}
