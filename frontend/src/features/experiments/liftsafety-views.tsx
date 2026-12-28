/**
 * The drawings of the wedge that holds the lift: `SceneView`, `SpeedChart`, `TrickView`.
 *
 * The page (`liftsafety-page.tsx`) holds the state and the play, `liftsafety-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/liftsafety.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { moment, PULL_N, pressN, SHAFT_M, type Figures, type Moment, type Setup } from "./simulate/liftsafety";
import { STAGE, VIEW_FRAME } from "./stage";

const WEDGE_HUE = 1;
const GOVERNOR_HUE = 2;

/** The scene in its own units; the shaft at its left, to scale in height: `metre` units a metre. */
const SCENE = { width: 560, height: 360 };
const SHAFT = { left: 40, right: 190, metre: 50, top: 50, car: 110, floor: 336 };

/** The shaft: the car on its rope or falling, its person, the rails, the governor with its own thin rope, the buffer. */
function ShaftDrawing({ now, cut, tripped, loaded }: { now: Moment; cut: boolean; tripped: boolean; loaded: boolean }) {
  const hue = useChartHue();
  const top = SHAFT.top + SHAFT.metre * now.depth_m;
  const foot = top + SHAFT.car;
  const middle = (SHAFT.left + SHAFT.right) / 2;
  return (
    <g fill="none" stroke="currentColor">
      <path d={`M${SHAFT.left},10 V${SHAFT.floor} H${SHAFT.right} V10`} strokeWidth={2} />
      <path d={`M54,10 V${SHAFT.floor} M176,10 V${SHAFT.floor}`} strokeWidth={5} strokeOpacity={0.4} />
      <path d={`M${middle - 14},${SHAFT.floor} v-8 h28 v8 M${middle - 20},${SHAFT.floor - 14} h40`} strokeWidth={3} />
      {cut ? (
        <path d={`M${middle},10 v16 l4,5 M${middle},${top} v-12 l-4,-5`} strokeWidth={2.5} />
      ) : (
        <path d={`M${middle},10 V${top}`} strokeWidth={2.5} />
      )}
      <path
        d={`M${SHAFT.left - 14},${SHAFT.top + SHAFT.car} H${SHAFT.right}`}
        strokeDasharray="5 4"
        strokeOpacity={0.6}
      />
      <rect x={64} y={top} width={102} height={SHAFT.car} fill="var(--bg-surface-2)" strokeWidth={2.5} />
      {loaded && (
        <g strokeWidth={4} strokeLinecap="round">
          <circle cx={middle} cy={foot - 78} r={7} className="fill-current" stroke="none" />
          <path d={`M${middle},${foot - 66} v32 M${middle},${foot - 34} l-8,31 M${middle},${foot - 34} l8,31`} />
          <path d={`M${middle - 12},${foot - 40} l12,-22 l12,22`} />
        </g>
      )}
      <path d={`M59,${foot - 4} v-15 l5,15 z M171,${foot - 4} v-15 l-5,15 z`} fill={hue(WEDGE_HUE)} stroke="none" />
      <path d={`M166,${foot} H208 M208,24 V${SHAFT.floor - 10}`} strokeWidth={1.2} />
      <circle
        cx={217}
        cy={24}
        r={9}
        stroke={tripped ? hue(GOVERNOR_HUE) : "currentColor"}
        fill={tripped ? hue(GOVERNOR_HUE) : "none"}
        strokeWidth={2.5}
      />
      <circle cx={217} cy={SHAFT.floor - 10} r={9} strokeWidth={2} />
    </g>
  );
}

/** The close-up in the scene's units: the panel, the rail's two faces, the wedge at rest and how far it may rise. */
const PANEL = { x: 240, y: 40, width: 308, height: 310 };
const RAIL = { left: 400, right: 424, mark: 40, metre: 400 };
const WEDGE = { top: 180, height: 140, thin: 14, rise: 120 };
/** The gap and the spring's way across the rail, mm, and the most units a millimetre is drawn with. */
const ACROSS = { gap: 3, squeeze: 2, most: 4 };

