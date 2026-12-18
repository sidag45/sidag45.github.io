import { Observable } from "./Observable";
import { fetchJSON } from "./storage";
import type { LoadStatus, Option, PickSection, SearchResult } from "./types";

interface CourseFile {
  semester: string;
  source: string;
  depts: Record<string, string>;
  courses: [code: string, name: string, credits: string][];
}
interface OptionGroup {
  label: string;
  items: string[];
}
interface OptionsFile {
  sports: { source: string; defaults: string[]; groups: OptionGroup[] };
  interests: { source: string; defaults: string[]; groups: OptionGroup[] };
}
interface Course extends Option {
  searchCode: string;
  searchText: string;
}

const COURSE_CODE = /^[A-Z]{4}\d{3}[A-Z]?$/;
const COURSE_LIMIT = 40;
const lower = (s: string) => s.toLowerCase();

/** Onboarding choices (Spring 2027 courses, sports and rec, interests) and the student's picks. */
export class OnboardingModel extends Observable {
  status: LoadStatus = "idle";
  semester = "";
  private courses: Course[] = [];
  private courseByCode = new Map<string, Course>();
  private lists: Record<"sports" | "interests", Option[]> = { sports: [], interests: [] };
  private defaultPicks: Record<PickSection, string[]> = { classes: [], sports: [], interests: [] };
  private selection: Record<PickSection, string[]> = { classes: [], sports: [], interests: [] };
  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    if (!this.loading) {
      this.status = "loading";
      this.loading = Promise.all([
        fetchJSON<CourseFile>("data/courses.json"),
        fetchJSON<OptionsFile>("data/onboarding-options.json"),
      ])
        .then(([courseFile, options]) => {
          this.semester = courseFile.semester;
          this.courses = courseFile.courses.map(([code, name, credits]) => {
            const dept = courseFile.depts[code.slice(0, 4)] ?? "";
            return {
              value: code,
              label: `${code} · ${name}`,
              detail: `${dept} · ${credits} cr`,
              searchCode: code.toLowerCase(),
              searchText: `${name} ${dept}`.toLowerCase(),
            };
          });
          this.courseByCode = new Map(this.courses.map((c) => [c.value, c]));
          const flatten = (groups: OptionGroup[]): Option[] =>
            groups.flatMap((g) => g.items.map((item) => ({ value: item, label: item, group: g.label })));
          this.lists = { sports: flatten(options.sports.groups), interests: flatten(options.interests.groups) };
          this.defaultPicks = { classes: [], sports: options.sports.defaults, interests: options.interests.defaults };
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

  get courseCount(): number {
    return this.courses.length;
  }
  defaults(section: PickSection): string[] {
    return this.defaultPicks[section];
  }
  courseLabel(code: string): string {
    return this.courseByCode.get(code)?.label ?? code;
  }

  /** Sorts saved picks (from any earlier version of onboarding) back into the three sections. */
  restore(saved: string[]): void {
    const sportsByKey = new Map(this.lists.sports.map((o) => [lower(o.value), o.value]));
    const interestsByKey = new Map(this.lists.interests.map((o) => [lower(o.value), o.value]));
    const next: Record<PickSection, string[]> = { classes: [], sports: [], interests: [] };
    saved.forEach((raw) => {
      const v = String(raw).trim();
      if (COURSE_CODE.test(v.toUpperCase())) next.classes.push(v.toUpperCase());
      else if (sportsByKey.has(lower(v))) next.sports.push(sportsByKey.get(lower(v))!);
      else next.interests.push(interestsByKey.get(lower(v)) ?? v);
    });
    this.selection = next;
    this.notify();
  }

  selected(section: PickSection): string[] {
    return this.selection[section];
  }
  isSelected(section: PickSection, value: string): boolean {
    return this.selection[section].some((v) => lower(v) === lower(value));
  }
  /** Returns true if the value was added, false if it was removed. */
  toggle(section: PickSection, value: string): boolean {
    const list = this.selection[section];
    const i = list.findIndex((v) => lower(v) === lower(value));
    const added = i < 0;
    this.selection = {
      ...this.selection,
      [section]: added ? [...list, value] : list.filter((_, n) => n !== i),
    };
    this.notify();
    return added;
  }
  allPicks(): string[] {
    return [...this.selection.classes, ...this.selection.sports, ...this.selection.interests];
  }

  search(section: PickSection, query: string): SearchResult {
    return section === "classes" ? this.searchCourses(query) : searchList(this.lists[section], query);
  }

  /** Course code matches first ("inst 6" finds INST6xx), then name or department matches. */
  private searchCourses(query: string): SearchResult {
    const q = query.trim().toLowerCase();
    if (!q) return { items: [], note: "Start typing to search classes." };
    const qCode = q.replace(/\s+/g, "");
    const terms = q.split(/\s+/);
    const byCode: Course[] = [];
    const byName: Course[] = [];
    this.courses.forEach((c) => {
      if (c.searchCode.startsWith(qCode)) byCode.push(c);
      else if (terms.every((t) => c.searchText.includes(t) || c.searchCode.includes(t))) byName.push(c);
    });
    const all = [...byCode, ...byName];
    return {
      items: all.slice(0, COURSE_LIMIT).map(({ value, label, detail }) => ({ value, label, detail })),
      note:
        all.length === 0
          ? `No ${this.semester} classes match. Try a course code like INST630.`
          : all.length > COURSE_LIMIT
            ? `Showing ${COURSE_LIMIT} of ${all.length}. Keep typing to narrow it down.`
            : "",
    };
  }
}

function searchList(list: Option[], query: string): SearchResult {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const items = list.filter((o) => terms.every((t) => `${o.label} ${o.group ?? ""}`.toLowerCase().includes(t)));
  return { items, note: items.length ? "" : "Nothing matches. Try another word." };
}
