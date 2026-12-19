/**
 * The drawings of when does the spark jump?: `SceneView` (the tube with its
 * discs, the supply and the pump), `CurveView` (the breakdown voltage over the
 * pressure in this gap) and `TrickView` (the ionizations an electron makes
 * across the gap, over p·d).
 *
 * Apart from `spark-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the pump, `spark-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/spark.ts`); how a discharge looks, a spark or a glow, is the
 * drawing's own, not a figure.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ATM_PA,
  breakdownV,
  fitted,
  freePaths,
  ionizations,
  leastPd,
  paschen1889,
  windowPd,
  type GasName,
  type SparkFigures,
  type Tube,
} from "./simulate/spark";
import { STAGE, VIEW_FRAME } from "./stage";

/** The glow's colour for each gas: the drawing's choice. */
const GLOW: Record<GasName, string> = {
  air: "#c084fc",
  nitrogen: "#f0abfc",
  argon: "#a78bfa",
  helium: "#fdba74",
  hydrogen: "#f472b6",
  co2: "#bfdbfe",
};
const SUPPLY_HUE = 1;
const NOW_HUE = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Where `v` falls between `lo` and `hi` on a logarithmic scale, 0 to 1. */
const logShare = (v: number, lo: number, hi: number) => Math.log(v / lo) / Math.log(hi / lo);

/** A voltage as a reader writes it: volts under a kilovolt, then kilovolts and megavolts. */
export function voltText(v: number, locale: string): string {
  if (v >= 1e6) return `${formatNumber(v / 1e6, 2, locale)} MV`;
  if (v >= 1000) return `${formatNumber(v / 1000, v >= 1e5 ? 0 : 2, locale)} kV`;
  return `${formatNumber(v, 0, locale)} V`;
}

/** A power of ten of volts as an axis's tick: 10 V, 1 kV, 1 MV, without decimals. */
function voltTick(v: number, locale: string): string {
  if (v >= 1e6) return `${formatNumber(v / 1e6, 0, locale)} MV`;
  if (v >= 1000) return `${formatNumber(v / 1000, 0, locale)} kV`;
  return `${formatNumber(v, 0, locale)} V`;
}

/** A pressure as a reader writes it: pascals under a kilopascal, then kilopascals. */
export function pressureText(p: number, locale: string): string {
  if (p >= 1000) return `${formatNumber(p / 1000, p >= 1e5 ? 1 : 2, locale)} kPa`;
  return `${formatNumber(p, p < 10 ? 2 : 1, locale)} Pa`;
}

/** The scene in its own units: the tube, its axis, the middle of the gap. */
const SCENE = { width: 400, height: 200, left: 34, right: 366, top: 58, bottom: 138, axis: 98, mid: 200 };

/** The gap drawn: 10 px at a millimetre to 160 px at 10 cm, on a logarithmic scale. */
const gapPx = (gapM: number) => 10 + 150 * clamp(logShare(gapM, 0.001, 0.1), 0, 1);

/** A step of a fixed pseudo-random sequence, so a spark's zigzag is the same each time it is drawn at a moment. */
const jitter = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

/** The discharge between the discs: a thin zigzag at a high pressure, widening into a glow that fills the tube as
 *  the gas thins (fully under 300 Pa, a spark alone over 30 kPa: the drawing's scale). */
