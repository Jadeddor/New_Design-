/**
 * Sample content for the Market Overview table. It mirrors the values shown in
 * the Figma frame so the screen can be reviewed against the design; swap this
 * module for the real API response when the endpoint lands.
 *
 * The editorial columns (yours / % of sales / competitors) are written out per
 * item. The 55 per-location price chips are derived from a seeded hash so the
 * table fills out without 1,650 hand-written cells — and so it renders the same
 * values on every request.
 */

export type StatLevel = "underpriced" | "affordable" | "competitive" | "premium";

/**
 * One arc of the pricing mix. `share` is kept as a fraction rather than a
 * formatted string because the donut arcs and the mini bars are drawn from it —
 * the number on screen and the geometry beside it come from the same value.
 */
export type MixSlice = {
  label: string;
  /** Menu items falling in this slice. */
  count: number;
  /** Fraction of the whole menu, 0–1. */
  share: number;
};

/** A slice that is also a pricing band, and so gets a row in the legend. */
export type PricingTier = MixSlice & {
  level: StatLevel;
  /** Short definition of the band, shown after the label in the legend. */
  caption: string;
  /** Longer definition, for the tooltip on the label. */
  description: string;
};

/** Location columns are grouped under the state they belong to. */
export type LocationGroup = { state: string; locations: string[] };

export const LOCATION_GROUPS: LocationGroup[] = [
  {
    state: "CA",
    locations: [
      "San Francisco",
      "San Diego",
      "Los Angeles",
      "Oakland",
      "San Jose",
      "Sacramento",
      "Fresno",
      "Long Beach",
      "Berkeley",
      "Pasadena",
      "Santa Monica",
      "Irvine",
      "Anaheim",
      "Bakersfield",
      "Riverside",
      "Palo Alto",
      "Santa Barbara",
      "Chula Vista",
      "Glendale",
      "Modesto",
      "Stockton",
      "Fremont",
      "Torrance",
      "Ventura",
    ],
  },
  {
    state: "WA",
    locations: [
      "Rosewood",
      "Seattle",
      "Bellevue",
      "Tacoma",
      "Spokane",
      "Everett",
      "Kirkland",
      "Redmond",
      "Renton",
      "Olympia",
      "Vancouver",
      "Bellingham",
      "Yakima",
    ],
  },
  {
    state: "TX",
    locations: [
      "Austin",
      "Dallas",
      "Houston",
      "San Antonio",
      "Fort Worth",
      "El Paso",
      "Plano",
      "Arlington",
      "Irving",
      "Lubbock",
      "Frisco",
      "McKinney",
      "Corpus Christi",
      "Laredo",
      "Round Rock",
      "Waco",
      "Denton",
      "Amarillo",
    ],
  },
];

/** Flat column order, matching how `MarketRow.locations` is indexed. */
const ALL_LOCATIONS = LOCATION_GROUPS.flatMap((group) => group.locations);

export const LOCATION_COUNT = ALL_LOCATIONS.length;

export type CoreCell =
  | { kind: "priced"; price: string; note: string; level: StatLevel }
  | { kind: "limited"; note: string };

export type CompetitorCell =
  | { kind: "priced"; price: string; change: string; trend: "flat" | "up" | "down" }
  | { kind: "limited"; note: string };

/** Chip tone in a per-location cell. */
export type ChipTone = "under" | "over" | "up" | "down";

export type LocationCell = { level: StatLevel; tone: ChipTone; price: string };

/**
 * The market price distribution behind an item, as plotted on the expanded
 * row's bar. `min`/`max` are the ends of the bar, not observed extremes — they
 * are padded out far enough that every marker sits comfortably inside.
 */
export type PriceBand = {
  min: number;
  p20: number;
  median: number;
  p80: number;
  max: number;
  /** Your average price, or null when the item has no matched market. */
  you: number | null;
  /** Which band `you` lands in, and so which colour it is drawn in. */
  youLevel: StatLevel | null;
};

export type Competitor = {
  name: string;
  /** Their comparable menu item, which rarely shares your name for it. */
  item: string;
  price: number;
  /** Signed difference against `PriceBand.you`, or the median without one. */
  delta: number;
  matchedCities: number;
  totalCities: number;
  state: string;
};

