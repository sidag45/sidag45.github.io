import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { PostMedia } from "../../models/types";

interface Props {
  media: Extract<PostMedia, { type: "images" } | { type: "video" }>;
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

/** A full-screen viewer for a post's images (with previous/next) or video.
    Escape or the backdrop closes it; arrow keys move through images. */
export function MediaOverlay({ media, index, onIndex, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const images = media.type === "images" ? media.images : [];
  const count = images.length;

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // keep the page behind from scrolling
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow; // focus goes back to the opener (PostMedia handles it)
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (count > 1 && e.key === "ArrowRight") onIndex((index + 1) % count);
      else if (count > 1 && e.key === "ArrowLeft") onIndex((index - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, count, onIndex, onClose]);

  const label = media.type === "video" ? media.title : images[index]?.alt;

  return createPortal(
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={media.type === "video" ? `Video: ${media.title}` : `Image ${index + 1} of ${count}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button ref={closeRef} className="overlay__close" onClick={onClose} aria-label="Close">
        ×
      </button>

      <figure className="overlay__stage">
        {media.type === "video" ? (
          <video controls autoPlay playsInline poster={media.poster} aria-label={media.title}>
            <source src={media.src} type="video/mp4" />
            {media.captions && <track kind="captions" src={media.captions} srcLang="en" label="English" default />}
          </video>
        ) : (
          <img src={images[index].src} alt={images[index].alt} />
        )}
        <figcaption className="overlay__caption">
          {label}
          {count > 1 && (
            <span className="overlay__count">
              {" "}
              · {index + 1} / {count}
            </span>
          )}
        </figcaption>
      </figure>

      {count > 1 && (
        <>
          <button
            className="overlay__nav overlay__nav--prev"
            onClick={() => onIndex((index - 1 + count) % count)}
            aria-label="Previous image"
          >
            ‹
          </button>
          <button
            className="overlay__nav overlay__nav--next"
            onClick={() => onIndex((index + 1) % count)}
            aria-label="Next image"
          >
            ›
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
