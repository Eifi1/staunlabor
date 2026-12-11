/**
 * The drawings of the plates exhibit's page: `LanesView`.
 *
 * Apart from `plates-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `plates-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { type MagnetColumn, type Plate } from "./simulate/plates";
import { VIEW_FRAME } from "./stage";

/** The exhibit's four, as the page names them. */
export const KINDS = ["copper", "aluminium", "slotted", "plastic"] as const;
export type Kind = (typeof KINDS)[number];

/** The column as drawn: its top, its height and the lanes' middles, in the drawing's units. */
const VIEW = { width: 260, height: 196, top: 8, column: 176, lanes: [35, 98, 162, 225], magnet: 4 } as const;

export const NORTH_HUE = 4;
export const SOUTH_HUE = 0;
export const COPPER_HUE = 3;

const kindOf = (plate: Plate): Kind =>
  plate.tooth_m > 0
    ? "slotted"
    : plate.material === "copper" || plate.material === "plastic"
      ? plate.material
      : "aluminium";

/** The column from the front, its magnets beside each lane, north and south in turn. */
export function LanesView({ column, plates, fallen }: { column: MagnetColumn; plates: Plate[]; fallen: number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const height = column.drop_m + Math.max(...plates.map((p) => p.height_m));
  const scale = VIEW.column / height;
  const half = column.pitch_m / 2;
  const magnets = useMemo(() => {
    const blocks: { y: number; h: number; north: boolean }[] = [];
    // Block i is centred where the field is strongest, cos(k·z) = ±1: z = i·λ/2.
    for (let i = 0; i * half - half / 2 < height; i++) {
      const from = Math.max(0, i * half - half / 2);
      const to = Math.min(height, i * half + half / 2);
      blocks.push({ y: VIEW.top + from * scale, h: (to - from) * scale, north: i % 2 === 0 });
    }
    return blocks;
  }, [half, height, scale]);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.plates.view")}
      className={VIEW_FRAME}
    >
      {VIEW.lanes.map((x, lane) => {
        const plate = plates[lane];
        const kind = kindOf(plate);
        const w = plate.width_m * scale;
        const h = plate.height_m * scale;
        const y = VIEW.top + fallen[lane] * scale;
        const left = x - w / 2;
        const gap = w / 2 + 2;
        return (
          <g key={kind}>
            {[-1, 1].map((side) =>
              magnets.map((b, i) => (
                <rect
                  key={`${side}-${i}`}
                  x={side < 0 ? x - gap - VIEW.magnet : x + gap}
                  y={b.y}
                  width={VIEW.magnet}
                  height={b.h}
                  fill={hue(b.north ? NORTH_HUE : SOUTH_HUE)}
                  fillOpacity={0.75}
                />
              )),
            )}
            <rect
              x={left}
              y={y}
              width={w}
              height={h}
              rx={0.8}
              fill={kind === "copper" ? hue(COPPER_HUE) : "currentColor"}
              fillOpacity={kind === "plastic" ? 0.08 : kind === "copper" ? 0.9 : 0.5}
              stroke="currentColor"
              strokeWidth={1}
              strokeDasharray={kind === "plastic" ? "2 1.5" : undefined}
              vectorEffect="non-scaling-stroke"
            />
            {kind === "slotted" &&
              Array.from({
                length: Math.floor((plate.height_m + plate.slot_m) / (plate.tooth_m + plate.slot_m)) - 1,
              }).map((_, j) => {
                const sy = y + h - ((j + 1) * (plate.tooth_m + plate.slot_m) - plate.slot_m / 2) * scale;
                return (
                  <line
                    key={j}
                    x1={left + 1.5}
                    y1={sy}
                    x2={left + w}
                    y2={sy}
                    className="stroke-current text-primary"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            <text x={x} y={VIEW.height - 3} fontSize={7} textAnchor="middle" fill="currentColor">
              {t(`experiments.plates.short.${kind}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
