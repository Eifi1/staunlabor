/**
 * The drawings of the unrolling carpet: `CarpetView`, `SpeedChart`, `SharesChart`.
 *
 * The page (`carpet-page.tsx`) holds the state and the play, `carpet-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/carpet.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { atShare, type Figures, type Moment, type Setup } from "./simulate/carpet";
import { STAGE, VIEW_FRAME } from "./stage";

const CARPET_HUE = 0;
const MOTION_HUE = 1;
const LOST_HUE = 3;

/** The scene in its own units: the roll from near at the left, its speed and what is left of it at the right, the whole floor and the
 *  energy below. */
const SCENE = { width: 560, height: 332 };
const NEAR = { left: 12, middle: 112, right: 192, floor: 172, radius: 72 };
const BESIDE = { x: 214, width: 326, speed: 44, arrow: 66, rolled: 118, bar: 130, barHeight: 12 };
const FLOOR = { left: 20, width: 520, y: 246, words: 263 };
const BAR = { left: 20, width: 520, y: 280, height: 18, words: 320 };
/** Where the bar's three words begin: a small square, then the word. */
const WORDS_X = [20, 195, 370];
/** The carpet's stripes, along its length, by which one sees the roll turn. */
const STRIPES = 10;
/** The spiral is drawn in steps of a thirtieth of half a turn: with fewer it has corners on a wide screen. */
const STEP = Math.PI / 30;

/** The two colours' lines: a path for the even stripes, one for the odd. */
type Lines = [string, string];

/** Joins the points of the carpet, each with how far along the carpet it lies, into the two colours' paths. */
function striped(points: readonly { x: number; y: number; along: number }[], stripe: number): Lines {
  const lines: Lines = ["", ""];
  let before = -1;
  points.slice(1).forEach((point, i) => {
    const from = points[i];
    const colour = Math.floor((from.along + point.along) / 2 / stripe) % 2;
    if (colour !== before) lines[colour] += `M${from.x.toFixed(1)},${from.y.toFixed(1)}`;
    lines[colour] += `L${point.x.toFixed(1)},${point.y.toFixed(1)}`;
    before = colour;
  });
  return lines;
}

/** The carpet near the roll: what lies, up to the drawing's edge, then round the spiral to its middle. */
function carpetLines(setup: Setup, now: Moment, scale: number): Lines {
  const thick = setup.thick_mm / 1000;
  const stripe = setup.length_m / STRIPES;
  const [cx, cy] = [NEAR.middle, NEAR.floor - now.radius_m * scale];
  const lying = NEAR.floor - (thick * scale) / 2;
  const seen = Math.min(now.laid_m, (NEAR.middle - NEAR.left) / scale);
  const cuts = Array.from({ length: STRIPES + 1 }, (_, i) => i * stripe);
  const along = [now.laid_m - seen, ...cuts.filter((u) => u > now.laid_m - seen && u < now.laid_m), now.laid_m];
  const points = along.map((u) => ({ x: cx - (now.laid_m - u) * scale, y: lying, along: u }));
  for (let angle = STEP; ; angle += STEP) {
    // The layer's outer edge; the line runs half a thickness inside it.
    const edge = now.radius_m - (thick * angle) / (2 * Math.PI);
    const middle = (edge - thick / 2) * scale;
    if (middle <= 0) break;
    points.push({
      x: cx + middle * Math.sin(angle),
      y: cy + middle * Math.cos(angle),
      along: now.laid_m + (Math.PI * (now.radius_m ** 2 - edge ** 2)) / thick,
    });
  }
  return striped(points, stripe);
}

/** The roll from near, always at the same place, the floor moving under it. */
function NearRoll({ setup, shown, now }: { setup: Setup; shown: Figures; now: Moment }) {
  const hue = useChartHue();
  const scale = NEAR.radius / shown.radius_m;
  const width = Math.max(1.6, (setup.thick_mm / 1000) * scale * 0.8);
  return (
    <g>
      <line
        x1={NEAR.left}
        y1={NEAR.floor + 1}
        x2={NEAR.right}
        y2={NEAR.floor + 1}
        stroke="currentColor"
        strokeWidth={2}
      />
      {carpetLines(setup, now, scale).map((d, i) => (
        <path
          key={i === 0 ? "even" : "odd"}
          d={d}
          fill="none"
          stroke={hue(CARPET_HUE)}
          strokeOpacity={i === 0 ? 1 : 0.5}
          strokeWidth={width}
        />
      ))}
    </g>
  );
}

