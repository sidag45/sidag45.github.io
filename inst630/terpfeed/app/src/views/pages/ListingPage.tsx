import { useListingController } from "../../controllers/useMarketController";
import { EmptyState, LoadError, Loading } from "../components/common";
import { initials, timeAgo } from "../format";
import { formatPrice } from "./MarketPage";
import { ClickableCard } from "../components/ClickableCard";

export function ListingPage() {
  const c = useListingController();

  if (c.status === "error")
    return (
      <div className="container">
        <LoadError level={1} />
      </div>
    );
  if (c.status !== "ready")
    return (
      <div className="container">
        <Loading what="listing" />
      </div>
    );
  if (!c.listing) {
    return (
      <div className="container">
        <EmptyState level={1} title="Listing not found">
          <p>It may have been sold and removed, or it was posted in a different browser.</p>
          <a className="btn btn--primary" href="market.html">
            Back to Buy &amp; Sell
          </a>
        </EmptyState>
      </div>
    );
  }
  const l = c.listing;

  return (
    <div className="container">
      <a className="back-link" href="market.html">
        ← Buy &amp; Sell
      </a>
      <div className="listing-detail">
        <div className={`listing-detail__image ${l.sold ? "is-sold" : ""}`}>
          {c.image ? (
            <img src={c.image} alt={l.hasPhoto ? `Photo of ${l.title}` : `Illustration for ${l.category}`} />
          ) : null}
          {l.sold && <span className="listing-detail__sold">Sold</span>}
        </div>

        <div className="listing-detail__info">
          <p className="eyebrow">{l.category}</p>
          <h1 className="listing-detail__title">{l.title}</h1>
          <p className={`listing-detail__price ${l.price === 0 ? "is-free" : ""}`}>
            {l.sold ? "Sold" : formatPrice(l.price)}
          </p>

          <dl className="listing-facts">
            <div>
              <dt>Condition</dt>
              <dd>{l.condition}</dd>
            </div>
            <div>
              <dt>Pickup</dt>
              <dd>{l.pickup}</dd>
            </div>
            <div>
              <dt>Listed</dt>
              <dd>{l.postedAt ? timeAgo(l.postedAt) : "Recently"}</dd>
            </div>
          </dl>

          <h2 className="listing-detail__h">Description</h2>
          <p>{l.description}</p>

          {c.sellerId ? (
            <ClickableCard as="div" href={`person.html?id=${c.sellerId}`} className="card listing-seller">
              <span className="avatar avatar--lg" aria-hidden="true">
                {initials(c.sellerName)}
              </span>
              <div>
                <a className="group-title group-title--link" href={`person.html?id=${c.sellerId}`}>
                  {c.sellerName}
                </a>
                {c.sellerDetail && <span className="post__meta">{c.sellerDetail}</span>}
              </div>
            </ClickableCard>
          ) : (
            <div className="card listing-seller">
              <span className="avatar avatar--lg" aria-hidden="true">
                {initials(c.sellerName)}
              </span>
              <div>
                <strong className="group-title">{c.sellerName}</strong>
              </div>
            </div>
          )}

          <div className="listing-detail__actions">
            {l.mine ? (
              <>
                <button className="btn btn--ghost" onClick={c.toggleSold}>
                  {l.sold ? "Mark available" : "Mark sold"}
                </button>
                <button className="btn btn--ghost" onClick={c.remove}>
                  Delete listing
                </button>
              </>
            ) : (
              <button
                className={`btn btn--block ${c.interested ? "btn--ghost" : "btn--primary"}`}
                aria-pressed={c.interested}
                disabled={l.sold}
                onClick={c.toggleInterest}
              >
                {c.interested ? "Interested ✓ (tap to undo)" : "I'm interested"}
              </button>
            )}
          </div>
          <p className="field__hint">
            Meet in a busy public place on campus and check the item before paying. TerpFeed never handles payments.
          </p>
        </div>
      </div>

      {c.related.length > 0 && (
        <section className="related" aria-labelledby="related-heading">
          <h2 id="related-heading" className="section-title">
            More in {l.category}
          </h2>
          <div className="listing-grid">
            {c.related.map(({ listing: r, image }) => (
              <a className="card listing listing--link card--link" key={r.id} href={`listing.html?id=${r.id}`}>
                <div className="listing__image">
                  {image && <img src={image} alt="" loading="lazy" />}
                  <span className={`listing__price ${r.price === 0 ? "is-free" : ""}`}>{formatPrice(r.price)}</span>
                </div>
                <div className="listing__body listing__body--compact">
                  <h3 className="listing__title">{r.title}</h3>
                  <span className="post__meta">
                    {r.condition} · {r.pickup}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
