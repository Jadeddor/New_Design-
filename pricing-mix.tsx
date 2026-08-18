"use client";

import { useState } from "react";

import { LEVEL_TONE, LIMITED_TONE } from "@/lib/level-tone";
import {
  LIMITED_SLICE,
  MENU_ITEM_TOTAL,
  PRICING_TIERS,
  type MixSlice,
} from "@/lib/market-overview-data";

/*
 * The donut is drawn as one circle per band, each dashed so that only its own
 * share of the circumference is painted. Geometry matches the Figma frame:
 * a 160px box, an 80px outer radius and a 30px ring, leaving a 100px hole for
 * the centre total.
 */
const BOX = 160;
const RADIUS = 65;
const RING = 30;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** The hairline of canvas the design leaves between neighbouring arcs, in degrees. */
const ARC_GAP = 2;
const GAP_LENGTH = (ARC_GAP / 360) * CIRCUMFERENCE;

const percent = (share: number) => `${Math.round(share * 100)}%`;
const count = (value: number) => value.toLocaleString("en-US");

/**
 * The ring, in the order it is laid out clockwise: the four bands cheapest
 * first, so it reads as a price scale, then the items with no market to place
 * on that scale. `key` is what the hover state names a slice by.
 */
const SLICES: { key: string; slice: MixSlice; stroke: string; text: string }[] = [
  ...PRICING_TIERS.map((tier) => ({
    key: tier.level as string,
    slice: tier,
    stroke: LEVEL_TONE[tier.level].chartStroke,
    text: LEVEL_TONE[tier.level].text,
  })),
  {
    key: "limited",
    slice: LIMITED_SLICE,
    stroke: LIMITED_TONE.chartStroke,
    text: LIMITED_TONE.text,
  },
];

/**
 * Each slice as a dash on the ring: `length` of painted stroke starting `start`
 * along the circumference. Scanned once here rather than while rendering, so
 * the offsets cannot drift between renders.
 */
const ARCS = SLICES.reduce<{ key: string; stroke: string; start: number; length: number }[]>(
  (arcs, { key, slice, stroke }) => {
    const previous = arcs.at(-1);
    return [
      ...arcs,
      {
        key,
        stroke,
        start: previous ? previous.start + previous.length + GAP_LENGTH : 0,
        // A slice thinner than the gap gets no arc at all rather than a negative
        // dash, which browsers render as a full ring.
        length: Math.max(slice.share * CIRCUMFERENCE - GAP_LENGTH, 0),
      },
    ];
  },
  [],
);

type DonutProps = {
  /** The slice being pointed at, from either the ring or the legend. */
  active: string | null;
  onActiveChange: (key: string | null) => void;
};

function Donut({ active, onActiveChange }: DonutProps) {
  const hovered = SLICES.find((entry) => entry.key === active);

  return (
    <div className="relative size-[160px] shrink-0">
      {/* Decorative: every number the ring encodes is also written out in the
          legend beside it, so the arcs stay out of the accessibility tree even
          though they answer to the pointer. */}
      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-full" aria-hidden="true">
        {/* -90° puts the first arc's leading edge at twelve o'clock. */}
        <g transform={`rotate(-90 ${BOX / 2} ${BOX / 2})`} fill="none" strokeWidth={RING}>
          {ARCS.map(({ key, stroke, start, length }) => (
            <circle
              key={key}
              cx={BOX / 2}
              cy={BOX / 2}
              r={RADIUS}
              className={`${stroke} transition-opacity duration-150`}
              // Only the painted dash takes the pointer, so the gaps between
              // arcs — and the hole in the middle — stay dead.
              opacity={active === null || active === key ? 1 : 0.3}
              strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
              strokeDashoffset={-start}
              onMouseEnter={() => onActiveChange(key)}
              onMouseLeave={() => onActiveChange(null)}
            />
          ))}
        </g>
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        {hovered ? (
          <>
            <p className={`text-[22px] leading-[26px] font-semibold ${hovered.text}`}>
              {percent(hovered.slice.share)}
            </p>
            <p className="text-ink-muted text-xs leading-[14px]">
              {count(hovered.slice.count)} {hovered.slice.count === 1 ? "item" : "items"}
            </p>
          </>
        ) : (
          <>
            <p className="text-ink-figure text-[19px] leading-[23px] font-semibold">
              {count(MENU_ITEM_TOTAL)}
            </p>
            <p className="text-ink-muted text-xs leading-[14px]">items</p>
          </>
        )}
      </div>
    </div>
  );
}

export function PricingMix() {
  const [active, setActive] = useState<string | null>(null);

  // Largest band first, so the mini bars step down the card.
  const ranked = [...PRICING_TIERS].sort((a, b) => b.share - a.share);

  return (
    <section className="border-stroke bg-surface flex flex-col gap-5 overflow-hidden rounded-3xl border p-5">
      <h2 className="text-ink-muted text-xs leading-[14px] font-medium uppercase">
        Your Pricing vs. market at a glance
      </h2>

      <div className="flex items-center gap-6">
        <Donut active={active} onActiveChange={setActive} />

        <ul className="flex min-w-0 flex-1 flex-col gap-[14px]">
          {ranked.map((tier) => {
            const tone = LEVEL_TONE[tier.level];
            return (
              <li
                key={tier.level}
                // The legend drives the same highlight as the ring, so pointing
                // at either half of the widget lights up both.
                onMouseEnter={() => setActive(tier.level)}
                onMouseLeave={() => setActive(null)}
                className="min-w-0 transition-opacity duration-150"
                style={{ opacity: active === null || active === tier.level ? 1 : 0.45 }}
              >
                <div className="flex min-w-0 flex-col gap-[5px]">
                  <div className="flex items-center gap-2">
                    {/* Two weights of the same line rather than a separator:
                        the band's name reads first, its definition trails off
                        behind it. Kept in one <p> so it truncates as a unit. */}
                    <p
                      title={tier.description}
                      className="text-ink-muted min-w-0 flex-1 truncate text-xs leading-[14px] font-medium"
                    >
                      {tier.label} <span className="text-ink-whisper">{tier.caption}</span>
                    </p>

                    <div className="flex shrink-0 items-center gap-[6px]">
                      <span className={`text-[13px] leading-4 font-semibold ${tone.text}`}>
                        {count(tier.count)}
                      </span>
                      <span
                        className={`rounded-md px-[6px] py-[2px] text-[10px] leading-[14px] ${tone.bg} ${tone.text}`}
                      >
                        {percent(tier.share)}
                      </span>
                    </div>
                  </div>

                  {/* Width is share of the whole grid — the same number printed
                      beside it — not share of the leading band, so the bars can
                      be read against the track as well as against each other. */}
                  <div className="bg-track h-2 w-full overflow-hidden rounded-full">
                    <div
                      className={`h-full rounded-full ${tone.chartFill}`}
                      style={{ width: `${tier.share * 100}%` }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
