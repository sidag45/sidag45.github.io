/* Entry point for every page. Each HTML file sets <body data-page="...">; this renders that page's view. */
import { StrictMode } from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { currentPage } from "./controllers/browser";
import { Layout } from "./views/layout/Layout";
import { ConfirmProvider } from "./views/layout/Confirm";
import { ToastProvider } from "./views/layout/Toast";
import { AboutPage } from "./views/pages/AboutPage";
import { AnnouncementsPage } from "./views/pages/AnnouncementsPage";
import { ExplorePage } from "./views/pages/ExplorePage";
import { FeedPage } from "./views/pages/FeedPage";
import { FriendsPage } from "./views/pages/FriendsPage";
import { GamePage } from "./views/pages/GamePage";
import { GamesPage } from "./views/pages/GamesPage";
import { GroupPage } from "./views/pages/GroupPage";
import { HomePage } from "./views/pages/HomePage";
import { ListingPage } from "./views/pages/ListingPage";
import { LoginPage } from "./views/pages/LoginPage";
import { MarketPage } from "./views/pages/MarketPage";
import { OnboardingPage } from "./views/pages/OnboardingPage";
import { PersonPage } from "./views/pages/PersonPage";
import { PostPage } from "./views/pages/PostPage";

const PAGES: Record<string, ComponentType> = {
  home: HomePage,
  about: AboutPage,
  login: LoginPage,
  onboarding: OnboardingPage,
  feed: FeedPage,
  explore: ExplorePage,
  group: GroupPage,
  post: PostPage,
  friends: FriendsPage,
  games: GamesPage,
  game: GamePage,
  announcements: AnnouncementsPage,
  market: MarketPage,
  listing: ListingPage,
  person: PersonPage,
};

const Page = PAGES[currentPage()] ?? HomePage;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <ConfirmProvider>
        <Layout>
          <Page />
        </Layout>
      </ConfirmProvider>
    </ToastProvider>
  </StrictMode>,
);
