/**
 * Row ordering for the Market Overview table.
 *
 * "Category" is the authored grouping the table opens with. The other three
 * rank every item against its own local market, and that ranking necessarily
 * interleaves the categories — a burger and a soda can't both stay in their
 * section and sit next to each other by how far off market they are. Those
 * modes therefore return a single unlabelled group, and the table drops its
 * category headings for them.
 */

import { MARKET_CATEGORIES, type MarketRow } from "@/lib/market-overview-data";

export type SortKey = "category" | "gap" | "below" | "above";

export const SORT_OPTIONS: readonly { key: SortKey; label: string }[] = [
  { key: "category", label: "Category" },
  { key: "gap", label: "Largest gap from market" },
  { key: "below", label: "Furthest below market" },
  { key: "above", label: "Furthest above market" },
];

export function sortLabel(key: SortKey): string {
  return SORT_OPTIONS.find((option) => option.key === key)?.label ?? "Category";
}

/** A run of rows under one heading, or one unlabelled run when ranked. */
export type RowGroup = { name: string | null; rows: MarketRow[] };

const ALL_ROWS = MARKET_CATEGORIES.flatMap((category) => category.rows);

/**
 * How far an item sits from its local market median, as a share of that median.
 * Relative rather than in dollars, because these rankings mix categories: $1
 * off a $3 soda is a far bigger miss than $1 off a $15 burger, and an absolute
 * measure would just float every burger to the top.
 *
 * It is also the figure the collapsed row prints under Yours (avg) — "Over
 * market by 11.5%" — so the order can be read off the rows themselves. Rank on
 * anything the row doesn't show and the list reads as arbitrary.
 *
 * Null when no market was matched, so there is nothing to measure against.
 */
function offMedian(row: MarketRow): number | null {
  const { band } = row.detail;
  if (band === null || band.you === null) return null;
  return (band.you - band.median) / band.median;
}

/** Lower sorts first. */
const RANK: Record<Exclude<SortKey, "category">, (off: number) => number> = {
  gap: (off) => -Math.abs(off),
  below: (off) => off,
  above: (off) => -off,
};

export function groupRows(key: SortKey): RowGroup[] {
  if (key === "category") {
    return MARKET_CATEGORIES.map(({ name, rows }) => ({ name, rows }));
  }

  const rank = RANK[key];
  const rows = ALL_ROWS.map((row, index) => ({ row, index, off: offMedian(row) }))
    .sort((a, b) => {
      // An item with no matched market can't be placed in a ranking of how far
      // off market things are, so it sinks below the ones that can be, keeping
      // its authored order rather than claiming a position it hasn't earned.
      if (a.off === null || b.off === null) {
        return (a.off === null ? 1 : 0) - (b.off === null ? 1 : 0) || a.index - b.index;
      }

      return rank(a.off) - rank(b.off) || a.index - b.index;
    })
    .map((entry) => entry.row);

  return [{ name: null, rows }];
}
