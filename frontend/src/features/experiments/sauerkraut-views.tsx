/**
 * The drawings of the page on sauerkraut: `CrockView` (the cabbage in its jar with the three kinds of bacteria, and beside it how often
 * each kind doubles in a day), `SourView` (the pH over two weeks, dashed where the others stop) and `TrickView` (how often the others
 * double before they stop, over the warmth). Every number drawn is the port's (`simulate/sauerkraut.ts`). The page
 * (`sauerkraut-page.tsx`) holds the state and the play, `sauerkraut-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DAYS, TEMP_C, stop, type SauerkrautMoment, type SauerkrautStop } from "./simulate/sauerkraut";
import { STAGE, VIEW_FRAME } from "./stage";

type Kind = "early" | "late" | "others";
const HUES: Record<Kind, number> = { early: 2, late: 0, others: 1 };
/** Under so many doublings a day a kind counts as at a standstill: one in twenty days. */
export const STILL_A_DAY = 0.05;

/** The jar in the drawing's own units: its walls, its floor, its rim, how high the juice stands, and the places for the bacteria. */
const JAR = { left: 16, right: 152, floor: 214, rim: 30, juice: 48 } as const;
const PLACES = Array.from({ length: 24 }, (_, k) => {
  const row = Math.floor(k / 6);
  return { x: 28 + 20 * (k % 6) + (row % 2) * 9, y: 72 + 40 * row + 7 * Math.sin(3 * k) };
});
/** Which places each kind takes, in the order they fill. */
const TAKES: Record<Kind, number[]> = {
  others: [1, 8, 10, 15, 18, 23],
  early: [0, 13, 5, 20, 3, 7, 16, 11, 22],
  late: [2, 14, 21, 9, 6, 17, 4, 12, 19],
};

/** A bacterium: a pair of balls, a rod, or a rod with a ring round it for the others; struck out where it no longer multiplies. */
function Germ({ kind, x, y, still = false }: { kind: Kind; x: number; y: number; still?: boolean }) {
  const hue = useChartHue();
  const colour = hue(HUES[kind]);
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {kind === "early" && (
        <>
          <circle cx={-3} r={3.2} fill={colour} />
          <circle cx={3} r={3.2} fill={colour} />
        </>
      )}
      {kind === "late" && <rect x={-7} y={-2.6} width={14} height={5.2} rx={2.6} fill={colour} />}
      {kind === "others" && <ellipse rx={6.5} ry={4.5} fill="var(--bg-surface-2)" stroke={colour} strokeWidth={2.2} />}
      {still && <path d="M-7,-7 L7,7 M-7,7 L7,-7" stroke="currentColor" strokeWidth={1.4} />}
    </g>
  );
}

/** How many of a kind are drawn: one for every tenfold; the others' number is not reckoned, so theirs is always the same. */
const drawn = (perMl: number) => (perMl >= 1 ? Math.min(9, Math.round(Math.log10(perMl))) : 0);

