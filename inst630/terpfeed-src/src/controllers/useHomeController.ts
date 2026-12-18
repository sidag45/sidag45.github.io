import { auth, content } from "../models";
import { isEvent } from "../models/types";
import { useContent, useModel } from "./shared";

/** Landing page: logged-in visitors get feed shortcuts; the example event card shows the real date. */
export function useHomeController() {
  useModel(auth);
  const status = useContent();
  const example = status === "ready" ? content.getPost("p3") : undefined;
  return {
    loggedIn: auth.isLoggedIn(),
    previewEvent: example && isEvent(example) ? example : null,
  };
}
