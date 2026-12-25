/**
 * The drawings of the page of why coffee spills: `SceneView`, `WaveChart`, `PaceChart`, `TrickView`.
 *
 * Apart from `coffeespill-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `coffeespill-sections.tsx` the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/coffeespill.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ROOT, STEPS_HZ, TALL_CM, figures, mostMm, waveOf, type SpillFigures, type Walk } from "./simulate/coffeespill";
import { STAGE, VIEW_FRAME } from "./stage";

const COFFEE_HUE = 3;
const STEPS_HUE = 0;
const RIM_HUE = 4;

/** Bessel's `J₁` by its series, for the shape of the surface: to a millionth up to the root, where the wall is. */
function j1(x: number): number {
  let term = x / 2;
  let sum = term;
  for (let m = 1; m < 8; m++) {
    term *= -(x * x) / (4 * m * (m + 1));
    sum += term;
  }
  return sum;
}

/** The scene in its own units: the cup's middle, the floor, at most so many units to a centimetre and so wide a cup. */
const SCENE = { width: 560, height: 330, middle: 280, floor: 296, scale: 24, widest: 352 };
/** A wider vessel is drawn without a handle, cm. */
const HANDLE_CM = 12;
/** The drops beside the wall when it spills: away from it, down from the rim, radius. */
const DROPS = [
  [6, -9, 4],
  [15, -3, 3],
  [12, 11, 3.5],
  [6, 27, 3],
  [9, 48, 2.5],
] as const;

/** From the resting coffee up to the rim, beside the cup: a gauge and its millimetres. */
function RimGauge({ x, top, level, rim }: { x: number; top: number; level: number; rim: string }) {
  return (
    <g>
      <path
        d={`M${x - 5},${top} H${x + 5} M${x - 5},${level} H${x + 5} M${x},${top} V${level}`}
        stroke="currentColor"
        fill="none"
      />
      <text x={x + 8} y={(top + level) / 2 + 4} fontSize={12} className="fill-current">
        {rim} mm
      </text>
    </g>
  );
}

/**
 * The carried cup cut open from the side, `t` seconds after the first step: the cup goes to and fro in the picture as far
 * as in the model, the coffee stands higher at one wall, and where the wave reaches the rim drops fall.
 */
