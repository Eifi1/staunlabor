/**
 * The drawings of the page on where the air has gone: `SceneView`, `SpeedChart`, `TimeChart`, and how they and the page write
 * very large numbers and times (`amount`, `duration`).
 *
 * Apart from `airless-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `airless-sections.tsx` the text below it. Every height, speed and time drawn is the port's (`simulate/airless.ts`); the
 * direction a molecule is drawn in is the picture's.
 */

import { useTranslation } from "react-i18next";
import { superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AGE_YEARS, type Gas, type GasFigures } from "./simulate/airless";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene is space, dark in the light appearance too. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
const ROCK = "rgb(150 150 162)";
const BACK = "rgb(110 170 245)";
const GONE = "rgb(245 160 70)";

const GAS_HUE = 1;
const GONE_HUE = 2;
const AGE_HUE = 3;

/** A number too large to write out, in parts: a value, its digits, and the power of ten behind it, if any. */
interface Amount {
  value: number;
  digits: number;
  times: string;
}

/** Ten to the power of `log10`, to two digits; from a million on with a power of ten. */
export function amount(log10: number): Amount {
  if (log10 < 6) {
    const value = Number((10 ** log10).toPrecision(2));
    return { value, digits: value >= 10 ? 0 : value >= 1 ? 1 : 2, times: "" };
  }
  const power = Math.floor(log10);
  const value = Number((10 ** (log10 - power)).toPrecision(2));
  // 9.96 rounds to 10: the next power.
  const [mantissa, exponent] = value >= 10 ? [value / 10, power + 1] : [value, power];
  return { value: mantissa, digits: 1, times: `· 10${superscriptNumber(exponent)}` };
}

const HOURS_LOG10 = Math.log10(8766);
const DAYS_LOG10 = Math.log10(365.25);

/** A time given as the logarithm of its years, in the unit it is best said in: hours to two days, days to two years. */
export function duration(yearsLog10: number): Amount & { unit: "hours" | "days" | "years" } {
  if (yearsLog10 + HOURS_LOG10 < Math.log10(48)) return { ...amount(yearsLog10 + HOURS_LOG10), unit: "hours" };
  if (yearsLog10 < Math.log10(2)) return { ...amount(yearsLog10 + DAYS_LOG10), unit: "days" };
  return { ...amount(yearsLog10), unit: "years" };
}

/** An `Amount` as one word, its spaces kept together. */
export const spell = ({ value, digits, times }: Amount, locale: string) =>
  `${formatNumber(value, digits, locale)}${times && ` ${times}`}`.replaceAll(" ", "\u00a0");

/** The scene in its own units: the world, how far out a molecule is drawn, and the numbers' column on the left. */
const SCENE = { width: 640, height: 330, x: 458, y: 165, world: 46, edge: 148, left: 20 };
/** The molecules go round the world in this step, so that the fast ones do not stand side by side. */
const STRIDE = 17;

/** One molecule: a line as long as it would fly high; an arrow if it never returns. */
function Flight({ index, count, high }: { index: number; count: number; high: number | null }) {
  const turn = (((index * STRIDE) % count) * 360) / count;
  const start = SCENE.world;
  const end = high === null ? SCENE.edge : Math.min(SCENE.edge, start * (1 + high));
  const colour = high === null ? GONE : BACK;
  return (
    <g transform={`rotate(${turn.toFixed(1)})`} stroke={colour} fill={colour}>
      <line x1={start} y1={0} x2={end} y2={0} strokeWidth={2.5} />
      {high === null ? (
        <polygon points={`${end},-5 ${end + 10},0 ${end},5`} stroke="none" />
      ) : (
        <circle cx={end} cy={0} r={2.5} stroke="none" />
      )}
    </g>
  );
}

