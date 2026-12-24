/**
 * The drawings of the page of the galaxy too fast at its edge: `GalaxyView`, `CurveChart`, `MassChart`.
 *
 * Apart from `darkmatter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `darkmatter-sections.tsx` the text below it, and this file the drawings.
 * Every place and speed is the port's (`simulate/darkmatter.ts`). Distances and laps are to scale; the
 * glow of the stars and the halo's shade are drawn after their profiles, not as bright as they are.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  curve,
  DISC_KPC,
  haloKmS,
  massGsun,
  RINGS,
  seenGsun,
  turns,
  type Model,
  type RingFigures,
} from "./simulate/darkmatter";
import { STAGE, VIEW_FRAME } from "./stage";

const MEASURED_HUE = 0;
const MODEL_HUE = 1;
const STARS_HUE = 2;
const GAS_HUE = 3;
const HALO_HUE = 4;

/** The galaxy from above: its middle and what one kiloparsec is drawn as. */
const SCENE = { width: 410, height: 290, cx: 264, cy: 145, scale: 3 } as const;
/** The outermost ring and the edge of the drawn galaxy, kpc. */
const EDGE = RINGS[RINGS.length - 1][0];
/** The rings a pair runs on, counted from the middle, beside the one that is weighed. */
const PAIRS = [16, 24, 28, 31, 34, 37, 40, 43] as const;
/** Where the glows are given their strength, as shares of the way to the edge. */
const STOPS = Array.from({ length: 13 }, (_, k) => (k / 12) ** 2);

/** A place on a ring after `laps` laps, clockwise from the top. */
function place(r: number, laps: number): [number, number] {
  const angle = 2 * Math.PI * laps;
  return [SCENE.cx + SCENE.scale * r * Math.sin(angle), SCENE.cy - SCENE.scale * r * Math.cos(angle)];
}

/** The way between the two of a pair along their ring, while neither is a lap ahead. */
function Lag({ r, from, to }: { r: number; from: number; to: number }) {
  const hue = useChartHue();
  const [behind, ahead] = from < to ? [from, to] : [to, from];
  if (ahead - behind >= 1) return null;
  const [x1, y1] = place(r, behind);
  const [x2, y2] = place(r, ahead);
  const radius = (SCENE.scale * r).toFixed(1);
  return (
    <path
      d={`M${x1.toFixed(1)},${y1.toFixed(1)} A${radius},${radius} 0 ${ahead - behind > 0.5 ? 1 : 0} 1 ${x2.toFixed(1)},${y2.toFixed(1)}`}
      fill="none"
      stroke={hue(MODEL_HUE)}
      strokeOpacity={0.45}
      strokeWidth={5}
    />
  );
}

/** The two glows: the disc of stars, and in the model with a halo its shade. */
function Glows({ model }: { model: Model }) {
  const hue = useChartHue();
  const strength = model.halo_km_s / 200;
  return (
    <>
      <defs>
        <radialGradient id="darkmatter-stars">
          {STOPS.map((s) => (
            <stop key={s} offset={s} stopColor={hue(STARS_HUE)} stopOpacity={0.85 * Math.exp((-s * EDGE) / DISC_KPC)} />
          ))}
        </radialGradient>
        <radialGradient id="darkmatter-halo">
          {STOPS.map((s) => (
            <stop
              key={s}
              offset={s}
              stopColor={hue(HALO_HUE)}
              stopOpacity={(0.7 * strength) / Math.sqrt(1 + ((s * EDGE) / model.core_kpc) ** 2) + 0.12 * strength}
            />
          ))}
        </radialGradient>
      </defs>
      {model.mode === "halo" && (
        <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.scale * EDGE} fill="url(#darkmatter-halo)" />
      )}
      <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.scale * EDGE} fill="url(#darkmatter-stars)" />
    </>
  );
}

/**
 * The galaxy from above, `myr` millions of years after all pairs started at the top: on every ring one
 * runs as fast as measured (filled), one as fast as the model holds (hollow).
 */
