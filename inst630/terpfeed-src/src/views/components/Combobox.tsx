import { Fragment, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { SearchResult } from "../../models/types";

interface Props {
  id: string;
  label: string;
  placeholder: string;
  /** Show the ▾ button that opens the full list with an empty search. */
  showToggle: boolean;
  /** Close and clear after a pick (classes), or stay open to pick several (sports, interests). */
  closeOnChoose: boolean;
  search: (query: string) => SearchResult;
  isSelected: (value: string) => boolean;
  onChoose: (value: string) => void;
}

/** A searchable dropdown following the ARIA combobox pattern (arrow keys, Enter, Escape). */
export function Combobox(props: Props) {
  const { id, label, placeholder, showToggle, closeOnChoose, search, isSelected, onChoose } = props;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const result: SearchResult = open ? search(query) : { items: [], note: "" };
  const listId = `list-${id}`;
  const optionId = (i: number) => `opt-${id}-${i}`;
  const showList = open && result.items.length > 0;

  useEffect(() => {
    if (active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  });

  function openList() {
    setOpen(true);
    setActive(-1);
  }
  function close() {
    setOpen(false);
    setActive(-1);
  }
  function choose(i: number) {
    const item = result.items[i];
    if (!item) return;
    onChoose(item.value);
    if (closeOnChoose) {
      setQuery("");
      close();
    }
    inputRef.current?.focus();
  }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const count = result.items.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) openList();
      else if (count) setActive((a) => (a + 1) % count);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (count) setActive((a) => (a - 1 + count) % count);
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(active >= 0 ? active : 0);
    } else if (e.key === "Escape") {
      close();
    }
  }

  let lastGroup: string | undefined;
  return (
    <div className="combo" ref={rootRef}>
      <label className="search-field combo__field">
        <span className="sr-only">{label}</span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            openList();
          }}
          onFocus={() => {
            if (showToggle || query.trim()) openList();
          }}
          onBlur={() =>
            setTimeout(() => {
              if (!rootRef.current?.contains(document.activeElement)) close();
            }, 120)
          }
          onKeyDown={onKeyDown}
        />
        {showToggle && (
          <button
            type="button"
            className="combo__toggle"
            tabIndex={-1}
            aria-label={`Show all ${label.toLowerCase()}`}
            // mousedown keeps focus in the input, so blur doesn't close the list first.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (open) close();
              else {
                inputRef.current?.focus();
                openList();
              }
            }}
          >
            ▾
          </button>
        )}
      </label>

      <ul
        ref={listRef}
        className="combo__list"
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!showList}
        onMouseDown={(e) => e.preventDefault()}
      >
        {result.items.map((item, i) => {
          const heading = item.group && item.group !== lastGroup ? item.group : null;
          lastGroup = item.group;
          return (
            <Fragment key={item.value}>
              {heading && (
                <li className="combo__group" role="presentation">
                  {heading}
                </li>
              )}
              <li
                id={optionId(i)}
                className={`combo__option ${i === active ? "is-active" : ""}`}
                role="option"
                aria-selected={isSelected(item.value)}
                onClick={() => choose(i)}
              >
                <span>{item.label}</span>
                {item.detail && <span className="combo__detail">{item.detail}</span>}
              </li>
            </Fragment>
          );
        })}
        {showList && result.note && (
          <li className="combo__more" role="presentation">
            {result.note}
          </li>
        )}
      </ul>
      <p className="combo__note" aria-live="polite" hidden={!open || showList || !result.note}>
        {open && !showList ? result.note : ""}
      </p>
    </div>
  );
}
