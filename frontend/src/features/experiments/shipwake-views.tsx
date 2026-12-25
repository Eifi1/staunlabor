/**
 * The drawings of the page of the V behind the ship: `WakeView`, `StrengthChart`, `CirclesView`. The page holds the
 * state and the play, `shipwake-sections.tsx` the text below it; the water is painted by `shipwake-paint.ts`. Every
 * number is the port's (`simulate/shipwake.ts`).
 */

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { addUp, paint, SCENE, smallCanvas } from "./shipwake-paint";
import { edgeWaveDeg, RAY_STEP_DEG, RAYS_DEG, rayDeg, type Setup, type ShipwakeFigures } from "./simulate/shipwake";
import { STAGE, VIEW_FRAME } from "./stage";

const EDGE_HUE = 3;
const WAVE_HUE = 0;
const RAD = Math.PI / 180;

/** A length in metres, or in centimetres where it is less than one. */
export function lengthOf(m: number): { value: number; unit: string; digits: number } {
  return m < 1 ? { value: 100 * m, unit: "cm", digits: 0 } : { value: m, unit: "m", digits: m < 10 ? 1 : 0 };
}

/** The largest of 1, 2 and 5 times a power of ten that is not above `most`. */
function round(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return ([5, 2, 1].find((f) => f * ten <= most) ?? 1) * ten;
}

/** The water from above: the waves added so far, the V's edge, and the strongest waves once all are in. */
export function WakeView({ setup, shown, whole }: { setup: Setup; shown: ShipwakeFigures; whole: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  const water = useRef<ReturnType<typeof addUp> | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    small.current ??= smallCanvas();
    const metres = round(shown.back_m / 4);
    const { value, unit } = lengthOf(metres);
    const bar = { metres, says: `${formatNumber(value, 0, locale)}\u00a0${unit}` };
    water.current = addUp(water.current, setup, shown.back_m);
    paint(ctx, small.current, { setup, shown, water: water.current, whole, bar });
  }, [setup, shown, whole, locale]);
  return (
    <canvas
      ref={canvas}
      width={SCENE.width}
      height={SCENE.height}
      role="img"
      aria-label={t("experiments.shipwake.view_water")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

const CHART = { width: 360, height: 190, left: 14, right: 346, top: 36, base: 144 } as const;

/** How strong the waves are on every ray from the ship, straight behind on the left; the V's edge dashed. */
export function StrengthChart({ strengths, shown }: { strengths: readonly number[]; shown: ShipwakeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const x = (deg: number) => left + ((right - left) * deg) / RAYS_DEG;
  const y = (part: number) => base - (base - top) * part;
  const curve = strengths.map((part, i) => `${x(i * RAY_STEP_DEG).toFixed(1)},${y(part).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.shipwake.view_strength")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${left},${base} ${curve} ${right},${base}`} fill={hue(WAVE_HUE)} fillOpacity={0.25} />
      <polyline points={curve} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <line x1={left} x2={right} y1={base} y2={base} stroke="currentColor" />
      <line
        x1={x(shown.edge_deg)}
        x2={x(shown.edge_deg)}
        y1={24}
        y2={base}
        stroke={hue(EDGE_HUE)}
        strokeWidth={2}
        strokeDasharray="6 5"
      />
      <text x={x(shown.edge_deg)} y={17} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.edge_deg, 1, locale)}°`}
      </text>
      <circle cx={x(shown.strongest_deg)} cy={y(1)} r={4.5} fill={hue(WAVE_HUE)} />
      {[0, 5, 10, 15, 20, 25].map((deg) => (
        <g key={deg}>
          <line x1={x(deg)} x2={x(deg)} y1={base} y2={base + 4} stroke="currentColor" />
          <text
            x={x(deg)}
            y={base + 18}
            fontSize={12}
            textAnchor={deg === 0 ? "start" : deg === 25 ? "end" : "middle"}
            className="fill-current"
          >
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      <text x={(left + right) / 2} y={height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.shipwake.chart.axis")}
      </text>
    </svg>
  );
}

const CIRCLES = { width: 360, height: 188, ship: 16, way: 280, middle: 94 } as const;

/** Where the waves of three moments are now: each on a circle a quarter of the way wide, the V touching them all. */
export function CirclesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, ship, way, middle } = CIRCLES;
  const edge = Math.tan(rayDeg(edgeWaveDeg()) * RAD);
  // The wave at the edge drawn out: the ship has gone `way`, the wave's crest way·cos θ, its energy half of that.
  const theta = edgeWaveDeg() * RAD;
  const start = ship + way;
  const gone = (way * Math.cos(theta)) / 2;
  const energy = [start - gone * Math.cos(theta), middle - gone * Math.sin(theta)];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.shipwake.view_circles")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={ship} x2={start} y1={middle} y2={middle} stroke="currentColor" strokeOpacity={0.6} />
      {[1, 0.62, 0.3].map((part) => (
        <circle
          key={part}
          cx={ship + 0.75 * way * part}
          cy={middle}
          r={0.25 * way * part}
          fill={hue(WAVE_HUE)}
          fillOpacity={0.15}
          stroke={hue(WAVE_HUE)}
          strokeWidth={1.5}
        />
      ))}
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={ship}
          x2={ship + 0.8 * way}
          y1={middle}
          y2={middle + side * 0.8 * way * edge}
          stroke={hue(EDGE_HUE)}
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      ))}
      <line x1={start} y1={middle} x2={energy[0]} y2={energy[1]} stroke={hue(WAVE_HUE)} strokeWidth={3} />
      <circle cx={energy[0]} cy={energy[1]} r={4.5} fill={hue(WAVE_HUE)} />
      <circle cx={start} cy={middle} r={3.5} className="fill-current" />
      <path d={`M${ship - 8},${middle} l14,-7 v14 z`} className="fill-current" />
      <text x={6} y={middle + 26} fontSize={12} className="fill-current">
        {t("experiments.shipwake.circles.now")}
      </text>
      <text x={start + 8} y={middle + 4} fontSize={12} className="fill-current">
        {t("experiments.shipwake.circles.then")}
      </text>
      <text x={energy[0] - 6} y={energy[1] - 5} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.shipwake.circles.wave")}
      </text>
    </svg>
  );
}
