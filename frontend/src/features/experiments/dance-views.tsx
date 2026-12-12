/**
 * The drawings of the dance exhibit's page: `DanceView`, `TraceView`.
 *
 * Apart from `dance-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `dance-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EPSILON_0, beadChargeC, fieldVM, liftFieldVM, radiiM, type Box, type Dance } from "./simulate/dance";
import { VIEW_FRAME } from "./stage";

/** The trace under the drawing: the last this many seconds of the dance's time. */
export const TRACE_S = 6;
/** Round trips a second and the current: counted over the last this many seconds. */
export const RATE_WINDOW_S = 0.25;

/** The drawing: 320 wide, the gap always this tall, beads to the gap's scale. */
const VIEW = { width: 320, height: 200, left: 14, right: 306, plateTop: 30, plate: 14, gap: 130, copper: 12 } as const;
/** One plus or minus on a plate for every this many coulombs, at most `MARKS`. */
const MARK_C = 5e-9;
const MARKS = 40;

export const POSITIVE_HUE = 0;
export const NEGATIVE_HUE = 1;
export const CHARGE_HUE = 2;
export const RATE_HUE = 4;

/** One point of the trace: the dance's time, the plate's charge, round trips and charge carried so far. */
export interface Sample {
  t: number;
  plate: number;
  hops: number;
  carried: number;
}

/** Round trips a second and the current, over the last `RATE_WINDOW_S` of the samples up to `i`. */
export function rates(samples: readonly Sample[], i: number): { rate: number; current: number } {
  const now = samples[i];
  let j = i;
  while (j > 0 && now.t - samples[j - 1].t <= RATE_WINDOW_S + 1e-9) j--;
  const span = now.t - samples[j].t;
  if (span <= 0) return { rate: 0, current: 0 };
  return { rate: (now.hops - samples[j].hops) / span, current: (now.carried - samples[j].carried) / span };
}

/** Each bead's place across the drawing: the sizes mixed, by the golden ratio's turns. */
function slots(count: number): number[] {
  const turns = Array.from({ length: count }, (_, k) => (((k * 0.6180339887498949) % 1) + 1) % 1);
  const order = turns.map((_, k) => k).sort((a, b) => turns[a] - turns[b]);
  const slot = new Array<number>(count);
  order.forEach((k, rank) => (slot[k] = rank));
  return slot;
}

