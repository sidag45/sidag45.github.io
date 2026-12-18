/* Display formatting for names, dates and times. */
import type { EventPost } from "../models/types";

export function initials(name = ""): string {
  const parts = name
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .trim()
    .split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const dateFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
export const formatEventRange = (post: EventPost) =>
  `${formatDate(post.eventStart)} · ${formatTime(post.eventStart)} to ${formatTime(post.eventEnd)}`;
export const monthShort = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short" });
export const dayOfMonth = (iso: string) => new Date(iso).getDate();

export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 0 || diff > 7 * 86400) return formatDate(iso);
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))}m ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
  const days = Math.round(diff / 86400);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}

/** A mesh gradient banner: soft blobs of neighboring shades of one hue over a darker base, in OKLCH
    so that equal hue steps look equally different. Pass every group's id as `all` and the hues are
    spread evenly around the color wheel in id order, so no two groups share a color family; neighbors
    on the wheel also alternate light and dark patterns. Without `all` (or for an unknown id) the hue comes
    from the seed alone. Always the same for the same input. */
export function meshGradient(seed: string, all?: string[]): string {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const order = all ? [...all].sort() : [];
  const slot = order.indexOf(seed);
  // Stride through the wheel so groups next to each other alphabetically aren't next to each other in hue.
  const n = order.length;
  const stride = n > 2 ? ([5, 7, 3, 1].find((s) => gcd(s, n) === 1) ?? 1) : 1;
  const position = slot >= 0 ? (slot * stride) % n : -1; // place on the color wheel
  const hue = position >= 0 ? (position * 360) / n + 20 : rand() * 360;
  // Alternate light and dark around the wheel, so the two banners closest in hue always differ in lightness.
  const light = position >= 0 ? position % 2 === 0 : rand() < 0.5;

  // [hue offset, lightness, chroma]: blobs stay within about 50 degrees of the group's hue.
  const shades = light
    ? [
        [-22, 0.93, 0.07],
        [0, 0.88, 0.1],
        [18, 0.96, 0.05],
        [36, 0.83, 0.09],
      ]
    : [
        [-18, 0.72, 0.13],
        [0, 0.65, 0.15],
        [22, 0.78, 0.12],
        [40, 0.58, 0.13],
      ];
  const blobs = shades.map(([dh, l, c]) => {
    const x = Math.round(rand() * 100);
    const y = Math.round(rand() * 100);
    const hh = Math.round((hue + dh + 360) % 360);
    return `radial-gradient(at ${x}% ${y}%, oklch(${l} ${c} ${hh} / 0.95) 0px, transparent 55%)`;
  });
  const base = `oklch(${light ? 0.86 : 0.47} ${light ? 0.05 : 0.08} ${Math.round(hue)})`; // pastel
  return [...blobs, base].join(", ");
}

/** The same banner split for animation: a base color plus two layers of two blobs each, and a
    speed and starting point that differ per group so banners don't move in step. */
export function meshLayers(seed: string, all?: string[]) {
  // The animated layers are larger than the banner, so blobs fade out sooner to stay distinct.
  const parts = meshGradient(seed, all)
    .replace(/transparent 55%/g, "transparent 38%")
    .split(/, (?=radial-gradient|oklch\()/);
  const base = parts.at(-1)!;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return {
    base,
    a: parts.slice(0, 2).join(", "),
    b: parts.slice(2, 4).join(", "),
    duration: `${14 + (h % 9)}s`, // 14 to 22 seconds per loop
    delay: `-${h % 17}s`, // start part-way through, so each banner is at a different point
  };
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
