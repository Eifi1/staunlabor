/**
 * The drawings of the pop in the ear: `EarView` (the ride and the ear in section), `DifferenceChart` (what the middle ear holds more
 * or less than the outside, over the ride) and `OneWayChart` (the same over the height, up and down side by side).
 *
 * Apart from `earpop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `earpop-sections.tsx` the text below it. Every pressure and height drawn is the port's (`simulate/earpop.ts`); the ear's shape is a
 * sketch, its eardrum's bulge drawn far too large.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { moment, outsideHpa, type Moment, type Ride } from "./simulate/earpop";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];

/** A figure as it is written, without a minus before naught. */
export const plain = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits + 0;

const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));

/** The scene in its own units: the readings and the mountain above, the ear below. */
const SCENE = { width: 360, height: 270 } as const;
const HILL = { left: 216, right: 346, foot: 80, top: 20 } as const;
/** The eardrum's line, and the difference in hPa at which its bulge and the arrow stop growing. */
const DRUM = { x: 140, top: 130, foot: 190, middle: 160 } as const;
const FULL_HPA = 40;
const OUT_HUE = 4;
const IN_HUE = 0;

/** The mountain with the car on its way: up the left side, down the right one. */
function Hill({ share }: { share: number }) {
  const { left, right, foot, top } = HILL;
  const height = 1 - Math.abs(2 * share - 1);
  const peak = (left + right) / 2;
  return (
    <g>
      <path d={`M${left},${foot}L${peak},${top}L${right},${foot}Z`} className="fill-current" fillOpacity={0.15} />
      <path d={`M${left},${foot}L${peak},${top}L${right},${foot}`} fill="none" stroke="currentColor" />
      <rect
        x={left + share * (right - left) - 7}
        y={foot - height * (foot - top) - 11}
        width={14}
        height={10}
        rx={2}
        className="fill-current"
      />
    </g>
  );
}

