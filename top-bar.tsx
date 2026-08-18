import { Icon } from "@/components/icon";

export function TopBar() {
  return (
    <header className="border-stroke-divider bg-canvas flex shrink-0 items-center justify-between border-b-[0.5px] px-6 py-3">
      {/* 35px is the field height in the design, and pins the bar at 59px tall
          regardless of the line box the browser gives the 16px input. */}
      <label className="bg-surface flex h-[35px] w-[400px] items-center gap-3 rounded-xl px-4">
        <Icon name="search-18" />
        <span className="sr-only">Search for your items, locations</span>
        <input
          type="search"
          placeholder="Search for your items, locations..."
          className="text-ink-faint placeholder:text-ink-faint w-full min-w-0 bg-transparent text-base leading-[19px] font-normal outline-none"
        />
      </label>

      {/* The icon buttons carry a 36px hover box around their 24px icon. The
          4px gap and negative margin absorb that 6px of padding, so the icons
          themselves keep the 16px spacing and flush right edge of the design. */}
      <div className="-mr-[6px] flex items-center gap-1">
        <button
          type="button"
          aria-label="Settings"
          className="hover:bg-surface-muted flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors"
        >
          <Icon name="settings" />
        </button>
        <button
          type="button"
          aria-label="Notifications"
          className="hover:bg-surface-muted flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors"
        >
          <Icon name="bell-dot" />
        </button>
      </div>
    </header>
  );
}
