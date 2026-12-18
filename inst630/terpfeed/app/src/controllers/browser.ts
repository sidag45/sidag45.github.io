/* Browser side effects controllers use: navigation, URL parameters, clipboard and file downloads. */

export const currentPage = (): string => document.body.dataset.page ?? "";

export const param = (name: string): string | null => new URLSearchParams(location.search).get(name);

export const go = (url: string): void => {
  location.href = url;
};

export const replace = (url: string): void => {
  location.replace(url);
};

/** The login page, set to come back to this page afterwards. */
export const loginUrl = (): string =>
  `login.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}`;

/** Only allow redirects to pages on this site, e.g. "group.html?id=ux-club". */
export const safeNext = (raw: string | null): string | null =>
  raw && /^[a-z]+\.html(\?[\w=&.-]*)?$/i.test(raw) ? raw : null;

/** Updates the address bar's query string without reloading the page. */
export function setQuery(values: Record<string, string | null>): void {
  const p = new URLSearchParams();
  Object.entries(values).forEach(([k, v]) => {
    if (v) p.set(k, v);
  });
  const qs = p.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}

export const setTitle = (title: string): void => {
  document.title = title;
};

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function downloadFile(filename: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** The full address of a post's page, for sharing. */
export const postUrl = (postId: string): string => new URL(`post.html?id=${postId}`, location.href).href;

/** Opens the device's share sheet when there is one (phones, Safari); otherwise copies the link. */
export async function shareLink(title: string, url: string): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (err) {
      if ((err as Error).name === "AbortError") return "cancelled";
    }
  }
  return (await copyText(url)) ? "copied" : "failed";
}
