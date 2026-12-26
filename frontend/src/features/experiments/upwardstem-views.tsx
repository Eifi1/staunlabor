/**
 * The drawings of the page on the stem that finds its way up: `StemView` (the pot as it was laid, its stem, dashed the same stem that
 * does not feel its own bend, and a cell of the tip with its grains), `TipView` (the tip's angle through the day) and `TrickView`
 * (where stems of every bending number end, and how far they go past upright). Every number drawn is the port's
 * (`simulate/upwardstem.ts`). The page (`upwardstem-page.tsx`) holds the state and the play, `upwardstem-sections.tsx` the text.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DAY_H, FEEL_CM_H, figures, run, stemAt, type Setup } from "./simulate/upwardstem";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the reader's stem, of the one that does not feel its bend, and of the grains in the cell. */
const HUES = { own: 2, blind: 1, grains: 4 } as const;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The scene in its own units: where the stem leaves the pot, the stem's drawn length, the pot, and the cell's middle. */
const SCENE = { width: 360, bx: 112, by: 172, stem: 145, pot: 44, cellX: 316, cellY: 104 } as const;

type Point = [number, number];

/** The stem's points from its angles, always drawn equally long. */
function stemPoints(angles: number[]): Point[] {
  const piece = SCENE.stem / (angles.length - 1);
  const out: Point[] = [[SCENE.bx, SCENE.by]];
  for (let i = 1; i < angles.length; i++) {
    const middle = (angles[i - 1] + angles[i]) / 2;
    const [x, y] = out[i - 1];
    out.push([x + piece * Math.sin(middle), y - piece * Math.cos(middle)]);
  }
  return out;
}

const pathOf = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The pot, turned with the stem's lower end; earth at its rim. */
function PotShape({ deg }: { deg: number }) {
  return (
    <g transform={`translate(${SCENE.bx},${SCENE.by}) rotate(${deg.toFixed(1)})`}>
      <path d={`M-24,0 H24 L17,${SCENE.pot} H-17 Z`} className="fill-current" fillOpacity={0.3} stroke="currentColor" />
      <rect x={-27} y={-3} width={54} height={8} fill="currentColor" />
    </g>
  );
}

/** Two seed leaves at the stem's tip. */
function Leaves({ at, deg, colour }: { at: Point; deg: number; colour: string }) {
  return (
    <g transform={`translate(${at[0].toFixed(1)},${at[1].toFixed(1)}) rotate(${deg.toFixed(1)})`} fill={colour}>
      <path d="M0,0 C-4,-9 -13,-11 -17,-8 C-14,-1 -6,2 0,0 Z" />
      <path d="M0,0 C4,-9 13,-11 17,-8 C14,-1 6,2 0,0 Z" />
    </g>
  );
}

/** The places a grain can lie in the cell, from its middle, upright; and how many grains there are. */
const CELL = { halfWide: 14, halfHigh: 23, grains: 9 } as const;
const GRAIN_PLACES: Point[] = [-18, -9, 0, 9, 18].flatMap((y) => [-9, 0, 9].map((x): Point => [x, y]));

/** A cell of the tip, turned with it: the grains on its lowest side; on the disc spread all over. */
function Cell({ angle, floating, colour }: { angle: number; floating: boolean; colour: string }) {
  // Down, seen from the turned cell.
  const down: Point = [Math.sin(angle), Math.cos(angle)];
  const depth = ([x, y]: Point) => x * down[0] + y * down[1];
  const grains = floating
    ? GRAIN_PLACES.filter((_, i) => i % 2 === 0)
    : [...GRAIN_PLACES].sort((a, b) => depth(b) - depth(a)).slice(0, CELL.grains);
  return (
    <g transform={`translate(${SCENE.cellX},${SCENE.cellY}) rotate(${degrees(angle).toFixed(1)})`}>
      <rect
        x={-CELL.halfWide}
        y={-CELL.halfHigh}
        width={2 * CELL.halfWide}
        height={2 * CELL.halfHigh}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {grains.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={4} fill={colour} />
      ))}
    </g>
  );
}

/** Which way is down: one arrow, or on the disc a ring, since every side is down in turn. */
function Down({ turning }: { turning: boolean }) {
  const arrow = "M0,-15 V11 M-6,4 L0,13 L6,4";
  return (
    <g transform="translate(26,40)" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
      {turning ? <path d="M12,-7 A14,14 0 1 1 5,-13 M5,-20 V-13 H12" /> : <path d={arrow} />}
    </g>
  );
}