/** The Eustachian tube from the middle ear down to the throat: its walls touch halfway unless it is open. */
function Tube({ open }: { open: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const wall = (side: number) => {
    // The walls run 7 either side of the line from (222, 178) to (316, 240), square to it.
    const [dx, dy] = [0.55 * side, -0.83 * side];
    /** The point `along` the line, from 0 to 1, and `off` it towards this wall. */
    const at = (along: number, off: number) =>
      `${(222 + 94 * along + off * dx).toFixed(1)},${(178 + 62 * along + off * dy).toFixed(1)}`;
    // Shut, the walls lie on each other for half the way: pinched at one point only, they looked like two crossed lines.
    if (open) return `M${at(0, 7)}L${at(1, 7)}`;
    return `M${at(0, 7)}Q${at(0.12, 1.2)} ${at(0.25, 1.2)}L${at(0.75, 1.2)}Q${at(0.88, 1.2)} ${at(1, 7)}`;
  };
  return (
    <g>
      <path d={wall(1)} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <path d={wall(-1)} fill="none" stroke="currentColor" strokeWidth={2.5} />
      {open && (
        <>
          <path d="M232,184.6L308,234.7" stroke={hue(OUT_HUE)} strokeWidth={3} strokeDasharray="7 5" />
          <text x={350} y={190} textAnchor="end" fontSize={17} fontWeight={700} fill={hue(OUT_HUE)}>
            {t("experiments.earpop.drawn.pop")}
          </text>
        </>
      )}
    </g>
  );
}

/** The eardrum, bulging away from the side with more air, and an arrow for the push. */
function Drum({ difference }: { difference: number }) {
  const hue = useChartHue();
  const share = within(-1, 1, difference / FULL_HPA);
  const bulge = 14 * share;
  const { x, top, foot, middle } = DRUM;
  const colour = hue(share > 0 ? OUT_HUE : IN_HUE);
  // Outwards the arrow comes from the middle ear, inwards from the ear canal.
  const side = share > 0 ? 1 : -1;
  const tip = x - bulge + side * 7;
  return (
    <g>
      <path
        d={`M${x},${top}Q${x - 2 * bulge},${middle} ${x},${foot}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      {Math.abs(difference) >= 0.5 && (
        <>
          <path
            d={`M${tip + side * 7},${middle}h${side * (4 + 46 * Math.abs(share))}`}
            stroke={colour}
            strokeWidth={4}
          />
          <path d={`M${tip},${middle}l${side * 9},-7v14Z`} fill={colour} />
        </>
      )}
    </g>
  );
}

/** The ride and the ear in section: canal, eardrum, middle ear and tube, with the readings of the moment. */
export function EarView({ now, share, open }: { now: Moment; share: number; open: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const d = (key: string, v?: number) =>
    t(`experiments.earpop.drawn.${key}`, { value: v === undefined ? "" : formatNumber(plain(v, 0), 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.earpop.view_ear")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Hill share={share} />
      <g className="fill-current">
        <path d={`M0,132H${DRUM.x}V188H0Z`} fillOpacity={0.08} />
        <path
          d={`M${DRUM.x},130Q146,116 176,116Q222,116 222,158Q222,200 176,200Q146,200 ${DRUM.x},190Z`}
          fillOpacity={0.2}
        />
      </g>
      <path
        d={`M0,130H${DRUM.x}Q146,116 176,116Q222,116 222,158V170M0,190H${DRUM.x}Q146,200 176,200Q205,200 216,185`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <Tube open={open} />
      <Drum difference={now.difference_hpa} />
      <g fontSize={12.5} className="fill-current">
        <text x={12} y={28} fontSize={18} fontWeight={600}>
          {d("height", now.height_m)}
        </text>
        <text x={12} y={51}>
          {d("outside", now.outside_hpa)}
        </text>
        <text x={12} y={70}>
          {d("inside", now.held_hpa)}
        </text>
        <text x={8} y={208}>
          {d("canal")}
        </text>
        <text x={DRUM.x} y={225} textAnchor="middle">
          {d("drum")}
        </text>
        <text x={180} y={108} textAnchor="middle">
          {d("middle_ear")}
        </text>
        <text x={352} y={150} textAnchor="end">
          {d("tube")}
        </text>
        <text x={352} y={262} textAnchor="end">
          {d("throat")}
        </text>
      </g>
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";
/** Both charts' frame in their own units. */
const FRAME = { width: 340, height: 224, left: 42, right: 322, top: 26, base: 182 } as const;
const STEPS = [5, 10, 20, 50, 100] as const;

/** A chart's two scales: across from naught to `far`, up from `low` to `high`, in hPa. */
function scalesOf(far: number, low: number, high: number) {
  const { left, right, top, base } = FRAME;
  const step = STEPS.find((s) => (high - low) / s <= 7) ?? 100;
  const ticks = [];
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) ticks.push(v + 0);
  return {
    x: (v: number) => left + (v / far) * (right - left),
    y: (v: number) => base - ((v - low) / (high - low)) * (base - top),
    ticks,
  };
}

type Scales = ReturnType<typeof scalesOf>;

const lineOf = (points: readonly Point[], { x, y }: Scales) =>
  points.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join(" ");

/** The axes with their numbers and names, and the line of no difference. */
function Axes({ scales, across, name }: { scales: Scales; across: readonly number[]; name: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base, height } = FRAME;
  return (
    <g fontSize={11} className="fill-current">
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      <path d={`M${left},${scales.y(0)}H${right}`} stroke="currentColor" />
      {scales.ticks.map((v) => (
        <text key={v} x={left - 6} y={scales.y(v) + 4} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {across.map((v) => (
        <g key={v}>
          <path d={`M${scales.x(v)},${base}v4`} stroke="currentColor" />
          <text x={scales.x(v)} y={base + 16} textAnchor="middle">
            {formatNumber(v, Number.isInteger(plain(v, 1)) ? 0 : 1, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={14}>
        {t("experiments.earpop.chart.difference")}
      </text>
      <text x={right} y={height - 8} textAnchor="end">
        {name}
      </text>
    </g>
  );
}

const SAMPLES = 300;

/** What the middle ear holds more or less than the outside, over the whole ride with the swallows so far. */
export function DifferenceChart({
  ride,
  now,
  minute,
  swallows,
}: {
  ride: Ride;
  now: Moment;
  minute: number;
  swallows: readonly number[];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.earpop.chart.${key}`);
  const end = 2 * ride.minutes;
  // Kept while the clock runs: 301 rides from the valley are too much for every frame.
  const track = useMemo(
    () =>
      Array.from({ length: SAMPLES + 1 }, (_, k): Point => {
        const at = Math.min(end, (k / SAMPLES) * end);
        return [at, moment(ride, at, swallows).difference_hpa];
      }),
    [ride, end, swallows],
  );
  const lowest = Math.min(...track.map(([, d]) => d), now.difference_hpa);
  const scales = scalesOf(end, Math.min(-10, 1.05 * lowest), 1.1 * ride.opening_hpa);
  const gone: Point[] = [...track.filter(([at]) => at < minute), [minute, now.difference_hpa]];
  const { left, right, top, base, width, height } = FRAME;
  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t("experiments.earpop.view_difference")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes scales={scales} across={[0, ride.minutes, end]} name={c("minutes")} />
        <path d={`M${scales.x(ride.minutes)},${top}V${base}`} stroke="currentColor" strokeDasharray="2 4" />
        <path
          d={`M${left},${scales.y(ride.opening_hpa)}H${right}`}
          stroke={hue(OUT_HUE)}
          strokeWidth={1.6}
          strokeDasharray="6 4"
        />
        <polyline points={lineOf(track, scales)} fill="none" stroke="currentColor" strokeOpacity={0.4} />
        <polyline points={lineOf(gone, scales)} fill="none" stroke={hue(IN_HUE)} strokeWidth={2.4} />
        <circle cx={scales.x(minute)} cy={scales.y(now.difference_hpa)} r={5} className="fill-current" />
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(IN_HUE)}>{c("so_far")}</Key>
        <Key stroke={hue(OUT_HUE)} dash="6 4">
          {c("opens")}
        </Key>
      </p>
    </>
  );
}

