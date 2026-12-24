/**
 * The drawings of the page about the crystal's pattern: `CrystalView` (the grain in the
 * beam and the film, on a canvas), `PowderChart` (the film's mean round its middle),
 * `RowsView` (why two rows throw a ray back in step) and `StackView` (how many rows make a
 * dot sharp).
 *
 * Apart from `bragg-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bragg-sections.tsx` the text below
 * it, `bragg-paint.ts` what the canvas shows. Every number drawn is the port's
 * (`simulate/bragg.ts`).
 */

import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { middleStep, paintScene, SCENE, type Shown } from "./bragg-paint";
import { COPPER_PM, deflectionDeg, meanProfile, RINGS, rows, stack, type Setup } from "./simulate/bragg";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 2;
const ROWS_HUE = 1;
const EXTRA_HUE = 4;

/**
 * The grain in the beam with the detector round it, and beside it the film. A press on the film asks
 * for the dot there: `onPick` gets the place in 1/pm.
 */
export function CrystalView({ shown, onPick }: { shown: Shown; onPick?: (x: number, y: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    paintScene(ctx, shown, {
      grain: t("experiments.bragg.scene.grain"),
      film: t("experiments.bragg.scene.film"),
      scale: `${formatNumber(1, 0, locale)} nm`,
      square: `${formatNumber(90, 0, locale)}°`,
      angle: (deg) => `${formatNumber(deg, 1, locale)}°`,
    });
  }, [shown, t, locale]);
  const pick = (event: MouseEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The picture keeps its shape in the middle of its box (`object-contain`).
    const scale = Math.min(box.width / SCENE.width, box.height / SCENE.height);
    if (!(scale > 0)) return;
    const x = (event.clientX - box.left - box.width / 2) / scale + SCENE.width / 2 - SCENE.film;
    const y = SCENE.middle - ((event.clientY - box.top - box.height / 2) / scale + SCENE.height / 2);
    const rim = 2 / shown.setup.wavelength_pm;
    if (Math.hypot(x, y) <= SCENE.rim) onPick?.((x / SCENE.rim) * rim, (y / SCENE.rim) * rim);
  };
  return (
    <canvas
      ref={canvas}
      width={SCENE.width}
      height={SCENE.height}
      role="img"
      aria-label={t("experiments.bragg.view_crystal")}
      onClick={onPick && pick}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-crosshair" : ""}`}
    />
  );
}

/** The chart's frame in its own units, its ends 0° and 180°. */
const CHART = { width: 560, height: 196, left: 14, right: 546, top: 40, base: 160 };

/**
 * The film's mean brightness round its middle over how far off the straight way the ray leaves, and
 * the strong rows' distances where their dots lie. The middle dot is cut off at the top.
 */
