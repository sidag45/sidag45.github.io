import { Observable } from "./Observable";
import { deleteFile, getFile, putFile } from "./fileStore";
import { fetchJSON, read, write } from "./storage";
import type { LoadStatus } from "./types";

export type Condition = "New" | "Like new" | "Good" | "Fair";
export const CONDITIONS: Condition[] = ["New", "Like new", "Good", "Fair"];

export interface Listing {
  id: string;
  title: string;
  /** US dollars; 0 means free. */
  price: number;
  category: string;
  condition: Condition;
  description: string;
  pickup: string;
  /** A sample student's id, or empty for your own listings. */
  sellerId: string;
  sellerName?: string;
  /** Sample listings are dated relative to today so they always look recent. */
  daysAgo?: number;
  postedAt?: string;
  image?: string;
  /** Your own listing's photo, stored in IndexedDB. */
  hasPhoto?: boolean;
  sold?: boolean;
  mine?: boolean;
}

export interface NewListing {
  title: string;
  price: string;
  category: string;
  condition: Condition;
  pickup: string;
  description: string;
  photo: File | null;
}
export type ListingErrors = Partial<Record<"title" | "price" | "pickup" | "description" | "photo", string>>;

export type SortOrder = "newest" | "price-low" | "price-high";

const MINE_KEY = "tf_my_listings";
const INTEREST_KEY = "tf_market_interest";
const MAX_PHOTO_MB = 3;
const DAY = 86_400_000;

/** Buy & Sell listings: sample listings plus the student's own, and who they're interested in. */
export class MarketModel extends Observable {
  status: LoadStatus = "idle";
  categories: string[] = [];
  private sample: Listing[] = [];
  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    if (!this.loading) {
      this.status = "loading";
      this.loading = fetchJSON<{ categories: string[]; listings: Listing[] }>("data/listings.json")
        .then(({ categories, listings }) => {
          this.categories = categories;
          this.sample = listings.map((l) => ({
            ...l,
            postedAt: new Date(Date.now() - (l.daysAgo ?? 0) * DAY).toISOString(),
          }));
          this.status = "ready";
          this.notify();
        })
        .catch((err: Error) => {
          console.error(err);
          this.status = "error";
          this.notify();
          throw err;
        });
    }
    return this.loading;
  }

  all(): Listing[] {
    const mine = read<Listing[]>(MINE_KEY, []).map((l) => ({ ...l, mine: true }));
    return [...mine, ...this.sample];
  }

  get(id: string | null): Listing | undefined {
    return this.all().find((l) => l.id === id);
  }

  /** Other available listings in the same category, newest first. */
  related(listing: Listing, limit: number): Listing[] {
    return this.all()
      .filter((l) => l.id !== listing.id && !l.sold && l.category === listing.category)
      .slice(0, limit);
  }

  browse(opts: { query: string; category: string; sort: SortOrder; freeOnly: boolean }): Listing[] {
    const terms = opts.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = this.all().filter((l) => {
      if (opts.category !== "All" && l.category !== opts.category) return false;
      if (opts.freeOnly && l.price !== 0) return false;
      const text = `${l.title} ${l.description} ${l.category} ${l.pickup}`.toLowerCase();
      return terms.every((t) => text.includes(t));
    });
    const time = (l: Listing) => new Date(l.postedAt ?? 0).getTime();
    return list.sort((a, b) => {
      if (a.sold !== b.sold) return a.sold ? 1 : -1; // sold items sink to the bottom
      if (opts.sort === "price-low") return a.price - b.price;
      if (opts.sort === "price-high") return b.price - a.price;
      return time(b) - time(a);
    });
  }

  isInterested(id: string): boolean {
    return read<string[]>(INTEREST_KEY, []).includes(id);
  }
  /** Returns true if you're now marked as interested. */
  toggleInterest(id: string): boolean {
    const list = read<string[]>(INTEREST_KEY, []);
    const next = !list.includes(id);
    write(INTEREST_KEY, next ? [...list, id] : list.filter((x) => x !== id));
    this.notify();
    return next;
  }
  interestedCount(): number {
    return read<string[]>(INTEREST_KEY, []).length;
  }

  validate(l: NewListing): ListingErrors {
    const errors: ListingErrors = {};
    if (l.title.trim().length < 3) errors.title = "Say what you're selling (at least 3 characters).";
    else if (l.title.trim().length > 80) errors.title = "Keep the title under 80 characters.";
    const price = Number(l.price);
    if (l.price.trim() === "" || Number.isNaN(price)) errors.price = "Enter a price in dollars, or 0 for free.";
    else if (price < 0 || price > 5000) errors.price = "Price must be between $0 and $5,000.";
    if (!l.pickup.trim()) errors.pickup = "Where on or near campus can the buyer pick it up?";
    if (l.description.trim().length < 10)
      errors.description = "Add a short description: condition, size, anything a buyer should know.";
    if (l.photo && !l.photo.type.startsWith("image/")) errors.photo = "Choose an image file (JPG, PNG or WebP).";
    else if (l.photo && l.photo.size > MAX_PHOTO_MB * 1024 * 1024)
      errors.photo = `The photo is over ${MAX_PHOTO_MB} MB.`;
    return errors;
  }

  async create(l: NewListing, sellerName: string): Promise<string> {
    const id = `my-${Date.now().toString(36)}`;
    if (l.photo) await putFile(`listing:${id}`, await readAsDataUrl(l.photo));
    const listing: Listing = {
      id,
      title: l.title.trim(),
      price: Math.round(Number(l.price) * 100) / 100,
      category: l.category,
      condition: l.condition,
      description: l.description.trim(),
      pickup: l.pickup.trim(),
      sellerId: "",
      sellerName,
      postedAt: new Date().toISOString(),
      hasPhoto: !!l.photo,
    };
    write(MINE_KEY, [listing, ...read<Listing[]>(MINE_KEY, [])]);
    this.notify();
    return id;
  }

  setSold(id: string, sold: boolean): void {
    write(
      MINE_KEY,
      read<Listing[]>(MINE_KEY, []).map((l) => (l.id === id ? { ...l, sold } : l)),
    );
    this.notify();
  }

  async remove(id: string): Promise<void> {
    write(
      MINE_KEY,
      read<Listing[]>(MINE_KEY, []).filter((l) => l.id !== id),
    );
    await deleteFile(`listing:${id}`);
    this.notify();
  }

  /** Your listing's uploaded photo as a data URL, if it has one. */
  photo(id: string): Promise<string | undefined> {
    return getFile(`listing:${id}`);
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
