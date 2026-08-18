/* eslint-disable @next/next/no-img-element -- static SVGs exported from Figma. */
import { Icon, type IconName } from "@/components/icon";

const NAV_ITEMS: { label: string; icon: IconName; href: string }[] = [
  { label: "Command Center", icon: "wand-sparkles", href: "#" },
  { label: "Market overview", icon: "blocks", href: "#" },
  { label: "Competitors", icon: "users-round", href: "#" },
  { label: "Promotions", icon: "percent", href: "#" },
  { label: "Loyalty and Guests", icon: "heart", href: "#" },
];

const CURRENT = "Market overview";

/**
 * Nav rows and the account row share one set of metrics so their icons, labels
 * and hover boxes line up down the rail.
 */
const ROW =
  "flex w-full items-center gap-3 rounded-xl px-3 transition-colors outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-brand/40";

export function AppSidebar() {
  return (
    <aside className="border-stroke-strong bg-surface fixed inset-y-0 left-0 flex w-[250px] flex-col border-r-[0.5px] px-[18px] pt-6">
      <a
        href="#"
        aria-label="Forkast — home"
        className="focus-visible:ring-brand/40 block w-fit rounded-lg outline-none focus-visible:ring-2"
      >
        <img src="/icons/logo.svg" alt="Forkast" className="block h-10 w-[111px]" />
      </a>

      {/* The nav owns the leftover height and scrolls inside it, so a longer
          menu never pushes the account row off the bottom of the viewport. */}
      <nav
        aria-label="Main"
        className="scroll-slim mt-8 -mr-2 flex min-h-0 flex-1 flex-col overflow-y-auto pr-2"
      >
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ label, icon, href }) => {
            const isCurrent = label === CURRENT;
            return (
              <li key={label}>
                <a
                  href={href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`${ROW} h-11 text-sm leading-5 font-medium ${
                    isCurrent
                      ? "bg-brand-soft text-brand-strong hover:bg-brand-soft-hover"
                      : "text-ink hover:bg-surface-muted"
                  }`}
                >
                  <Icon name={icon} />
                  <span className="min-w-0 truncate">{label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* The rule runs the full 250px, so the account row reads as the
          sidebar's footer rather than as one more nav item. */}
      <div className="border-stroke -mx-[18px] border-t px-[18px] py-1">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded="false"
          className={`${ROW} hover:bg-surface-muted h-14 text-left`}
        >
          <img src="/icons/avatar.svg" alt="" className="block size-9 shrink-0" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-ink truncate text-sm leading-5 font-medium">
              Jeet Shah
            </span>
            <span className="text-ink-muted truncate text-xs leading-4">Admin</span>
          </span>
          <Icon name="chevron-down" />
        </button>
      </div>
    </aside>
  );
}