function Discharge({
  x0,
  x1,
  pressurePa,
  gas,
  frame,
}: {
  x0: number;
  x1: number;
  pressurePa: number;
  gas: GasName;
  frame: number;
}) {
  const spread = clamp(1 - logShare(pressurePa, 300, 30_000), 0, 1);
  const inner = SCENE.bottom - SCENE.top - 8;
  const height = 4 + spread * (inner - 4);
  const color = GLOW[gas];
  const steps = 8;
  const zigzag = Array.from({ length: steps + 1 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = SCENE.axis + (i === 0 || i === steps ? 0 : jitter(frame * 31 + i) * 14 * (1 - spread));
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  // A glow fading out to its top and foot, not a block: an id of letters only, as url(#…) takes it.
  const fade = `spark-glow-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <g>
      <defs>
        <linearGradient id={fade} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor={color} stopOpacity={0.05} />
          <stop offset={0.5} stopColor={color} stopOpacity={0.35 + 0.35 * spread} />
          <stop offset={1} stopColor={color} stopOpacity={0.05} />
        </linearGradient>
      </defs>
      <rect x={x0} y={SCENE.axis - height / 2} width={x1 - x0} height={height} fill={`url(#${fade})`} />
      {spread < 1 && (
        <polyline points={zigzag} fill="none" stroke={color} strokeWidth={3 - 1.5 * spread} strokeLinejoin="round" />
      )}
    </g>
  );
}

/**
 * The tube from the side: two discs `d` apart on rods through its ends (the gap
 * drawn on a logarithmic scale), the supply above with its voltage, the pump
 * below with the pressure; between the discs, when the supply makes the gas
 * break down, the discharge in the gas's colour; the breakdown voltage now, or
 * "none" left of the wall.
 */
export function SceneView({ tube, shown, frame }: { tube: Tube; shown: SparkFigures; frame: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.spark.scene.${key}`);
  const half = gapPx(tube.gap_m) / 2;
  const [x0, x1] = [SCENE.mid - half, SCENE.mid + half];
  const rotor = (frame * 37) % 360;
  const breakdown = shown.breakdown_v === null ? s("never") : voltText(shown.breakdown_v, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spark.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={164} y={8} width={72} height={30} rx={4} fill="none" stroke="currentColor" />
      <text x={SCENE.mid} y={21} fontSize={9} textAnchor="middle" className="fill-current">
        {s("supply")}
      </text>
      <text x={SCENE.mid} y={33} fontSize={10} textAnchor="middle" className="fill-current">
        {voltText(tube.supply_v, locale)}
      </text>
      <path d={`M164,23 H22 V${SCENE.axis} H${x0}`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path d={`M236,23 H378 V${SCENE.axis} H${x1}`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.right - SCENE.left}
        height={SCENE.bottom - SCENE.top}
        rx={36}
        className="fill-current"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {shown.lit && <Discharge x0={x0} x1={x1} pressurePa={tube.pressure_pa} gas={tube.gas} frame={frame} />}
      <rect x={x0 - 5} y={SCENE.axis - 28} width={5} height={56} rx={1.5} className="fill-current" />
      <rect x={x1} y={SCENE.axis - 28} width={5} height={56} rx={1.5} className="fill-current" />
      <text x={SCENE.mid} y={SCENE.top - 6} fontSize={9} textAnchor="middle" className="fill-current">
        {`d = ${formatNumber(tube.gap_m * 100, 2, locale)} cm`}
      </text>
      <text x={SCENE.left + 6} y={SCENE.bottom + 14} fontSize={9} className="fill-current">
        {t(`experiments.spark.play.gases.${tube.gas}`)}
      </text>
      <path d={`M${SCENE.mid},${SCENE.bottom} V164`} stroke="currentColor" strokeWidth={4} strokeOpacity={0.5} />
      <circle cx={SCENE.mid} cy={180} r={14} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <g transform={`rotate(${rotor} ${SCENE.mid} 180)`}>
        <line x1={SCENE.mid - 10} y1={180} x2={SCENE.mid + 10} y2={180} stroke="currentColor" strokeWidth={1.5} />
        <line x1={SCENE.mid} y1={170} x2={SCENE.mid} y2={190} stroke="currentColor" strokeWidth={1.5} />
      </g>
      <text x={SCENE.mid + 22} y={178} fontSize={9} className="fill-current">
        {s("pump")}
      </text>
      <text x={SCENE.mid + 22} y={190} fontSize={10} className="fill-current">
        {`p = ${pressureText(tube.pressure_pa, locale)}`}
      </text>
      <text x={SCENE.mid - 22} y={178} fontSize={9} textAnchor="end" className="fill-current">
        {s("breakdown")}
      </text>
      <text x={SCENE.mid - 22} y={190} fontSize={10} textAnchor="end" className="fill-current">
        {breakdown}
      </text>
    </svg>
  );
}

/** A chart's frame in its own units. */
interface Frame {
  left: number;
  right: number;
  top: number;
  base: number;
}

/** A logarithmic axis pair: x and y from their values to the frame's units. */
function logAxes(frame: Frame, [xLo, xHi]: readonly [number, number], [yLo, yHi]: readonly [number, number]) {
  return {
    x: (v: number) => frame.left + logShare(v, xLo, xHi) * (frame.right - frame.left),
    y: (v: number) => frame.base - logShare(v, yLo, yHi) * (frame.base - frame.top),
  };
}

/** A power of ten as a tick's label: plain under a thousand, then 10³, 10⁴, …. */
function tickText(v: number, locale: string): string {
  const exponent = Math.round(Math.log10(v));
  if (exponent >= 3) return `10${"⁰¹²³⁴⁵⁶⁷⁸⁹"[exponent]}`;
  return formatNumber(v, exponent < 0 ? -exponent : 0, locale);
}

/** The ticks and grid of a log-log frame, labelled with the powers of ten in each range. */
function LogGrid({
  frame,
  xs,
  ys,
  axes,
  yText,
}: {
  frame: Frame;
  xs: number[];
  ys: number[];
  axes: ReturnType<typeof logAxes>;
  yText: (v: number) => string;
}) {
  const locale = useLocale();
  return (
    <g>
      {xs.map((v) => (
        <g key={`x${v}`}>
          <line
            x1={axes.x(v)}
            y1={frame.top}
            x2={axes.x(v)}
            y2={frame.base}
            stroke="currentColor"
            strokeOpacity={0.12}
          />
          <text x={axes.x(v)} y={frame.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
            {tickText(v, locale)}
          </text>
        </g>
      ))}
      {ys.map((v) => (
        <g key={`y${v}`}>
          <line
            x1={frame.left}
            y1={axes.y(v)}
            x2={frame.right}
            y2={axes.y(v)}
            stroke="currentColor"
            strokeOpacity={0.12}
          />
          <text x={frame.left - 4} y={axes.y(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {yText(v)}
          </text>
        </g>
      ))}
      <rect
        x={frame.left}
        y={frame.top}
        width={frame.right - frame.left}
        height={frame.base - frame.top}
        fill="none"
        stroke="currentColor"
      />
    </g>
  );
}

/** The curve's frame, and its ranges: pressure, Pa, and voltage, V. */
const CURVE: Frame & { width: number; height: number } = {
  width: 400,
  height: 250,
  left: 50,
  right: 388,
  top: 14,
  base: 214,
};
const CURVE_P = [0.1, 3e5] as const;
const CURVE_V = [10, 1e6] as const;
const CURVE_SAMPLES = 160;

/** The law's curve over the pressure in this gap, cut where it leaves the frame or the wall: runs of points, each
 *  marked as inside or outside the range of E/p the gas's constants were fitted over. */
function curveRuns(tube: Tube, axes: ReturnType<typeof logAxes>) {
  const runs: { fit: boolean; points: string[] }[] = [];
  let open = false;
  for (let i = 0; i <= CURVE_SAMPLES; i += 1) {
    const p = CURVE_P[0] * (CURVE_P[1] / CURVE_P[0]) ** (i / CURVE_SAMPLES);
    const pd = p * tube.gap_m;
    const v = breakdownV(tube.gas, tube.gamma, pd);
    if (v === null || v > CURVE_V[1] || v < CURVE_V[0]) {
      open = false;
      continue;
    }
    const fit = fitted(tube.gas, v / pd);
    const point = `${axes.x(p).toFixed(1)},${axes.y(v).toFixed(1)}`;
    const last = runs.at(-1);
    if (open && last && last.fit === fit) last.points.push(point);
    else {
      if (open && last) last.points.push(point);
      runs.push({ fit, points: [point] });
    }
    open = true;
  }
  return runs;
}

/**
 * The breakdown voltage over the pressure in this gap, both logarithmic: the
 * law's curve, solid where the gas's constants were fitted for the field, dashed
 * where it is drawn beyond them; the wall dotted; the measured least voltage as
 * a ring; for air Paschen's own sparks (1889) as dots and 3 kV/mm at normal
 * pressure as a cross; the supply as a line; the pressure now as a dot on the
 * curve, or an arrow at the top left of the wall.
 */
export function CurveView({ tube, shown }: { tube: Tube; shown: SparkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.spark.chart.${key}`);
  const axes = logAxes(CURVE, CURVE_P, CURVE_V);
  const inside = (p: number, v: number) => p >= CURVE_P[0] && p <= CURVE_P[1] && v >= CURVE_V[0] && v <= CURVE_V[1];
  const air = tube.gas === "air";
  const dots = air
    ? paschen1889()
        .map(([pd, v]) => [pd / tube.gap_m, v])
        .filter(([p, v]) => inside(p, v))
    : [];
  const supplyY = axes.y(clamp(tube.supply_v, CURVE_V[0], CURVE_V[1]));
  const wallX = axes.x(clamp(shown.wall_pa, CURVE_P[0], CURVE_P[1]));
  const nowX = axes.x(clamp(tube.pressure_pa, CURVE_P[0], CURVE_P[1]));
  const vb = shown.breakdown_v;
  return (
    <svg
      viewBox={`0 0 ${CURVE.width} ${CURVE.height}`}
      role="img"
      aria-label={t("experiments.spark.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <LogGrid
        frame={CURVE}
        xs={[0.1, 1, 10, 100, 1e3, 1e4, 1e5]}
        ys={[10, 100, 1e3, 1e4, 1e5, 1e6]}
        axes={axes}
        yText={(v) => voltTick(v, locale)}
      />
      <text x={CURVE.right} y={CURVE.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_p")}
      </text>
      <line x1={wallX} y1={CURVE.top} x2={wallX} y2={CURVE.base} stroke="currentColor" strokeDasharray="1 3" />
      <text x={wallX - 3} y={CURVE.base - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("wall")}
      </text>
      {curveRuns(tube, axes).map((run, i) => (
        <polyline
          key={i}
          points={run.points.join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray={run.fit ? undefined : "5 4"}
        />
      ))}
      {dots.map(([p, v], i) => (
        <circle key={i} cx={axes.x(p)} cy={axes.y(v)} r={2} className="fill-current" fillOpacity={0.6} />
      ))}
      {inside(shown.measured_least_pa, shown.measured_least_v) && (
        <circle
          cx={axes.x(shown.measured_least_pa)}
          cy={axes.y(shown.measured_least_v)}
          r={5}
          fill="none"
          stroke={hue(NOW_HUE)}
          strokeWidth={1.5}
        />
      )}
      {air && inside(ATM_PA, shown.rule_v) && (
        <text x={axes.x(ATM_PA)} y={axes.y(shown.rule_v) + 4} fontSize={11} textAnchor="middle" fill={hue(NOW_HUE)}>
          ×
        </text>
      )}
      <line x1={CURVE.left} y1={supplyY} x2={CURVE.right} y2={supplyY} stroke={hue(SUPPLY_HUE)} strokeDasharray="6 3" />
      <text x={CURVE.left + 4} y={supplyY - 4} fontSize={9} fill={hue(SUPPLY_HUE)}>
        {`${c("supply")} ${voltText(tube.supply_v, locale)}`}
      </text>
      {vb !== null && vb <= CURVE_V[1] ? (
        <circle cx={nowX} cy={axes.y(Math.max(vb, CURVE_V[0]))} r={5} fill={hue(NOW_HUE)} />
      ) : (
        <path d={`M${nowX},${CURVE.top + 12} l-5,-9 h10 Z`} fill={hue(NOW_HUE)} />
      )}
    </svg>
  );
}

/** The trick's frame, and its ranges: p·d, Pa·m, and counts across the gap. */
const TRICK: Frame & { width: number; height: number } = {
  width: 400,
  height: 240,
  left: 46,
  right: 388,
  top: 14,
  base: 204,
};
const TRICK_PD = [0.1, 1e4] as const;
const TRICK_N = [0.1, 1e5] as const;
const TRICK_SAMPLES = 160;

/**
 * The trick: across the gap, over p·d, both logarithmic, an electron's free
 * paths (a straight line, dashed) and the ionizations it makes at the supply's
 * voltage (the share of the paths long enough, a hump); the line of the
 * ionizations it takes, ``ln(1 + 1/γ)``; where the hump is over it, shaded, the
 * gap breaks down; the minimum's p·d dotted, and p·d now as a dot.
 */
export function TrickView({ tube }: { tube: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.spark.trick.${key}`, o);
  const axes = logAxes(TRICK, TRICK_PD, TRICK_N);
  const k = Math.log(1 + 1 / tube.gamma);
  const pds = Array.from(
    { length: TRICK_SAMPLES + 1 },
    (_, i) => TRICK_PD[0] * (TRICK_PD[1] / TRICK_PD[0]) ** (i / TRICK_SAMPLES),
  );
  const line = (f: (pd: number) => number) =>
    pds
      .map((pd) => [pd, f(pd)])
      .filter(([, n]) => n >= TRICK_N[0] && n <= TRICK_N[1])
      .map(([pd, n]) => `${axes.x(pd).toFixed(1)},${axes.y(n).toFixed(1)}`)
      .join(" ");
  const window = windowPd(tube.gas, tube.gamma, tube.supply_v);
  const band = window && [axes.x(clamp(window[0], ...TRICK_PD)), axes.x(clamp(window[1], ...TRICK_PD))];
  const pd = tube.pressure_pa * tube.gap_m;
  const now = ionizations(tube.gas, pd, tube.supply_v);
  const nowX = axes.x(clamp(pd, ...TRICK_PD));
  const leastX = axes.x(clamp(leastPd(tube.gas, tube.gamma), ...TRICK_PD));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.spark.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {band && (
        <rect
          x={band[0]}
          y={TRICK.top}
          width={band[1] - band[0]}
          height={TRICK.base - TRICK.top}
          fill={hue(SUPPLY_HUE)}
          fillOpacity={0.12}
        />
      )}
      <LogGrid
        frame={TRICK}
        xs={[0.1, 1, 10, 100, 1e3, 1e4]}
        ys={[0.1, 1, 10, 100, 1e3, 1e4, 1e5]}
        axes={axes}
        yText={(v) => tickText(v, locale)}
      />
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_pd")}
      </text>
      <line x1={leastX} y1={TRICK.top} x2={leastX} y2={TRICK.base} stroke="currentColor" strokeDasharray="1 3" />
      <line
        x1={TRICK.left}
        y1={axes.y(k)}
        x2={TRICK.right}
        y2={axes.y(k)}
        stroke={hue(NOW_HUE)}
        strokeDasharray="6 3"
      />
      <text x={TRICK.right - 4} y={axes.y(k) - 4} fontSize={9} textAnchor="end" fill={hue(NOW_HUE)}>
        {c("needed", { k: formatNumber(k, 1, locale) })}
      </text>
      <polyline points={line((x) => freePaths(tube.gas, x))} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <text
        x={axes.x(300)}
        y={axes.y(freePaths(tube.gas, 300)) - 8}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {c("paths")}
      </text>
      <polyline
        points={line((x) => ionizations(tube.gas, x, tube.supply_v))}
        fill="none"
        stroke={hue(SUPPLY_HUE)}
        strokeWidth={2}
      />
      <text x={TRICK.left + 4} y={TRICK.top + 12} fontSize={9} fill={hue(SUPPLY_HUE)}>
        {c("ions", { v: voltText(tube.supply_v, locale) })}
      </text>
      <circle cx={nowX} cy={axes.y(clamp(now, ...TRICK_N))} r={4.5} fill={hue(NOW_HUE)} />
    </svg>
  );
}
