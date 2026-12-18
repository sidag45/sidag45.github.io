import { useEffect, useState } from "react";
import { content } from "../models";
import { CATEGORIES } from "../models/types";
import type { Category } from "../models/types";
import { param, setQuery } from "./browser";
import { useContent, useSessionActions } from "./shared";

const initialCategory = (): Category | "all" => {
  const c = param("category");
  return CATEGORIES.includes(c as Category) ? (c as Category) : "all";
};

/** Explore: live search plus category filter, kept in the URL so results can be shared. */
export function useExploreController() {
  const status = useContent();
  const actions = useSessionActions();
  const [input, setInput] = useState(param("q") ?? "");
  const [query, setQueryState] = useState(input);
  const [category, setCategory] = useState<Category | "all">(initialCategory);

  // Search 150ms after typing stops.
  useEffect(() => {
    const t = setTimeout(() => setQueryState(input), 150);
    return () => clearTimeout(t);
  }, [input]);

  useEffect(() => {
    setQuery({ q: query.trim() || null, category: category === "all" ? null : category });
  }, [query, category]);

  const results = status === "ready" ? content.searchGroups(query, category) : [];

  return {
    status,
    input,
    query: query.trim(),
    category,
    categories: ["all", ...CATEGORIES] as (Category | "all")[],
    /** Every group id, so banners can spread their colors across all groups. */
    bannerIds: status === "ready" ? content.groups.map((g) => g.id) : [],
    results: results.map((group) => ({ group, membership: actions.membership(group) })),
    setInput,
    setCategory,
    clear() {
      setInput("");
      setQueryState("");
      setCategory("all");
    },
    toggleMembership: actions.toggleMembership,
  };
}
