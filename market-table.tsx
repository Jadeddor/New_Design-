"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Icon, type IconName } from "@/components/icon";
import { SortMenu } from "@/components/sort-menu";
import { LEVEL_TONE } from "@/lib/level-tone";
import { groupRows, type SortKey } from "@/lib/market-sort";
import {
  LOCATION_GROUPS,
  SHOWING_LABEL,
  type ChipTone,
  type Competitor,
  type CompetitorCell,
  type CoreCell,
  type LocationCell,
  type MarketRow,
  type PriceBand,
  type RowDetail,
} from "@/lib/market-overview-data";

/** Column widths, in px, taken from the Figma table. */
const W_ITEM = 200;
const W_CELL = 132;
const W_GUTTER = 52;

/**
 * The expanded panel spans the visible table rather than the ~8,000px the
 * columns scroll across, and sticks to the left edge so it stays under the
 * item it belongs to. 1125px is the design's width, used until the real
 * viewport is measured.
 */
const W_PANEL = 1125;
const W_PRICING = 496;

/** Horizontal padding on the row list, which the panel sits flush against. */
const ROW_INSET = 2;

/**
 * Where each state's run of cells starts in a row's `locations` array. Held
 * apart from the render so folding a state away doesn't shift the cells of the
 * states after it — a fold hides columns, it doesn't renumber them.
 */
const LOCATION_OFFSETS = LOCATION_GROUPS.reduce<number[]>(
  (offsets, group) => [...offsets, offsets[offsets.length - 1] + group.locations.length],
  [0],
);

/** The four fixed columns, a gutter per state, and cells for the open states. */
function tableWidth(foldedStates: ReadonlySet<string>) {
  const cells = LOCATION_GROUPS.filter((group) => !foldedStates.has(group.state)).reduce(
    (n, group) => n + group.locations.length,
    0,
  );
  return W_ITEM + W_CELL * 3 + LOCATION_GROUPS.length * W_GUTTER + cells * W_CELL;
}

const HEAD_TEXT =
  "text-[10.5px] leading-[15.75px] font-semibold tracking-[0.525px] uppercase whitespace-nowrap";

const SALES_LEVEL_STYLES = {
  High: "text-ink",
  Medium: "text-ink-secondary",
  Low: "text-ink-muted",
} as const;

const TREND_ICONS = {
  flat: "tri-neutral",
  up: "tri-positive",
  down: "tri-negative",
} as const satisfies Record<string, IconName>;

const TREND_TEXT = {
  flat: "text-ink-muted",
  up: "text-positive",
  down: "text-danger",
} as const;

/**
 * The tone only picks the arrow — how far the local price sits from market.
 * Its colour comes from the cell's pricing level, through `LEVEL_TONE`, so a
 * chip is the same hue as the legend band it belongs to.
 */
const CHIP_ICONS: Record<ChipTone, IconName> = {
  under: "chip-arrow-down-from-line",
  over: "chip-arrow-up-from-line",
  up: "chip-arrow-up",
  down: "chip-arrow-down",
};