function Jar({ now }: { now: SauerkrautMoment }) {
  const hue = useChartHue();
  const width = JAR.right - JAR.left;
  const germs: [Kind, number, boolean][] = [
    ["others", TAKES.others.length, now.others_a_day === 0],
    ["early", drawn(now.early_ml), now.early_a_day < STILL_A_DAY],
    ["late", drawn(now.late_ml), now.late_a_day < STILL_A_DAY],
  ];
  return (
    <g>
      <rect
        x={JAR.left}
        y={JAR.juice}
        width={width}
        height={JAR.floor - JAR.juice}
        fill={hue(HUES.late)}
        fillOpacity={(0.06 + 0.03 * now.acid_g_l).toFixed(3)}
      />
      {[0, 1, 2, 3, 4].map((k) => (
        <path
          key={k}
          d={`M${JAR.left + 6},${62 + 34 * k} q31,${k % 2 ? 22 : -14} 62,4 t62,2`}
          fill="none"
          stroke={hue(HUES.early)}
          strokeOpacity={0.3}
          strokeWidth={4}
        />
      ))}
      {germs.flatMap(([kind, count, still]) =>
        TAKES[kind]
          .slice(0, count)
          .map((place) => (
            <Germ key={`${kind}${place}`} kind={kind} x={PLACES[place].x} y={PLACES[place].y} still={still} />
          )),
      )}
      <path
        d={`M${JAR.left - 2},${JAR.rim} V${JAR.floor + 2} H${JAR.right + 2} V${JAR.rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** The table beside the jar: where it stands, and where its three rows begin. */
const ROWS = { left: 174, right: 350, top: 54, step: 44 } as const;

/** How often a kind doubles in a day: the number, and as a bar its share of what it was at the start. */
function Pace({ kind, row, now, fresh }: { kind: Kind; row: number; now: number; fresh: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = ROWS.top + row * ROWS.step;
  const width = ROWS.right - ROWS.left;
  const share = fresh > 0 ? Math.min(1, now / fresh) : 0;
  return (
    <g>
      <Germ kind={kind} x={ROWS.left + 8} y={y - 4} />
      <text x={ROWS.left + 21} y={y} fontSize={12} className="fill-current">
        {t(`experiments.sauerkraut.chart.${kind}`)}
      </text>
      <text x={ROWS.right} y={y} fontSize={12} textAnchor="end" className="fill-current">
        {fresh > 0 ? formatNumber(now, 1, locale) : "–"}
      </text>
      <rect x={ROWS.left} y={y + 7} width={width} height={9} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <rect x={ROWS.left} y={y + 7} width={(share * width).toFixed(1)} height={9} fill={hue(HUES[kind])} />
    </g>
  );
}

/** The crock now, beside `fresh`, the same one at the start. */
export function CrockView({ now, fresh }: { now: SauerkrautMoment; fresh: SauerkrautMoment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const middle = (ROWS.left + ROWS.right) / 2;
  return (
    <svg
      viewBox="0 0 360 226"
      role="img"
      aria-label={t("experiments.sauerkraut.view_crock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Jar now={now} />
      <text x={middle} y={24} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.sauerkraut.chart.pace")}
      </text>
      <Pace kind="others" row={0} now={now.others_a_day} fresh={fresh.others_a_day} />
      <Pace kind="early" row={1} now={now.early_a_day} fresh={fresh.early_a_day} />
      <Pace kind="late" row={2} now={now.late_a_day} fresh={fresh.late_a_day} />
      <text x={middle} y={196} fontSize={18} textAnchor="middle" className="fill-current">
        {`pH ${formatNumber(now.ph, 1, locale)}`}
      </text>
      <text x={middle} y={215} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.sauerkraut.chart.day", { day: formatNumber(now.day, 1, locale) })}
      </text>
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 360, height: 218, left: 32, right: 346, top: 28, base: 178 } as const;

type Scale = (value: number) => number;
const across =
  ([low, high]: readonly [number, number]): Scale =>
  (v) =>
    CHART.left + ((v - low) / (high - low)) * (CHART.right - CHART.left);
const upwards =
  ([low, high]: readonly [number, number]): Scale =>
  (v) =>
    CHART.base - ((v - low) / (high - low)) * (CHART.base - CHART.top);

interface AxesProps {
  x: Scale;
  y: Scale;
  xs: number[];
  ys: number[];
  up: string;
  along: string;
}

/** The frame of a chart, its ticks and its two names. */
function Axes({ x, y, xs, ys, up, along }: AxesProps) {
  return (
    <>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {up}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {along}
        </text>
        {ys.map((tick) => (
          <text key={tick} x={CHART.left - 8} y={y(tick) + 4} textAnchor="end">
            {tick}
          </text>
        ))}
        {xs.map((tick) => (
          <text key={tick} x={x(tick)} y={CHART.base + 16} textAnchor="middle">
            {tick}
          </text>
        ))}
      </g>
    </>
  );
}

const SOUR = { x: across(DAYS), y: upwards([3.5, 6.5]) } as const;

/** The pH over two weeks, the moment now, and dashed the pH at which the others stop. */
export function SourView({
  moments,
  now,
  ends,
}: {
  moments: SauerkrautMoment[];
  now: SauerkrautMoment;
  ends: SauerkrautStop | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curve = useMemo(
    () =>
      moments
        .filter((_, k) => k % 4 === 0)
        .map(({ day, ph }) => `${SOUR.x(day).toFixed(1)},${SOUR.y(ph).toFixed(1)}`)
        .join(" "),
    [moments],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sauerkraut.view_sour")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        {...SOUR}
        xs={[0, 2, 4, 6, 8, 10, 12, 14]}
        ys={[4, 5, 6]}
        up="pH"
        along={t("experiments.sauerkraut.chart.days")}
      />
      {ends && (
        <line
          x1={CHART.left}
          x2={CHART.right}
          y1={SOUR.y(ends.ph)}
          y2={SOUR.y(ends.ph)}
          stroke={hue(HUES.others)}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}
      <polyline points={curve} fill="none" stroke={hue(HUES.late)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={SOUR.x(now.day)} cy={SOUR.y(now.ph)} r={5} fill={hue(HUES.late)} stroke="var(--bg-surface-2)" />
    </svg>
  );
}

const TRICK = { x: across(TEMP_C), y: upwards([0, 25]) } as const;
/** The dots with their hours, and where those stand beside them. */
const NAMED = [
  { temp_c: 8, dx: 8, dy: 17, anchor: "start" },
  { temp_c: 18, dx: 8, dy: 17, anchor: "start" },
  { temp_c: 28, dx: 0, dy: 23, anchor: "end" },
] as const;
/** The crock the trick speaks of: the page's own at the start, whatever the sliders say. */
const stopAt = (temp_c: number) => stop({ temp_c, salt_pct: 2, start_log: 5, lactic: true });

/** How often the others double before the acid stops them, over the warmth; at three dots after how many hours that is. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ends = useMemo(
    () =>
      Array.from({ length: TEMP_C[1] - TEMP_C[0] + 1 }, (_, k) => ({
        temp_c: TEMP_C[0] + k,
        at: stopAt(TEMP_C[0] + k),
      })),
    [],
  );
  const y = (temp_c: number) => TRICK.y(ends[temp_c - TEMP_C[0]].at?.doubled ?? 0);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sauerkraut.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        {...TRICK}
        xs={[8, 13, 18, 23, 28]}
        ys={[0, 5, 10, 15, 20, 25]}
        up={t("experiments.sauerkraut.chart.doubled")}
        along={t("experiments.sauerkraut.chart.warmth")}
      />
      <polyline
        points={ends.map(({ temp_c }) => `${TRICK.x(temp_c).toFixed(1)},${y(temp_c).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(HUES.others)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {NAMED.map(({ temp_c, dx, dy, anchor }) => (
        <g key={temp_c}>
          <circle cx={TRICK.x(temp_c)} cy={y(temp_c)} r={4.5} fill={hue(HUES.others)} />
          <text x={TRICK.x(temp_c) + dx} y={y(temp_c) + dy} fontSize={11} textAnchor={anchor} className="fill-current">
            {`${formatNumber(24 * (ends[temp_c - TEMP_C[0]].at?.day ?? 0), 0, locale)}\u00a0h`}
          </text>
        </g>
      ))}
    </svg>
  );
}
