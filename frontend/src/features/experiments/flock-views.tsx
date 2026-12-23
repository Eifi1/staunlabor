/**
 * The drawings of the page on the flock without a leader: `FlockView` (the birds,
 * the marked one with those it watches, and the mean heading), `OrderView` (how
 * ordered they were in the last steps) and `TrickView` (the order in the long run,
 * over how much a bird errs).
 *
 * Apart from `flock-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `flock-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/flock.ts`).
 */

import { memo, useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MARKED, PAST } from "./flock-run";
import {
  BIRDS,
  ceiling,
  LONG_DISTANCE,
  LONG_ERRORS_DEG,
  LONG_SEVEN,
  LONG_SPACINGS,
  longRun,
  meanHeading,
  MOST_ERROR_DEG,
  reachOf,
  SIDE,
  SPEED,
  watched,
  type Birds,
  type Flock,
} from "./simulate/flock";
import { STAGE, VIEW_FRAME } from "./stage";

const BIRD_HUE = 1;
const MARK_HUE = 0;
const WATCHED_HUE = 2;

/** The field on the drawing, and the dial of the mean heading beside it. */
const FIELD = { width: 360, height: 236, at: 4, side: 228 };
const DIAL = { x: 298, y: 76, r: 46 };
const SCALE = FIELD.side / SIDE;

/** Where a bird is on the drawing when `part` of the step is over, and its heading there. */
function poseOf(birds: Birds, k: number, part: number): { x: number; y: number; east: number; north: number } {
  const back = birds.steps > 0 ? (1 - part) * SPEED : 0;
  const [east, north] = [birds.east[k], birds.north[k]];
  const x = (birds.x[k] - back * east + SIDE) % SIDE;
  const y = (birds.y[k] - back * north + SIDE) % SIDE;
  return { x: FIELD.at + x * SCALE, y: FIELD.at + FIELD.side - y * SCALE, east, north };
}

/** A bird seen from above: a dart that points where it flies. */
function dart({ x, y, east, north }: ReturnType<typeof poseOf>, size: number): string {
  const at = (along: number, across: number) =>
    `${(x + size * (along * east - across * north)).toFixed(1)},${(y - size * (along * north + across * east)).toFixed(1)}`;
  return `M${at(4.6, 0)}L${at(-3.4, 2.7)}L${at(-1.6, 0)}L${at(-3.4, -2.7)}Z`;
}

/** The way from one place on the drawing to another across the field's edges, if that is shorter. */
const shortest = (d: number): number =>
  d > FIELD.side / 2 ? d - FIELD.side : d < -FIELD.side / 2 ? d + FIELD.side : d;

/** What the marked bird goes by: the circle of its sight, or a line to each of the seven. */
function Attention({
  flock,
  birds,
  seen,
  part,
}: {
  flock: Flock;
  birds: Birds;
  seen: readonly number[];
  part: number;
}) {
  const hue = useChartHue();
  const { x, y } = poseOf(birds, MARKED, part);
  if (flock.sight === "distance")
    return (
      <circle
        cx={x}
        cy={y}
        r={reachOf(flock) * SCALE}
        fill={hue(MARK_HUE)}
        fillOpacity={0.12}
        stroke={hue(MARK_HUE)}
        strokeWidth={1.2}
      />
    );
  const lines = seen.map((k) => {
    const to = poseOf(birds, k, part);
    return `M${x.toFixed(1)},${y.toFixed(1)}l${shortest(to.x - x).toFixed(1)},${shortest(to.y - y).toFixed(1)}`;
  });
  return <path d={lines.join("")} fill="none" stroke={hue(MARK_HUE)} strokeWidth={1.2} />;
}

