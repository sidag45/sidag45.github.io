import type { ElementType, MouseEvent, ReactNode } from "react";
import { go } from "../../controllers/browser";

/* Clicks on these keep their own behavior instead of opening the card. */
const OWN_BEHAVIOR = "a, button, input, textarea, select, label, video, summary, .overlay, [data-card-ignore]";

interface Props {
  href: string;
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/** A card (or row) that opens `href` when clicked anywhere on it. Links and buttons inside still do
    their own thing, selecting text doesn't navigate, and Cmd/Ctrl-click or a middle click opens a new tab.
    Keyboard users reach the page through the card's own title link. */
export function ClickableCard({ href, as: Tag = "article", className = "", children }: Props) {
  const open = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest(OWN_BEHAVIOR)) return;
    if (window.getSelection()?.toString()) return;
    if (e.metaKey || e.ctrlKey || e.button === 1) window.open(href, "_blank", "noopener");
    else go(href);
  };
  return (
    <Tag
      className={`${className} card--link`}
      onClick={open}
      onAuxClick={(e: MouseEvent<HTMLElement>) => e.button === 1 && open(e)}
    >
      {children}
    </Tag>
  );
}
