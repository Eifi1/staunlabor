/**
 * The drawings of the telescope's page: `EyepieceView`, `RaysView`, `LimitChart`.
 *
 * The page holds the state and the play, `telescope-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/telescope.ts`); the moon's seas and craters are
 * placed roughly by hand, and the piece of moon at the right is made up.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIELD_DEG,
  finestKm,
  lengthMm,
  moonDeg,
  trace,
  type Telescope,
  type TelescopeFigures,
} from "./simulate/telescope";
import { STAGE, VIEW_FRAME } from "./stage";

const MIDDLE_HUE = 0;
const EDGE_HUE = 4;
const LIMIT_HUES = [1, 0, 2] as const;

/** The night, the moon's light ground, its seas, its craters' floors and bright rims. */
const PAINT = { night: "#0b1020", ground: "#d9d6cb", sea: "#9b9a96", floor: "#86847e", rim: "#f3f0e6" } as const;

/** The seas, on a moon of radius 100 with north up: middle, half axes. */
const SEAS: readonly (readonly [number, number, number, number])[] = [
  [-25, -54, 30, 27],
  [25, -46, 19, 17],
  [48, -14, 24, 20],
  [82, -28, 8, 12],
  [76, 14, 12, 21],
  [54, 26, 9, 9],
  [-27, 36, 20, 17],
  [-57, 40, 10, 11],
  [-66, -22, 22, 36],
  [-44, 4, 20, 14],
  [4, -80, 34, 5],
];
/** Some craters: Tycho, Copernicus, Kepler, Plato, Aristarch, Langrenus, Theophilus. */
const CRATERS: readonly (readonly [number, number, number])[] = [
  [-14, 69, 2.5],
  [-34, -17, 2.7],
  [-61, -14, 1.2],
  [-10, -78, 2.9],
  [-68, -40, 1.2],
  [86, 15, 3],
  [43, 20, 2.9],
];
/** Tycho's bright rays: directions in degrees, as long as the moon is wide in parts. */
const TYCHO_RAYS = [12, 55, 95, 140, 200, 250, 300, 340];

