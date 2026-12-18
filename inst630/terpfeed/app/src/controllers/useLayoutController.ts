import { useEffect } from "react";
import { auth, friends, membership } from "../models";
import { currentPage, go } from "./browser";
import { useModel } from "./shared";

/** Header state: who is signed in, which nav link is current, request count, and logging out. */
export function useLayoutController() {
  useModel(auth);
  useModel(friends);
  const user = auth.getUser();

  // Give new students a couple of sample friend requests to try the feature with.
  useEffect(() => {
    if (user) {
      friends.seedSampleRequests();
      membership.seedDefaults(); // default groups and admin roles for a new account
    }
  }, [user]);

  return {
    page: currentPage(),
    user: user ? { firstName: user.name.split(" ")[0], name: user.name } : null,
    logoHref: user ? "feed.html" : "index.html",
    friendRequests: user ? friends.incomingCount() : 0,
    logOut() {
      auth.logOut();
      go("index.html");
    },
  };
}
