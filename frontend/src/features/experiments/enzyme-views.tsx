/**
 * The drawings of the helper with only two hands: `HelpersView`, `RateView`,
 * `TimeView`, `JarView`.
 *
 * Apart from `enzyme-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `enzyme-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/enzyme.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BLOCKED,
  BUSY,
  figures,
  JARS,
  jarMinutes,
  type Bench,
  type EnzymeFigures,
  type Shift,
} from "./simulate/enzyme";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two halves of a piece of sugar keep one colour each on the whole page. */
const GLUCOSE_HUE = 0;
const FRUCTOSE_HUE = 1;
const WORK_HUE = 2;

/** The bench in its own units: a strip for the count on top, the helpers and the sugar under it. */
const SCENE = { width: 560, height: 280, top: 30, margin: 10 };
/** One piece is drawn for so many mM, and at least one. */
const PER_PIECE_MM = 2;
/** How long the two halves are seen flying off, seconds of the picture's clock. */
const FLY_S = 0.7;
/** How fast the free pieces drift, units a second. */
const DRIFT = 26;

/** A regular polygon's corners round (0, 0), as an SVG path moved to `x`, `y`. */
function polygon(corners: number, r: number) {
  const at = Array.from({ length: corners }, (_, k) => {
    const a = (2 * Math.PI * k) / corners - Math.PI / 2;
    return [r * Math.cos(a), r * Math.sin(a)] as const;
  });
  return (x: number, y: number) =>
    `M${at.map(([dx, dy]) => `${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`).join("L")}Z`;
}
/** Glucose as a hexagon and fructose as a pentagon, as chemists draw their rings. */
const hexagon = polygon(6, 4.6);
const pentagon = polygon(5, 4);

/** Back and forth between 0 and `room`. */
function bounced(at: number, room: number) {
  const round = ((at % (2 * room)) + 2 * room) % (2 * room);
  return round < room ? round : 2 * room - round;
}

/** Where the free piece `k` drifts at `clock`: drawn, not computed by the model. */
function adrift(k: number, clock: number): [number, number] {
  const wide = SCENE.width - 2 * SCENE.margin;
  const high = SCENE.height - SCENE.top - 2 * SCENE.margin;
  const a = k * 2.399963229728653 + 0.7;
  const x = ((k * 0.7548776662466927 + 0.31) % 1) * wide + DRIFT * clock * Math.cos(a);
  const y = ((k * 0.5698402909980532 + 0.17) % 1) * high + DRIFT * clock * Math.sin(a);
  return [SCENE.margin + bounced(x, wide), SCENE.top + SCENE.margin + bounced(y, high)];
}

/** Where the helpers stand: rows of equal places, as square as the bench allows. */
function placesOf(n: number) {
  const high = SCENE.height - SCENE.top;
  const columns = Math.min(n, Math.ceil(Math.sqrt((n * SCENE.width) / high)));
  const rows = Math.ceil(n / columns);
  return Array.from({ length: n }, (_, k) => {
    const row = Math.floor(k / columns);
    const inRow = row === rows - 1 ? n - row * columns : columns;
    return {
      x: (SCENE.width * ((k % columns) + 0.5)) / inRow,
      y: SCENE.top + (high * (row + 0.5)) / rows + 6,
    };
  });
}

/** One helper: a body with two hands, open while they are empty, closed round what they hold. */
function Helper({ x, y, held }: { x: number; y: number; held: number }) {
  const hue = useChartHue();
  const holding = held === BUSY || held === BLOCKED;
  const [reach, lift] = holding ? [9, -20] : [17, -23];
  const body = held === BUSY ? hue(WORK_HUE) : held === BLOCKED ? hue(FRUCTOSE_HUE) : "currentColor";
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
        <path d={`M-10,4 Q-20,-8 ${-reach},${lift}`} />
        <path d={`M10,4 Q20,-8 ${reach},${lift}`} />
      </g>
      <circle cy={8} r={13} fill="var(--bg-surface-2)" />
      <circle cy={8} r={13} fill={body} fillOpacity={holding ? 0.75 : 0.12} stroke="currentColor" strokeWidth={2} />
      {held === BUSY && <path d={hexagon(-4, -11)} fill={hue(GLUCOSE_HUE)} />}
      {holding && <path d={pentagon(held === BUSY ? 4 : 0, -11)} fill={hue(FRUCTOSE_HUE)} />}
    </g>
  );
}

/**
 * The bench: each helper is one place of the enzyme, its hands empty, round a
 * piece of sugar (glucose and fructose joined) or round a fructose that is in
 * the way; the free pieces drift about them, one for 2 mM; where a piece was
 * just split its two halves fly off. On top the clock and the pieces counted.
 */
