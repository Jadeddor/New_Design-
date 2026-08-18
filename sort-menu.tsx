"use client";

import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon";
import { SORT_OPTIONS, sortLabel, type SortKey } from "@/lib/market-sort";

/**
 * The table toolbar's sort control: a button that reads out the current order,
 * and the menu of orders the table supports.
 */
export function SortMenu({
  value,
  onChange,
}: {
  value: SortKey;
  onChange: (key: SortKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  // Opening puts focus on the current choice, so the keyboard starts where the
  // eye does rather than at the top of the list.
  useEffect(() => {
    if (!open) return;
    const index = SORT_OPTIONS.findIndex((option) => option.key === value);
    items.current[Math.max(index, 0)]?.focus();
  }, [open, value]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  /** Closing always hands focus back, since focus is inside the menu. */
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function onMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const focusAt = (index: number) => {
      event.preventDefault();
      const count = SORT_OPTIONS.length;
      items.current[((index % count) + count) % count]?.focus();
    };

    const current = items.current.indexOf(document.activeElement as HTMLButtonElement);

    switch (event.key) {
      case "Escape":
      case "Tab":
        event.preventDefault();
        close();
        break;
      case "ArrowDown":
        focusAt(current + 1);
        break;
      case "ArrowUp":
        focusAt(current - 1);
        break;
      case "Home":
        focusAt(0);
        break;
      case "End":
        focusAt(SORT_OPTIONS.length - 1);
        break;
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex h-8 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm leading-4 font-medium transition-colors ${
          open
            ? "border-stroke-field bg-surface-pressed text-ink"
            : "border-stroke bg-surface text-ink-secondary hover:bg-surface-muted"
        }`}
      >
        <span className="flex items-center gap-2">
          <Icon name="arrow-down-wide-narrow" />
          Sort by: {sortLabel(value)}
        </span>
        <Icon
          name="chevron-down-sort"
          className={`transition-transform ${open ? "-scale-y-100" : ""}`}
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Sort table by"
          onKeyDown={onMenuKeyDown}
          className="border-stroke bg-surface absolute top-[calc(100%+8px)] right-0 z-20 flex w-[248px] flex-col rounded-xl border p-2 shadow-[0_8px_24px_rgba(56,66,75,0.12)]"
        >
          {SORT_OPTIONS.map((option, index) => (
            <button
              key={option.key}
              ref={(element) => {
                items.current[index] = element;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={option.key === value}
              // The menu owns arrow-key movement, so only it is in the tab order.
              tabIndex={-1}
              onClick={() => {
                onChange(option.key);
                close();
              }}
              className={`text-ink flex h-9 shrink-0 cursor-pointer items-center rounded-lg px-3 text-left text-sm leading-4 font-medium transition-colors ${
                option.key === value
                  ? "bg-menu-selected/80 hover:bg-menu-selected focus-visible:bg-menu-selected"
                  : "hover:bg-surface-muted focus-visible:bg-surface-muted"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
