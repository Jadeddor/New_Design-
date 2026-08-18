/* eslint-disable @next/next/no-img-element -- static SVGs exported from Figma; next/image adds nothing for them. */

/**
 * Icons are the SVGs exported from the Figma library (`public/icons`). Each
 * export is cropped to its stroke bounding box, so it is drawn at its intrinsic
 * size and centred inside the icon frame the design uses — the same result as
 * the nested inset wrappers Figma emits.
 */
const ICONS = {
  "arrow-down-wide-narrow": { w: 13.3333, h: 12, frame: 16 },
  "arrow-up-right": { w: 7.1633, h: 7.1633, frame: 14 },
  "bell-dot": { w: 20.0001, h: 22.0053, frame: 24 },
  blocks: { w: 13.3333, h: 13.3333, frame: 16 },
  box: { w: 13.3333, h: 14.6653, frame: 16 },
  "building-2": { w: 14.6633, h: 14.6633, frame: 16 },
  "chevron-down": { w: 9.3333, h: 5.3333, frame: 16 },
  "chevron-down-green": { w: 9.3333, h: 5.3333, frame: 16 },
  "chevron-down-sort": { w: 9.3333, h: 5.3333, frame: 16 },
  "chip-arrow-down": { w: 9.5, h: 9.5, frame: 14 },
  "chip-arrow-down-from-line": { w: 9.5, h: 11.8333, frame: 14 },
  "chip-arrow-up": { w: 9.5, h: 9.5, frame: 14 },
  "chip-arrow-up-from-line": { w: 8.3333, h: 10.3333, frame: 12 },
  "circle-dollar-sign": { w: 14.6633, h: 14.6633, frame: 16 },
  "grid-2x2": { w: 13.3333, h: 13.3333, frame: 16 },
  heart: { w: 14.6667, h: 13.3333, frame: 16 },
  "info-10": { w: 9.3333, h: 9.3333, frame: 10 },
  "info-16": { w: 14.6667, h: 14.6667, frame: 16 },
  "map-pin-green": { w: 12, h: 14.6665, frame: 16 },
  percent: { w: 12, h: 12, frame: 16 },
  "search-12": { w: 10.3333, h: 10.3333, frame: 12 },
  "search-18": { w: 15, h: 15, frame: 18 },
  settings: { w: 20.0352, h: 22, frame: 24 },
  "tri-neutral": { w: 7.79423, h: 5.25, frame: 9 },
  "tri-positive": { w: 7.79423, h: 5.25, frame: 9 },
  // Exported pointing up; the design renders it mirrored for a drop in price.
  "tri-negative": { w: 7.79423, h: 5.25, frame: 9, flipY: true },
  "users-round": { w: 14.6667, h: 13.3333, frame: 16 },
  "wand-sparkles": { w: 14.668, h: 14.6687, frame: 16 },
} as const;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  /** Overrides the icon frame size from the design. */
  size?: number;
  className?: string;
};

export function Icon({ name, size, className }: IconProps) {
  const spec: { w: number; h: number; frame: number; flipY?: boolean } = ICONS[name];
  const scale = size ? size / spec.frame : 1;

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${className ?? ""}`}
      style={{ width: size ?? spec.frame, height: size ?? spec.frame }}
    >
      <img
        src={`/icons/${name}.svg`}
        alt=""
        className="block max-w-none"
        style={{
          width: spec.w * scale,
          height: spec.h * scale,
          transform: spec.flipY ? "scaleY(-1)" : undefined,
        }}
      />
    </span>
  );
}