/** A world and forty molecules of the gas, each as high as it would fly straight up, beside them the speeds. */
export function SceneView({ gas, shown }: { gas: Gas; shown: GasFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const word = (key: string, o?: Record<string, string>) => t(`experiments.airless.scene.${key}`, o);
  const lines = [
    { key: "kelvin", value: `${formatNumber(gas.kelvin, 0, locale)} K` },
    { key: "needed", value: `${formatNumber(gas.escape_km_s, 2, locale)} km/s` },
    { key: "usual", value: `${formatNumber(shown.probable_km_s, 2, locale)} km/s` },
    { key: "enough", value: word("one_in", { count: spell(amount(-shown.share_log10), locale) }) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.airless.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={DARK} />
      <g transform={`translate(${SCENE.x} ${SCENE.y})`}>
        <circle r={SCENE.world} fill={ROCK} />
        {shown.rises.map((high, index) => (
          <Flight key={index} index={index} count={shown.rises.length} high={high} />
        ))}
      </g>
      {lines.map(({ key, value }, i) => (
        <g key={key} fill={PALE}>
          <text x={SCENE.left} y={44 + 70 * i} fontSize={17}>
            {word(key)}
          </text>
          <text x={SCENE.left} y={70 + 70 * i} fontSize={22} fontWeight={600}>
            {value}
          </text>
        </g>
      ))}
    </svg>
  );
}

const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;
const hold = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

const SPEED = { width: 340, height: 200, left: 16, right: 326, top: 42, base: 160 };

/** The speeds' marks on the axis: at most seven, at round numbers. */
function speedTicks(end: number): number[] {
  const step = [0.5, 1, 2, 5].find((s) => end / s <= 7) ?? 5;
  return Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step);
}

/** The part of the speeds' curve beyond the escape speed, begun on the escape speed itself. */
function beyond(curve: [number, number][], escape: number): [number, number][] {
  const from = curve.findIndex(([v]) => v > escape);
  if (from < 1) return [];
  const [[v0, h0], [v1, h1]] = [curve[from - 1], curve[from]];
  return [[escape, h0 + ((h1 - h0) * (escape - v0)) / (v1 - v0)], ...curve.slice(from)];
}

/** How frequent each speed is in the gas, and the speed it takes to leave. */
export function SpeedChart({ gas, shown }: { gas: Gas; shown: GasFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = SPEED;
  const word = (key: string) => t(`experiments.airless.speeds.${key}`);
  const end = Math.max(1.15 * gas.escape_km_s, shown.curve[shown.curve.length - 1][0]);
  const x = (v: number) => left + (v / end) * (right - left);
  const path = (points: [number, number][]) =>
    points.map(([v, h]) => `${x(v).toFixed(1)},${(base - h * (base - top)).toFixed(1)}`).join(" ");
  const fast = beyond(shown.curve, gas.escape_km_s);
  const line = x(gas.escape_km_s);
  return (
    <svg
      viewBox={`0 0 ${SPEED.width} ${SPEED.height}`}
      role="img"
      aria-label={t("experiments.airless.view_speeds")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {fast.length > 0 && (
        <polygon
          points={`${line.toFixed(1)},${base} ${path(fast)} ${x(fast[fast.length - 1][0]).toFixed(1)},${base}`}
          fill={hue(GONE_HUE)}
          fillOpacity={0.45}
        />
      )}
      <polyline points={path(shown.curve)} fill="none" stroke={hue(GAS_HUE)} strokeWidth={2} />
      <line x1={line} y1={top - 6} x2={line} y2={base} stroke={hue(GONE_HUE)} strokeWidth={2} />
      <g fontSize={10} className="fill-current">
        <path d={`M${left},${base} H${right}`} stroke="currentColor" />
        {speedTicks(end).map((v) => (
          <text key={v} x={x(v)} y={base + 14} textAnchor="middle">
            {formatSig(v, locale)}
          </text>
        ))}
        <text x={left - 8} y={14}>
          {word("up")}
        </text>
        <text x={right} y={SPEED.height - 8} textAnchor="end">
          {word("along")}
        </text>
        <text x={hold(line, left + 60, right - 60)} y={top - 11} textAnchor="middle">
          {word("escape")}
        </text>
      </g>
    </svg>
  );
}

/** The times' chart: logarithms of years from an hour to beyond the Solar System's age. */
const TIMES = { width: 340, height: 236, left: 78, right: 326, top: 26, base: 186, low: -4.5, high: 12 };
const timeY = (log10: number) =>
  TIMES.base - ((hold(log10, TIMES.low, TIMES.high) - TIMES.low) / (TIMES.high - TIMES.low)) * (TIMES.base - TIMES.top);
const massX = (u: number) => TIMES.left + ((u - 1) / 43.01) * (TIMES.right - TIMES.left);
const TIME_MARKS = [
  { key: "hour", at: -HOURS_LOG10 },
  { key: "year", at: 0 },
  { key: "thousand", at: 3 },
  { key: "million", at: 6 },
  { key: "billion", at: 9 },
] as const;
const GAS_MARKS = [
  { name: "H", u: 1.008 },
  { name: "He", u: 4.0026 },
  { name: "H₂O", u: 18.015 },
  { name: "N₂", u: 28.014 },
  { name: "Ar", u: 39.948 },
] as const;

/** The line of times, cut where it leaves the chart at the top. */
function timeLine(points: [number, number][]): string {
  const out = points.findIndex(([, years]) => years > TIMES.high);
  const kept = out < 0 ? points : points.slice(0, out);
  if (out > 0) {
    const [[u0, y0], [u1, y1]] = [points[out - 1], points[out]];
    kept.push([u0 + ((u1 - u0) * (TIMES.high - y0)) / (y1 - y0), TIMES.high]);
  }
  return kept.map(([u, years]) => `${massX(u).toFixed(1)},${timeY(years).toFixed(1)}`).join(" ");
}

/** How long the outermost layer would last at this place, for every mass of a molecule. */
export function TimeChart({ gas, shown }: { gas: Gas; shown: GasFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = TIMES;
  const word = (key: string) => t(`experiments.airless.times.${key}`);
  const age = timeY(Math.log10(AGE_YEARS));
  return (
    <svg
      viewBox={`0 0 ${TIMES.width} ${TIMES.height}`}
      role="img"
      aria-label={t("experiments.airless.view_times")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={age} x2={right} y2={age} stroke={hue(AGE_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      <polyline points={timeLine(shown.by_mass)} fill="none" stroke={hue(GAS_HUE)} strokeWidth={2} />
      <g fontSize={10} className="fill-current">
        <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
        {TIME_MARKS.map(({ key, at }) => (
          <text key={key} x={left - 5} y={timeY(at) + 3} textAnchor="end">
            {word(key)}
          </text>
        ))}
        {GAS_MARKS.map(({ name, u }) => (
          <text key={name} x={massX(u)} y={base + 14} textAnchor="middle">
            {name}
          </text>
        ))}
        <text x={6} y={13}>
          {word("up")}
        </text>
        <text x={right} y={TIMES.height - 10} textAnchor="end">
          {word("along")}
        </text>
        <text x={massX(23)} y={age - 5} textAnchor="middle" style={HALO}>
          {word("age")}
        </text>
      </g>
      <circle
        cx={massX(gas.mass_u)}
        cy={timeY(shown.years_log10)}
        r={5.5}
        fill="none"
        stroke={hue(GONE_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}
