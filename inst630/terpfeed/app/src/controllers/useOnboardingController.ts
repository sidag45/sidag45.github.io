import { useEffect, useState } from "react";
import { content, onboarding, prefs } from "../models";
import type { PickSection } from "../models/types";
import { useToast } from "../views/layout/Toast";
import { go } from "./browser";
import { useContent, useModel, useRequireUser, useSessionActions } from "./shared";

export interface ChipData {
  value: string;
  label: string;
  title?: string;
  pressed: boolean;
  removable: boolean;
}

export interface SectionData {
  key: PickSection;
  title: string;
  hint: string;
  placeholder: string;
  showToggle: boolean;
  closeOnChoose: boolean;
  emptyText: string;
  chips: ChipData[];
}

const lower = (s: string) => s.toLowerCase();

/** Onboarding: step 1 picks classes, sports and interests; step 2 follows suggested groups. */
export function useOnboardingController() {
  const loggedIn = useRequireUser();
  const contentStatus = useContent();
  useModel(onboarding);
  const actions = useSessionActions();
  const toast = useToast();
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    onboarding
      .load()
      .then(() => onboarding.restore(prefs.getInterests()))
      .catch(() => {});
  }, []);

  const status =
    contentStatus === "error" || onboarding.status === "error"
      ? "error"
      : contentStatus === "ready" && onboarding.status === "ready"
        ? "ready"
        : "loading";

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  function chipsFor(section: PickSection): ChipData[] {
    const defaults = onboarding.defaults(section);
    const selected = onboarding.selected(section);
    const extras = selected.filter((v) => !defaults.some((d) => lower(d) === lower(v)));
    const title = section === "classes" ? (v: string) => onboarding.courseLabel(v) : () => undefined;
    return [
      ...defaults.map((d) => ({ value: d, label: d, pressed: onboarding.isSelected(section, d), removable: false })),
      ...extras.map((v) => ({ value: v, label: v, title: title(v), pressed: true, removable: true })),
    ];
  }

  const sections: SectionData[] =
    status !== "ready"
      ? []
      : [
          {
            key: "classes",
            title: "Classes",
            hint: `Search ${onboarding.courseCount.toLocaleString()} ${onboarding.semester} courses by code, name or department.`,
            placeholder: "Search classes, e.g. INST630 or Interaction Design",
            showToggle: false,
            closeOnChoose: true,
            emptyText: "No classes added yet.",
            chips: chipsFor("classes"),
          },
          {
            key: "sports",
            title: "Sports and rec",
            hint: "Pick from popular choices, or open the list for every club sport, intramural, fitness class and outdoor program at RecWell.",
            placeholder: "Search or browse all sports and rec",
            showToggle: true,
            closeOnChoose: false,
            emptyText: "",
            chips: chipsFor("sports"),
          },
          {
            key: "interests",
            title: "Interests",
            hint: "Pick from popular choices, or open the list for more.",
            placeholder: "Search or browse all interests",
            showToggle: true,
            closeOnChoose: false,
            emptyText: "",
            chips: chipsFor("interests"),
          },
        ];

  const picks = status === "ready" ? onboarding.allPicks() : [];

  return {
    hidden: !loggedIn,
    status,
    step,
    sections,
    countLabel: step === 1 ? `${picks.length} selected` : `${prefs.getFollows().length} following`,
    suggestions:
      step === 2 && status === "ready"
        ? content.suggestGroups(picks, { limit: 8 }).map((group) => ({ group, membership: actions.membership(group) }))
        : [],
    search: (section: PickSection, query: string) => onboarding.search(section, query),
    isSelected: (section: PickSection, value: string) => onboarding.isSelected(section, value),
    choose(section: PickSection, value: string) {
      const added = onboarding.toggle(section, value);
      toast(`${added ? "Added" : "Removed"} ${value}`);
    },
    toggleChip: (section: PickSection, value: string) => {
      onboarding.toggle(section, value);
    },
    toggleMembership: actions.toggleMembership,
    back: () => setStep(1),
    next() {
      if (step === 2) {
        go("feed.html");
        return;
      }
      if (picks.length === 0) {
        toast("Add a class or pick an interest to continue");
        return;
      }
      prefs.setInterests(picks);
      // Auto-follow TerpFeed groups for the classes the student added.
      content.groupsForCourses(new Set(onboarding.selected("classes"))).forEach((g) => prefs.setFollow(g.id, true));
      setStep(2);
    },
  };
}
