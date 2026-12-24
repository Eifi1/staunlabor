/**
 * The drawings of the grain in the brine: `GrainView`, `HillChart`, `WaitChart`.
 *
 * Apart from `crystalgrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `crystalgrow-sections.tsx` the text below it, and this file
 * the drawings. Every size, energy and time is the port's (`simulate/crystalgrow.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANCHOR_TIMES, energyKt, waitLog10S, type CrystalFigures, type Setup } from "./simulate/crystalgrow";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the two kinds of ions, and the curves. */
const SODIUM_HUE = 2;
const CHLORIDE_HUE = 4;
const CURVE_HUE = 1;

/** The scene: the jar with a litre's 160 units of water, the magnifier, the lines of words under them. */
const SCENE = { width: 570, height: 300, title: 18, lines: [272, 291] } as const;
const JAR = { left: 35, right: 185, top: 62, water: 88, floor: 248, cubes: 14 } as const;
const LENS = { x: 390, y: 140, r: 112 } as const;
/** Where in the jar the magnifier looks. */
const SPOT = { x: 128, y: 170, r: 4 } as const;
/** An ion to its neighbour in rock salt, nm: half the lattice's 0.564. Drawn one by one from this many units on. */
const ION_NM = 0.28201;
const ION_LEAST = 4;

/** The jar's crystals: a row of cubes on the floor whose volume against the water is the salt's that came out. */
function Crystals({ height }: { height: number }) {
  const hue = useChartHue();
  const width = (JAR.right - JAR.left) / JAR.cubes;
  if (height <= 0) return null;
  return (
    <g fill={hue(CHLORIDE_HUE)} stroke="currentColor" strokeWidth={0.7}>
      {Array.from({ length: JAR.cubes }, (_, i) => {
        const tall = height * (i % 2 === 0 ? 1.2 : 0.8);
        return <rect key={i} x={JAR.left + i * width} y={JAR.floor - tall} width={width} height={tall} />;
      })}
    </g>
  );
}