/** The two plates from the side, the gap to scale, each bead lit by the sign and size of its charge. */
export function DanceView({ box, dance }: { box: Box; dance: Dance }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const radii = useMemo(() => radiiM(box), [box]);
  const place = useMemo(() => slots(box.beads), [box.beads]);
  const scale = VIEW.gap / box.gap_m;
  const copperTop = VIEW.plateTop + VIEW.plate + VIEW.gap;
  const reference = beadChargeC(box.radius_m, fieldVM(box, box.plate_charge_c));
  const width = VIEW.right - VIEW.left;
  const marks = Math.min(MARKS, Math.round(dance.plate_c / MARK_C));
  const signs = (count: number, y: number, sign: string, colour: string) =>
    Array.from({ length: count }, (_, k) => (
      <text
        key={`${sign}${k}`}
        x={VIEW.left + (width * (k + 0.5)) / count}
        y={y}
        textAnchor="middle"
        fontSize={9}
        fill={colour}
      >
        {sign}
      </text>
    ));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.dance.view")}
      className={VIEW_FRAME}
    >
      {/* The plastic plate, its charge on its underside; the copper with its rim, earthed. */}
      <rect
        x={VIEW.left}
        y={VIEW.plateTop}
        width={width}
        height={VIEW.plate}
        rx={2}
        className="fill-current"
        fillOpacity={0.12}
        stroke="currentColor"
        vectorEffect="non-scaling-stroke"
      />
      {signs(marks, VIEW.plateTop + VIEW.plate - 3, "+", hue(POSITIVE_HUE))}
      <rect
        x={VIEW.left - 6}
        y={copperTop}
        width={width + 12}
        height={VIEW.copper}
        rx={2}
        className="fill-current"
        fillOpacity={0.35}
      />
      <path
        d={`M ${VIEW.left - 6} ${VIEW.plateTop + VIEW.plate} V ${copperTop} M ${VIEW.right + 6} ${VIEW.plateTop + VIEW.plate} V ${copperTop}`}
        stroke="currentColor"
        strokeWidth={3}
        strokeOpacity={0.5}
        fill="none"
      />
      {signs(marks, copperTop + 9, "−", hue(NEGATIVE_HUE))}
      <path
        d={`M ${VIEW.width / 2} ${copperTop + VIEW.copper} V ${VIEW.height - 8} M ${VIEW.width / 2 - 10} ${VIEW.height - 8} H ${VIEW.width / 2 + 10} M ${VIEW.width / 2 - 6} ${VIEW.height - 5} H ${VIEW.width / 2 + 6} M ${VIEW.width / 2 - 2} ${VIEW.height - 2} H ${VIEW.width / 2 + 2}`}
        stroke="currentColor"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      {box.held && (
        <g fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke">
          <path d={`M ${VIEW.width / 2} ${VIEW.plateTop} V 14 H ${VIEW.right - 40}`} />
          <rect x={VIEW.right - 40} y={6} width={34} height={16} rx={2} />
        </g>
      )}
      {box.held && (
        <text x={VIEW.right - 23} y={17} textAnchor="middle" fontSize={8} fill="currentColor">
          {t("experiments.dance.play.supply_short")}
        </text>
      )}
      <text x={VIEW.left} y={VIEW.plateTop - 6} fontSize={9} fill="currentColor">
        {t("experiments.dance.play.plastic")}
      </text>
      <text x={VIEW.left} y={VIEW.height - 4} fontSize={9} fill="currentColor">
        {t("experiments.dance.play.copper")}
      </text>
      {radii.map((r, i) => {
        const q = dance.charges_c[i];
        const strength = reference > 0 ? Math.min(1, Math.abs(q) / reference) : 0;
        return (
          <circle
            key={i}
            cx={VIEW.left + 8 + ((width - 16) * (place[i] + 0.5)) / box.beads}
            cy={copperTop - (dance.heights_m[i] + r) * scale}
            r={Math.max(1.5, r * scale)}
            fill={hue(q >= 0 ? POSITIVE_HUE : NEGATIVE_HUE)}
            fillOpacity={0.3 + 0.7 * strength}
            stroke="currentColor"
            strokeOpacity={0.4}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

/** The plate's charge and the round trips a second over the last seconds of the dance. */
export function TraceView({ box, samples, clock }: { box: Box; samples: readonly Sample[]; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = Math.max(0, clock - TRACE_S);
  const shown = samples.map((s, i) => ({ ...s, ...rates(samples, i) })).filter((s) => s.t >= from);
  const top = Math.max(box.plate_charge_c, ...shown.map((s) => s.plate));
  const fastest = Math.max(1, ...shown.map((s) => s.rate));
  const x = (s: number) => 8 + ((s - from) / TRACE_S) * 284;
  const y = (share: number) => 62 - 54 * share;
  const line = (value: (s: (typeof shown)[number]) => number) =>
    shown.map((s) => `${x(s.t).toFixed(1)},${y(value(s)).toFixed(1)}`).join(" ");
  const lift = (liftFieldVM(box, radiiM(box)[0]) * EPSILON_0 * box.plate_area_m2) / top;
  return (
    <svg
      viewBox="0 0 300 70"
      role="img"
      aria-label={t("experiments.dance.play.trace", {
        seconds: TRACE_S,
        lift: formatNumber(lift * top * 1e9, 1, locale),
      })}
      className={VIEW_FRAME}
    >
      <line x1={8} y1={62} x2={292} y2={62} stroke="currentColor" vectorEffect="non-scaling-stroke" />
      {lift <= 1 && (
        <line
          x1={8}
          y1={y(lift)}
          x2={292}
          y2={y(lift)}
          stroke={hue(CHARGE_HUE)}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <polyline
        points={line((s) => s.plate / top)}
        fill="none"
        stroke={hue(CHARGE_HUE)}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <polyline
        points={line((s) => s.rate / fastest)}
        fill="none"
        stroke={hue(RATE_HUE)}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
