/**
 * The trick's drawings of the crystal that sees double: `HuygensView`, `WalkChart`.
 *
 * Apart from `spar-views.tsx`, which draws the play, so neither file nears the
 * size limits (Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/spar.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { walkOffDeg, type SparFigures } from "./simulate/spar";
import { STAGE, VIEW_FRAME } from "./stage";

const RAD = Math.PI / 180;
const AXIS_HUE = 1;
const O_HUE = 2;
const E_HUE = 4;

/** Huygens' drawing in its own units: the face's height, the wavelets' centres and the light's reach in a moment. */
const WAVES = { width: 220, height: 136, face: 126, centres: [55, 110, 165], reach: 96, axis: 112 };

/**
 * Huygens' construction on the face the light comes through, in the principal
 * section: from three points of it the ordinary wavelets, circles of radius
 * `1/n_o`, and the extraordinary ones, ellipses `1/n_o` along the axis and
 * `1/n_e` across, all as far as the light gets in one moment. Each new
 * wavefront is the line touching its wavelets, both parallel to the face; the
 * ray runs from a wavelet's centre to where the front touches it: straight up
 * for the ordinary light, leaning by `ρ` for the other.
 */
export function HuygensView({ shown }: { shown: SparFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const { face, reach } = WAVES;
  const ordinary = reach / shown.n_o;
  const across = reach / shown.n_e;
  const front = reach / shown.wave_index;
  const aside = front * Math.tan(shown.walk_off_deg * RAD);
  const tilt = 90 - shown.axis_deg;
  const mid = WAVES.centres[1];
  const theta = shown.axis_deg * RAD;
  return (
    <svg
      viewBox={`0 0 ${WAVES.width} ${WAVES.height}`}
      role="img"
      aria-label={t("experiments.spar.view_huygens")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}-above`}>
          <rect width={WAVES.width} height={face} />
        </clipPath>
        <marker id={`${id}-head`} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <g clipPath={`url(#${id}-above)`} fill="none" strokeWidth={0.9}>
        {WAVES.centres.map((x) => (
          <g key={x}>
            <circle cx={x} cy={face} r={ordinary} stroke={hue(O_HUE)} strokeOpacity={0.7} />
            <ellipse
              cx={x}
              cy={face}
              rx={ordinary}
              ry={across}
              transform={`rotate(${tilt.toFixed(3)} ${x} ${face})`}
              stroke={hue(E_HUE)}
              strokeOpacity={0.8}
            />
          </g>
        ))}
      </g>
      <line x1={4} y1={face} x2={WAVES.width - 4} y2={face} stroke="currentColor" strokeWidth={1.4} />
      <line x1={10} y1={face - ordinary} x2={WAVES.width - 10} y2={face - ordinary} stroke={hue(O_HUE)} />
      <line x1={10} y1={face - front} x2={WAVES.width - 10} y2={face - front} stroke={hue(E_HUE)} />
      <line
        x1={mid + 26 * Math.sin(theta)}
        y1={face + 26 * Math.cos(theta)}
        x2={mid - WAVES.axis * Math.sin(theta)}
        y2={face - WAVES.axis * Math.cos(theta)}
        stroke={hue(AXIS_HUE)}
        strokeDasharray="3 3"
      />
      <g className="text-primary" strokeWidth={1.4}>
        <line x1={mid} y1={face} x2={mid} y2={face - ordinary} stroke="currentColor" markerEnd={`url(#${id}-head)`} />
        <line
          x1={mid}
          y1={face}
          x2={mid + aside}
          y2={face - front}
          stroke="currentColor"
          markerEnd={`url(#${id}-head)`}
        />
      </g>
      <g fontSize={7}>
        <text x={12} y={face - ordinary + 8} fill={hue(O_HUE)}>
          {t("experiments.spar.trick.ordinary")}
        </text>
        <text x={12} y={face - front - 3} fill={hue(E_HUE)}>
          {t("experiments.spar.trick.extraordinary")}
        </text>
        <text
          x={mid - WAVES.axis * Math.sin(theta) - 3}
          y={face - WAVES.axis * Math.cos(theta) - 2}
          textAnchor="end"
          fill={hue(AXIS_HUE)}
        >
          {t("experiments.spar.play.axis_mark")}
        </text>
      </g>
      <text x={mid + aside + 4} y={face - front - 4} fontSize={7} className="fill-current">
        {`ρ = ${formatNumber(shown.walk_off_deg, 2, locale)}°`}
      </text>
    </svg>
  );
}

/** The chart's frame in its own units, and its top, degrees. */
const CHART = { width: 320, height: 176, left: 34, right: 306, base: 146, top: 20, most: 7 };

/**
 * How far the extraordinary ray leans, `ρ`, over the axis' angle from the wave
 * normal, 0 to 90°, at the light's wavelength: nothing along the axis and
 * across it, most at `tan θ = n_e/n_o` (dashed), and the rhomb's own angle as
 * a dot, a cut plate's as a ring.
 */
export function WalkChart({ shown, plateDeg }: { shown: SparFigures; plateDeg: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => CHART.left + (deg / 90) * (CHART.right - CHART.left);
  const y = (rho: number) => CHART.base - (rho / CHART.most) * (CHART.base - CHART.top);
  const points = Array.from({ length: 181 }, (_, k) => k / 2)
    .map((deg) => `${x(deg).toFixed(1)},${y(walkOffDeg(shown.n_o, shown.n_e, deg)).toFixed(1)}`)
    .join(" ");
  const deg1 = (v: number) => `${formatNumber(v, 1, locale)}°`;
  const rhomb = shown.axis_deg;
  const rhombRho = walkOffDeg(shown.n_o, shown.n_e, rhomb);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spar.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={x(shown.steepest_deg)}
        y1={CHART.top}
        x2={x(shown.steepest_deg)}
        y2={CHART.base}
        stroke={hue(AXIS_HUE)}
        strokeDasharray="4 3"
      />
      <polyline points={points} fill="none" stroke={hue(E_HUE)} strokeWidth={2} />
      {plateDeg === null ? (
        <circle cx={x(rhomb)} cy={y(rhombRho)} r={4.5} fill={hue(E_HUE)} />
      ) : (
        <circle
          cx={x(plateDeg)}
          cy={y(walkOffDeg(shown.n_o, shown.n_e, plateDeg))}
          r={4.5}
          fill="none"
          stroke={hue(E_HUE)}
          strokeWidth={2}
        />
      )}
      <g fontSize={9} className="fill-current">
        <text x={x(shown.steepest_deg) - 4} y={CHART.top + 8} textAnchor="end">
          {`${t("experiments.spar.chart.most")} ${deg1(shown.steepest_deg)}`}
        </text>
        <text x={CHART.left - 4} y={y(CHART.most) + 4} textAnchor="end">
          {formatNumber(CHART.most, 0, locale)}
        </text>
        <text x={CHART.left - 4} y={CHART.base} textAnchor="end">
          0
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {t("experiments.spar.chart.axis_angle")}
        </text>
        <text x={4} y={11}>
          {t("experiments.spar.chart.axis_lean")}
        </text>
      </g>
    </svg>
  );
}