export function GalaxyView({ model, myr }: { model: Model; myr: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const speeds = useMemo(() => curve(model), [model]);
  const rings = PAIRS.some((k) => k === model.ring) ? PAIRS : [...PAIRS, model.ring];
  const s = (key: string, values?: Record<string, string>) => t(`experiments.darkmatter.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.darkmatter.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Glows model={model} />
      <line
        x1={SCENE.cx}
        y1={SCENE.cy}
        x2={SCENE.cx}
        y2={SCENE.cy - SCENE.scale * EDGE}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 3"
      />
      {rings.map((k) => {
        const [r, measured] = RINGS[k - 1];
        const chosen = k === model.ring;
        const [run, held] = [turns(r, measured, myr), turns(r, speeds[k - 1], myr)];
        const [mx, my] = place(r, run);
        const [hx, hy] = place(r, held);
        return (
          <g key={k}>
            <circle
              cx={SCENE.cx}
              cy={SCENE.cy}
              r={SCENE.scale * r}
              fill="none"
              stroke="currentColor"
              strokeOpacity={chosen ? 0.8 : 0.25}
              strokeWidth={chosen ? 1.5 : 0.75}
            />
            {chosen && <Lag r={r} from={held} to={run} />}
            <circle cx={mx} cy={my} r={4.2} fill={hue(MEASURED_HUE)} />
            <circle cx={hx} cy={hy} r={6} fill="none" stroke={hue(MODEL_HUE)} strokeWidth={2.2} />
          </g>
        );
      })}
      <circle cx={14} cy={17} r={4.2} fill={hue(MEASURED_HUE)} />
      <text x={26} y={22} fontSize={14} className="fill-current">
        {s("measured")}
      </text>
      <circle cx={14} cy={38} r={6} fill="none" stroke={hue(MODEL_HUE)} strokeWidth={2.2} />
      <text x={26} y={43} fontSize={14} className="fill-current">
        {s("model")}
      </text>
      <text x={8} y={SCENE.height - 10} fontSize={14} className="fill-current">
        {s("years", { n: formatNumber(10 * Math.round(myr / 10), 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart of speeds in its own units, and the distance at its right edge. */
const CHART = { width: 380, height: 212, left: 32, right: 370, top: 24, base: 176, far: 46 } as const;
const chartX = (r: number) => CHART.left + (r / CHART.far) * (CHART.right - CHART.left);

/** The axes, their numbers and names. */
function Axes({ top, step, y, title }: { top: number; step: number; y: (v: number) => number; title: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const levels = Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
  return (
    <>
      {levels.map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v ? 0.15 : 1}
          />
          <text x={CHART.left - 4} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {[10, 20, 30, 40].map((r) => (
        <text key={r} x={chartX(r)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {r}
        </text>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {title}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.darkmatter.chart.axis_r")}
      </text>
    </>
  );
}

/** The names of the lines, under the chart, where long words may wrap. */
function CurveLegend({ halo }: { halo: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const parts = [
    { key: "measured", colour: MEASURED_HUE },
    { key: "model", colour: MODEL_HUE },
    { key: "stars", colour: STARS_HUE },
    { key: "gas", colour: GAS_HUE },
    ...(halo ? [{ key: "halo", colour: HALO_HUE }] : []),
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {parts.map(({ key, colour }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-1.5 w-4 rounded" style={{ backgroundColor: hue(colour) }} />
          {t(`experiments.darkmatter.chart.${key}`)}
        </li>
      ))}
    </ul>
  );
}

/**
 * Speed over distance: the 43 measured rings with their error bars, the model's line, and what stars, gas
 * and halo would hold each on its own. The dashed line stands at the ring that is weighed.
 */
export function CurveChart({ model, shown }: { model: Model; shown: RingFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const speeds = useMemo(() => curve(model), [model]);
  const step = Math.max(...speeds) > 250 ? 100 : 50;
  const top = step * Math.ceil(Math.max(200, ...speeds) / step);
  const y = (v: number) => CHART.base - (Math.max(0, v) / top) * (CHART.base - CHART.top);
  const line = (at: (k: number) => number) =>
    RINGS.map(([r], k) => `${chartX(r).toFixed(1)},${y(at(k)).toFixed(1)}`).join(" ");
  const alone = [
    { colour: STARS_HUE, points: line((k) => Math.sqrt(model.stars) * RINGS[k][4]) },
    { colour: GAS_HUE, points: line((k) => RINGS[k][3]) },
    ...(model.mode === "halo"
      ? [{ colour: HALO_HUE, points: line((k) => haloKmS(RINGS[k][0], model.halo_km_s, model.core_kpc)) }]
      : []),
  ];
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.darkmatter.view_curve")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes top={top} step={step} y={y} title="km/s" />
        <line
          x1={chartX(shown.r_kpc)}
          y1={CHART.top}
          x2={chartX(shown.r_kpc)}
          y2={CHART.base}
          stroke="currentColor"
          strokeDasharray="3 3"
        />
        {alone.map(({ colour, points }) => (
          <polyline key={colour} points={points} fill="none" stroke={hue(colour)} strokeWidth={1.5} />
        ))}
        <polyline points={line((k) => speeds[k])} fill="none" stroke={hue(MODEL_HUE)} strokeWidth={3} />
        {RINGS.map(([r, measured, error]) => (
          <g key={r} stroke={hue(MEASURED_HUE)}>
            <line x1={chartX(r)} y1={y(measured - error)} x2={chartX(r)} y2={y(measured + error)} strokeWidth={1.2} />
            <circle cx={chartX(r)} cy={y(measured)} r={2.2} fill={hue(MEASURED_HUE)} stroke="none" />
          </g>
        ))}
      </svg>
      <CurveLegend halo={model.mode === "halo"} />
    </>
  );
}

/** The most the chart of weights shows, thousands of millions of suns. */
const MOST_GSUN = 250;

/**
 * The trick: the weight inside every ring by its measured speed, against all the stars and gas the galaxy
 * has (dashed), with stars of `stars` suns per sun's light.
 */
export function MassChart({ stars }: { stars: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (v: number) => CHART.base - (v / MOST_GSUN) * (CHART.base - CHART.top);
  const [r, speed] = RINGS[RINGS.length - 1];
  const m = (key: string, n: number) => t(`experiments.darkmatter.mass.${key}`, { n: formatNumber(n, 0, locale) });
  const seen = seenGsun(stars);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.darkmatter.view_mass")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes top={MOST_GSUN} step={50} y={y} title={t("experiments.darkmatter.mass.axis")} />
      <line
        x1={CHART.left}
        y1={y(seen)}
        x2={CHART.right}
        y2={y(seen)}
        stroke={hue(STARS_HUE)}
        strokeWidth={2.5}
        strokeDasharray="6 4"
      />
      {RINGS.map(([at, measured]) => (
        <circle key={at} cx={chartX(at)} cy={y(massGsun(at, measured))} r={2.8} fill={hue(MEASURED_HUE)} />
      ))}
      <text x={CHART.left + 10} y={CHART.top + 14} fontSize={11} className="fill-current">
        {m("needed", massGsun(r, speed))}
      </text>
      <text x={CHART.right - 4} y={y(seen) + 15} fontSize={11} textAnchor="end" className="fill-current">
        {m("seen", seen)}
      </text>
    </svg>
  );
}
