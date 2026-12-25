/**
 * The drawings of the space junk's page: `SceneView`, `TimeChart`, `ThresholdChart`. The page (`spacejunk-page.tsx`)
 * holds the state and the play, `spacejunk-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/spacejunk.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ALTITUDE_KM, BAND_KM, critical, fragmentsAfter, YEARS, type Shell } from "./simulate/spacejunk";
import { STAGE, VIEW_FRAME } from "./stage";

const SATELLITE_HUE = 0;
const JUNK_HUE = 4;

/** The scene in its own units: the Earth's middle and radius, the band round it, the words' left edge. */
const SCENE = { width: 560, height: 290, cx: 165, cy: 145, earth: 82, inner: 98, outer: 138, words: 336 };
/** One dot stands for so many things, the least of these that leaves at most `SATELLITE_DOTS` satellites. */
const PER_DOT = [1, 2, 5, 10, 20, 50, 100, 200] as const;
const SATELLITE_DOTS = 100;
const JUNK_DOTS = 600;
/** The years in which a drawn dot goes round once, the drawing's own: a real one takes some hundred minutes. */
const ROUND_YEARS = 400;
const TURN = 2 * Math.PI;

/** A number from 0 to 1 for dot `k`, always the same one, with no pattern from dot to dot: evenly stepped places
 *  would line up in stripes. */