export function MarketTable() {
  /** One row opens at a time, as in the design. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("category");
  const [foldedCategories, toggleCategory] = useFoldSet();
  const [foldedStates, toggleState] = useFoldSet();
  const [scrollRef, viewportWidth] = useVisibleWidth();
  const headRef = useRef<HTMLDivElement>(null);

  const width = tableWidth(foldedStates);
  /**
   * What the parts that stick to the left edge — the category headings and the
   * expanded panel — span. The viewport, until enough states are folded away
   * that the table is narrower than it, when spanning the viewport would push
   * the table into a scroll it doesn't need.
   */
  const stuckWidth = Math.min(viewportWidth, width);

  const groups = useMemo(() => groupRows(sort), [sort]);
  const itemCount = useMemo(
    () => groups.reduce((n, group) => n + group.rows.length, 0),
    [groups],
  );

  /**
   * The headline row lives outside the column scroller so it can stick to the
   * page, which means it has to be pushed sideways by hand to stay over the
   * columns it labels.
   */
  function syncHeadline() {
    const head = headRef.current;
    const body = scrollRef.current;
    if (head && body) head.scrollLeft = body.scrollLeft;
  }

  return (
    <div className="flex flex-col gap-2">
      {/* `clip` rather than `hidden`: both round off the corners, but `hidden`
          would make the card a scrollport and leave the headline row sticking
          to a box that never scrolls. */}
      <div className="border-stroke bg-surface-muted flex flex-col gap-[2px] overflow-clip rounded-2xl border">
        {/* Re-ordering leaves the page scrolled where it was: the reader picked
            an order to read the list by, not to be thrown back to its top. */}
        <TableToolbar sort={sort} onSortChange={setSort} />

        {/* Scrolled only in step with the body below; `hidden` keeps the user
            off it while still allowing `scrollLeft` to be set. */}
        <div ref={headRef} className="sticky top-0 z-10 overflow-x-hidden">
          <div style={{ width }}>
            <HeadlineRow
              itemCount={itemCount}
              foldedStates={foldedStates}
              onToggleState={toggleState}
            />
          </div>
        </div>

        {/* Only the columns scroll — the rows run to the table's full height, so
            the page carries the vertical scroll rather than the table. */}
        <div ref={scrollRef} onScroll={syncHeadline} className="scroll-slim overflow-x-auto">
          <div style={{ width }}>
            <div className="flex flex-col gap-[2px] p-[2px]">
              {groups.map((group) => {
                // A ranked order has no heading, so it has nothing to fold by
                // and stays open.
                const name = group.name;
                const folded = name !== null && foldedCategories.has(name);
                const listId = `${(name ?? "ranked").toLowerCase().replace(/\s+/g, "-")}-items`;

                return (
                  <div key={name ?? "ranked"} className="contents">
                    {/* Ranked orders interleave the categories, so there is no
                        heading any run of rows could honestly sit under. */}
                    {name ? (
                      <CategoryHeading
                        name={name}
                        count={group.rows.length}
                        folded={folded}
                        listId={listId}
                        width={stuckWidth}
                        onToggle={() => toggleCategory(name)}
                      />
                    ) : null}
                    {folded ? null : (
                      <div id={listId} className="contents">
                        {group.rows.map((row) => (
                          <Row
                            key={row.id}
                            row={row}
                            open={openId === row.id}
                            onToggle={() => setOpenId(openId === row.id ? null : row.id)}
                            panelWidth={stuckWidth}
                            foldedStates={foldedStates}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="border-stroke bg-surface text-ink-secondary self-start rounded-lg border px-2 py-1 text-[10.5px] leading-[14px] font-medium">
        {SHOWING_LABEL}
      </p>
    </div>
  );
}

function TableToolbar({
  sort,
  onSortChange,
}: {
  sort: SortKey;
  onSortChange: (key: SortKey) => void;
}) {
  return (
    // Raised over the sticky headline row, which the sort menu opens across.
    <div className="bg-surface relative z-20 flex shrink-0 items-center justify-between p-4">
      <label className="border-stroke bg-surface flex h-8 w-[394px] items-center gap-3 rounded-xl border px-3 py-2">
        <Icon name="search-12" />
        <span className="sr-only">Search for your locations</span>
        <input
          type="search"
          placeholder="Search for your locations"
          className="text-ink placeholder:text-ink-placeholder w-full min-w-0 bg-transparent text-xs leading-[14px] font-medium outline-none"
        />
      </label>

      <div className="flex h-8 items-center gap-2">
        <button
          type="button"
          className="border-stroke bg-surface text-ink-secondary hover:bg-surface-muted flex h-full cursor-pointer items-center gap-1 rounded-xl border px-2 py-1 text-sm leading-4 font-medium transition-colors"
        >
          <Icon name="info-16" />
          Key
        </button>

        <SortMenu value={sort} onChange={onSortChange} />
      </div>
    </div>
  );
}

function HeadlineRow({
  itemCount,
  foldedStates,
  onToggleState,
}: {
  itemCount: number;
  foldedStates: ReadonlySet<string>;
  onToggleState: (state: string) => void;
}) {
  return (
    <div className="bg-headrow flex items-stretch px-[2px]">
      <HeadCell width={W_ITEM} className="text-ink-secondary px-6">
        Items ({itemCount})
      </HeadCell>
      <HeadCell width={W_CELL} center className="text-ink-secondary">
        Yours (avg)
      </HeadCell>
      <HeadCell width={W_CELL} center className="text-ink-secondary">
        % of sales
      </HeadCell>
      <HeadCell width={W_CELL} center className="text-ink-secondary">
        Competitors (avg)
      </HeadCell>

      {LOCATION_GROUPS.map((group) => {
        const folded = foldedStates.has(group.state);

        return (
          <div key={group.state} className="flex items-stretch">
            <StateGutterHead
              state={group.state}
              count={group.locations.length}
              folded={folded}
              onToggle={() => onToggleState(group.state)}
            />
            {folded
              ? null
              : group.locations.map((location) => (
                  <HeadCell key={location} width={W_CELL} center>
                    {location}
                  </HeadCell>
                ))}
          </div>
        );
      })}
    </div>
  );
}

/**
 * A category heading, and the control that folds its run of rows away. The
 * count stays the category's full size — folding hides rows, it doesn't filter
 * them, so a folded heading still says how much is behind it.
 */
function CategoryHeading({
  name,
  count,
  folded,
  listId,
  width,
  onToggle,
}: {
  name: string;
  count: number;
  folded: boolean;
  listId: string;
  width: number;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={!folded}
      aria-controls={listId}
      onClick={onToggle}
      // Spans the visible table and sticks to its left edge, so the arrow is
      // still there to click when the columns are scrolled right. The band it
      // leaves uncovered is the card's own `surface-muted`, so the heading
      // reads as running the table's full width either way.
      style={{ width, marginLeft: -ROW_INSET }}
      className="bg-surface-muted hover:bg-ink/[0.04] sticky left-0 flex cursor-pointer items-center gap-1 px-6 py-2 text-left transition-colors"
    >
      <Icon
        name="chevron-down"
        size={12}
        className={`transition-transform ${folded ? "-rotate-90" : ""}`}
      />
      <span className={`text-ink-secondary ${HEAD_TEXT}`}>
        {name} ({count})
      </span>
    </button>
  );
}

/**
 * The state's gutter, doubling as the control that folds its cities away. The
 * gutter is the one part of a state's block that always stays on screen, so it
 * is where the arrow belongs — folded, it is all that is left of the state.
 */
function StateGutterHead({
  state,
  count,
  folded,
  onToggle,
}: {
  state: string;
  count: number;
  folded: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={!folded}
      onClick={onToggle}
      title={`${folded ? "Show" : "Hide"} the ${count} ${state} locations`}
      style={{ width: W_GUTTER }}
      className="group bg-headrow-strong text-ink relative flex h-10 shrink-0 cursor-pointer items-center justify-center gap-[2px] px-1"
    >
      <span className={HEAD_TEXT}>{state}</span>
      {/* Pointing left to fold the cities back into the gutter, right to let
          them out again — the direction the columns actually travel. */}
      <Icon
        name="chevron-down"
        size={12}
        className={`transition-transform ${folded ? "-rotate-90" : "rotate-90"}`}
      />
      {/* The gutter carries its own colour, so hover is a tint laid over it. */}
      <span className="pointer-events-none absolute inset-0 transition-colors group-hover:bg-ink/[0.06]" />
    </button>
  );
}

function HeadCell({
  width,
  center,
  className,
  children,
}: {
  width: number;
  center?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{ width }}
      className={`bg-headrow flex h-10 shrink-0 items-center px-2 py-[11px] ${
        center ? "justify-center" : ""
      } ${className ?? "text-ink-muted"}`}
    >
      <p className={HEAD_TEXT}>{children}</p>
    </div>
  );
}

/**
 * The names folded shut in one axis of the table — item categories down the
 * rows, states across the columns. Returned as `[set, toggle]` so a heading
 * only has to name itself to open or close.
 */
function useFoldSet() {
  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set());

  const toggle = useCallback((name: string) => {
    setFolded((current) => {
      const next = new Set(current);
      // `delete` reports whether it removed anything, which is the same
      // question as whether this name was already folded.
      if (!next.delete(name)) next.add(name);
      return next;
    });
  }, []);

  return [folded, toggle] as const;
}

/**
 * Tracks the scroll viewport's width, which the expanded panel spans. Attach
 * the ref to the scrolling element; the width follows it as the window resizes.
 */
function useVisibleWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(W_PANEL);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

function Row({
  row,
  open,
  onToggle,
  panelWidth,
  foldedStates,
}: {
  row: MarketRow;
  open: boolean;
  onToggle: () => void;
  panelWidth: number;
  foldedStates: ReadonlySet<string>;
}) {
  const detailId = `${row.id}-detail`;

  return (
    <div className="flex flex-col gap-px">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailId}
        onClick={onToggle}
        className={`group relative flex h-[60px] cursor-pointer items-stretch overflow-hidden text-left ${
          open ? "rounded-t-md" : "rounded-md"
        }`}
      >
        <div
          style={{ width: W_ITEM }}
          className="bg-surface flex shrink-0 items-center justify-between py-0 pr-[12px] pl-[18px] drop-shadow-[1px_0px_0px_var(--color-item-divider)]"
        >
          <span className="text-ink-strong text-[13px] leading-[19.5px] font-medium">
            {row.item}
          </span>
          <Icon
            name="chevron-down"
            className={`transition-transform ${open ? "-scale-y-100" : ""}`}
          />
        </div>

        <CoreCellView cell={row.core} />

        <div
          style={{ width: W_CELL }}
          className="bg-surface flex shrink-0 flex-col justify-center gap-px pl-[29px]"
        >
          <span
            className={`text-xs leading-[14px] font-bold ${SALES_LEVEL_STYLES[row.sales.level]}`}
          >
            {row.sales.level}
          </span>
          <span className="text-ink-muted text-[10px] leading-[14px]">{row.sales.share}</span>
        </div>

        <CompetitorCellView cell={row.competitors} />

        {LOCATION_GROUPS.map((group, groupIndex) => (
          <div key={group.state} className="flex items-stretch">
            <div style={{ width: W_GUTTER }} className="bg-surface-muted shrink-0" />
            {foldedStates.has(group.state)
              ? null
              : group.locations.map((location, index) => {
                  const chip = row.locations[LOCATION_OFFSETS[groupIndex] + index];
                  return (
                    <div
                      key={location}
                      style={{ width: W_CELL }}
                      className="bg-surface flex shrink-0 items-center justify-center"
                    >
                      {chip ? <PriceChip {...chip} /> : null}
                    </div>
                  );
                })}
          </div>
        ))}

        {/* The row's cells each carry their own background — a price level, a
            gutter, plain white — so hover is a single tint laid over all of
            them rather than a colour swapped per cell. */}
        <span className="pointer-events-none absolute inset-0 transition-colors group-hover:bg-ink/[0.04]" />
      </button>

      {open ? (
        <RowDetailPanel
          id={detailId}
          item={row.item}
          detail={row.detail}
          width={panelWidth}
        />
      ) : null}
    </div>
  );
}

function CoreCellView({ cell }: { cell: CoreCell }) {
  // Same tone as the expanded panel's You pill, off the same level.
  const tone = cell.kind === "priced" ? LEVEL_TONE[cell.level] : null;

  return (
    // Lines stay flush left, but the padding is set so the longest note this
    // column can print — "Under market by 00.0%", ~105px — sits centred in the
    // 132px cell rather than pushed against the right edge.
    <div
      style={{ width: W_CELL }}
      className={`flex shrink-0 flex-col justify-center gap-px pl-4 ${
        tone?.bg ?? "bg-canvas"
      }`}
    >
      <span
        className={`text-xs leading-[14px] font-bold ${tone?.text ?? "text-ink-secondary"}`}
      >
        {cell.kind === "priced" ? cell.price : "Limited Data"}
      </span>
      <span className="text-ink-secondary flex items-center gap-[2px] text-[10px] leading-[14px]">
        {cell.note}
        {cell.kind === "limited" ? <Icon name="info-10" /> : null}
      </span>
    </div>
  );
}

function CompetitorCellView({ cell }: { cell: CompetitorCell }) {
  if (cell.kind === "limited") {
    return (
      <div
        style={{ width: W_CELL }}
        className="bg-canvas flex shrink-0 flex-col justify-center gap-px pl-[17px]"
      >
        <span className="text-ink-secondary text-xs leading-[14px] font-bold">
          Limited Data
        </span>
        <span className="text-ink-secondary flex items-center gap-[2px] text-[10px] leading-[14px]">
          {cell.note}
          <Icon name="info-10" />
        </span>
      </div>
    );
  }

  return (
    <div
      style={{ width: W_CELL }}
      className="bg-surface flex shrink-0 flex-col justify-center gap-px pl-[17px]"
    >
      <span className="text-ink text-xs leading-[14px] font-bold">{cell.price}</span>
      <span className="flex items-center gap-1">
        <Icon name={TREND_ICONS[cell.trend]} />
        <span className={`text-[10px] leading-[14px] ${TREND_TEXT[cell.trend]}`}>
          <span className="font-bold">{cell.change}</span> past month
        </span>
      </span>
    </div>
  );
}

/**
 * The panel revealed under a row when its dropdown arrow is clicked: the
 * item's place in the local price distribution on the left, and the
 * competitors driving that distribution — most prominent first — on the right.
 */
function RowDetailPanel({
  id,
  item,
  detail,
  width,
}: {
  id: string;
  item: string;
  detail: RowDetail;
  width: number;
}) {
  return (
    <div
      id={id}
      // Pulled out of the row list's inset so `left-0` lands flush with the
      // viewport's edge and the panel spans it exactly.
      style={{ width, marginLeft: -ROW_INSET }}
      className="sticky left-0 z-[1] flex h-[180px] gap-px"
    >
      <PricingSpecifics band={detail.band} />
      <CompetitorList item={item} detail={detail} />
    </div>
  );
}

function PanelHeading({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <span className="bg-canvas flex size-6 items-center justify-center rounded-md">
        <Icon name={icon} />
      </span>
      <p className="text-ink-muted text-xs leading-[14px] font-medium">{children}</p>
    </div>
  );
}

const money = (value: number) => `$${value.toFixed(2)}`;

function PricingSpecifics({ band }: { band: PriceBand | null }) {
  return (
    <section
      style={{ flex: `0 1 ${W_PRICING}px` }}
      className="bg-surface flex flex-col gap-2 rounded-bl-md p-[14px]"
    >
      <PanelHeading icon="circle-dollar-sign">Pricing Specifics</PanelHeading>

      {band ? (
        <PriceBandChart band={band} />
      ) : (
        <p className="text-ink-faint flex flex-1 items-center text-[11px] leading-[18.7px]">
          No local market matched yet, so there is no distribution to plot.
        </p>
      )}
    </section>
  );
}

/**
 * A single linear scale from `band.min` to `band.max`: the filled segment is
 * the 20th–80th percentile of the local market, the dark tick its median, and
 * the amber tick your own average.
 */
function PriceBandChart({ band }: { band: PriceBand }) {
  const at = (value: number) =>
    `${((value - band.min) / (band.max - band.min)) * 100}%`;

  // Your marker carries the level it lands in — underpriced through premium —
  // in the same colour the stat cards use for that level.
  const tone = band.youLevel === null ? null : LEVEL_TONE[band.youLevel];

  return (
    <div className="flex flex-1 flex-col justify-center px-[46px]">
      <div className="relative h-6">
        {band.you !== null && tone ? (
          <span
            style={{ left: at(band.you) }}
            className={`absolute bottom-0 -translate-x-1/2 rounded-lg px-3 py-1 text-xs leading-4 font-medium whitespace-nowrap ${tone.bg} ${tone.text}`}
          >
            {money(band.you)} · You
          </span>
        ) : null}
      </div>

      <div className="bg-canvas relative mt-1 h-2 overflow-hidden rounded-full">
        <div
          style={{ left: at(band.p20), right: `calc(100% - ${at(band.p80)})` }}
          className="bg-market-band absolute inset-y-0 rounded-full"
        />
        <span
          style={{ left: at(band.median) }}
          className="bg-ink absolute inset-y-0 w-1 -translate-x-1/2"
        />
        {band.you !== null && tone ? (
          <span
            style={{ left: at(band.you) }}
            className={`absolute inset-y-0 w-1 -translate-x-1/2 ${tone.fill}`}
          />
        ) : null}
      </div>

      {/*
        Spread rather than pinned to their ticks: a price far outside the local
        market stretches the scale, which would slide the labels into each
        other. The ticks carry the exact positions; these read as the scale.
      */}
      <div className="mt-[6px] flex h-4 justify-between text-xs leading-4 font-medium whitespace-nowrap">
        <span className="text-ink-faint">{money(band.p20)} · 20%</span>
        <span className="text-ink">{money(band.median)} · median</span>
        <span className="text-ink-faint">{money(band.p80)} · 80%</span>
      </div>
    </div>
  );
}

function CompetitorList({ item, detail }: { item: string; detail: RowDetail }) {
  const { competitors } = detail;
  const comparedToYou = detail.band !== null && detail.band.you !== null;

  return (
    <section className="bg-surface flex min-w-0 flex-1 flex-col gap-2 rounded-br-md p-[14px]">
      <div className="flex items-start justify-between gap-2">
        <PanelHeading icon="building-2">
          Prominent Competitors by Average ({competitors.length})
        </PanelHeading>

        {competitors.length > 0 ? (
          <button
            type="button"
            className="text-brand hover:bg-brand-soft flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2 py-1 text-[10px] leading-[14px] transition-colors"
          >
            See More
            <Icon name="arrow-up-right" />
          </button>
        ) : null}
      </div>

      {competitors.length === 0 ? (
        <p className="text-ink-faint flex flex-1 items-center text-[11px] leading-[18.7px]">
          No competitor has been matched to {item} in these markets yet.
        </p>
      ) : (
        <ol className="scroll-slim flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-2">
          {competitors.map((competitor, index) => (
            <li
              key={competitor.name}
              className={`border-surface-muted shrink-0 ${index > 0 ? "border-t pt-1" : ""}`}
            >
              <CompetitorRow
                rank={index + 1}
                competitor={competitor}
                comparedToYou={comparedToYou}
              />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function CompetitorRow({
  rank,
  competitor,
  comparedToYou,
}: {
  rank: number;
  competitor: Competitor;
  comparedToYou: boolean;
}) {
  const delta = `${competitor.delta >= 0 ? "+" : "−"}${Math.abs(competitor.delta).toFixed(2)}`;

  return (
    <div className="flex h-[31px] items-center gap-12">
      <span className="bg-canvas text-ink flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full px-2 text-[10px] leading-[14px] font-bold">
        {rank}
      </span>

      {/* The two text columns split the free space 3:2 and truncate, so a
          narrow table clips them rather than dropping one entirely. */}
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="min-w-0 flex-[3_1_0]">
          <p className="text-ink-secondary truncate text-[11px] leading-[18.7px] -mb-[2px]">
            {competitor.name}
          </p>
          <p className="text-ink-faint truncate text-[10px] leading-[14px]">
            Matched across {competitor.matchedCities}/{competitor.totalCities} cities in{" "}
            {competitor.state}
          </p>
        </div>

        <p className="text-ink-faint min-w-0 flex-[2_1_0] truncate text-[11px] leading-[18.7px]">
          {competitor.item}
        </p>

        <div className="w-20 shrink-0 text-right">
          <p className="text-ink-faint text-[11px] leading-[18.7px] font-bold">
            {money(competitor.price)}
          </p>
          <p className="text-ink-muted text-[8px] leading-[10px]">
            {delta} than {comparedToYou ? "you" : "median"}
          </p>
        </div>
      </div>
    </div>
  );
}

function PriceChip({ level, tone, price }: LocationCell) {
  const { bg, text } = LEVEL_TONE[level];

  return (
    <span
      className={`flex w-[76px] items-center justify-center gap-1 rounded-full px-2 py-1 ${bg} ${text}`}
    >
      <Icon name={CHIP_ICONS[tone]} />
      <span className="text-[12.5px] leading-[18.75px] font-semibold">{price}</span>
    </span>
  );
}
