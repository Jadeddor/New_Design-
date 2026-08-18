import type { StatLevel } from "@/lib/market-overview-data";

/**
 * The one colour per pricing level — the single place any part of the screen
 * asks what a level looks like, so the mix legend, the donut, the Yours
 * column, the per-location chips and the expanded row can never drift apart.
 * Each entry points only at that level's own `--color-level-*` tokens; a
 * mismatch is visible in the class name itself.
 *
 * Class names are written out in full because Tailwind only sees literals in
 * the source.
 */
export type LevelTone = {
  /** Soft wash, for chip and tag backgrounds. */
  bg: string;
  /** Strong colour, for text. */
  text: string;
  /** The same strong colour as a fill, for ticks and bars. */
  fill: string;
  /** Lighter chart hue as a fill, for the legend dots and mini bars. */
  chartFill: string;
  /** The same chart hue as an SVG stroke, for the donut arcs. */
  chartStroke: string;
};

/**
 * The odd one out: items with no matched market. It is not a level — nothing
 * else on the screen is tinted with it — so it stays out of `LEVEL_TONE` and
 * carries only the two roles the donut asks for.
 */
export const LIMITED_TONE: Pick<LevelTone, "text" | "chartStroke"> = {
  text: "text-ink-secondary",
  chartStroke: "stroke-level-limited-chart",
};

export const LEVEL_TONE: Record<StatLevel, LevelTone> = {
  underpriced: {
    bg: "bg-level-underpriced-bg",
    text: "text-level-underpriced-stat",
    fill: "bg-level-underpriced-stat",
    chartFill: "bg-level-underpriced-chart",
    chartStroke: "stroke-level-underpriced-chart",
  },
  affordable: {
    bg: "bg-level-affordable-bg",
    text: "text-level-affordable-stat",
    fill: "bg-level-affordable-stat",
    chartFill: "bg-level-affordable-chart",
    chartStroke: "stroke-level-affordable-chart",
  },
  competitive: {
    bg: "bg-level-competitive-bg",
    text: "text-level-competitive-stat",
    fill: "bg-level-competitive-stat",
    chartFill: "bg-level-competitive-chart",
    chartStroke: "stroke-level-competitive-chart",
  },
  premium: {
    bg: "bg-level-premium-bg",
    text: "text-level-premium-stat",
    fill: "bg-level-premium-stat",
    chartFill: "bg-level-premium-chart",
    chartStroke: "stroke-level-premium-chart",
  },
};