/** Where the flock flies as a whole: an arrow as long as the birds agree. */
function Dial({ birds }: { birds: Birds }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.flock.scene.${key}`, o);
  const [east, north] = meanHeading(birds);
  const order = Math.hypot(east, north);
  const { x, y, r } = DIAL;
  /** A corner of the arrow's head: so far along the arrow, so far beside it. */
  const corner = (along: number, across: number) =>
    `${(x + (along * east - across * north) / order).toFixed(1)},${(y - (along * north + across * east) / order).toFixed(1)}`;
  const tip = r * order;
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <circle cx={x} cy={y} r={2} fill="currentColor" />
      <line
        x1={x}
        y1={y}
        x2={x + (r - 5) * east}
        y2={y - (r - 5) * north}
        stroke={hue(BIRD_HUE)}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {order > 0.25 && (
        <path d={`M${corner(tip, 0)}L${corner(tip - 10, 5)}L${corner(tip - 10, -5)}Z`} fill={hue(BIRD_HUE)} />
      )}
      <text x={x} y={16} fontSize={11} textAnchor="middle" className="fill-current">
        {s("heading")}
      </text>
      <text x={x} y={150} fontSize={12} textAnchor="middle" className="fill-current">
        {s("order")}
      </text>
      <text x={x} y={174} fontSize={22} textAnchor="middle" className="fill-current">
        {s("percent", { order: formatNumber(100 * order, 0, locale) })}
      </text>
      <text x={x} y={200} fontSize={11} textAnchor="middle" className="fill-current">
        {s("step", { step: formatNumber(birds.steps, 0, locale) })}
      </text>
    </>
  );
}

/**
 * The flock from above, the marked bird and those it watches in colours of their own;
 * beside it the mean heading. `part` is how much of the step is over.
 */
export function FlockView({ flock, birds, part }: { flock: Flock; birds: Birds; part: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const seen = watched(flock, birds, MARKED);
  const apart = new Set([MARKED, ...seen]);
  let others = "";
  for (let k = 0; k < BIRDS; k++) if (!apart.has(k)) others += dart(poseOf(birds, k, part), 1);
  return (
    <svg
      viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
      role="img"
      aria-label={t("experiments.flock.view_flock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={FIELD.at} y={FIELD.at} width={FIELD.side} height={FIELD.side} rx={6} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Attention flock={flock} birds={birds} seen={seen} part={part} />
        <path d={others} fill={hue(BIRD_HUE)} />
        <path d={seen.map((k) => dart(poseOf(birds, k, part), 1.25)).join("")} fill={hue(WATCHED_HUE)} />
        <path d={dart(poseOf(birds, MARKED, part), 1.8)} fill={hue(MARK_HUE)} stroke="currentColor" strokeWidth={0.8} />
      </g>
      <rect
        x={FIELD.at}
        y={FIELD.at}
        width={FIELD.side}
        height={FIELD.side}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="5 4"
      />
      <Dial birds={birds} />
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn, and its name. */
function Key({ children, ...line }: { children: ReactNode; stroke: string; dash?: string; thin?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 6" className="h-1.5 w-5" aria-hidden>
        <line
          x1={0}
          y1={3}
          x2={20}
          y2={3}
          stroke={line.stroke}
          strokeWidth={line.thin ? 1 : 2.5}
          strokeDasharray={line.dash}
        />
      </svg>
      {children}
    </span>
  );
}

/** Both charts' upright axis: the order from naught to a hundred per cent. */
function OrderAxis({
  left,
  right,
  yOf,
  ticks,
}: Record<"left" | "right", number> & { yOf: (v: number) => number; ticks: number[] }) {
  return (
    <>
      <path d={`M${left},${yOf(1)}V${yOf(0)}H${right}`} fill="none" stroke="currentColor" />
      {ticks.map((percent) => (
        <text
          key={percent}
          x={left - 4}
          y={yOf(percent / 100) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {percent}
        </text>
      ))}
    </>
  );
}

const TIME = { width: 360, height: 150, left: 30, right: 352, top: 24, base: 126 };
const timeX = (at: number) => TIME.left + (at / PAST) * (TIME.right - TIME.left);
const timeY = (order: number) => TIME.base - order * (TIME.base - TIME.top);

/** How ordered the birds were in the last four hundred steps, and what this flock comes to in the long run. */
export const OrderView = memo(function OrderView({
  past,
  steps,
  long,
}: {
  past: readonly number[];
  steps: number;
  long: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.flock.chart.${key}`);
  const first = steps - past.length + 1;
  const marks = Array.from({ length: 5 }, (_, k) => 100 * (Math.ceil(first / 100) + k)).filter(
    (m) => m - first <= PAST,
  );
  return (
    <>
      <svg
        viewBox={`0 0 ${TIME.width} ${TIME.height}`}
        role="img"
        aria-label={t("experiments.flock.view_order")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <OrderAxis left={TIME.left} right={TIME.right} yOf={timeY} ticks={[0, 50, 100]} />
        <text x={4} y={12} fontSize={10} className="fill-current">
          {c("axis_order")}
        </text>
        <text x={TIME.right} y={TIME.height - 3} fontSize={9} textAnchor="end" className="fill-current">
          {c("axis_steps")}
        </text>
        {marks
          .filter((m) => m - first < PAST - 50)
          .map((m) => (
            <text
              key={m}
              x={timeX(m - first)}
              y={TIME.base + 12}
              fontSize={9}
              textAnchor="middle"
              className="fill-current"
            >
              {m}
            </text>
          ))}
        <line
          x1={TIME.left}
          y1={timeY(long)}
          x2={TIME.right}
          y2={timeY(long)}
          stroke="currentColor"
          strokeWidth={1.4}
          strokeDasharray="5 4"
        />
        <polyline
          points={past.map((order, k) => `${timeX(k).toFixed(1)},${timeY(order).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(BIRD_HUE)}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(BIRD_HUE)}>{c("now")}</Key>
        <Key stroke="currentColor" dash="5 4">
          {c("long")}
        </Key>
      </p>
    </>
  );
});

const TRICK = { width: 320, height: 214, left: 32, right: 308, top: 24, base: 176 };
const trickX = (errorDeg: number) => TRICK.left + (errorDeg / MOST_ERROR_DEG) * (TRICK.right - TRICK.left);
const trickY = (order: number) => TRICK.base - order * (TRICK.base - TRICK.top);
const lineOf = (row: readonly number[]) =>
  row.map((order, k) => `${trickX(LONG_ERRORS_DEG[k]).toFixed(1)},${trickY(order).toFixed(1)}`).join(" ");

/**
 * The trick: the order in the long run over how much a bird errs, for the two ways of
 * watching. A flock that goes by a distance has a line for each spacing, the reader's
 * the thick one; one that goes by the seven nearest has the same line at each.
 */
export const TrickView = memo(function TrickView({ flock }: { flock: Flock }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.flock.trick.${key}`, o);
  const chosen = LONG_SPACINGS.indexOf(flock.spacing);
  const line = { fill: "none", strokeLinejoin: "round" } as const;
  return (
    <>
      <svg
        viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
        role="img"
        aria-label={t("experiments.flock.view_trick")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <OrderAxis left={TRICK.left} right={TRICK.right} yOf={trickY} ticks={[0, 25, 50, 75, 100]} />
        {[0, 30, 60, 90, 120, 150, 180].map((a) => (
          <text key={a} x={trickX(a)} y={TRICK.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {a}
          </text>
        ))}
        <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
          {c("axis_error")}
        </text>
        <text x={4} y={11} fontSize={9} className="fill-current">
          {c("axis_order")}
        </text>
        <polyline
          points={lineOf(LONG_ERRORS_DEG.map(ceiling))}
          {...line}
          stroke="currentColor"
          strokeWidth={1.4}
          strokeDasharray="4 3"
        />
        {LONG_DISTANCE.map((row, k) => (
          <polyline
            key={LONG_SPACINGS[k]}
            points={lineOf(row)}
            {...line}
            stroke={hue(WATCHED_HUE)}
            strokeWidth={k === chosen ? 2.6 : 1}
          />
        ))}
        <polyline points={lineOf(LONG_SEVEN)} {...line} stroke={hue(MARK_HUE)} strokeWidth={2.6} />
        <circle
          cx={trickX(flock.error_deg)}
          cy={trickY(longRun(flock))}
          r={4.5}
          fill={hue(flock.sight === "seven" ? MARK_HUE : WATCHED_HUE)}
          stroke="currentColor"
          strokeWidth={1.4}
        />
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(MARK_HUE)}>{c("seven")}</Key>
        <Key stroke={hue(WATCHED_HUE)}>{c("distance", { spacing: formatNumber(flock.spacing, 1, locale) })}</Key>
        <Key stroke={hue(WATCHED_HUE)} thin>
          {c("others")}
        </Key>
        <Key stroke="currentColor" dash="4 3">
          {c("ceiling")}
        </Key>
      </p>
    </>
  );
});