/** The moon with a radius of 100, north up. */
function Moon() {
  return (
    <g>
      <circle r={100} fill={PAINT.ground} />
      {TYCHO_RAYS.map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={-14}
            y1={69}
            x2={-14 + 26 * Math.cos(a)}
            y2={69 + 26 * Math.sin(a)}
            stroke={PAINT.rim}
            strokeWidth={1.6}
          />
        );
      })}
      {SEAS.map(([cx, cy, rx, ry]) => (
        <ellipse key={`${cx} ${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={PAINT.sea} />
      ))}
      {CRATERS.map(([cx, cy, r]) => (
        <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} fill={PAINT.floor} stroke={PAINT.rim} strokeWidth={0.8} />
      ))}
    </g>
  );
}

/** Craters of the made-up piece of moon: middle and radius, in km from its middle. */
const PIECE: readonly (readonly [number, number, number])[] = [
  [-4, 4, 42.5],
  [38, -41, 10],
  [-44, -38, 5],
  [14, 22, 5],
  [-22, 21, 2.5],
  [20, -10, 2.5],
  [48, 24, 2.5],
  [2, -50, 2.5],
];

/** The piece of moon in km: craters lit from the left, the largest with a peak in its middle. */
function Piece() {
  return (
    <g>
      <rect x={-200} y={-200} width={400} height={400} fill={PAINT.ground} />
      {PIECE.map(([x, y, r]) => (
        <g key={`${x} ${y}`}>
          <circle cx={x} cy={y} r={r} fill={PAINT.rim} />
          <circle cx={x - 0.05 * r} cy={y} r={0.9 * r} fill="#5d5c58" />
          <circle cx={x + 0.14 * r} cy={y} r={0.76 * r} fill="#aeaca4" />
        </g>
      ))}
      <circle cx={-3} cy={4} r={4} fill="#5d5c58" />
      <circle cx={-4.4} cy={4} r={3} fill={PAINT.rim} />
    </g>
  );
}

/** The views at the eyepiece in their own units: both circles, the eyepiece's 50° and the piece's 120 km across. */
const LOOK = { width: 400, height: 214, left: 100, right: 300, cy: 108, r: 90, km: 60 } as const;
const PER_DEG = (2 * LOOK.r) / FIELD_DEG;
const PER_KM = LOOK.r / LOOK.km;
/** A bell as wide as the spot of a round opening: its spread over the first dark ring's radius, 0.42/1.22. */
const BELL = 0.42 / 1.22;

/**
 * What the eye sees: on the left the round field with the moon in it, upside down in Kepler's telescope, and
 * under it the naked eye's moon to the same scale; on the right a made-up piece of moon, always as large, as
 * blurred as the finest detail seen.
 */
export function EyepieceView({ telescope, shown }: { telescope: Telescope; shown: TelescopeFigures }) {
  const { t } = useTranslation();
  const id = useId();
  const v = (key: string) => t(`experiments.telescope.view.${key}`);
  const field = (shown.field_seen_deg / 2) * PER_DEG;
  const moon = (shown.moon_seen_deg / 2) * PER_DEG;
  const turned = telescope.kind === "kepler" ? 180 : 0;
  return (
    <svg
      viewBox={`0 0 ${LOOK.width} ${LOOK.height}`}
      role="img"
      aria-label={t("experiments.telescope.view_eyepiece")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}field`}>
          <circle cx={LOOK.left} cy={LOOK.cy} r={field} />
        </clipPath>
        <clipPath id={`${id}piece`}>
          <circle cx={LOOK.right} cy={LOOK.cy} r={LOOK.r} />
        </clipPath>
        <filter id={`${id}blur`} filterUnits="userSpaceOnUse" x={-120} y={-120} width={240} height={240}>
          <feGaussianBlur stdDeviation={(shown.finest_km * BELL).toFixed(2)} />
        </filter>
      </defs>
      <rect width={LOOK.width} height={LOOK.height} fill="#000000" />
      <g clipPath={`url(#${id}field)`}>
        <circle cx={LOOK.left} cy={LOOK.cy} r={field} fill={PAINT.night} />
        <g transform={`translate(${LOOK.left} ${LOOK.cy}) scale(${moon / 100}) rotate(${turned})`}>
          <Moon />
        </g>
      </g>
      <circle cx={LOOK.left} cy={LOOK.cy} r={field} fill="none" stroke="#5b6478" />
      <circle cx={LOOK.width / 2} cy={188} r={(moonDeg() / 2) * PER_DEG} fill={PAINT.ground} />
      <g clipPath={`url(#${id}piece)`}>
        <g transform={`translate(${LOOK.right} ${LOOK.cy}) scale(${PER_KM})`}>
          <g filter={`url(#${id}blur)`}>
            <Piece />
          </g>
        </g>
      </g>
      <circle cx={LOOK.right} cy={LOOK.cy} r={LOOK.r} fill="none" stroke="#5b6478" />
      <g fontSize={11} textAnchor="middle" fill="#e6e8ee">
        <text x={LOOK.left} y={12}>
          {v("field")}
        </text>
        <text x={LOOK.right} y={12}>
          {v("piece")}
        </text>
        <text x={LOOK.width / 2} y={205}>
          {v("naked")}
        </text>
      </g>
    </svg>
  );
}

/** The rays' drawing: the objective's place, units for a millimetre along the tube, and heights 4.5 times that. */
const RAYS = { width: 560, height: 206, x0: 60, cy: 102, perMm: 0.352, higher: 4.5, clear: 82 } as const;
const PER_MM_UP = RAYS.perMm * RAYS.higher;

/** A thin lens from the side: bulging where it converges, hollow where it spreads. */
function Lens({ x, half, hollow }: { x: number; half: number; hollow: boolean }) {
  const { cy } = RAYS;
  const d = hollow
    ? `M${x - 6},${cy - half} H${x + 6} Q${x - 1},${cy} ${x + 6},${cy + half} H${x - 6} Q${x + 1},${cy} ${x - 6},${cy - half} Z`
    : `M${x},${cy - half} Q${x + 11},${cy} ${x},${cy + half} Q${x - 11},${cy} ${x},${cy - half} Z`;
  return <path d={d} className="fill-current" fillOpacity={0.18} stroke="currentColor" strokeWidth={1.4} />;
}

/** One ray as drawn: from the left through both lenses, on to the drawing's end or until it would leave it. */
function rayPoints(telescope: Telescope, heightMm: number, angle: number): string {
  const ray = trace(telescope, heightMm, angle);
  const x1 = RAYS.x0 + lengthMm(telescope) * RAYS.perMm;
  const before = 56 / RAYS.perMm;
  const y = (mm: number) => mm * PER_MM_UP;
  const steep = ray.leaving * RAYS.higher;
  const room = RAYS.width - 6 - x1;
  const bound = steep === 0 ? room : ((steep > 0 ? RAYS.clear : -RAYS.clear) - y(ray.second_mm)) / steep;
  const on = Math.max(0, Math.min(room, bound));
  const points: [number, number][] = [
    [RAYS.x0 - 56, y(heightMm - angle * before)],
    [RAYS.x0, y(heightMm)],
    [x1, y(ray.second_mm)],
    [x1 + on, y(ray.second_mm) + steep * on],
  ];
  return points.map(([px, up]) => `${px.toFixed(1)},${(RAYS.cy - up).toFixed(1)}`).join(" ");
}

/**
 * The telescope from the side: rays from the moon's middle and from its upper rim (or from the field's, where
 * the moon does not fit in it) through both lenses, the moon's picture as an arrow, dashed where Galilei's
 * eyepiece catches the light before it, and the eye's pupil.
 */
export function RaysView({ telescope, shown }: { telescope: Telescope; shown: TelescopeFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.telescope.view.${key}`);
  const { cy, x0 } = RAYS;
  const kepler = telescope.kind === "kepler";
  const x1 = x0 + shown.length_mm * RAYS.perMm;
  // Kepler's exit pupil lies behind the eyepiece, Galilei's inside the tube: there the eye goes close to the glass.
  const eyeX = x1 + (kepler ? (shown.length_mm / Math.abs(shown.magnification)) * RAYS.perMm : 7);
  const focus = x0 + telescope.objective_mm * RAYS.perMm;
  const halfPicture = (shown.picture_mm / 2) * PER_MM_UP;
  // Light from the moon's upper rim comes down through the objective.
  const angle = (-Math.min(moonDeg(), shown.field_deg) / 2) * (Math.PI / 180);
  const top = 0.95 * (telescope.aperture_mm / 2);
  const heights = [top, 0, -top];
  const widest = Math.max(...heights.map((h) => Math.abs(trace(telescope, h, angle).second_mm)));
  const pupil = (telescope.pupil_mm / 2) * PER_MM_UP;
  return (
    <svg
      viewBox={`0 0 ${RAYS.width} ${RAYS.height}`}
      role="img"
      aria-label={t("experiments.telescope.view_rays")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={4}
        y1={cy}
        x2={RAYS.width - 4}
        y2={cy}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="2 4"
      />
      {[
        { angle: 0, color: hue(MIDDLE_HUE) },
        { angle, color: hue(EDGE_HUE) },
      ].map((bundle) =>
        heights.map((h) => (
          <polyline
            key={`${bundle.color} ${bundle.angle} ${h}`}
            points={rayPoints(telescope, h, bundle.angle)}
            fill="none"
            stroke={bundle.color}
            strokeWidth={1.3}
          />
        )),
      )}
      <Lens x={x0} half={(telescope.aperture_mm / 2) * PER_MM_UP} hollow={false} />
      <Lens x={x1} half={Math.max(12, (widest + 2) * PER_MM_UP)} hollow={!kepler} />
      <path
        d={`M${focus},${cy - halfPicture} V${cy + halfPicture} m-3,-4 l3,4 l3,-4`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray={kepler ? undefined : "2 2"}
      />
      <path
        d={`M${eyeX},${cy - pupil - 14} V${cy - pupil} M${eyeX},${cy + pupil} V${cy + pupil + 14}`}
        stroke="currentColor"
        strokeWidth={3}
      />
      <g fontSize={15} className="fill-current">
        <text x={6} y={14}>
          {v("front")}
        </text>
        <text x={x1} y={RAYS.height - 6} textAnchor="middle">
          {v("back")}
        </text>
        <text x={Math.max(eyeX, 150)} y={14} textAnchor="middle">
          {v("eye")}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame in its own units, and its ends: magnifications and kilometres, both in equal ratios. */
const CHART = { width: 320, height: 190, left: 34, right: 276, base: 150, top: 28 } as const;
const POWERS = [4, 240] as const;
const KM = [1.5, 32] as const;
const WIDTHS_MM = [30, 60, 100] as const;

const chartX = (power: number) =>
  CHART.left + (Math.log(power / POWERS[0]) / Math.log(POWERS[1] / POWERS[0])) * (CHART.right - CHART.left);
const chartY = (km: number) => CHART.base - (Math.log(km / KM[0]) / Math.log(KM[1] / KM[0])) * (CHART.base - CHART.top);

/** The finest detail seen on the moon over the magnification, for three widths of the front lens. */
export function LimitChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.telescope.chart.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  const powers = Array.from({ length: 161 }, (_, i) => POWERS[0] * (POWERS[1] / POWERS[0]) ** (i / 160));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.telescope.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <g fontSize={9} className="fill-current">
        {[5, 10, 20, 50, 100, 200].map((power) => (
          <g key={power}>
            <line x1={chartX(power)} y1={CHART.base} x2={chartX(power)} y2={CHART.base + 3} stroke="currentColor" />
            <text x={chartX(power)} y={CHART.base + 13} textAnchor="middle">
              {`${n(power)}×`}
            </text>
          </g>
        ))}
        {[2, 5, 10, 20].map((km) => (
          <g key={km}>
            <line x1={CHART.left - 3} y1={chartY(km)} x2={CHART.left} y2={chartY(km)} stroke="currentColor" />
            <text x={CHART.left - 6} y={chartY(km) + 3} textAnchor="end">
              {n(km)}
            </text>
          </g>
        ))}
        <text x={6} y={14}>
          {c("axis_detail")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("axis_power")}
        </text>
      </g>
      {WIDTHS_MM.map((width, i) => (
        <g key={width}>
          <polyline
            points={powers.map((p) => `${chartX(p).toFixed(1)},${chartY(finestKm(width, p)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(LIMIT_HUES[i])}
            strokeWidth={2}
          />
          <text x={CHART.right + 4} y={chartY(finestKm(width, POWERS[1])) + 3} fontSize={9} className="fill-current">
            {`${n(width)} mm`}
          </text>
        </g>
      ))}
    </svg>
  );
}