/** How fast the roll runs, as a number and an arrow, and how much of the carpet it still is. */
function Beside({ now, speed, most }: { now: Moment; speed: number; most: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tip = BESIDE.x + (most > 0 ? speed / most : 0) * BESIDE.width;
  const head = Math.min(9, tip - BESIDE.x);
  return (
    <g>
      <text x={BESIDE.x} y={BESIDE.speed} fontSize={16} className="fill-current tabular-nums">
        {`${t("experiments.carpet.scene.speed")} ${formatNumber(speed, 1, locale)}\u00a0m/s`}
      </text>
      {speed > 0 && (
        <path
          d={`M${BESIDE.x},${BESIDE.arrow} H${tip} M${tip - head},${BESIDE.arrow - 7} L${tip},${BESIDE.arrow} L${tip - head},${BESIDE.arrow + 7}`}
          fill="none"
          stroke={hue(MOTION_HUE)}
          strokeWidth={3}
        />
      )}
      <text x={BESIDE.x} y={BESIDE.rolled} fontSize={16} className="fill-current tabular-nums">
        {`${t("experiments.carpet.scene.rolled")} ${formatNumber(100 * now.rolled, 0, locale)}\u00a0%`}
      </text>
      <rect
        x={BESIDE.x}
        y={BESIDE.bar}
        width={BESIDE.width * now.rolled}
        height={BESIDE.barHeight}
        fill={hue(CARPET_HUE)}
      />
      <rect
        x={BESIDE.x}
        y={BESIDE.bar}
        width={BESIDE.width}
        height={BESIDE.barHeight}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
    </g>
  );
}

/** The whole floor, to scale but for the lying carpet's thickness: what lies, and the roll where it is. */
function WholeFloor({ setup, shown, now }: { setup: Setup; shown: Figures; now: Moment }) {
  const locale = useLocale();
  const hue = useChartHue();
  const scale = FLOOR.width / (setup.length_m + 2 * shown.radius_m);
  const start = FLOOR.left + shown.radius_m * scale;
  const at = start + now.laid_m * scale;
  const r = now.radius_m * scale;
  return (
    <g>
      <line
        x1={FLOOR.left}
        y1={FLOOR.y + 1}
        x2={FLOOR.left + FLOOR.width}
        y2={FLOOR.y + 1}
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={start} y1={FLOOR.y - 1.5} x2={at} y2={FLOOR.y - 1.5} stroke={hue(CARPET_HUE)} strokeWidth={3} />
      <circle cx={at} cy={FLOOR.y - r} r={r} fill={hue(CARPET_HUE)} />
      <text x={start} y={FLOOR.words} fontSize={15} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={FLOOR.left + FLOOR.width} y={FLOOR.words} fontSize={15} textAnchor="end" className="fill-current">
        {`${formatNumber(setup.length_m, 1, locale)}\u00a0m`}
      </text>
    </g>
  );
}

/** Where the energy of the start is: still height, already motion, or lost to the resistance. */
function EnergyBar({ now }: { now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const parts = [
    { key: "height", share: now.height, from: 0, colour: hue(CARPET_HUE) },
    { key: "motion", share: now.motion, from: now.height, colour: hue(MOTION_HUE) },
    { key: "lost", share: now.lost, from: now.height + now.motion, colour: hue(LOST_HUE) },
  ];
  return (
    <g>
      {parts.map(({ key, share, from, colour }, i) => (
        <g key={key}>
          <rect x={BAR.left + from * BAR.width} y={BAR.y} width={share * BAR.width} height={BAR.height} fill={colour} />
          <rect x={WORDS_X[i]} y={BAR.words - 11} width={12} height={12} rx={2} fill={colour} />
          <text x={WORDS_X[i] + 18} y={BAR.words} fontSize={15} className="fill-current tabular-nums">
            {`${t(`experiments.carpet.scene.${key}`)} ${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </text>
        </g>
      ))}
      <rect
        x={BAR.left}
        y={BAR.y}
        width={BAR.width}
        height={BAR.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
    </g>
  );
}

/**
 * The unrolling carpet, now: at the top left the roll from near, its layers striped; beside it its speed, as an arrow against the
 * greatest of this run, and how much of the carpet it still is; below, the whole floor, and where the energy is. `speed` is what the
 * page shows: naught while the roll still waits for its nudge.
 */
export function CarpetView({ setup, shown, now, speed }: { setup: Setup; shown: Figures; now: Moment; speed: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.carpet.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <NearRoll setup={setup} shown={shown} now={now} />
      <Beside now={now} speed={speed} most={Math.max(setup.nudge_m_s, shown.last.speed_m_s)} />
      <WholeFloor setup={setup} shown={shown} now={now} />
      <EnergyBar now={now} />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 204, left: 40, right: 308, top: 26, base: 166 };
/** The points of a drawn line. */
const POINTS = 120;

/** The carpet at even steps of the roll's radius, from the start to where the motion ends: closest where the speed climbs. */
function course(setup: Setup, last: number): Moment[] {
  return Array.from({ length: POINTS + 1 }, (_, i) =>
    atShare(setup, i === POINTS ? last : Math.max(last, 1 - ((1 - last) * i) / POINTS)),
  );
}

/** Along the floor: nought, the middle and the whole of the carpet's length. */
function FloorAxis({ length, x }: { length: number; x: (m: number) => number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, length / 2, length].map((m, i) => (
        <g key={m}>
          <line x1={x(m)} y1={CHART.base} x2={x(m)} y2={CHART.base + 3} stroke="currentColor" />
          <text
            x={x(m)}
            y={CHART.base + 15}
            fontSize={10.5}
            textAnchor={i === 2 ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(m, i === 0 ? 0 : 1, locale)}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 31}
        fontSize={10.5}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.carpet.chart.laid")}
      </text>
    </g>
  );
}

const lineOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The roll's speed over the length that lies already; the dot is now. */
export function SpeedChart({ setup, shown, now, speed }: { setup: Setup; shown: Figures; now: Moment; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const run = shown.time_s > 0 ? course(setup, shown.last.share) : [];
  const most = Math.max(0.1, ...run.map((m) => m.speed_m_s));
  const x = (m: number) => CHART.left + (m / setup.length_m) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / most) * (CHART.base - CHART.top - 6);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.carpet.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={4} y={14} fontSize={10.5} className="fill-current">
        {t("experiments.carpet.chart.speed")}
      </text>
      <FloorAxis length={setup.length_m} x={x} />
      {[0, most].map((v) => (
        <text key={v} x={CHART.left - 5} y={y(v) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
          {formatNumber(v, v === 0 ? 0 : 1, locale)}
        </text>
      ))}
      <polyline
        points={lineOf(run.map((m) => [x(m.laid_m), y(m.speed_m_s)]))}
        fill="none"
        stroke={hue(MOTION_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x(now.laid_m)} cy={y(speed)} r={4.5} fill={hue(MOTION_HUE)} stroke="currentColor" />
    </svg>
  );
}

/**
 * The trick's chart, for the page's first carpet: over the length that lies, the share of the carpet still rolling falls in a straight
 * line, while the share of the energy that is motion rises. Their names stand above.
 */
export function SharesChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Without a resistance the roll always gets to half its radius and far beyond: to a tenth here.
  const run = course(setup, 0.1);
  const x = (m: number) => CHART.left + (m / setup.length_m) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top - 6);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.carpet.view_shares")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FloorAxis length={setup.length_m} x={x} />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={CHART.left - 5}
          y={y(share) + 3.5}
          fontSize={10.5}
          textAnchor="end"
          className="fill-current"
        >
          {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
        </text>
      ))}
      <polyline
        points={lineOf(run.map((m) => [x(m.laid_m), y(m.rolled)]))}
        fill="none"
        stroke={hue(CARPET_HUE)}
        strokeWidth={2.5}
      />
      <polyline
        points={lineOf(run.map((m) => [x(m.laid_m), y(m.motion)]))}
        fill="none"
        stroke={hue(MOTION_HUE)}
        strokeWidth={2.5}
      />
      {(["rolled", "motion"] as const).map((key, i) => (
        <g key={key}>
          <rect
            x={CHART.left + i * 134}
            y={5}
            width={9}
            height={9}
            rx={1.5}
            fill={hue(i === 0 ? CARPET_HUE : MOTION_HUE)}
          />
          <text x={CHART.left + i * 134 + 13} y={14} fontSize={10.5} className="fill-current">
            {t(`experiments.carpet.chart.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
