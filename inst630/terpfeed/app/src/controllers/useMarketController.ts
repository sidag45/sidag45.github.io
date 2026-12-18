import { useEffect, useState } from "react";
import { auth, friends, market } from "../models";
import type { Listing, ListingErrors, NewListing, SortOrder } from "../models/MarketModel";
import { CONDITIONS } from "../models/MarketModel";
import { useConfirm } from "../views/layout/Confirm";
import { useToast } from "../views/layout/Toast";
import { go, loginUrl, param, replace, setTitle } from "./browser";
import { useModel } from "./shared";

const EMPTY: NewListing = {
  title: "",
  price: "",
  category: "Furniture",
  condition: "Good",
  pickup: "",
  description: "",
  photo: null,
};

/** Buy & Sell: browse and filter listings, mark interest, post and manage your own listings. */
export function useMarketController() {
  useModel(market);
  useModel(friends);
  useModel(auth);
  const toast = useToast();
  const confirm = useConfirm();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<SortOrder>("newest");
  const [freeOnly, setFreeOnly] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<NewListing>(EMPTY);
  const [errors, setErrors] = useState<ListingErrors>({});
  const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});

  useEffect(() => {
    market.load().catch(() => {});
    friends.load().catch(() => {});
  }, []);

  const ready = market.status === "ready";
  const listings = ready ? market.browse({ query, category, sort, freeOnly }) : [];

  // Load photos for your own listings from IndexedDB.
  const photoKey = listings
    .filter((l) => l.hasPhoto && !photos[l.id])
    .map((l) => l.id)
    .join(",");
  useEffect(() => {
    if (!photoKey) return;
    photoKey.split(",").forEach((id) => market.photo(id).then((url) => url && setPhotos((p) => ({ ...p, [id]: url }))));
  }, [photoKey]);

  const requireLogin = (message: string) => {
    if (auth.isLoggedIn()) return true;
    toast(message);
    setTimeout(() => replace(loginUrl()), 700);
    return false;
  };

  const view = (l: Listing) => ({
    listing: l,
    image: l.hasPhoto ? photos[l.id] : l.image,
    seller: l.mine ? "You" : (l.sellerName ?? friends.getPerson(l.sellerId)?.name ?? "A UMD student"),
    interested: market.isInterested(l.id),
  });

  return {
    status: market.status,
    categories: ["All", ...market.categories],
    conditions: CONDITIONS,
    query,
    setQuery,
    category,
    setCategory,
    sort,
    setSort,
    freeOnly,
    setFreeOnly,
    listings: listings.map(view),
    interestedCount: market.interestedCount(),
    formOpen,
    form,
    errors,
    saving,
    openForm() {
      if (requireLogin("Log in to sell something")) setFormOpen(true);
    },
    closeForm() {
      setFormOpen(false);
      setForm(EMPTY);
      setErrors({});
    },
    change<K extends keyof NewListing>(field: K, value: NewListing[K]) {
      setForm((f) => ({ ...f, [field]: value }));
    },
    async submit() {
      const check = market.validate(form);
      setErrors(check);
      if (Object.keys(check).length) return;
      setSaving(true);
      try {
        await market.create(form, auth.getUser()?.name ?? "You");
        toast("Listing posted");
        setFormOpen(false);
        setForm(EMPTY);
        setCategory("All");
        setSort("newest");
      } finally {
        setSaving(false);
      }
    },
    toggleInterest(id: string) {
      if (!requireLogin("Log in to contact sellers")) return;
      toast(
        market.toggleInterest(id)
          ? "Marked as interested. The seller will see this when TerpFeed has a server."
          : "Removed your interest",
      );
    },
    toggleSold(l: Listing) {
      market.setSold(l.id, !l.sold);
      toast(l.sold ? "Listing is available again" : "Marked as sold");
    },
    async remove(l: Listing) {
      const ok = await confirm({
        title: "Delete this listing?",
        message: `"${l.title}" will be removed. This can't be undone.`,
        confirmLabel: "Delete listing",
      });
      if (!ok) return;
      await market.remove(l.id);
      toast("Listing deleted");
    },
  };
}

/** One listing's page: details, seller, interest, and managing your own listing. */
export function useListingController() {
  useModel(market);
  useModel(friends);
  useModel(auth);
  const toast = useToast();
  const confirm = useConfirm();
  const [photo, setPhoto] = useState<string | null>(null);
  const id = param("id");

  useEffect(() => {
    market.load().catch(() => {});
    friends.load().catch(() => {});
  }, []);

  const listing = market.status === "ready" ? market.get(id) : undefined;

  useEffect(() => {
    if (!listing) return;
    setTitle(`${listing.title} · Buy & Sell · TerpFeed`);
    if (listing.hasPhoto) market.photo(listing.id).then((url) => setPhoto(url ?? null));
  }, [listing?.id]); // the id only: other listing changes (marked sold) shouldn't reload the photo

  if (!listing) return { status: market.status, listing: null } as const;

  const seller = listing.mine ? null : friends.getPerson(listing.sellerId);
  const imageFor = (l: Listing) => (l.hasPhoto ? undefined : l.image);

  return {
    status: market.status,
    listing,
    image: listing.hasPhoto ? photo : (listing.image ?? null),
    sellerName: listing.mine ? "You" : (listing.sellerName ?? seller?.name ?? "A UMD student"),
    sellerDetail: seller ? `${seller.major} · ${seller.year}` : null,
    /** Sample sellers have a profile page; your own listings don't link anywhere. */
    sellerId: seller?.id ?? null,
    interested: market.isInterested(listing.id),
    related: market.related(listing, 3).map((l) => ({ listing: l, image: imageFor(l) })),
    toggleInterest() {
      if (!auth.isLoggedIn()) {
        toast("Log in to contact sellers");
        setTimeout(() => replace(loginUrl()), 700);
        return;
      }
      toast(
        market.toggleInterest(listing.id)
          ? "Marked as interested. The seller will see this when TerpFeed has a server."
          : "Removed your interest",
      );
    },
    toggleSold() {
      market.setSold(listing.id, !listing.sold);
      toast(listing.sold ? "Listing is available again" : "Marked as sold");
    },
    async remove() {
      const ok = await confirm({
        title: "Delete this listing?",
        message: `"${listing.title}" will be removed. This can't be undone.`,
        confirmLabel: "Delete listing",
      });
      if (!ok) return;
      await market.remove(listing.id);
      go("market.html");
    },
  } as const;
}