/** What the row reveals when its dropdown arrow is clicked. */
export type RowDetail = {
  /** Null when no local market was matched, so there is nothing to plot. */
  band: PriceBand | null;
  /** Ranked by prominence — how much of the market they are matched across. */
  competitors: Competitor[];
};

export type MarketRow = {
  id: string;
  item: string;
  core: CoreCell;
  sales: { level: "High" | "Medium" | "Low"; share: string };
  competitors: CompetitorCell;
  /** One entry per location column, in the order of `LOCATION_GROUPS`. */
  locations: LocationCell[];
  detail: RowDetail;
};

export type MarketCategory = { name: string; rows: MarketRow[] };

/** FNV-1a folded to 0..1, so a seed always yields the same price. */
function noise(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** Cost-of-trade multiplier for a market, ~0.93–1.08 of the menu price. */
const marketIndex = (location: string) => 0.93 + noise(`index:${location}`) * 0.15;

const TONE_BY_LEVEL: Record<StatLevel, ChipTone> = {
  underpriced: "under",
  affordable: "down",
  competitive: "up",
  premium: "over",
};

/**
 * How the price grid is meant to break down across the four bands: mostly at or
 * just under market, with a real premium tail and few genuine bargains.
 *
 * The band is drawn from this mix and the price is then placed inside it, rather
 * than the other way round. Drawing a ratio first and reading its band off the
 * thresholds below made the mix a by-product of the threshold arithmetic — three
 * of the four bands were 6pp wide on a uniform ratio, so they came out at
 * 27/27/27 and the widget had nothing to show.
 */
const TIER_MIX: { level: StatLevel; weight: number }[] = [
  { level: "competitive", weight: 0.38 },
  { level: "affordable", weight: 0.27 },
  { level: "premium", weight: 0.21 },
  { level: "underpriced", weight: 0.14 },
];

/** Cumulative weights, so one noise draw picks a band. */
const TIER_THRESHOLDS = TIER_MIX.reduce<number[]>(
  (bounds, { weight }) => [...bounds, (bounds.at(-1) ?? 0) + weight],
  [],
);

/**
 * Price-to-local-market ratio each band covers. These are the band edges — a
 * store is underpriced below 0.94, competitive from 1.0 to 1.06, and so on.
 */
const TIER_RATIO: Record<StatLevel, [number, number]> = {
  underpriced: [0.84, 0.94],
  affordable: [0.94, 1.0],
  competitive: [1.0, 1.06],
  premium: [1.06, 1.18],
};

function tierFor(seed: string): StatLevel {
  const draw = noise(seed);
  const index = TIER_THRESHOLDS.findIndex((threshold) => draw < threshold);
  return TIER_MIX[index === -1 ? TIER_MIX.length - 1 : index].level;
}

function locationCells(id: string, base: number): LocationCell[] {
  return ALL_LOCATIONS.map((location) => {
    // The band seed leads with a prefix: FNV-1a only mixes one multiply past a
    // trailing difference, so seeds differing at the end would correlate and
    // every store's band would track its position within it.
    const level = tierFor(`band:${id}@${location}`);
    const [low, high] = TIER_RATIO[level];
    const ratio = low + noise(`${id}@${location}`) * (high - low);

    return {
      level,
      tone: TONE_BY_LEVEL[level],
      price: `$${(base * marketIndex(location) * ratio).toFixed(2)}`,
    };
  });
}

const pick = <T>(list: T[], seed: string) =>
  list[Math.floor(noise(seed) * list.length) % list.length];

/**
 * Builds the distribution plotted in the expanded row. It is anchored on the
 * competitor average so the bar and the collapsed row agree, and widened until
 * it contains your own price.
 *
 * The median IS that average, not a jittered copy of it. Nudging it a few
 * percent either way read as harmless variety, but it is the number the table
 * ranks by — so a row whose two visible columns sat 8% apart could be ordered
 * behind one showing 6%, and the sorted list looked arbitrary. Only the spread
 * varies per item, which widens the band without moving its centre.
 */
function priceBand(row: RowSpec): PriceBand | null {
  if (row.competitors.kind === "limited") return null;

  const { id, base } = row;
  const median = Number(row.competitors.price.slice(1));
  const spread = median * (0.05 + noise(`spread:${id}`) * 0.05);
  const p20 = median - spread * 0.62;
  const p80 = median + spread * 0.86;
  const pad = spread * 0.6;
  const you = row.core === "priced" ? base : null;

  return {
    min: Math.min(p20, you ?? p20) - pad,
    p20,
    median,
    p80,
    max: Math.max(p80, you ?? p80) + pad,
    you,
    youLevel: you === null ? null : levelInBand(you, p20, median, p80),
  };
}

/** The same four bands the stat cards count, read off one item's distribution. */
function levelInBand(you: number, p20: number, median: number, p80: number): StatLevel {
  if (you < p20) return "underpriced";
  if (you < median) return "affordable";
  if (you <= p80) return "competitive";
  return "premium";
}

/**
 * How far your average sits from the market median, spelled out rather than
 * named: which of the four bands you are in is already carried by the cell's
 * tint, so the line is worth more as the size of the gap.
 *
 * A share of the median rather than dollars, because that share is what the
 * ranked sorts order on — $0.45 off a $4.95 coffee is a smaller miss than $0.35
 * off a $3.05 water, and printing the dollars would leave the coffee looking
 * wrongly ranked. See `offMedian` in `market-sort`, which measures the same way.
 */
function coreNote(you: number, median: number): string {
  const gap = (you - median) / median;
  // Rounded before it is read, so a gap that prints as 0.0% is not given a
  // direction the number on screen cannot show.
  const share = (Math.abs(gap) * 100).toFixed(1);
  if (share === "0.0") return "At market";

  return `${gap > 0 ? "Over" : "Under"} market by ${share}%`;
}

/**
 * The "Yours" cell reads its level straight off the band, so the colour it is
 * tinted and the side of the median your marker lands on can never disagree.
 * Without a band there is no market to be relative to, so it stays neutral.
 */
function coreCell(row: RowSpec, band: PriceBand | null): CoreCell {
  if (band === null || band.you === null || band.youLevel === null) {
    return { kind: "limited", note: "Unknown market" };
  }

  return {
    kind: "priced",
    price: `$${row.base.toFixed(2)}`,
    note: coreNote(band.you, band.median),
    level: band.youLevel,
  };
}

const COMPETITOR_BRANDS = [
  "Stack & Bear Burger Co.",
  "Frisky Fritters",
  "Golden Griddle House",
  "Ember & Oak Kitchen",
  "The Copper Skillet",
  "Harbor & Vine",
  "Lantern Street Diner",
  "Rustic Rooster",
  "Two Rivers Grill",
  "Maple & Mash",
  "Silver Spoon Social",
  "Broadway Bites",
];

const ITEM_ADJECTIVES = [
  "Classic",
  "Sizzling",
  "Signature",
  "House",
  "Smoked",
  "Farmhouse",
  "Golden",
];

/** The comparable item a competitor sells, by the category yours sits in. */
const ITEM_NOUNS: Record<string, string[]> = {
  Burgers: ["Cheeseburger", "Bacon Burger", "Smash Burger", "Double Burger", "Stack Burger"],
  Sides: ["Fries", "Seasoned Fries", "Onion Rings", "Tater Tots", "Side Salad"],
  Drinks: ["Fountain Soda", "Iced Tea", "Lemonade", "Milkshake", "Cold Brew"],
};

/**
 * Competitors in prominence order — the first is matched across the largest
 * share of a state, so it carries the most weight in the average.
 */
function competitorList(id: string, category: string, band: PriceBand): Competitor[] {
  const nouns = ITEM_NOUNS[category] ?? ITEM_NOUNS.Burgers;
  const first = Math.floor(noise(`brand:${id}`) * COMPETITOR_BRANDS.length);
  const count = 3 + Math.floor(noise(`rivals:${id}`) * 4);
  // One market per item, so coverage falls off cleanly down the ranking.
  const group = pick(LOCATION_GROUPS, `state:${id}`);
  const cities = group.locations.length;

  return Array.from({ length: count }, (_, rank) => {
    // The rank leads every seed: FNV-1a only mixes one multiply past a
    // trailing difference, so `x:1` and `x:2` would land within 0.4% of
    // each other and every competitor would come out a near-clone.
    const coverage = 0.38 - rank * 0.045 + noise(`${rank}:cover:${id}`) * 0.03;
    const price = band.p20 + (band.p80 - band.p20) * noise(`${rank}:price:${id}`);

    return {
      name: COMPETITOR_BRANDS[(first + rank) % COMPETITOR_BRANDS.length],
      item: `${pick(ITEM_ADJECTIVES, `${rank}:adj:${id}`)} ${pick(nouns, `${rank}:noun:${id}`)}`,
      price,
      delta: price - (band.you ?? band.median),
      matchedCities: Math.max(2, Math.round(cities * coverage)),
      totalCities: cities,
      state: group.state,
    };
  });
}

/**
 * A row before its market context is generated. `base` is the menu price, and
 * `core` only says whether we have a read on it — the level and the note it is
 * labelled with are derived from the band, never authored.
 */
type RowSpec = Omit<MarketRow, "locations" | "detail" | "core"> & {
  base: number;
  core: "priced" | "unknown";
};

const BURGERS: RowSpec[] = [
  {
    id: "acorns-burger",
    item: "Acorn’s Burger",
    base: 15.26,
    core: "priced",
    sales: { level: "High", share: "12%" },
    competitors: { kind: "priced", price: "$15.66", change: "$0.00", trend: "flat" },
  },
  {
    id: "bean-stack-burger",
    item: "Bean Stack Burger",
    base: 15.36,
    core: "priced",
    sales: { level: "Medium", share: "4%" },
    competitors: { kind: "priced", price: "$15.66", change: "$0.00", trend: "flat" },
  },
  {
    id: "beefsteak-burger",
    item: "Beefsteak Burger",
    base: 15.82,
    core: "priced",
    sales: { level: "High", share: "12%" },
    competitors: { kind: "priced", price: "$15.66", change: "$0.09", trend: "up" },
  },
  {
    id: "cheesy-cheeseburger",
    item: "Cheesy Cheeseburger",
    base: 15.4,
    core: "unknown",
    sales: { level: "High", share: "22%" },
    competitors: { kind: "priced", price: "$15.66", change: "$0.04", trend: "down" },
  },
  {
    id: "tomato-burger",
    item: "Tomato Burger",
    base: 15.26,
    core: "priced",
    sales: { level: "Low", share: "0.5%" },
    competitors: { kind: "priced", price: "$15.66", change: "$0.00", trend: "flat" },
  },
  {
    id: "triple-cheese-burger",
    item: "Triple Cheese Burger",
    base: 15.36,
    core: "priced",
    sales: { level: "High", share: "18%" },
    competitors: { kind: "limited", note: "On mkt averages" },
  },
  {
    id: "truffle-stack-burger",
    item: "Truffle Stack Burger",
    base: 15.26,
    core: "priced",
    sales: { level: "Low", share: "12%" },
    competitors: { kind: "priced", price: "$15.66", change: "$0.00", trend: "flat" },
  },
  {
    id: "bacon-ember-burger",
    item: "Bacon Ember Burger",
    base: 17.45,
    core: "priced",
    sales: { level: "Medium", share: "6%" },
    competitors: { kind: "priced", price: "$16.88", change: "$0.21", trend: "up" },
  },
  {
    id: "chipotle-ranch-burger",
    item: "Chipotle Ranch Burger",
    base: 16.1,
    core: "priced",
    sales: { level: "Medium", share: "4.5%" },
    competitors: { kind: "priced", price: "$16.04", change: "$0.12", trend: "up" },
  },
  {
    id: "mushroom-melt-burger",
    item: "Mushroom Melt Burger",
    base: 16.75,
    core: "priced",
    sales: { level: "Low", share: "3.5%" },
    competitors: { kind: "priced", price: "$17.20", change: "$0.07", trend: "down" },
  },
  {
    id: "smash-double-burger",
    item: "Smash Double Burger",
    base: 18.4,
    core: "priced",
    sales: { level: "Medium", share: "4%" },
    competitors: { kind: "priced", price: "$17.65", change: "$0.34", trend: "up" },
  },
  {
    id: "spicy-bird-burger",
    item: "Spicy Bird Burger",
    base: 14.9,
    core: "unknown",
    sales: { level: "Low", share: "1.5%" },
    competitors: { kind: "limited", note: "On mkt averages" },
  },
];

const SIDES: RowSpec[] = [
  {
    id: "crispy-fries",
    item: "Crispy Fries",
    base: 4.75,
    core: "priced",
    sales: { level: "High", share: "28%" },
    competitors: { kind: "priced", price: "$5.10", change: "$0.05", trend: "up" },
  },
  {
    id: "garlic-parm-fries",
    item: "Garlic Parm Fries",
    base: 6.5,
    core: "priced",
    sales: { level: "High", share: "14%" },
    competitors: { kind: "priced", price: "$6.45", change: "$0.00", trend: "flat" },
  },
  {
    id: "sweet-potato-fries",
    item: "Sweet Potato Fries",
    base: 6.95,
    core: "priced",
    sales: { level: "High", share: "12%" },
    competitors: { kind: "priced", price: "$6.40", change: "$0.11", trend: "up" },
  },
  {
    id: "onion-rings",
    item: "Onion Rings",
    base: 6.25,
    core: "priced",
    sales: { level: "High", share: "11%" },
    competitors: { kind: "priced", price: "$6.70", change: "$0.03", trend: "down" },
  },
  {
    id: "loaded-tots",
    item: "Loaded Tots",
    base: 7.8,
    core: "priced",
    sales: { level: "Medium", share: "9%" },
    competitors: { kind: "priced", price: "$7.15", change: "$0.18", trend: "up" },
  },
  {
    id: "mac-and-cheese-cups",
    item: "Mac & Cheese Cups",
    base: 5.6,
    core: "unknown",
    sales: { level: "Medium", share: "7.5%" },
    competitors: { kind: "priced", price: "$5.85", change: "$0.06", trend: "down" },
  },
  {
    id: "side-caesar-salad",
    item: "Side Caesar Salad",
    base: 7.25,
    core: "priced",
    sales: { level: "Medium", share: "6%" },
    competitors: { kind: "priced", price: "$7.20", change: "$0.00", trend: "flat" },
  },
  {
    id: "chili-cheese-fries",
    item: "Chili Cheese Fries",
    base: 8.4,
    core: "priced",
    sales: { level: "Medium", share: "6%" },
    competitors: { kind: "priced", price: "$7.90", change: "$0.24", trend: "up" },
  },
  {
    id: "slaw-cup",
    item: "Slaw Cup",
    base: 3.6,
    core: "priced",
    sales: { level: "Low", share: "3.5%" },
    competitors: { kind: "priced", price: "$3.95", change: "$0.02", trend: "down" },
  },
  {
    id: "beer-battered-pickles",
    item: "Beer-Battered Pickles",
    base: 7.1,
    core: "priced",
    sales: { level: "Low", share: "3%" },
    competitors: { kind: "limited", note: "On mkt averages" },
  },
];

const DRINKS: RowSpec[] = [
  {
    id: "fountain-soda",
    item: "Fountain Soda",
    base: 3.25,
    core: "priced",
    sales: { level: "High", share: "31%" },
    competitors: { kind: "priced", price: "$3.20", change: "$0.00", trend: "flat" },
  },
  {
    id: "house-lemonade",
    item: "House Lemonade",
    base: 4.5,
    core: "priced",
    sales: { level: "High", share: "18%" },
    competitors: { kind: "priced", price: "$4.85", change: "$0.04", trend: "up" },
  },
  {
    id: "cold-brew-coffee",
    item: "Cold Brew Coffee",
    base: 5.4,
    core: "priced",
    sales: { level: "High", share: "13%" },
    competitors: { kind: "priced", price: "$4.95", change: "$0.15", trend: "up" },
  },
  {
    id: "strawberry-milkshake",
    item: "Strawberry Milkshake",
    base: 6.85,
    core: "priced",
    sales: { level: "High", share: "11%" },
    competitors: { kind: "priced", price: "$6.80", change: "$0.09", trend: "up" },
  },
  {
    id: "vanilla-milkshake",
    item: "Vanilla Milkshake",
    base: 6.4,
    core: "priced",
    sales: { level: "Medium", share: "9%" },
    competitors: { kind: "priced", price: "$6.80", change: "$0.00", trend: "flat" },
  },
  {
    id: "iced-green-tea",
    item: "Iced Green Tea",
    base: 3.95,
    core: "unknown",
    sales: { level: "Medium", share: "8%" },
    competitors: { kind: "priced", price: "$4.05", change: "$0.03", trend: "down" },
  },
  {
    id: "sparkling-water",
    item: "Sparkling Water",
    base: 3.4,
    core: "priced",
    sales: { level: "Low", share: "5%" },
    competitors: { kind: "priced", price: "$3.05", change: "$0.07", trend: "up" },
  },
  {
    id: "draft-root-beer",
    item: "Draft Root Beer",
    base: 4.2,
    core: "priced",
    sales: { level: "Low", share: "5%" },
    competitors: { kind: "limited", note: "On mkt averages" },
  },
];

function buildCategory(name: string, specs: RowSpec[]): MarketCategory {
  const rows = specs.map((spec) => {
    const { base, ...row } = spec;
    const band = priceBand(spec);

    return {
      ...row,
      // Overrides the spec's bare "priced" / "unknown" flag.
      core: coreCell(spec, band),
      locations: locationCells(row.id, base),
      detail: {
        band,
        competitors: band ? competitorList(row.id, name, band) : [],
      },
    };
  });

  return { name, rows };
}

export const MARKET_CATEGORIES: MarketCategory[] = [
  buildCategory("Burgers", BURGERS),
  buildCategory("Sides", SIDES),
  buildCategory("Drinks", DRINKS),
];

const ALL_ROWS = MARKET_CATEGORIES.flatMap((category) => category.rows);

/**
 * Every item on the menu, matched to a market or not — the population the donut
 * splits between its arcs, and so what its centre counts.
 */
export const MENU_ITEM_TOTAL = ALL_ROWS.length;

const countOf = (level: StatLevel) =>
  ALL_ROWS.filter((row) => row.core.kind === "priced" && row.core.level === level).length;

/** Tier totals are counted off the table so the two never disagree. */
function pricingTier(
  level: StatLevel,
  label: string,
  caption: string,
  description: string,
): PricingTier {
  const count = countOf(level);
  return { level, label, caption, description, count, share: count / MENU_ITEM_TOTAL };
}

/**
 * Cheapest band first — the order the donut lays its arcs out clockwise, so the
 * ring reads as a price scale rather than a ranking. The legend re-sorts.
 */
export const PRICING_TIERS: PricingTier[] = [
  pricingTier(
    "underpriced",
    "Underpriced",
    "Below 20%",
    "Below the 20th percentile of the local market",
  ),
  pricingTier("affordable", "Affordable", "Slightly below median", "Below the market median"),
  pricingTier(
    "competitive",
    "Competitive",
    "Slightly above median",
    "At or just above the market median",
  ),
  pricingTier("premium", "Premium", "Above 80%", "Above the 80th percentile of the local market"),
];

/**
 * Items we found no local market for. They sit in no band — there is nothing
 * for them to be above or below — but they are still on the menu, so the donut
 * carries an arc for them and closes the ring at 100% of what you sell.
 *
 * Counted as the remainder rather than filtered for a second time, so the five
 * arcs are guaranteed to add up to the whole circle however the bands fall.
 */
export const LIMITED_SLICE: MixSlice = (() => {
  const rated = PRICING_TIERS.reduce((total, tier) => total + tier.count, 0);
  const count = MENU_ITEM_TOTAL - rated;
  return { label: "Limited data", count, share: count / MENU_ITEM_TOTAL };
})();

export const SHOWING_LABEL = `Showing ${LOCATION_COUNT}/${LOCATION_COUNT}`;
