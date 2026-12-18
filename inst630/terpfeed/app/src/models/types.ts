/* Shared data types for the whole app. */

export type Category = "Classes" | "Clubs" | "Sports/Rec" | "Interests";
export const CATEGORIES: Category[] = ["Classes", "Clubs", "Sports/Rec", "Interests"];

export interface Group {
  id: string;
  name: string;
  fullName?: string;
  category: Category;
  courseCode?: string;
  followers: number;
  verified?: boolean;
  description: string;
  admins: string[];
  tags: string[];
  /** "open": anyone can follow. "request": an admin approves each member (class groups, the XR lab). */
  joinPolicy?: "open" | "request";
  joinNote?: string;
}

/** Where the student stands with a group. */
export type Membership = "none" | "requested" | "member" | "admin";

/** announcement: from a group's admins. event: has a date and RSVP. post: an everyday post by a member. */
export type PostType = "announcement" | "event" | "post";
export const POST_TYPE_LABEL: Record<PostType, string> = { announcement: "Announcement", event: "Event", post: "Post" };

/** Something attached to a post: one or more images, a video, or a link preview. */
export type PostMedia =
  | { type: "images"; images: { src: string; alt: string }[] }
  | { type: "video"; src: string; poster: string; captions?: string; title: string; duration: string }
  | { type: "link"; url: string; domain: string; title: string; description: string; image?: string };

export interface Post {
  id: string;
  groupId: string;
  type: PostType;
  title: string;
  body: string;
  createdAt: string; // local time, "YYYY-MM-DDTHH:MM:SS"
  important: boolean;
  pinned: boolean;
  eventStart?: string;
  eventEnd?: string;
  location?: string;
  rsvpCount?: number;
  /** Set on posts you published as an admin. Sample posts are credited to the group's first admin role. */
  authorName?: string;
  /** Sample like count; your own like is added on top. */
  likes?: number;
  media?: PostMedia;
  /** The event date is printed elsewhere (a poster), so the weekly date shift leaves it alone. */
  fixedDates?: boolean;
}

/** A post known to be an event, so its event fields are present. */
export interface EventPost extends Post {
  type: "event";
  eventStart: string;
  eventEnd: string;
  location: string;
  rsvpCount: number;
}

export const isEvent = (post: Post): post is EventPost => post.type === "event";

export interface User {
  name: string;
  email: string;
  joined: string;
}

export type AuthMode = "signup" | "login";
export type RsvpStatus = "going" | "interested";
export type NotifLevel = "all" | "important" | "mute";
export type FeedView = "all" | "important" | "saved";
export type FeedFilter = "all" | Category | PostType;

/** One choice in a searchable list (a course, a sport, an interest). */
export interface Option {
  value: string;
  label: string;
  detail?: string;
  group?: string;
}

export interface SearchResult {
  items: Option[];
  note: string;
}

export type PickSection = "classes" | "sports" | "interests";
export const PICK_SECTIONS: PickSection[] = ["classes", "sports", "interests"];

export type LoadStatus = "idle" | "loading" | "ready" | "error";
