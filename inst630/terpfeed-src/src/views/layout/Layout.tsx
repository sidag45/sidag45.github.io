import { useState } from "react";
import type { ReactNode } from "react";
import { useLayoutController } from "../../controllers/useLayoutController";
import { initials } from "../format";
import { NotificationBell } from "./NotificationBell";
import { ThemeButton } from "./ThemeButton";

const NAV = [
  // Announcements has no tab of its own: it opens from the banner on the feed, so Feed stays highlighted there.
  { href: "feed.html", label: "Feed", page: "feed", also: ["announcements"] },
  { href: "explore.html", label: "Explore", page: "explore" },
  { href: "friends.html", label: "Friends", page: "friends", also: ["person"] },
  { href: "games.html", label: "Games", page: "games", also: ["game"] },
  { href: "market.html", label: "Buy & Sell", page: "market", also: ["listing"] },
  { href: "about.html", label: "About", page: "about" },
];

/** Skip link, header, main area and footer shared by every page. */
export function Layout({ children }: { children: ReactNode }) {
  const c = useLayoutController();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={`site-header ${menuOpen ? "is-open" : ""}`}>
        <div className="container">
          <a className="logo" href={c.logoHref}>
            <span className="logo__mark" aria-hidden="true">
              T
            </span>
            TerpFeed
          </a>
          <button
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
          <nav className="nav" id="site-nav" aria-label="Main">
            {NAV.map((link) => (
              <a
                key={link.page}
                href={link.href}
                aria-current={c.page === link.page || link.also?.includes(c.page) ? "page" : undefined}
              >
                {link.label}
                {link.page === "friends" && c.friendRequests > 0 && (
                  <span
                    className="nav-count"
                    aria-label={`${c.friendRequests} friend ${c.friendRequests === 1 ? "request" : "requests"}`}
                  >
                    {c.friendRequests}
                  </span>
                )}
              </a>
            ))}
          </nav>
          <div className="header__actions">
            <ThemeButton />
            {c.user ? (
              <>
                <NotificationBell />
                {/* Avatar only; the name is its tooltip and its spoken label. */}
                <span className="user-chip" role="img" aria-label={`Signed in as ${c.user.name}`} title={c.user.name}>
                  <span className="avatar" aria-hidden="true">
                    {initials(c.user.name)}
                  </span>
                </span>
                <button className="btn btn--ghost btn--sm" onClick={c.logOut}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <a className="btn btn--ghost btn--sm" href="login.html">
                  Log in
                </a>
                <a className="btn btn--primary btn--sm" href="login.html?mode=signup">
                  Sign up
                </a>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="site-footer">
        <div className="container">
          <span>TerpFeed · INST630 final project · University of Maryland</span>
          <span>
            <a href="about.html">About</a> · Sample data for demonstration
          </span>
        </div>
      </footer>
    </>
  );
}