/** Whether the pot is on the disc at this hour. */
const onDisc = (setup: Setup, hour: number) => setup.pot === "disc" && hour >= setup.disc_h;

/** The plant at `hour`: its day `rows`, and `blind`, the day of the same stem without straightening. */
export function StemView({
  setup,
  rows,
  blind,
  hour,
}: {
  setup: Setup;
  rows: number[][];
  blind: number[][];
  hour: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const angles = stemAt(rows, hour);
  const points = stemPoints(angles);
  const tip = angles[angles.length - 1];
  const turning = onDisc(setup, hour);
  // Room below for a stem laid head down, and for the pot of one that stands.
  const below = Math.max(62, 24 - SCENE.stem * Math.cos((setup.tilt_deg * Math.PI) / 180));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${Math.round(SCENE.by + below)}`}
      role="img"
      aria-label={t("experiments.upwardstem.view_stem")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {turning && (
        <circle
          cx={SCENE.bx}
          cy={SCENE.by}
          r={52}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeWidth={3}
        />
      )}
      <polyline
        points={pathOf(stemPoints(stemAt(blind, hour)))}
        fill="none"
        stroke={hue(HUES.blind)}
        strokeWidth={3}
        strokeDasharray="7 5"
      />
      <polyline points={pathOf(points)} fill="none" stroke={hue(HUES.own)} strokeWidth={6} strokeLinejoin="round" />
      <Leaves at={points[points.length - 1]} deg={degrees(tip)} colour={hue(HUES.own)} />
      <PotShape deg={setup.tilt_deg} />
      <Down turning={turning} />
      <Cell angle={tip} floating={turning} colour={hue(HUES.grains)} />
      <g fontSize={15} className="fill-current">
        {!turning && (
          // High beside the arrow: lower down the tip of a stem that has gone past upright runs over the word.
          <text x={46} y={21}>
            {t("experiments.upwardstem.chart.down")}
          </text>
        )}
        <g textAnchor="end">
          <text x={346} y={26}>
            {`${formatNumber(hour, 1, locale)}${NBSP}h`}
          </text>
          <text x={346} y={47}>
            {/* Plus naught: a hair past upright reads 0, not −0. */}
            {`${formatNumber(Math.round(degrees(tip)) + 0, 0, locale)}°`}
          </text>
        </g>
        <text x={346} y={144} fontSize={12} textAnchor="end">
          {t("experiments.upwardstem.chart.cell")}
        </text>
      </g>
    </svg>
  );
}

/** The day's chart in its own units. */
const CHART = { width: 360, height: 218, left: 46, right: 346, top: 28, base: 178 } as const;
const HOURS = [0, 6, 12, 18, 24];
const chartX = (hour: number) => CHART.left + (hour / DAY_H) * (CHART.right - CHART.left);

/** The angles on the chart's upright axis: from under both curves' lowest to over the pot's own. */
function angleTicks(tilt: number, lowest: number): number[] {
  const step = [2, 5, 10, 20, 30, 60].find((s) => (tilt - lowest) / s <= 5) ?? 90;
  const first = Math.floor(Math.min(0, lowest) / step);
  const count = Math.ceil(tilt / step) - first;
  return Array.from({ length: count + 1 }, (_, k) => (first + k) * step);
}

/** The tip's angle to the vertical through the day, of both stems, and where the reader's is now. */
export function TipView({
  setup,
  rows,
  blind,
  hour,
}: {
  setup: Setup;
  rows: number[][];
  blind: number[][];
  hour: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { own, other, ticks } = useMemo(() => {
    const tips = [rows, blind].map((day) => day.map((row) => degrees(row[row.length - 1])));
    const lowest = Math.min(...tips[0], ...tips[1]);
    return { own: tips[0], other: tips[1], ticks: angleTicks(setup.tilt_deg, lowest) };
  }, [rows, blind, setup.tilt_deg]);
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const y = (deg: number) => CHART.base - ((deg - low) / (high - low)) * (CHART.base - CHART.top);
  const line = (tips: number[]) =>
    tips.map((deg, k) => `${chartX((k / (tips.length - 1)) * DAY_H).toFixed(1)},${y(deg).toFixed(1)}`).join(" ");
  const angles = stemAt(rows, hour);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.upwardstem.view_tip")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.upwardstem.chart.angle")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.upwardstem.chart.time")}
        </text>
        {ticks.map((deg) => (
          <text key={deg} x={CHART.left - 9} y={y(deg) + 4} textAnchor="end">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        {HOURS.map((h) => (
          <text key={h} x={chartX(h)} y={CHART.base + 16} textAnchor="middle">
            {formatNumber(h, 0, locale)}
          </text>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line x1={CHART.left} x2={CHART.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity={0.5} />
      {setup.pot === "disc" && (
        <line
          x1={chartX(setup.disc_h)}
          x2={chartX(setup.disc_h)}
          y1={CHART.top}
          y2={CHART.base}
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeDasharray="3 3"
        />
      )}
      <polyline points={line(other)} fill="none" stroke={hue(HUES.blind)} strokeWidth={2} strokeDasharray="6 4" />
      <polyline points={line(own)} fill="none" stroke={hue(HUES.own)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle
        cx={chartX(hour)}
        cy={y(degrees(angles[angles.length - 1]))}
        r={5}
        fill={hue(HUES.own)}
        stroke="var(--bg-surface-2)"
      />
    </svg>
  );
}

/** The trick's chart in its own units; and the bending numbers measured on real stems (Bastien and others 2013). */
const TRICK = { width: 360, height: 236, left: 40, right: 346, top: 48, base: 190, most: 10, highest: 60 } as const;
const REAL = [0.9, 9.3] as const;
const trickX = (bending: number) => TRICK.left + (bending / TRICK.most) * (TRICK.right - TRICK.left);
const trickY = (deg: number) => TRICK.base - (deg / TRICK.highest) * (TRICK.base - TRICK.top);

/** How far from upright stems laid level come to rest, and how far they go past it, over the bending number. */
function trickCurves(): { rest: string; over: string } {
  const points = Array.from({ length: 25 }, (_, k) => {
    const bending = 0.7 + (k * (TRICK.most - 0.7)) / 24;
    const setup: Setup = {
      tilt_deg: 90,
      length_cm: 5,
      straighten_h: (5 * FEEL_CM_H) / bending,
      pot: "still",
      disc_h: 0,
    };
    return { bending, shown: figures(setup, run(setup)) };
  });
  const line = (of: (point: (typeof points)[number]) => number) =>
    points.map((point) => `${trickX(point.bending).toFixed(1)},${trickY(of(point)).toFixed(1)}`).join(" ");
  return { rest: line(({ shown }) => shown.rest_deg ?? 0), over: line(({ shown }) => shown.over_deg) };
}

export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => trickCurves(), []);
  const name = (key: string) => t(`experiments.upwardstem.chart.${key}`);
  const legend = [
    ["rest", HUES.own, undefined, 62],
    ["over", HUES.blind, "6 4", 79],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.upwardstem.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The real stems' range, a bar over the chart. */}
      <rect
        x={trickX(REAL[0])}
        y={TRICK.top - 9}
        width={trickX(REAL[1]) - trickX(REAL[0])}
        height={4}
        fill="currentColor"
        fillOpacity={0.5}
      />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {name("beside")}
        </text>
        <text x={(trickX(REAL[0]) + trickX(REAL[1])) / 2} y={TRICK.top - 14} textAnchor="middle">
          {name("real")}
        </text>
        {[0, 20, 40, 60].map((deg) => (
          <text key={deg} x={TRICK.left - 6} y={trickY(deg) + 4} textAnchor="end">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        {[0, 2, 4, 6, 8, 10].map((bending) => (
          <text key={bending} x={trickX(bending)} y={TRICK.base + 16} textAnchor="middle">
            {formatNumber(bending, 0, locale)}
          </text>
        ))}
        <text x={TRICK.right} y={TRICK.height - 9} textAnchor="end">
          {name("bending")}
        </text>
        {legend.map(([key, colour, dash, at]) => (
          <g key={key}>
            <line
              x1={150}
              x2={176}
              y1={at - 4}
              y2={at - 4}
              stroke={hue(colour)}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <text x={182} y={at}>
              {name(key)}
            </text>
          </g>
        ))}
      </g>
      <path d={`M${TRICK.left},${TRICK.top} V${TRICK.base} H${TRICK.right}`} fill="none" stroke="currentColor" />
      <g fill="none" strokeWidth={2.5} strokeLinejoin="round">
        <polyline points={curves.rest} stroke={hue(HUES.own)} />
        <polyline points={curves.over} stroke={hue(HUES.blind)} strokeDasharray="6 4" />
      </g>
    </svg>
  );
}