export function SceneView({ walk, shown, t }: { walk: Walk; shown: SpillFigures; t: number }) {
  const { t: words } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wave = useMemo(() => waveOf(walk), [walk]);
  const p = (key: string, values?: Record<string, string>) => words(`experiments.coffeespill.play.${key}`, values);
  const { floor, middle } = SCENE;
  const scale = Math.min(SCENE.scale, SCENE.widest / walk.across_cm);
  const half = (walk.across_cm / 2) * scale;
  const pace = 2 * Math.PI * walk.steps_hz;
  const way = walk.sway_mm * Math.cos(pace * t) + walk.second_mm * Math.cos(2 * pace * t);
  const x = middle + (way / 10) * scale;
  const top = floor - TALL_CM * scale;
  const level = floor - walk.depth_cm * scale;
  const high = wave(t);
  const surface = Array.from({ length: 41 }, (_, i) => {
    const r = i / 20 - 1;
    const up = (high / 10) * scale * (j1(ROOT * r) / j1(ROOT));
    // A trough deeper than the coffee ends at the bottom.
    return `${(x + r * half).toFixed(1)},${Math.min(floor - 1, level - up).toFixed(1)}`;
  });
  const spilled = shown.spill_s !== null && t >= shown.spill_s;
  const side = high < 0 ? -1 : 1;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={words("experiments.coffeespill.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={22} fontSize={14} className="fill-current">
        {p("pace_label", { f: formatNumber(walk.steps_hz, 2, locale) })}
      </text>
      <text x={SCENE.width - 8} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {p("step_label", { step: String(Math.floor(t * walk.steps_hz) + 1) })}
      </text>
      <polygon
        points={`${surface.join(" ")} ${x + half},${floor} ${x - half},${floor}`}
        fill={hue(COFFEE_HUE)}
        fillOpacity={0.75}
      />
      <line x1={x - half} y1={level} x2={x + half} y2={level} stroke="currentColor" strokeDasharray="4 4" />
      <path
        d={`M${x - half},${top} V${floor} H${x + half} V${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {walk.across_cm <= HANDLE_CM && (
        <path
          d={`M${x - half},${top + 36} h-22 q-20,0 -20,22 v60 q0,22 20,22 h22`}
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
        />
      )}
      {spilled &&
        DROPS.map(([out, down, r]) => (
          <circle key={down} cx={x + side * (half + 3 + out)} cy={top + down} r={r} fill={hue(COFFEE_HUE)} />
        ))}
      <RimGauge x={middle + half + 48} top={top} level={level} rim={formatNumber(shown.rim_mm, 0, locale)} />
      <line x1={8} y1={floor + 3} x2={SCENE.width - 8} y2={floor + 3} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M12,${floor + 14} v8 M12,${floor + 18} h${scale} M${12 + scale},${floor + 14} v8`}
        stroke="currentColor"
      />
      <text x={18 + scale} y={floor + 23} fontSize={12} className="fill-current">
        1 cm
      </text>
      <text x={SCENE.width - 8} y={floor + 23} fontSize={12} textAnchor="end" className="fill-current">
        {p("way_label")}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, left: 28, right: 312 };
const WAVE = { ...CHART, height: 178, top: 20, base: 148 };
const PACE = { ...CHART, height: 190, top: 44, base: 160 };
/** How much higher than the rim each chart reaches. */
const OVER = { wave: 1.2, pace: 1.6 };
/** Points of the wave drawn a second. */
const POINTS_HZ = 50;

/** Whole seconds under the wave, no more than seven of them. */
function secondsTo(end: number): number[] {
  const step = [1, 2, 5].find((s) => end / s <= 7) ?? 10;
  return Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step);
}

/**
 * The coffee's height at the front wall from the first step until it spills or the picture ends, the rim as dashed lines
 * above and below (below: the back wall's turn); what has been walked is drawn strong, the rest faint.
 */
export function WaveChart({ walk, shown, t, until }: { walk: Walk; shown: SpillFigures; t: number; until: number }) {
  const { t: words } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = WAVE;
  const zero = (top + base) / 2;
  const x = (s: number) => left + (s / until) * (right - left);
  const y = (mm: number) => zero - (mm / (OVER.wave * shown.rim_mm)) * (zero - top);
  const points = useMemo(() => {
    const wave = waveOf(walk);
    const count = Math.ceil(until * POINTS_HZ);
    return Array.from({ length: count + 1 }, (_, i) => [(until * i) / count, wave((until * i) / count)] as const);
  }, [walk, until]);
  const line = (part: ReadonlyArray<readonly [number, number]>) =>
    part.map(([s, mm]) => `${x(s).toFixed(1)},${y(mm).toFixed(1)}`).join(" ");
  const rims = [shown.rim_mm, -shown.rim_mm];
  return (
    <svg
      viewBox={`0 0 ${WAVE.width} ${WAVE.height}`}
      role="img"
      aria-label={words("experiments.coffeespill.view_wave")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={11} fontSize={9} className="fill-current">
        {words("experiments.coffeespill.chart.axis_front")}
      </text>
      <text x={right} y={11} fontSize={9} textAnchor="end" fill={hue(RIM_HUE)}>
        {words("experiments.coffeespill.chart.rim")}
      </text>
      <path d={`M${left},${top} V${base} M${left},${zero} H${right}`} fill="none" stroke="currentColor" />
      {rims.map((mm) => (
        <line key={mm} x1={left} y1={y(mm)} x2={right} y2={y(mm)} stroke={hue(RIM_HUE)} strokeDasharray="5 4" />
      ))}
      {[...rims, 0].map((mm) => (
        <text key={mm} x={left - 4} y={y(mm) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      <polyline points={line(points)} fill="none" stroke={hue(COFFEE_HUE)} strokeWidth={1.2} strokeOpacity={0.35} />
      <polyline points={line(points.filter(([s]) => s <= t))} fill="none" stroke={hue(COFFEE_HUE)} strokeWidth={1.8} />
      {secondsTo(until).map((s) => (
        <text key={s} x={x(s)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={right} y={WAVE.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {words("experiments.coffeespill.chart.axis_time")}
      </text>
    </svg>
  );
}

/**
 * The settled wave over the steps a second, for the reader's cup: with both beats of the hand and with the steps alone;
 * the rim, and where the reader walks. What is higher than the picture runs along its top edge.
 */
export function PaceChart({ walk, shown }: { walk: Walk; shown: SpillFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.coffeespill.chart.${key}`);
  const { left, right, top, base } = PACE;
  const [slow, fast] = STEPS_HZ;
  const x = (f: number) => left + ((f - slow) / (fast - slow)) * (right - left);
  const y = (mm: number) => Math.max(top, base - (mm / (OVER.pace * shown.rim_mm)) * (base - top));
  const waves = useMemo(() => {
    const paces = Array.from({ length: 151 }, (_, i) => slow + ((fast - slow) * i) / 150);
    // The last one is the end itself, not a rounding beyond it, which the port would refuse.
    const over = (second_mm: number) =>
      paces.map((f) => [f, mostMm({ ...walk, second_mm, steps_hz: Math.min(fast, f) })] as const);
    return { both: over(walk.second_mm), alone: over(0) };
  }, [walk, slow, fast]);
  const line = (points: ReadonlyArray<readonly [number, number]>) =>
    points.map(([f, mm]) => `${x(f).toFixed(1)},${y(mm).toFixed(1)}`).join(" ");
  const curves = [
    { key: "alone", tone: hue(STEPS_HUE), dash: "6 4", points: line(waves.alone) },
    { key: "both", tone: hue(COFFEE_HUE), dash: undefined, points: line(waves.both) },
  ];
  return (
    <svg
      viewBox={`0 0 ${PACE.width} ${PACE.height}`}
      role="img"
      aria-label={t("experiments.coffeespill.view_pace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, tone, dash, points }, i) => (
        <g key={key}>
          <line x1={8} y1={9 + 12 * i} x2={30} y2={9 + 12 * i} stroke={tone} strokeWidth={2} strokeDasharray={dash} />
          <text x={36} y={12 + 12 * i} fontSize={9} className="fill-current">
            {c(key)}
          </text>
          <polyline points={points} fill="none" stroke={tone} strokeWidth={2} strokeDasharray={dash} />
        </g>
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <line
        x1={left}
        y1={y(shown.rim_mm)}
        x2={right}
        y2={y(shown.rim_mm)}
        stroke={hue(RIM_HUE)}
        strokeDasharray="5 4"
      />
      <text x={right} y={y(shown.rim_mm) - 4} fontSize={9} textAnchor="end" fill={hue(RIM_HUE)}>
        {c("rim")}
      </text>
      {[0, shown.rim_mm].map((mm) => (
        <text key={mm} x={left - 4} y={y(mm) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      <text x={6} y={37} fontSize={9} className="fill-current">
        {c("axis_most")}
      </text>
      {[1, 1.5, 2, 2.5].map((f) => (
        <text key={f} x={x(f)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(f, 1, locale)}
        </text>
      ))}
      <text x={right} y={PACE.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_pace")}
      </text>
      <circle cx={x(walk.steps_hz)} cy={y(shown.most_mm)} r={4.5} className="fill-current" />
    </svg>
  );
}

/** The trick's drawing in its own units: three rows over three steps. */
const TRICK = { width: 320, height: 164, left: 10, step: 100, row: 48, high: 11 };

/** Three steps, one under the other: the steps' beat, the hand's second one, and the coffee swinging by itself, which
 *  nearly keeps time with the second. */
export function TrickView({ start }: { start: Walk }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, step, row, high } = TRICK;
  const swings = useMemo(() => figures(start).swings, [start]);
  const rows = [
    { key: "steps", each: 1, tone: hue(STEPS_HUE) },
    { key: "second", each: 2, tone: hue(RIM_HUE) },
    { key: "coffee", each: swings, tone: hue(COFFEE_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.coffeespill.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, each, tone }, i) => {
        const middle = 32 + i * row;
        const points = Array.from({ length: 151 }, (_, k) => {
          const steps = k / 50;
          return `${left + steps * step},${(middle - high * Math.cos(2 * Math.PI * each * steps)).toFixed(1)}`;
        });
        return (
          <g key={key}>
            <text x={left} y={middle - high - 6} fontSize={10} className="fill-current">
              {t(`experiments.coffeespill.trick.${key}`, {
                n: formatNumber(each, Number.isInteger(each) ? 0 : 2, locale),
              })}
            </text>
            {[0, 1, 2, 3].map((k) => (
              <line
                key={k}
                x1={left + k * step}
                y1={middle - high - 2}
                x2={left + k * step}
                y2={middle + high + 2}
                stroke="currentColor"
                strokeOpacity={0.4}
              />
            ))}
            <polyline points={points.join(" ")} fill="none" stroke={tone} strokeWidth={2} />
          </g>
        );
      })}
      {[1, 2, 3].map((k) => (
        <text
          key={k}
          x={left + (k - 0.5) * step}
          y={TRICK.height - 5}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {t("experiments.coffeespill.trick.step", { step: String(k) })}
        </text>
      ))}
    </svg>
  );
}
