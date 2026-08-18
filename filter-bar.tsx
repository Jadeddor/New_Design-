import { Icon, type IconName } from "@/components/icon";

type Filter = { label: string; icon: IconName; active?: boolean };

const FILTERS: Filter[] = [
  { label: "All Locations (55)", icon: "map-pin-green", active: true },
  { label: "Categories", icon: "grid-2x2" },
  { label: "Delivery channels", icon: "box" },
];

export function FilterBar() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-3">
        {FILTERS.map(({ label, icon, active }) => (
          <button
            key={label}
            type="button"
            aria-expanded="false"
            className={`flex cursor-pointer items-center justify-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-sm leading-4 font-medium transition-colors ${
              active
                ? "border-brand bg-brand-soft text-brand hover:bg-brand-soft-hover"
                : "border-stroke-field text-ink hover:bg-surface-muted"
            }`}
          >
            <span className="flex items-center gap-2">
              <Icon name={icon} />
              {label}
            </span>
            <Icon name={active ? "chevron-down-green" : "chevron-down"} />
          </button>
        ))}
      </div>

      <button
        type="button"
        className="hover:bg-surface-muted cursor-pointer rounded-lg px-2 py-1 text-center text-base leading-6 text-black underline decoration-solid transition-colors [text-underline-position:from-font]"
      >
        Clear all
      </button>
    </div>
  );
}