/** One wedge between the rail and the slope on the car: seen from the car, so the rail runs up past it. The angle is true. */
function CloseUp({ setup, now }: { setup: Setup; now: Moment }) {
  const hue = useChartHue();
  const slope = Math.tan((setup.angle_deg * Math.PI) / 180);
  const mm = Math.min(ACROSS.most, (WEDGE.rise * slope) / (ACROSS.gap + ACROSS.squeeze));
  const rise = (mm * (ACROSS.gap * now.closed + ACROSS.squeeze * now.squeezed)) / slope;
  const pushed = mm * ACROSS.squeeze * now.squeezed;
  const face = RAIL.left - mm * ACROSS.gap * (1 - now.closed);
  const top = WEDGE.top - rise;
  const foot = top + WEDGE.height;
  const broad = WEDGE.thin + WEDGE.height * slope;
  // The slope on the car, where the wedge at rest leans on it; the spring gives way by `pushed`.
  const slopeAt = (y: number) => RAIL.left - mm * ACROSS.gap - WEDGE.thin - (y - WEDGE.top) * slope - pushed;
  const [head, end, back] = [
    WEDGE.top - (mm * (ACROSS.gap + ACROSS.squeeze)) / slope - 6,
    PANEL.y + PANEL.height - 14,
    292 - pushed,
  ];
  const passed = (now.depth_m * RAIL.metre) % RAIL.mark;
  const marks = Array.from({ length: 8 }, (_, k) => k * RAIL.mark - passed);
  const coil = Array.from({ length: 9 }, (_, i) => `${252 + ((back - 252) * i) / 8},${i % 2 ? 188 : 212}`);
  return (
    <g>
      <rect {...PANEL} rx={8} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <rect
        x={RAIL.left}
        y={PANEL.y + 4}
        width={RAIL.right - RAIL.left}
        height={PANEL.height - 8}
        className="fill-current"
        fillOpacity={0.3}
      />
      {marks
        .filter((y) => y > 6 && y < PANEL.height - 6)
        .map((y, k) => (
          <path key={k} d={`M${RAIL.left},${PANEL.y + y} H${RAIL.right}`} stroke="currentColor" strokeWidth={2} />
        ))}
      <polyline points={coil.join(" ")} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <path d="M252,170 V230" stroke="currentColor" strokeWidth={4} />
      <path
        d={`M${back},${head} H${slopeAt(head)} L${slopeAt(end)},${end} H${back} Z`}
        className="fill-current"
        fillOpacity={0.55}
      />
      <path
        d={`M${face},${top} h${-WEDGE.thin} L${face - broad},${foot} H${face} Z`}
        fill={hue(WEDGE_HUE)}
        stroke="var(--bg-surface-2)"
      />
      <rect x={RAIL.right} y={150} width={14} height={160} fill={hue(WEDGE_HUE)} stroke="var(--bg-surface-2)" />
      <rect x={RAIL.right + 14} y={140} width={26} height={180} className="fill-current" fillOpacity={0.55} />
    </g>
  );
}

/**
 * The fall: at the left the shaft with the car, to scale in height, at the right one of its two wedges close up, as it stands at the same
 * moment. Above the close-up how far the car has fallen and how fast it is.
 */
export function SceneView({ setup, shown, clock }: { setup: Setup; shown: Figures; clock: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const now = moment(setup, clock ?? 0);
  const tripped = (clock ?? 0) >= shown.trip_s;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.liftsafety.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ShaftDrawing now={now} cut={clock !== null} tripped={tripped} loaded={setup.load_kg > 0} />
      <CloseUp setup={setup} now={now} />
      <text x={PANEL.x + 4} y={28} fontSize={17} className="fill-current">
        {`${formatNumber(100 * now.depth_m, 1, locale)}\u00a0cm`}
      </text>
      <text x={PANEL.x + PANEL.width - 4} y={28} fontSize={17} textAnchor="end" className="fill-current">
        {`${formatNumber(now.speed_m_s, 2, locale)}\u00a0m/s`}
      </text>
    </svg>
  );
}

/** The two charts in their own units. */
const CHART = { width: 340, height: 210, left: 34, right: 328, top: 28, base: 168 };
/** The steps an axis may be ruled in, and how many lines it may have. */
const STEPS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5] as const;
const stepFor = (most: number) => STEPS.find((step) => most / step <= 6) ?? 5;
const linesUpTo = (most: number, step: number) =>
  Array.from({ length: Math.floor(most / step + 1e-9) + 1 }, (_, i) => i * step);
/** The curve is drawn from this many moments. */
const POINTS = 120;

