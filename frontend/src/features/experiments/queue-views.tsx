/**
 * The drawings of the page on why one always waits: `ShopView` (the tills and
 * everybody at them), `DayChart` (how many stand there over the day) and
 * `TrickView` (how many it is on average, over how busy a till is).
 *
 * Apart from `queue-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `queue-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/queue.ts`).
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { chancePeople, COURSE_STEP_MIN, DAY_MIN, evenPeople, type Customer, type Shop } from "./simulate/queue";
import { STAGE, VIEW_FRAME } from "./stage";

const WAIT_HUE = 0;
const SERVED_HUE = 1;
const MEAN_HUE = 2;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** A time of day as a clock reads it, from opening on: 3:20. */
function clockText(minutes: number): string {
  const whole = Math.floor(minutes);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** The shop in its own units: a strip for the words, the ranks of the line, the tills. */
const SHOP = { width: 480, height: 204, top: 26, foot: 200, head: 352, tail: 12, served: 384, till: 404 };
/** Between two people in a rank, and between two ranks, at a person's smallest size. */
const STEP_X = 12;
const RANK_Y = 28;
/** The sizes a person is drawn at: the largest at which the day's longest line has room. */
const SIZES = [2, 1.5, 1.2, 1] as const;

/** How a line is laid out: the size of a person, the people in a rank and the ranks it may take. */
interface Layout {
  size: number;
  perRank: number;
  ranks: number;
}

function layoutFor(longest: number, lines: number): Layout {
  const all = SIZES.map((size) => ({
    size,
    perRank: Math.floor((SHOP.head - SHOP.tail) / (STEP_X * size)),
    ranks: Math.floor((SHOP.foot - SHOP.top) / lines / (RANK_Y * size)),
  }));
  return all.find(({ perRank, ranks }) => perRank * ranks >= longest) ?? all[all.length - 1];
}

/** The most people that ever wait in one line on this day. */
export function longestLine(customers: readonly Customer[], shop: Shop): number {
  let longest = 0;
  for (let k = 0; k < (shop.lines === "each" ? shop.tills : 1); k++) {
    const line = shop.lines === "each" ? customers.filter((c) => c.till === k) : customers;
    // Nobody is overtaken in a line: when one comes, those wait who came before and are not served yet.
    let first = 0;
    line.forEach((c, at) => {
      while (line[first].served <= c.came && first < at) first += 1;
      longest = Math.max(longest, at - first + (c.served > c.came ? 1 : 0));
    });
  }
  return longest;
}

interface Place {
  x: number;
  y: number;
}

/** The feet of the person `k` in a line whose head stands at `y`: along the first rank, then back along the next. */
function placeOf(k: number, y: number, { size, perRank }: Layout): Place {
  const rank = Math.floor(k / perRank);
  const along = k % perRank;
  const fromHead = rank % 2 ? perRank - 1 - along : along;
  return { x: SHOP.head - STEP_X * size * fromHead, y: y + RANK_Y * size * rank };
}

const FIGURE = "M-4.2,0 V-9.5 A4.2,4.2 0 0 1 4.2,-9.5 V0 Z";

/** One person, feet at the place; walks there where the place changes. */
const Person = memo(function Person({ x, y, size, hue }: Place & { size: number; hue: string }) {
  return (
    <g
      className="transition-transform duration-200 motion-reduce:transition-none"
      style={{ transform: `translate(${x}px, ${y}px) scale(${size})` }}
      fill={hue}
    >
      <circle cx={0} cy={-18} r={3.6} />
      <path d={FIGURE} />
    </g>
  );
});

/** A till: its counter, the cashier behind it, and a word over it where it has nothing to do. */
function Till({ y, size, idle }: { y: number; size: number; idle: boolean }) {
  const { t } = useTranslation();
  return (
    <g className="fill-current">
      <g transform={`translate(${SHOP.till}, ${y}) scale(${size})`}>
        <rect x={0} y={-11} width={14} height={11} rx={1.5} fillOpacity={0.55} />
        <g transform="translate(22, 0)" fillOpacity={idle ? 0.35 : 0.9}>
          <circle cx={0} cy={-18} r={3.6} />
          <path d={FIGURE} />
        </g>
      </g>
      {idle && (
        <text x={SHOP.till + 7 * size} y={y - 11 * size - 4} fontSize={12} textAnchor="middle">
          {t("experiments.queue.scene.idle")}
        </text>
      )}
    </g>
  );
}

/** How many of a line are drawn: all of them, or all but the last places, which the count of the rest takes. */
const drawnOf = (waiting: number, { perRank, ranks }: Layout) =>
  waiting > perRank * ranks ? perRank * ranks - 4 : waiting;

/** The number of those a line has no room for, in the place of its last ones. */
function Rest({ waiting, y, layout }: { waiting: number; y: number; layout: Layout }) {
  const locale = useLocale();
  const drawn = drawnOf(waiting, layout);
  if (drawn === waiting) return null;
  const last = placeOf(drawn, y, layout);
  const back = (layout.ranks - 1) % 2 === 1;
  return (
    <text
      x={last.x + (back ? -4 : 4)}
      y={last.y - 6}
      fontSize={13}
      textAnchor={back ? "start" : "end"}
      className="fill-current font-medium"
    >
      +{formatNumber(waiting - drawn, 0, locale)}
    </text>
  );
}

/**
 * The shop seen from the side: the tills at the right with whoever is being
 * served, the people waiting in one line for all of them or in a line at each,
 * folded where it is long. A till with nothing to do says so.
 */
export function ShopView({
  shop,
  customers,
  longest,
  minute,
}: {
  shop: Shop;
  customers: readonly Customer[];
  /** The day's longest line, which sets how large the people are drawn. */
  longest: number;
  minute: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { tills } = shop;
  const here = customers.map((c, who) => ({ ...c, who })).filter((c) => c.came <= minute && minute < c.gone);
  const served = here.filter((c) => c.served <= minute);
  const waiting = here.filter((c) => c.served > minute);
  const lines =
    shop.lines === "each" ? Array.from({ length: tills }, (_, k) => waiting.filter((c) => c.till === k)) : [waiting];
  const fit = layoutFor(longest, lines.length);
  const block = (SHOP.foot - SHOP.top) / tills;
  // Four tills one above the other leave each less room than a single line may take.
  const layout = { ...fit, size: Math.min(fit.size, block / RANK_Y) };
  const { size } = layout;
  const tillY = (k: number) => SHOP.top + block * k + 24 * size;
  const words = { fontSize: 13, className: "fill-current" };
  // One list for all: a person who comes to a till walks there, being drawn by the same element.
  const people = [
    ...lines.flatMap((line, k) =>
      line
        .slice(0, drawnOf(line.length, layout))
        .map((c, place) => ({ who: c.who, hue: hue(WAIT_HUE), ...placeOf(place, tillY(k), layout) })),
    ),
    ...served.map((c) => ({ who: c.who, hue: hue(SERVED_HUE), x: SHOP.served, y: tillY(c.till) })),
  ].sort((a, b) => a.who - b.who);
  return (
    <svg
      viewBox={`0 0 ${SHOP.width} ${SHOP.height}`}
      role="img"
      aria-label={t("experiments.queue.view_shop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={17} {...words}>
        {t("experiments.queue.scene.clock", { clock: clockText(minute) })}
      </text>
      <text x={SHOP.width - 10} y={17} textAnchor="end" {...words}>
        {t("experiments.queue.scene.count", { n: String(here.length), waiting: String(waiting.length) })}
      </text>
      {Array.from({ length: tills }, (_, k) => (
        <Till key={k} y={tillY(k)} size={size} idle={!served.some((c) => c.till === k)} />
      ))}
      {lines.map((line, k) => (
        <Rest key={k} waiting={line.length} y={tillY(k)} layout={layout} />
      ))}
      {people.map(({ who, x, y, hue: ink }) => (
        <Person key={who} x={x} y={y} size={size} hue={ink} />
      ))}
    </svg>
  );
}

/** The day's chart: its frame and the hours marked. */
const DAY = { width: 320, height: 176, left: 28, right: 310, top: 20, base: 142 };

/** Round marks up the side for at most `top`, four or five of them. */
function marksTo(top: number): number[] {
  const step = [1, 2, 5, 10, 20, 50, 100, 200].find((s) => top / s <= 5) ?? 500;
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
}

/** One entry under the chart: the line as it is drawn, and its name. */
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
 * How many stand at the tills over the ten hours: this day until now, the mean of
 * all the days there could be, and the long run's mean, dashed. By the clock or
 * where the queue grows without end the last two are left out.
 */
export function DayChart({
  steps,
  minute,
  course,
  people,
}: {
  steps: readonly (readonly [number, number])[];
  minute: number;
  course: readonly number[] | null;
  /** The long run's mean, or null where there is none to draw. */
  people: number | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.queue.chart.${key}`);
  const most = Math.max(4, people ?? 0, ...steps.map(([, n]) => n), ...(course ?? []));
  const top = most * 1.08;
  const x = (m: number) => DAY.left + (m / DAY_MIN) * (DAY.right - DAY.left);
  const y = (n: number) => DAY.base - (n / top) * (DAY.base - DAY.top);
  let way = `M${x(0)},${y(0)}`;
  for (const [m, n] of steps) {
    if (m > minute) break;
    way += `H${x(m).toFixed(1)}V${y(n).toFixed(1)}`;
  }
  way += `H${x(minute).toFixed(1)}`;
  return (
    <>
      <svg
        viewBox={`0 0 ${DAY.width} ${DAY.height}`}
        role="img"
        aria-label={t("experiments.queue.view_day")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <line x1={DAY.left} y1={DAY.base} x2={DAY.right} y2={DAY.base} stroke="currentColor" />
        <line x1={DAY.left} y1={DAY.top} x2={DAY.left} y2={DAY.base} stroke="currentColor" />
        {[0, 2, 4, 6, 8, 10].map((h) => (
          <text key={h} x={x(60 * h)} y={DAY.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {h}
          </text>
        ))}
        {marksTo(top).map((n) => (
          <text key={n} x={DAY.left - 4} y={y(n) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        <text x={DAY.right} y={DAY.height - 7} fontSize={9} textAnchor="end" className="fill-current">
          {c("axis_hours")}
        </text>
        <text x={4} y={11} fontSize={9} className="fill-current">
          {c("axis_people")}
        </text>
        <path d={way} fill="none" stroke={hue(WAIT_HUE)} strokeWidth={1.4} strokeLinejoin="round" />
        {people !== null && (
          <line
            x1={DAY.left}
            y1={y(people)}
            x2={DAY.right}
            y2={y(people)}
            stroke="currentColor"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
        )}
        {course && (
          <polyline
            points={course.map((n, k) => `${x(COURSE_STEP_MIN * k).toFixed(1)},${y(n).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(MEAN_HUE)}
            strokeWidth={2.5}
          />
        )}
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(WAIT_HUE)}>{c("this_day")}</Key>
        {course && <Key stroke={hue(MEAN_HUE)}>{c("all_days")}</Key>}
        {people !== null && (
          <Key stroke="currentColor" dash="4 3">
            {c("long_run")}
          </Key>
        )}
      </p>
    </>
  );
}

/** The trick's chart: how busy a till is, in percent, and the people it brings, to twenty. */
const TRICK = { width: 320, height: 214, left: 28, right: 308, top: 22, base: 178, most: 20 };
/** The shares the curves are read at, closer together where they climb. */
const SHARES = Array.from({ length: 121 }, (_, k) => 1 - (1 - k / 120) ** 2).slice(0, -1);

const trickX = (busy: number) => TRICK.left + busy * (TRICK.right - TRICK.left);
const trickY = (n: number) => TRICK.base - (n / TRICK.most) * (TRICK.base - TRICK.top);

/** A curve up to the chart's top edge. */
const trickCurve = (people: (busy: number) => number) =>
  SHARES.map((busy) => [busy, people(busy)])
    .filter(([, n]) => n <= TRICK.most)
    .map(([busy, n]) => `${trickX(busy).toFixed(1)},${trickY(n).toFixed(1)}`)
    .join(" ");
const CHANCE_CURVE = trickCurve(chancePeople);
const EVEN_CURVE = trickCurve(evenPeople);

/**
 * The trick: the people at one till over how busy it is. All by chance the curve
 * leaves the chart before the till is full; with every service alike half as
 * many wait; by the clock nobody does. The reader's share as a dotted line, with
 * a dot on each curve.
 */
export function TrickView({ busy }: { busy: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.queue.trick.${key}`);
  const dots = busy < 1 ? [chancePeople(busy), evenPeople(busy), busy] : [];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.queue.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, 20, 40, 60, 80, 100].map((share) => (
        <text
          key={share}
          x={trickX(share / 100)}
          y={TRICK.base + 14}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(share, 0, locale)}
        </text>
      ))}
      {[0, 5, 10, 15, 20].map((n) => (
        <text key={n} x={TRICK.left - 4} y={trickY(n) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_busy")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("axis_people")}
      </text>
      <line
        x1={trickX(0)}
        y1={trickY(0)}
        x2={trickX(1)}
        y2={trickY(1)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <polyline points={EVEN_CURVE} fill="none" stroke={hue(MEAN_HUE)} strokeWidth={2} />
      <polyline points={CHANCE_CURVE} fill="none" stroke={hue(WAIT_HUE)} strokeWidth={2.5} />
      {busy < 1 && (
        <line
          x1={trickX(busy)}
          y1={TRICK.top}
          x2={trickX(busy)}
          y2={TRICK.base}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="1 3"
        />
      )}
      {dots
        .filter((n) => n <= TRICK.most)
        .map((n, k) => (
          <circle
            key={k}
            cx={trickX(busy)}
            cy={trickY(n)}
            r={3.5}
            fill={[hue(WAIT_HUE), hue(MEAN_HUE), "currentColor"][dots.indexOf(n)]}
            stroke="currentColor"
          />
        ))}
      {/* Each name at the left of its line's steep part, where nothing else runs. */}
      <text x={trickX(0.06)} y={trickY(16)} fontSize={10} fill={hue(WAIT_HUE)} {...HALO}>
        {c("chance")}
      </text>
      <text x={trickX(0.06)} y={trickY(13.8)} fontSize={10} fill={hue(MEAN_HUE)} {...HALO}>
        {c("even")}
      </text>
      <text x={trickX(0.06)} y={trickY(11.6)} fontSize={10} className="fill-current" {...HALO}>
        {c("clock")}
      </text>
    </svg>
  );
}
