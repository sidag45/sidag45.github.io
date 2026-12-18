import { useEffect, useRef, useState } from "react";
import type { PostMedia as Media } from "../../models/types";
import { MediaOverlay } from "./MediaOverlay";

/** Shows what's attached to a post: an image or image grid, a video, or a link preview card.
    Images (and, in cards, the video) open in a full-screen overlay when clicked. */
export function PostMedia({ media, large = false }: { media: Media; large?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  // The image or poster that opened the overlay gets focus back when it closes (clicks don't
  // always focus buttons, Safari never does, so it's remembered explicitly).
  const trigger = useRef<HTMLElement | null>(null);
  const show = (i: number) => (e: { currentTarget: HTMLElement }) => {
    trigger.current = e.currentTarget;
    setOpen(i);
  };
  const close = () => setOpen(null);
  // Runs right after the overlay is removed from the page.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open === null && wasOpen.current) trigger.current?.focus();
    wasOpen.current = open !== null;
  }, [open]);
  const overlay =
    open !== null && media.type !== "link" ? (
      <MediaOverlay media={media} index={open} onIndex={setOpen} onClose={close} />
    ) : null;

  switch (media.type) {
    case "images":
      return (
        <div className={`post-media post-media--images ${media.images.length > 1 ? "is-grid" : ""}`}>
          {media.images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              className="post-media__open"
              onClick={show(i)}
              aria-label={`View larger: ${img.alt}`}
            >
              <img src={img.src} alt={img.alt} loading="lazy" decoding="async" />
            </button>
          ))}
          {overlay}
        </div>
      );

    case "video":
      // On the post page the video plays in place; in cards a poster opens it in the overlay.
      if (large) {
        return (
          <figure className="post-media post-media--video">
            <video controls playsInline preload="metadata" poster={media.poster} aria-label={media.title}>
              <source src={media.src} type="video/mp4" />
              {media.captions && <track kind="captions" src={media.captions} srcLang="en" label="English" default />}
              Your browser can't play this video. <a href={media.src}>Download it</a> instead.
            </video>
            <figcaption className="post-media__caption">
              <span aria-hidden="true">▶</span> {media.title} · {media.duration}
            </figcaption>
          </figure>
        );
      }
      return (
        <figure className="post-media post-media--video">
          <button
            type="button"
            className="post-media__open post-media__poster"
            onClick={show(0)}
            aria-label={`Play video: ${media.title}`}
          >
            <img src={media.poster} alt="" loading="lazy" decoding="async" />
            <span className="post-media__play" aria-hidden="true">
              ▶
            </span>
          </button>
          <figcaption className="post-media__caption">
            <span aria-hidden="true">▶</span> {media.title} · {media.duration}
          </figcaption>
          {overlay}
        </figure>
      );

    case "link":
      return (
        <a className="post-media post-media--link" href={media.url} target="_blank" rel="noopener noreferrer">
          {media.image && <img src={media.image} alt="" loading="lazy" decoding="async" />}
          <span className="link-card__text">
            <span className="link-card__domain">{media.domain} ↗</span>
            <strong className="link-card__title">{media.title}</strong>
            <span className="link-card__desc">{media.description}</span>
          </span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      );
  }
}