export function PowderChart({ setup, film }: { setup: Setup; film: Float64Array }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const mean = useMemo(() => meanProfile(film), [film]);
  const { width, height, left, right, top, base } = CHART;
  const from = Math.ceil(1.2 * middleStep(setup));
  const most = Math.max(...mean.slice(Math.min(from, RINGS)));
  const x = (deg: number) => left + (deg / 180) * (right - left);
  const line = mean.map((level, r) => {
    const y = base - Math.min(1, level / most) * (base - top);
    return `${x((2 * Math.asin(r / RINGS) * 180) / Math.PI).toFixed(1)},${y.toFixed(1)}`;
  });
  const marks = rows(setup.arrangement).flatMap((pm, i) => {
    const deg = deflectionDeg(pm, setup.wavelength_pm);
    return deg === null ? [] : [{ pm, deg, row: i % 2 }];
  });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.bragg.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {marks.map(({ pm, deg, row }) => (
        <g key={pm} fill={hue(ROWS_HUE)}>
          <line
            x1={x(deg)}
            y1={row === 0 ? 34 : 20}
            x2={x(deg)}
            y2={base}
            stroke={hue(ROWS_HUE)}
            strokeDasharray="3 4"
          />
          <text x={x(deg)} y={row === 0 ? 30 : 16} fontSize={13} textAnchor="middle">
            {formatNumber(pm, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={line.join(" ")} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.2} />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {[0, 45, 90, 135, 180].map((deg) => (
        <g key={deg}>
          <line x1={x(deg)} y1={base} x2={x(deg)} y2={base + 5} stroke="currentColor" />
          <text
            x={x(deg)}
            y={base + 21}
            fontSize={13}
            textAnchor={deg === 0 ? "start" : deg === 180 ? "end" : "middle"}
            className="fill-current"
          >
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Two rows of atoms and a ray thrown back by each; steeper than copper's rays on salt, so that the
 *  extra way can be seen. */
const TWO = { width: 380, height: 176, upper: 62, apart: 62, middle: 190, tilt: 30, step: 38 };

/** Why it is `2d·sin θ`: the ray thrown back by the lower row has gone the thick piece farther. */
export function RowsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, upper, apart, middle, tilt, step } = TWO;
  const [c, s] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
  const lower = upper + apart;
  // The feet of the uprights from the upper atom on the lower ray.
  const [fx, fy] = [apart * s * c, apart - apart * s * s];
  const long = 112;
  const way = (y: number) =>
    `M${middle - long * c},${y - long * s}L${middle},${y}L${middle + long * c},${y - long * s}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.bragg.view_rows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[upper, lower].map((y) => (
        <g key={y}>
          <line x1={20} y1={y} x2={width - 20} y2={y} stroke="currentColor" strokeOpacity={0.35} />
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={middle + (i - 4) * step} cy={y} r={5} fill={hue(ROWS_HUE)} />
          ))}
          <path d={way(y)} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2} />
        </g>
      ))}
      <path
        d={`M${middle - fx},${upper + fy}L${middle},${lower}L${middle + fx},${upper + fy}`}
        fill="none"
        stroke={hue(EXTRA_HUE)}
        strokeWidth={5}
      />
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={middle}
          y1={upper}
          x2={middle + side * fx}
          y2={upper + fy}
          stroke="currentColor"
          strokeDasharray="3 4"
        />
      ))}
      <line x1={30} y1={upper} x2={30} y2={lower} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={15} className="fill-current" textAnchor="middle">
        <text x={42} y={(upper + lower) / 2 + 5}>
          d
        </text>
        <text x={middle - 62} y={upper - 9}>
          θ
        </text>
        <text x={middle} y={lower + 30} fill={hue(EXTRA_HUE)}>
          2d·sin θ
        </text>
      </g>
    </svg>
  );
}

/** The trick's three curves, one under the other: how many rows, from which angle to which. */
const STACK = { width: 380, height: 262, counts: [2, 5, 20], each: 72, from: 10, to: 55, left: 12, right: 368 };

/** The dot two, five and twenty rows of rock salt make in copper's rays, each as high as its own top. */
export function StackView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, counts, each, from, to, left, right } = STACK;
  const apart = rows("salt")[0];
  const x = (deg: number) => left + ((deg - from) / (to - from)) * (right - left);
  const first = deflectionDeg(apart, COPPER_PM)!;
  const base = (i: number) => 24 + (i + 1) * each - 8;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.bragg.view_stack")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={x(first)} y1={20} x2={x(first)} y2={base(2)} stroke={hue(ROWS_HUE)} strokeDasharray="3 4" />
      <text x={x(first)} y={14} fontSize={12} textAnchor="middle" fill={hue(ROWS_HUE)}>
        {`${formatNumber(first, 1, locale)}°`}
      </text>
      {counts.map((count, i) => {
        const points = Array.from({ length: 361 }, (_, k) => {
          const deg = from + ((to - from) * k) / 360;
          const phase = (2 * apart * Math.sin((deg * Math.PI) / 360)) / COPPER_PM;
          return `${x(deg).toFixed(1)},${(base(i) - stack(count, phase) * (each - 16)).toFixed(1)}`;
        });
        return (
          <g key={count}>
            <polyline points={points.join(" ")} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2} />
            <line x1={left} y1={base(i)} x2={right} y2={base(i)} stroke="currentColor" strokeOpacity={0.5} />
            <text x={right} y={base(i) - each + 26} fontSize={12} textAnchor="end" className="fill-current">
              {t("experiments.bragg.trick.rows", { n: formatNumber(count, 0, locale) })}
            </text>
          </g>
        );
      })}
      {[20, 30, 40, 50].map((deg) => (
        <text key={deg} x={x(deg)} y={height - 8} fontSize={12} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
    </svg>
  );
}