export function HelpersView({ bench, shift }: { bench: Bench; shift: Shift }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const places = placesOf(bench.helpers);
  const clock = shift.clock_s;
  const pieces = Math.max(1, Math.round(bench.sugar_mm / PER_PIECE_MM));
  const rivals = bench.fructose_mm > 0 ? Math.max(1, Math.round(bench.fructose_mm / PER_PIECE_MM)) : 0;
  const sugar = Array.from({ length: pieces }, (_, k) => adrift(k, clock));
  const alone = Array.from({ length: rivals }, (_, k) => adrift(k + 1000, clock));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.enzyme.view_helpers")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fillOpacity={0.6}>
        <path d={sugar.map(([x, y]) => hexagon(x - 4, y)).join("")} fill={hue(GLUCOSE_HUE)} />
        <path
          d={[...sugar.map(([x, y]) => pentagon(x + 4, y)), ...alone.map(([x, y]) => pentagon(x, y))].join("")}
          fill={hue(FRUCTOSE_HUE)}
        />
      </g>
      {places.map(({ x, y }, k) => (
        <Helper key={k} x={x} y={y} held={shift.holds[k]} />
      ))}
      {places.map(({ x, y }, k) => {
        const since = clock - (shift.split_at[k] ?? -FLY_S);
        if (since >= FLY_S) return null;
        const away = 8 + (34 * since) / FLY_S;
        return (
          <g key={k} fillOpacity={1 - since / FLY_S}>
            <path d={hexagon(x - away, y - 14 - away * 0.6)} fill={hue(GLUCOSE_HUE)} />
            <path d={pentagon(x + away, y - 14 - away * 0.6)} fill={hue(FRUCTOSE_HUE)} />
          </g>
        );
      })}
      <text x={10} y={19} fontSize={14} className="fill-current">
        {t("experiments.enzyme.scene.clock", { s: formatNumber(clock, 0, locale) })}
      </text>
      <text x={SCENE.width - 10} y={19} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.enzyme.scene.split", { n: formatNumber(shift.split, 0, locale) })}
      </text>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 30, right: 310, base: 160, top: 28 };
/** The sugar axis ends at the first of these that shows the sugar and its double. */
const SPANS = [64, 512] as const;

