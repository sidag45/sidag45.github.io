/* One shared instance of each model for the whole page. */
import { AuthModel } from "./AuthModel";
import { ContentModel } from "./ContentModel";
import { FriendsModel } from "./FriendsModel";
import { GamesModel } from "./GamesModel";
import { InteractionsModel } from "./InteractionsModel";
import { MarketModel } from "./MarketModel";
import { MembershipModel } from "./MembershipModel";
import { OnboardingModel } from "./OnboardingModel";
import { PrefsModel } from "./PrefsModel";
import { ThemeModel } from "./ThemeModel";

export const auth = new AuthModel();
export const prefs = new PrefsModel();
export const content = new ContentModel();
export const onboarding = new OnboardingModel();
export const friends = new FriendsModel();
export const games = new GamesModel();
export const market = new MarketModel();
export const interactions = new InteractionsModel();
export const theme = new ThemeModel();
export const membership = new MembershipModel(prefs);

/* Saved data can change while this page isn't the one being used: the browser's Back button
   restores pages from memory (Back/Forward cache) as they were, and other tabs write to the same
   storage. Re-read everything in both cases, so counts like unread announcements stay current. */
const all = [auth, prefs, content, onboarding, friends, games, market, interactions, theme, membership];
window.addEventListener("pageshow", (e) => {
  if (e.persisted) all.forEach((m) => m.refresh());
});
window.addEventListener("storage", () => all.forEach((m) => m.refresh()));
