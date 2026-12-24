/**
 * The drawings of the page on the jam out of nothing: `RingView` (the ring road
 * and its cars), `TimeView` (each car's way, second under second) and
 * `TrickView` (how many get through, over how many drive on the ring).
 *
 * Apart from `jam-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `jam-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/jam.ts`).
 */

import { memo, useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MARKED, ROWS, standingOf } from "./jam-run";
import {
  calmCars,
  calmSpeedKmh,
  CELLS,
  flowCurve,
  jamKmh,
  KMH_PER_CELL,
  MOST_CARS,
  type Traffic,
} from "./simulate/jam";
import { STAGE, VIEW_FRAME } from "./stage";

// Red and cyan stay apart for a reader who cannot tell red from green.
const STAND_HUE = 4;
const DRIVE_HUE = 5;
const BACK_HUE = 3;

/** The ring in its own units: two straights and two half circles, driven clockwise from the
 *  left end of the upper straight. */
const RING = { width: 360, height: 224, x: 180, y: 112, r: 94, straight: 144 };
const LAP = 2 * RING.straight + 2 * Math.PI * RING.r;
/** A car as it is drawn, a little wider than a real one so that it is seen. */
const CAR = { long: 5.8, wide: 5.2 };

/** Where a cell of the ring is on the drawing, and which way its cars look, degrees. */
function poseOf(cell: number): { x: number; y: number; turn: number } {
  const { x, y, r, straight } = RING;
  const half = straight / 2;
  const way = ((((cell % CELLS) + CELLS) % CELLS) / CELLS) * LAP;
  const bend = Math.PI * r;
  if (way < straight) return { x: x - half + way, y: y - r, turn: 0 };
  if (way < straight + bend) {
    const a = (way - straight) / r;
    return { x: x + half + r * Math.sin(a), y: y - r * Math.cos(a), turn: (a * 180) / Math.PI };
  }
  if (way < 2 * straight + bend) return { x: x + half - (way - straight - bend), y: y + r, turn: 180 };
  const a = (way - 2 * straight - bend) / r;
  return { x: x - half - r * Math.sin(a), y: y + r * Math.cos(a), turn: 180 + (a * 180) / Math.PI };
}

/** A time of the run as a clock reads it: 1:04. */
const clockText = (second: number): string => `${Math.floor(second / 60)}:${String(second % 60).padStart(2, "0")}`;

/** The road itself, with the line at which the picture below cuts it open. */
const RingRoad = memo(function RingRoad() {
  const { x, y, r, straight } = RING;
  const left = x - straight / 2;
  return (
    <>
      <rect
        x={left - r}
        y={y - r}
        width={straight + 2 * r}
        height={2 * r}
        rx={r}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.18}
        strokeWidth={13}
      />
      <line x1={left} y1={y - r - 10} x2={left} y2={y - r + 10} stroke="currentColor" strokeWidth={1.2} />
      {/* The way they drive. */}
      <path
        d={`M${x - 24},${y - r + 17}h40m-6,-4l7,4l-7,4`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
});

/**
 * The ring road from above with its cars, those that stand in a colour of their
 * own and the marked one outlined; within it the time, how many stand and the
 * mean speed of this second. `part` is how much of the second is over.
 */
export function RingView({ traffic, part }: { traffic: Traffic; part: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.jam.scene.${key}`, o);
  const { places, speeds, second } = traffic;
  const cars = places.length;
  const speed = (speeds.reduce((sum, v) => sum + v, 0) / cars) * KMH_PER_CELL;
  const lines = [
    s("clock", { clock: clockText(second) }),
    s("standing", { n: String(standingOf(traffic)), cars: String(cars) }),
    s("speed", { speed: formatNumber(speed, 0, locale) }),
  ];
  return (
    <svg
      viewBox={`0 0 ${RING.width} ${RING.height}`}
      role="img"
      aria-label={t("experiments.jam.view_ring")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <RingRoad />
      {places.map((place, k) => {
        // Before the first second nobody has moved yet.
        const back = second > 0 ? speeds[k] * (1 - part) : 0;
        const { x, y, turn } = poseOf(place - back + 0.5);
        return (
          <rect
            key={k}
            transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${turn.toFixed(1)})`}
            x={-CAR.long / 2}
            y={-CAR.wide / 2}
            width={CAR.long}
            height={CAR.wide}
            rx={1.4}
            fill={hue(speeds[k] === 0 ? STAND_HUE : DRIVE_HUE)}
            stroke={k === MARKED ? "currentColor" : "none"}
            strokeWidth={1.8}
          />
        );
      })}
      {lines.map((line, k) => (
        <text key={k} x={RING.x} y={RING.y - 12 + 20 * k} fontSize={13} textAnchor="middle" className="fill-current">
          {line}
        </text>
      ))}
    </svg>
  );
}