/** The two axes with their words: what goes up over the left one, what goes right under its end. */
function Axes({ up, along, ticks }: { up: string; along: string; ticks: readonly { x: number; text: string }[] }) {
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map(({ x, text }) => (
        <text key={text} x={x} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

/**
 * How many pieces one helper splits a second, over the sugar: the law's curve
 * under its limit; the straight line on which twice the sugar were always
 * twice as fast; the sugar now (full dot), twice as much (open dot) and what
 * the picture counted (cross); with fructose also the curve without it, thin.
 */
export function RateView({ bench, shown, counted }: { bench: Bench; shown: EnzymeFigures; counted: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.enzyme.chart.${key}`);
  const span = SPANS.find((s) => 2 * bench.sugar_mm <= s) ?? SPANS[1];
  const x = (mm: number) => CHART.left + (mm / span) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - Math.min(share, 1.12) * ((CHART.base - CHART.top) / 1.12);
  const curve = (fructose_mm: number) =>
    Array.from({ length: 140 }, (_, k) => 0.1 + (span - 0.1) * (k / 139) ** 2)
      .map((mm) => `${x(mm).toFixed(1)},${y(figures({ ...bench, sugar_mm: mm, fructose_mm }).busy).toFixed(1)}`)
      .join(" ");
  const now = [x(Math.min(bench.sugar_mm, span)), y(shown.busy)] as const;
  const twice = 2 * bench.sugar_mm;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.enzyme.view_rate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_rate")}
        along={c("axis_sugar")}
        ticks={[0, span / 4, span / 2, (3 * span) / 4, span].map((mm) => ({
          x: x(mm),
          text: formatNumber(mm, 0, locale),
        }))}
      />
      <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke="currentColor" strokeDasharray="2 3" />
      <text x={CHART.right} y={y(1) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("limit")}
      </text>
      <text x={CHART.left - 4} y={y(1) + 3} fontSize={9} textAnchor="end" className="fill-current">
        1
      </text>
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(Math.min(span, shown.half_mm))}
        y2={y(Math.min(1, span / shown.half_mm))}
        stroke={hue(GLUCOSE_HUE)}
        strokeDasharray="5 3"
      />
      {bench.fructose_mm > 0 && <polyline points={curve(0)} fill="none" stroke="currentColor" strokeWidth={1} />}
      <polyline points={curve(bench.fructose_mm)} fill="none" stroke={hue(WORK_HUE)} strokeWidth={2.2} />
      {twice <= span && (
        <circle
          cx={x(twice)}
          cy={y(shown.busy * shown.doubled)}
          r={4}
          fill="var(--bg-surface-2)"
          stroke={hue(WORK_HUE)}
          strokeWidth={2}
        />
      )}
      <circle cx={now[0]} cy={now[1]} r={4.5} fill={hue(WORK_HUE)} />
      {counted !== null && (
        <path
          d={`M${now[0] - 4},${y(counted) - 4}l8,8m0,-8l-8,8`}
          stroke="currentColor"
          strokeWidth={1.6}
          fill="none"
          className="text-primary"
        />
      )}
    </svg>
  );
}

/** The trick's drawing: a row for every doubling of the sugar, in its own units. */
const ROWS = { width: 320, left: 48, right: 282, top: 30, step: 19, thick: 12 };
const DOUBLINGS = [2, 4, 8, 16, 32, 64, 128, 256] as const;

/**
 * Why more sugar stops helping: the time one helper takes per piece split, a
 * row for every doubling of the sugar; light the part with nothing in hand,
 * which halves from row to row, full the part with sugar in hand, which never
 * changes.
 */
export function TimeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.enzyme.time.${key}`);
  const rows = DOUBLINGS.map((sugar_mm) => ({ sugar_mm, f: figures({ sugar_mm, helpers: 1, fructose_mm: 0 }) }));
  const longest = rows[0].f.work_s + rows[0].f.wait_s;
  const wide = (s: number) => (s / longest) * (ROWS.right - ROWS.left);
  const height = ROWS.top + ROWS.step * rows.length + 4;
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${height}`}
      role="img"
      aria-label={t("experiments.enzyme.view_time")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={9} className="fill-current">
        <rect x={6} y={8} width={9} height={9} fill={hue(WORK_HUE)} />
        <text x={19} y={16}>
          {c("work")}
        </text>
        <rect x={166} y={8} width={9} height={9} fill={hue(WORK_HUE)} fillOpacity={0.2} stroke={hue(WORK_HUE)} />
        <text x={179} y={16}>
          {c("wait")}
        </text>
        {rows.map(({ sugar_mm, f }, k) => {
          const y = ROWS.top + k * ROWS.step;
          return (
            <g key={sugar_mm}>
              <text x={ROWS.left - 5} y={y + 9.5} textAnchor="end">
                {formatNumber(sugar_mm, 0, locale)} mM
              </text>
              <rect x={ROWS.left} y={y} width={wide(f.work_s)} height={ROWS.thick} fill={hue(WORK_HUE)} />
              <rect
                x={ROWS.left + wide(f.work_s)}
                y={y}
                width={wide(f.wait_s)}
                height={ROWS.thick}
                fill={hue(WORK_HUE)}
                fillOpacity={0.2}
                stroke={hue(WORK_HUE)}
              />
              <text x={ROWS.left + wide(f.work_s + f.wait_s) + 5} y={y + 9.5}>
                {formatNumber(f.work_s + f.wait_s, 2, locale)} s
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** The jars' chart ends here, minutes, as the paper of 2011 draws it. */
const LAST_MIN = 250;
/** The jars' curves end here, so that each one's sugar can stand to the right of its end. */
const JAR_RIGHT = 262;

/** Where the names stand: at their curves' ends, but never closer than a line of text. */
function apart(ends: readonly number[]) {
  const at: number[] = [];
  for (const end of ends) at.push(Math.max(end, (at.at(-1) ?? -Infinity) + 11));
  return at;
}

/**
 * The jars of 1913: the share of the sugar split over the minutes, five
 * solutions from 20.8 to 333 mM, the curves by the integral at one constant for
 * all of them, the dots as Michaelis and Menten measured them.
 */
export function JarView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.enzyme.jar.${key}`);
  const x = (min: number) => CHART.left + (min / LAST_MIN) * (JAR_RIGHT - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const curves = JARS.map(({ start_mm }) =>
    Array.from({ length: 400 }, (_, i) => 1 - (1 - i / 400) ** 4)
      .map((share) => [jarMinutes(start_mm, share), share] as const)
      .filter(([min]) => min <= LAST_MIN),
  );
  const names = apart(curves.map((curve) => y(curve[curve.length - 1][1])));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.enzyme.view_jar")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_share")}
        along={c("axis_time")}
        ticks={[0, 50, 100, 150, 200, 250].map((min) => ({ x: x(min), text: formatNumber(min, 0, locale) }))}
      />
      <text x={CHART.left - 4} y={y(1) + 3} fontSize={9} textAnchor="end" className="fill-current">
        100
      </text>
      <text x={CHART.left - 4} y={y(0.5) + 3} fontSize={9} textAnchor="end" className="fill-current">
        50
      </text>
      {JARS.map(({ start_mm, readings }, k) => {
        const curve = curves[k];
        const [endMin, endShare] = curve[curve.length - 1];
        return (
          <g key={start_mm}>
            <polyline
              points={curve.map(([min, share]) => `${x(min).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(k)}
              strokeWidth={1.6}
            />
            {readings
              .filter(([min]) => min <= LAST_MIN)
              .map(([min, share]) => (
                <circle key={min} cx={x(min)} cy={y(share)} r={2.6} fill={hue(k)} />
              ))}
            <line
              x1={x(endMin) + 1}
              y1={y(endShare)}
              x2={JAR_RIGHT + 9}
              y2={names[k]}
              stroke={hue(k)}
              strokeWidth={0.8}
            />
            <text x={JAR_RIGHT + 11} y={names[k] + 3} fontSize={8.5} className="fill-current">
              {formatNumber(start_mm, start_mm % 1 ? 1 : 0, locale)} mM
            </text>
          </g>
        );
      })}
    </svg>
  );
}