/** The frame of a chart, its lines' numbers and its two axes' words. */
function Axes({
  across,
  up,
  words,
}: {
  across: readonly { at: number; says: string }[];
  up: readonly { at: number; says: string }[];
  words: { up: string; across: string };
}) {
  return (
    <g fontSize={10} className="fill-current">
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {across.map(({ at, says }) => (
        <text key={at} x={at} y={CHART.base + 14} textAnchor="middle">
          {says}
        </text>
      ))}
      {up.map(({ at, says }) => (
        <text key={at} x={CHART.left - 5} y={at + 3.5} textAnchor="end">
          {says}
        </text>
      ))}
      <text x={6} y={14}>
        {words.up}
      </text>
      <text x={CHART.right} y={CHART.base + 32} textAnchor="end">
        {words.across}
      </text>
    </g>
  );
}

/**
 * The speed over the way fallen, the whole fall ahead and a dot where the car is; shaded where California's rule wants a fully loaded car
 * to come to rest.
 */
export function SpeedChart({ setup, shown, clock }: { setup: Setup; shown: Figures; clock: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const run = Array.from({ length: POINTS + 1 }, (_, i) => moment(setup, (shown.end_s * i) / POINTS));
  const far = shown.stops ? Math.min(SHAFT_M, 1.08 * Math.max(shown.total_m, shown.touch_m + shown.most_m)) : SHAFT_M;
  const fast = 1.1 * Math.max(...run.map((m) => m.speed_m_s));
  const x = (m: number) => CHART.left + (m / far) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / fast) * (CHART.base - CHART.top);
  const now = moment(setup, clock ?? 0);
  const words = (key: string) => t(`experiments.liftsafety.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.liftsafety.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(shown.touch_m + shown.least_m)}
        y={CHART.top}
        width={x(shown.touch_m + shown.most_m) - x(shown.touch_m + shown.least_m)}
        height={CHART.base - CHART.top}
        fill={hue(GOVERNOR_HUE)}
        fillOpacity={0.2}
      />
      <Axes
        across={linesUpTo(far, stepFor(far)).map((m) => ({ at: x(m), says: formatNumber(100 * m, 0, locale) }))}
        up={linesUpTo(fast, stepFor(fast)).map((v) => ({ at: y(v), says: formatNumber(v, 1, locale) }))}
        words={{ up: words("up"), across: words("across") }}
      />
      <polyline
        points={run.map((m) => `${x(m.depth_m).toFixed(1)},${y(m.speed_m_s).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WEDGE_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(now.depth_m)} cy={y(now.speed_m_s)} r={4.5} fill={hue(WEDGE_HUE)} />
    </svg>
  );
}

/** The trick's chart: the angles it spans, °, and where its curve is cut off. */
const TRICK = { from: 3, to: 20, most: 50, angles: [5, 10, 15, 20], times: [0, 10, 20, 30, 40, 50] } as const;

/** How many times harder a wedge presses than it is held, over its angle; shaded where it holds itself, for the page's friction. */
export function TrickView({ setup, shown }: { setup: Setup; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => CHART.left + ((deg - TRICK.from) / (TRICK.to - TRICK.from)) * (CHART.right - CHART.left);
  const y = (times: number) => CHART.base - (times / TRICK.most) * (CHART.base - CHART.top);
  const first = (Math.atan(setup.mu + 1 / TRICK.most) * 180) / Math.PI;
  const curve = Array.from({ length: POINTS + 1 }, (_, i) => {
    const deg = first + ((TRICK.to - first) * i) / POINTS;
    return `${x(deg).toFixed(1)},${y(pressN(deg, setup.mu, Number.MAX_VALUE) / PULL_N).toFixed(1)}`;
  });
  const words = (key: string) => t(`experiments.liftsafety.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.liftsafety.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={x(shown.grip_deg) - CHART.left}
        height={CHART.base - CHART.top}
        fill={hue(WEDGE_HUE)}
        fillOpacity={0.2}
      />
      <Axes
        across={TRICK.angles.map((deg) => ({ at: x(deg), says: `${formatNumber(deg, 0, locale)}°` }))}
        up={TRICK.times.map((times) => ({ at: y(times), says: formatNumber(times, 0, locale) }))}
        words={{ up: words("up"), across: words("across") }}
      />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(WEDGE_HUE)} strokeWidth={2} />
      <text
        x={(CHART.left + x(shown.grip_deg)) / 2}
        y={(CHART.top + CHART.base) / 2}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {words("holds")}
      </text>
    </svg>
  );
}