/** The picture of place and time: the ring cut open and laid flat, one row a second. */
const TIME = { width: 360, height: 214, left: 30, right: 354, top: 22, row: 1.8 };
const timeX = (cell: number) => TIME.left + (cell / CELLS) * (TIME.right - TIME.left);
const timeY = (row: number) => TIME.top + row * TIME.row;
const DASH = (TIME.right - TIME.left) / CELLS;

/** The cars' ways as lines, second by second, of all the cars a rule picks. A car that passes the
 *  cut runs out at the right and comes in again at the left: the frame cuts both ends off. */
function ways(past: readonly Traffic[], picks: (car: number) => boolean): string {
  let d = "";
  past[0].places.forEach((first, k) => {
    if (!picks(k)) return;
    d += `M${timeX(first + 0.5).toFixed(1)},${timeY(0.5).toFixed(1)}`;
    for (let row = 1; row < past.length; row++) {
      const [place, speed] = [past[row].places[k], past[row].speeds[k]];
      const [above, y] = [timeY(row - 0.5).toFixed(1), timeY(row + 0.5).toFixed(1)];
      const before = past[row - 1].places[k];
      if (place < before)
        d += `L${timeX(before + speed + 0.5).toFixed(1)},${y}M${timeX(place - speed + 0.5).toFixed(1)},${above}`;
      d += `L${timeX(place + 0.5).toFixed(1)},${y}`;
    }
  });
  return d;
}

/** A dash for every second in which a car stands, all rows in one path. */
function stands(past: readonly Traffic[]): string {
  let d = "";
  past.forEach(({ places, speeds }, row) => {
    const y = timeY(row + 0.5).toFixed(1);
    places.forEach((place, k) => {
      if (speeds[k] === 0) d += `M${timeX(place).toFixed(1)},${y}h${DASH.toFixed(1)}`;
    });
  });
  return d;
}

/** A line that runs back as fast as a jam's front, from the ring's start on and round it. */
function backwards(from: number, rows: number, cellsPerS: number): string {
  const at = (second: number) => CELLS - ((cellsPerS * second) % CELLS);
  let d = `M${timeX(at(from)).toFixed(1)},${timeY(0)}`;
  for (let row = 1; row <= rows; row++) {
    const [before, now] = [at(from + row - 1), at(from + row)];
    d += `${now > before ? "M" : "L"}${timeX(now).toFixed(1)},${timeY(row).toFixed(1)}`;
  }
  return d;
}

/** One entry under a chart: the line as it is drawn, and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 6" className="h-1.5 w-5" aria-hidden>
        <line x1={0} y1={3} x2={20} y2={3} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

/**
 * Where each car was in the last hundred seconds, now at the foot: a car's line
 * runs to the right as it drives, a jam's to the left as it runs back. Drawn once a
 * second, however often the ring above is.
 */