function Jar({ pile }: { pile: number }) {
  const hue = useChartHue();
  const { left, right, top, water, floor } = JAR;
  return (
    <g>
      <rect x={left} y={water} width={right - left} height={floor - water} fill={hue(SODIUM_HUE)} fillOpacity={0.14} />
      <line x1={left} y1={water} x2={right} y2={water} stroke={hue(SODIUM_HUE)} strokeWidth={1.5} />
      <Crystals height={pile * (floor - water)} />
      <path
        d={`M${left} ${top}V${floor}H${right}V${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** The grain cut through its middle: a square an ion, the two kinds in turn; a plain disc where they would be specks. */
function Grain({ radius, ion }: { radius: number; ion: number }) {
  const hue = useChartHue();
  if (radius <= 0) return null;
  if (ion < ION_LEAST) return <circle cx={LENS.x} cy={LENS.y} r={radius} fill={hue(CHLORIDE_HUE)} />;
  const most = Math.floor(radius / ion);
  const paths = ["", ""];
  for (let i = -most; i <= most; i += 1) {
    for (let j = -most; j <= most; j += 1) {
      if (Math.hypot(i, j) * ion > radius) continue;
      const x = (LENS.x + (i - 0.45) * ion).toFixed(1);
      const y = (LENS.y + (j - 0.45) * ion).toFixed(1);
      const side = (0.9 * ion).toFixed(1);
      paths[Math.abs(i + j) % 2] += `M${x} ${y}h${side}v${side}h-${side}z`;
    }
  }
  return (
    <g>
      <path d={paths[0]} fill={hue(SODIUM_HUE)} />
      <path d={paths[1]} fill={hue(CHLORIDE_HUE)} />
    </g>
  );
}

/**
 * The jar on the left, the grain under the magnifier on the right, the critical size dashed around
 * its middle. `settled` is how much of the salt that is too much has come out, 0 to 1.
 */
export function GrainView({ setup, shown, settled }: { setup: Setup; shown: CrystalFigures; settled: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.crystalgrow.scene.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const scale = LENS.r / shown.view_nm;
  const critical = shown.critical_nm * scale;
  const words = [
    { x: 105, y: SCENE.title, text: w("jar"), bold: true },
    { x: LENS.x, y: SCENE.title, text: w("lens"), bold: true },
    { x: 105, y: SCENE.lines[0], text: w("dissolved", { times: n(setup.times - (setup.times - 1) * settled, 2) }) },
    { x: 105, y: SCENE.lines[1], text: w("out", { percent: n(100 * settled, 0) }) },
    { x: LENS.x, y: SCENE.lines[0], text: w("grain", { r: n(shown.radius_nm, 2) }) },
    { x: LENS.x, y: SCENE.lines[1], text: w("critical", { r: n(shown.critical_nm, 2) }) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.crystalgrow.view_grain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Jar pile={(shown.crystals_ml / setup.water_ml) * settled} />
      <g stroke="currentColor" strokeOpacity={0.5}>
        <line x1={SPOT.x} y1={SPOT.y - SPOT.r} x2={LENS.x - 30} y2={LENS.y - LENS.r + 4} />
        <line x1={SPOT.x} y1={SPOT.y + SPOT.r} x2={LENS.x - 30} y2={LENS.y + LENS.r - 4} />
      </g>
      <circle cx={SPOT.x} cy={SPOT.y} r={SPOT.r} fill="var(--bg-surface-2)" stroke="currentColor" />
      <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="var(--bg-surface-2)" />
      <Grain radius={shown.radius_nm * scale} ion={ION_NM * scale} />
      <circle cx={LENS.x} cy={LENS.y} r={critical} fill="none" stroke="var(--bg-surface-2)" strokeWidth={4} />
      <circle
        cx={LENS.x}
        cy={LENS.y}
        r={critical}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="none" stroke="currentColor" strokeWidth={3} />
      {words.map((word) => (
        <text
          key={word.text}
          x={word.x}
          y={word.y}
          fontSize={13}
          fontWeight={word.bold ? 600 : 400}
          textAnchor="middle"
          className="fill-current"
        >
          {word.text}
        </text>
      ))}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 184, left: 38, right: 308, top: 24, base: 156 } as const;
const STEPS = 80;

/** The hill: from naught to 1.7 critical radii, from 1.2 hills below to one above. */
const HILL = { across: 1.7, low: -1.2, high: 1.05 } as const;

/** What a grain costs in energy over its radius: uphill to the critical size, downhill beyond; the dot is the grain. */
export function HillChart({ setup, shown }: { setup: Setup; shown: CrystalFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.crystalgrow.hill.${key}`);
  const x = (part: number) => CHART.left + (part / HILL.across) * (CHART.right - CHART.left);
  const y = (part: number) => CHART.top + ((HILL.high - part) / (HILL.high - HILL.low)) * (CHART.base - CHART.top);
  const height = (part: number) => energyKt(setup.times, part * shown.critical_nm) / shown.barrier_kt;
  const curve = Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS) * HILL.across)
    .map((part) => `${x(part).toFixed(1)},${y(height(part)).toFixed(1)}`)
    .join(" ");
  // A grain past the chart's edge stands on the edge.
  const now = Math.min(HILL.across, shown.radius_nm / shown.critical_nm);
  const spent = now < HILL.across ? shown.energy_kt / shown.barrier_kt : height(now);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.crystalgrow.view_hill")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={x(1)} y1={y(1)} x2={x(1)} y2={CHART.base} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={curve} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2} />
      <circle cx={x(now)} cy={y(spent)} r={5} fill={hue(CHLORIDE_HUE)} stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {w("axis")}
        </text>
        <text x={CHART.left - 9} y={y(0) + 3} textAnchor="end">
          0
        </text>
        <text x={CHART.left - 5} y={y(1) + 3} textAnchor="end">
          {formatNumber(shown.barrier_kt, 0, locale)}
        </text>
        <text x={x(1) - 5} y={y(0) + 13} textAnchor="end">
          {`${formatNumber(shown.critical_nm, 2, locale)} nm`}
        </text>
        <text x={x(0.5)} y={CHART.height - 9} textAnchor="middle">
          {w("vanishes")}
        </text>
        <text x={x(1.35)} y={CHART.height - 9} textAnchor="middle">
          {w("grows")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's chart: a litre from 1.3 to 1.9 times saturated, waits from 10⁻¹² to 10⁸² seconds. */
const WAIT = { from: 1.3, to: 1.9, low: -12, high: 82, water_ml: 1000 } as const;
/** The universe's 13.8 thousand million years as a power of ten of seconds (`test_experiment_crystalgrow.py`). */
const AGE_LOG10_S = 17.64;

/** How long a litre waits for its first grain, over how salty it is: from ages to an instant within a small step. */
export function WaitChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.crystalgrow.wait.${key}`);
  const x = (times: number) => CHART.left + ((times - WAIT.from) / (WAIT.to - WAIT.from)) * (CHART.right - CHART.left);
  const y = (power: number) => CHART.top + ((WAIT.high - power) / (WAIT.high - WAIT.low)) * (CHART.base - CHART.top);
  const curve = Array.from({ length: STEPS + 1 }, (_, i) => WAIT.from + (i / STEPS) * (WAIT.to - WAIT.from))
    .map((times) => `${x(times).toFixed(1)},${y(waitLog10S(times, WAIT.water_ml)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.crystalgrow.view_wait")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <g stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 3">
        <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} />
        <line x1={CHART.left} y1={y(AGE_LOG10_S)} x2={CHART.right} y2={y(AGE_LOG10_S)} />
        <line x1={x(ANCHOR_TIMES)} y1={CHART.top} x2={x(ANCHOR_TIMES)} y2={CHART.base} />
      </g>
      <polyline points={curve} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.4} />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {w("axis")}
        </text>
        {[40, 80].map((power) => (
          <text key={power} x={CHART.left - 5} y={y(power) + 3} textAnchor="end">
            {power === 40 ? "10⁴⁰" : "10⁸⁰"}
          </text>
        ))}
        <text x={CHART.left - 5} y={y(0) + 3} textAnchor="end">
          1
        </text>
        <text x={CHART.left + 5} y={y(0) - 5}>
          {w("second")}
        </text>
        <text x={CHART.right} y={y(AGE_LOG10_S) - 5} textAnchor="end">
          {w("universe")}
        </text>
        <text x={x(ANCHOR_TIMES) + 5} y={CHART.top + 9}>
          {w("measured")}
        </text>
        {[1.3, 1.6, 1.9].map((times) => (
          <text
            key={times}
            x={x(times)}
            y={CHART.base + 13}
            textAnchor={times === WAIT.from ? "start" : times === WAIT.to ? "end" : "middle"}
          >
            {formatNumber(times, 1, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 3} textAnchor="end">
          {w("axis_times")}
        </text>
      </g>
    </svg>
  );
}