/** The same mountain up and down without a swallow on the way: the way up is cut off again and again, the way down is not. */
export function OneWayChart({ ride }: { ride: Ride }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.earpop.chart.${key}`);
  const quiet: Ride = { ...ride, swallow: "never" };
  const heights = Array.from({ length: SAMPLES + 1 }, (_, k) => k / SAMPLES);
  const top = outsideHpa(ride.valley_m + ride.rise_m);
  const up = heights.map((s): Point => [s * ride.rise_m, moment(quiet, s * ride.minutes).difference_hpa]);
  const down = heights.map((s): Point => [s * ride.rise_m, top - outsideHpa(ride.valley_m + s * ride.rise_m)]);
  const scales = scalesOf(ride.rise_m, 1.05 * down[0][1], 1.1 * ride.opening_hpa);
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.earpop.view_one_way")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes scales={scales} across={[0, ride.rise_m / 2, ride.rise_m]} name={c("climb")} />
        <polyline points={lineOf(up, scales)} fill="none" stroke={hue(OUT_HUE)} strokeWidth={2.4} />
        <polyline
          points={lineOf(down, scales)}
          fill="none"
          stroke={hue(IN_HUE)}
          strokeWidth={2.4}
          strokeDasharray="9 3"
        />
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(OUT_HUE)}>{c("up")}</Key>
        <Key stroke={hue(IN_HUE)} dash="9 3">
          {c("down")}
        </Key>
      </p>
      <p className="text-center text-caption text-muted">{c("one_way_caption")}</p>
    </>
  );
}