export const TimeView = memo(function TimeView({ past, dawdle }: { past: readonly Traffic[]; dawdle: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.jam.chart.${key}`);
  const frame = useId();
  const from = past[0].second;
  const stood = past.some((traffic) => standingOf(traffic) > 0);
  const marks = past.map(({ second }, row) => ({ second, row })).filter(({ second }) => second % 20 === 0);
  return (
    <>
      <svg
        viewBox={`0 0 ${TIME.width} ${TIME.height}`}
        role="img"
        aria-label={t("experiments.jam.view_time")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <text x={4} y={13} fontSize={10} className="fill-current">
          {c("axis_time")}
        </text>
        <text x={TIME.right} y={13} fontSize={10} textAnchor="end" className="fill-current">
          {c("axis_place")}
        </text>
        <path
          d={`M${TIME.left},${TIME.top}V${timeY(ROWS)}M${TIME.right},${TIME.top}V${timeY(ROWS)}`}
          stroke="currentColor"
          strokeOpacity={0.4}
        />
        {marks.map(({ second, row }) => (
          <text
            key={second}
            x={TIME.left - 4}
            y={timeY(row) + 4}
            fontSize={9}
            textAnchor="end"
            className="fill-current"
          >
            {second}
          </text>
        ))}
        <clipPath id={frame}>
          <rect x={TIME.left} y={TIME.top} width={TIME.right - TIME.left} height={ROWS * TIME.row} />
        </clipPath>
        <g clipPath={`url(#${frame})`} fill="none" strokeLinejoin="round">
          <path d={ways(past, (k) => k !== MARKED)} stroke={hue(DRIVE_HUE)} strokeWidth={0.8} />
          <path d={stands(past)} stroke={hue(STAND_HUE)} strokeWidth={TIME.row} />
          <path d={ways(past, (k) => k === MARKED)} stroke="currentColor" strokeWidth={1.5} />
        </g>
        {stood && (
          <path
            d={backwards(from, past.length - 1, jamKmh(dawdle) / KMH_PER_CELL)}
            fill="none"
            stroke={hue(BACK_HUE)}
            strokeWidth={1.8}
            strokeDasharray="6 4"
          />
        )}
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(STAND_HUE)}>{c("stands")}</Key>
        <Key stroke={hue(DRIVE_HUE)}>{c("drives")}</Key>
        <Key stroke="currentColor">{c("marked")}</Key>
        {stood && (
          <Key stroke={hue(BACK_HUE)} dash="6 4">
            {c("backwards")}
          </Key>
        )}
      </p>
    </>
  );
});

/** The trick's chart: the cars on the ring, and those that pass a point in an hour. */
const TRICK = { width: 320, height: 214, left: 36, right: 308, top: 22, base: 178, most: 3200 };
const trickX = (cars: number) => TRICK.left + (cars / MOST_CARS) * (TRICK.right - TRICK.left);
const trickY = (perHour: number) => TRICK.base - (perHour / TRICK.most) * (TRICK.base - TRICK.top);
const lineOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([cars, perHour]) => `${trickX(cars).toFixed(1)},${trickY(perHour).toFixed(1)}`).join(" ");

/** The cars an hour where nobody dawdles. */
const calmPerHour = (cars: number, top: number) => ((calmSpeedKmh(cars, top) / KMH_PER_CELL) * cars * 3600) / CELLS;

/**
 * The trick: how many cars get through in an hour, over how many are on the ring.
 * Where nobody dawdles the line climbs to a peak and falls; with dawdling it tips
 * over earlier and lower. The reader's road is the dot.
 */
export const TrickView = memo(function TrickView({
  cars,
  dawdle,
  top,
  perHour,
}: {
  cars: number;
  dawdle: number;
  top: number;
  perHour: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.jam.trick.${key}`, o);
  const peak = calmCars(top);
  const calm = [0, peak, MOST_CARS].map((n) => [n, n > 0 ? calmPerHour(n, top) : 0] as const);
  return (
    <>
      <svg
        viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
        role="img"
        aria-label={t("experiments.jam.view_trick")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
        <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
        {[0, 10, 20, 30, 40, 50, 60].map((n) => (
          <text key={n} x={trickX(n)} y={TRICK.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {n}
          </text>
        ))}
        {[0, 1000, 2000, 3000].map((n) => (
          <text key={n} x={TRICK.left - 4} y={trickY(n) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
          {c("axis_cars")}
        </text>
        <text x={4} y={11} fontSize={9} className="fill-current">
          {c("axis_flow")}
        </text>
        <polyline points={lineOf(calm)} fill="none" stroke="currentColor" strokeWidth={1.8} strokeDasharray="4 3" />
        {dawdle > 0 && (
          <polyline
            points={lineOf([[0, 0], ...flowCurve(dawdle, top)])}
            fill="none"
            stroke={hue(STAND_HUE)}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        )}
        <circle cx={trickX(cars)} cy={trickY(perHour)} r={4} fill={hue(DRIVE_HUE)} stroke="currentColor" />
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke="currentColor" dash="4 3">
          {c("calm")}
        </Key>
        {dawdle > 0 && (
          <Key stroke={hue(STAND_HUE)}>{c("dawdling", { dawdle: formatNumber(100 * dawdle, 0, locale) })}</Key>
        )}
      </p>
    </>
  );
});