function scattered(k: number, salt: number): number {
  let h = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

/** The dots' places as one path of points: each on a circle of its own in the band, some one way round, some the
 *  other, some faster. `seed` keeps the satellites' places apart from the junk's. */
function dotsPath(count: number, year: number, seed: number): string {
  let path = "";
  for (let k = 1; k <= count; k += 1) {
    const r = SCENE.inner + 3 + scattered(k, seed) * (SCENE.outer - SCENE.inner - 6);
    const way = k % 2 === 0 ? 1 : -1;
    const pace = 0.8 + 0.4 * scattered(k, seed + 1);
    const angle = TURN * (scattered(k, seed + 2) + (way * pace * year) / ROUND_YEARS);
    path += `M${(SCENE.cx + r * Math.cos(angle)).toFixed(1)},${(SCENE.cy + r * Math.sin(angle)).toFixed(1)}h0`;
  }
  return path;
}

/** A jagged star where two satellites have just met. */
function Crash() {
  const hue = useChartHue();
  const at = { x: SCENE.cx + 84, y: SCENE.cy - 84 };
  const points = Array.from({ length: 16 }, (_, k) => {
    const r = k % 2 === 0 ? 22 : 9;
    return `${(at.x + r * Math.cos((TURN * k) / 16)).toFixed(1)},${(at.y + r * Math.sin((TURN * k) / 16)).toFixed(1)}`;
  }).join(" ");
  return <polygon points={points} fill={hue(JUNK_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />;
}

/**
 * The Earth from outside with the band round it, drawn far too thick: satellites as large dots, heavy fragments as small
 * ones, both to the same count a dot; beside it the year, the two numbers and what a dot stands for.
 */
export function SceneView({ shell, year, crashed }: { shell: Shell; year: number; crashed: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number) => formatNumber(v, 0, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.spacejunk.scene.${key}`, values);
  const perDot = PER_DOT.find((each) => shell.satellites / each <= SATELLITE_DOTS) ?? 200;
  const satellites = Math.round(shell.satellites / perDot);
  const junk = Math.min(JUNK_DOTS, Math.round(shell.fragments / perDot));
  const { cx, cy, words } = SCENE;
  const lines: [number, string, string, number][] = [
    [128, "satellites", n(shell.satellites), 7],
    [178, "fragments", shell.fragments > 1e6 ? s("over") : n(shell.fragments), 4],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spacejunk.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle
        cx={cx}
        cy={cy}
        r={(SCENE.inner + SCENE.outer) / 2}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.12}
        strokeWidth={SCENE.outer - SCENE.inner}
      />
      <circle cx={cx} cy={cy} r={SCENE.earth} className="fill-current" fillOpacity={0.3} stroke="currentColor" />
      <text x={cx} y={cy + 5} fontSize={14} textAnchor="middle" style={{ fill: "var(--text-primary)" }}>
        {s("earth")}
      </text>
      <path d={dotsPath(junk, year, 11)} stroke={hue(JUNK_HUE)} strokeWidth={3} strokeLinecap="round" />
      <path d={dotsPath(satellites, year, 1)} stroke={hue(SATELLITE_HUE)} strokeWidth={6} strokeLinecap="round" />
      {crashed && <Crash />}
      <text x={words} y={48} fontSize={22} fontWeight={600} style={{ fill: "var(--text-primary)" }}>
        {s("year", { year: String(Math.round(year)) })}
      </text>
      <text x={words} y={72} fontSize={13} className="fill-current">
        {s("height", { from: n(shell.altitude_km), to: n(shell.altitude_km + BAND_KM) })}
      </text>
      {lines.map(([y, key, value, r]) => (
        <g key={key}>
          <circle cx={words + 7} cy={y - 5} r={r} fill={hue(key === "satellites" ? SATELLITE_HUE : JUNK_HUE)} />
          <text x={words + 22} y={y} fontSize={18} fontWeight={600} style={{ fill: "var(--text-primary)" }}>
            {value}
          </text>
          <text x={words + 22} y={y + 17} fontSize={13} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
      <text x={words} y={236} fontSize={13} className="fill-current">
        {s("per_dot", { n: n(perDot) })}
      </text>
    </svg>
  );
}

/** A stretch of the page's history: from this year on the band was this, its fragments those at the stretch's start. */
export interface Stretch {
  year: number;
  shell: Shell;
}

const CHART = { width: 340, height: 188, left: 54, right: 326, base: 152, top: 28 };
/** The highest the chart goes for a band with no ceiling: there the curve leaves it at the top. */
const CHART_MOST = 20_000;

/** The next 1, 2 or 5 with naughts from `v` up. */
function roundUp(v: number): number {
  const ten = 10 ** Math.floor(Math.log10(v));
  return ten * ([1, 2, 5].find((m) => m * ten >= v) ?? 10);
}

/** A stretch's years from `from` to `to` as the curve's points. */
function stretchPoints({ year, shell }: Stretch, from: number, to: number): [number, number][] {
  const count = Math.max(1, Math.ceil((to - from) / 10));
  return Array.from({ length: count + 1 }, (_, k) => {
    // The last one is `to` itself: a rounding over it would leave the thousand years.
    const at = k === count ? to : from + ((to - from) * k) / count;
    return [at, fragmentsAfter(shell, at - year)];
  });
}

/**
 * The fragments over a thousand years: what has been as a line, what would come if nothing were changed any more dashed,
 * and the ceiling, where there is one within the chart.
 */
export function TimeChart({ history, year, ceiling }: { history: Stretch[]; year: number; ceiling: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number) => formatNumber(v, 0, locale);
  const last = history[history.length - 1];
  const past = history.flatMap((one, k) => stretchPoints(one, one.year, history[k + 1]?.year ?? year));
  const future = stretchPoints(last, year, YEARS);
  const most = Math.max(10, ...past.map(([, v]) => v), ...future.map(([, v]) => v));
  const top = roundUp(ceiling === null ? Math.min(most, CHART_MOST) : most);
  const now = future[0][1];
  const x = (at: number) => CHART.left + (at / YEARS) * (CHART.right - CHART.left);
  // Far over the top is as good as over it, and keeps the numbers in the drawing short.
  const y = (v: number) => CHART.base - (Math.min(v, 3 * top) / top) * (CHART.base - CHART.top);
  const line = (points: [number, number][]) =>
    points.map(([at, v]) => `${x(at).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const inside = ceiling !== null && ceiling <= top;
  // The ceiling's word on the side the curve does not come from, left out where the axis is too near.
  const above = inside && now <= ceiling;
  const worded = inside && (above ? y(ceiling) > CHART.top + 12 : y(ceiling) < CHART.base - 14);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spacejunk.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        <clipPath id="spacejunk-chart">
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top + 1} />
        </clipPath>
      </defs>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {inside && (
        <line
          x1={CHART.left}
          y1={y(ceiling)}
          x2={CHART.right}
          y2={y(ceiling)}
          stroke="currentColor"
          strokeDasharray="2 3"
        />
      )}
      <g clipPath="url(#spacejunk-chart)" fill="none" stroke={hue(JUNK_HUE)}>
        <polyline points={line(future)} strokeWidth={1.5} strokeDasharray="5 4" />
        <polyline points={line(past)} strokeWidth={2.5} />
      </g>
      {now <= top && <circle cx={x(year)} cy={y(now)} r={4.5} fill={hue(JUNK_HUE)} />}
      {worded && (
        <text
          x={CHART.right}
          y={y(ceiling) + (above ? -5 : 12)}
          fontSize={10}
          textAnchor="end"
          style={{ fill: "var(--text-primary)" }}
        >
          {t("experiments.spacejunk.chart.ceiling", { n: n(ceiling) })}
        </text>
      )}
      <text x={CHART.left - 5} y={CHART.base} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left - 5} y={CHART.top + 8} fontSize={10} textAnchor="end" className="fill-current">
        {n(top)}
      </text>
      {[0, 500, 1000].map((at) => (
        <text
          key={at}
          x={x(at)}
          y={CHART.base + 15}
          fontSize={10}
          textAnchor={at === YEARS ? "end" : "middle"}
          className="fill-current"
        >
          {n(at)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.spacejunk.chart.axis_years")}
      </text>
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.spacejunk.chart.axis_junk")}
      </text>
    </svg>
  );
}

const LIMIT = { width: 340, height: 220, left: 54, right: 326, base: 182, top: 28, low: 2, high: 5 };

/**
 * The number of satellites from which the junk runs away, over the height, on a scale of powers of ten: over the curve
 * no ceiling, under it one; and the band given, as a dot.
 */
export function ThresholdChart({ shell }: { shell: Shell }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number) => formatNumber(v, 0, locale);
  const c = (key: string, values?: Record<string, string>) => t(`experiments.spacejunk.limit.${key}`, values);
  const [from, to] = ALTITUDE_KM;
  const x = (km: number) => LIMIT.left + ((km - from) / (to - from)) * (LIMIT.right - LIMIT.left);
  const y = (count: number) =>
    LIMIT.base - ((Math.log10(count) - LIMIT.low) / (LIMIT.high - LIMIT.low)) * (LIMIT.base - LIMIT.top);
  const curve = Array.from({ length: 51 }, (_, k) => from + (k * (to - from)) / 50)
    .map((km) => `${x(km).toFixed(1)},${y(critical(km, shell.fleet)).toFixed(1)}`)
    .join(" ");
  const dot = { x: x(shell.altitude_km), y: y(shell.satellites) };
  return (
    <svg
      viewBox={`0 0 ${LIMIT.width} ${LIMIT.height}`}
      role="img"
      aria-label={t("experiments.spacejunk.view_limit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${LIMIT.left},${LIMIT.top} ${curve} ${LIMIT.right},${LIMIT.top}`}
        fill={hue(JUNK_HUE)}
        fillOpacity={0.14}
      />
      {[2, 3, 4, 5].map((power) => (
        <g key={power}>
          <line
            x1={LIMIT.left}
            y1={y(10 ** power)}
            x2={LIMIT.right}
            y2={y(10 ** power)}
            stroke="currentColor"
            strokeOpacity={power === LIMIT.low ? 1 : 0.25}
          />
          <text x={LIMIT.left - 5} y={y(10 ** power) + 4} fontSize={10} textAnchor="end" className="fill-current">
            {n(10 ** power)}
          </text>
        </g>
      ))}
      <polyline points={curve} fill="none" stroke={hue(JUNK_HUE)} strokeWidth={2.5} />
      <text x={LIMIT.right - 8} y={62} fontSize={12} textAnchor="end" style={{ fill: "var(--text-primary)" }}>
        {c("over")}
      </text>
      <text x={LIMIT.left + 10} y={168} fontSize={12} style={{ fill: "var(--text-primary)" }}>
        {c("under")}
      </text>
      <circle cx={dot.x} cy={dot.y} r={4.5} fill={hue(SATELLITE_HUE)} />
      <line x1={dot.x} y1={dot.y - 5} x2={dot.x} y2={dot.y - 20} stroke="currentColor" />
      <text x={LIMIT.right} y={dot.y - 24} fontSize={10} textAnchor="end" style={{ fill: "var(--text-primary)" }}>
        {c("dot", { n: n(shell.satellites) })}
      </text>
      {[500, 600, 700, 800, 900, 1000].map((km) => (
        <text
          key={km}
          x={x(km)}
          y={LIMIT.base + 15}
          fontSize={10}
          textAnchor={km === to ? "end" : "middle"}
          className="fill-current"
        >
          {n(km)}
        </text>
      ))}
      <text x={LIMIT.right} y={LIMIT.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_height")}
      </text>
      <text x={6} y={14} fontSize={10} className="fill-current">
        {c("axis_satellites")}
      </text>
    </svg>
  );
}
