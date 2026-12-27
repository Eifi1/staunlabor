/**
 * The drawings of the sextant's page: `SextantView`, `ChartView`, `EarthView`, and how an angle and a place are written.
 *
 * Apart from `sextant-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `sextant-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/sextant.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HALF_SUN_MIN, HORIZON_MIRROR_DEG, type Sight, type SightFigures } from "./simulate/sextant";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the sea and what is worked out, its orange for the Sun and its light. */
const SEA = 0;
const SUN = 3;
/** What the telescope shows above and below its middle, minutes of arc: nearer than this a reading is worth something. */
export const FIELD_MIN = 60;

const RAD = Math.PI / 180;
type Point = readonly [number, number];
/** The point `r` from `from` in the direction `deg`, counted from the right against the clock. */
const polar = ([x, y]: Point, r: number, deg: number): Point => [
  x + r * Math.cos(deg * RAD),
  y - r * Math.sin(deg * RAD),
];
const xy = ([x, y]: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;
/** An arc round `centre` from one direction to another, up to half a turn. */
function arcPath(centre: Point, r: number, from: number, to: number): string {
  return `M${xy(polar(centre, r, from))} A${r},${r} 0 0 ${to > from ? 0 : 1} ${xy(polar(centre, r, to))}`;
}

/** An angle as sailors write it, degrees and tenths of a minute, without its sign. */
export function angleText(deg: number, locale: string): string {
  const tenths = Math.round(Math.abs(deg) * 600);
  return `${formatNumber(Math.floor(tenths / 600), 0, locale)}°\u00a0${formatNumber((tenths % 600) / 10, 1, locale)}′`;
}

/** Latitude and longitude with their sides, in the page's language. */
export function usePlaceText() {
  const { t } = useTranslation();
  const locale = useLocale();
  const side = (key: string, deg: number) => t(`experiments.sextant.place.${key}`, { angle: angleText(deg, locale) });
  return {
    latitude: (deg: number) => side(deg < 0 ? "south" : "north", deg),
    longitude: (deg: number) => side(deg < 0 ? "west" : "east", deg),
  };
}

/** The sextant in its own units: the index mirror the arm turns about, the horizon mirror, the eye, the frame's arc. From one mirror
 *  to the other it goes 50° down, so the horizon mirror throws the light level to the eye when it leans by the engine's 65°. */
const SCENE = { width: 520, height: 320, far: 112, sun: 10 } as const;
const INDEX: Point = [290, 130];
const HORIZON: Point = [348, 199];
const EYE_X = 108;
const ARC = { r: 150, labels: 167, from: -120, frame: [-125, -47] } as const;
/** The telescope's round field: its middle and radius. */
const FIELD = { x: 100, y: 118, r: 60 } as const;

function Mirror({ at, deg }: { at: Point; deg: number }) {
  const [a, b] = [polar(at, 19, deg), polar(at, 19, deg + 180)];
  return <path d={`M${xy(a)} L${xy(b)}`} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />;
}

/** The sixth of a circle with its doubled scale, and the arm on it. */
function Frame({ armDeg }: { armDeg: number }) {
  const locale = useLocale();
  const [left, right] = ARC.frame;
  const pointer = polar(INDEX, ARC.r + 4, ARC.from + armDeg);
  return (
    <>
      <path
        d={`M${xy(INDEX)} L${xy(polar(INDEX, ARC.r, left))} A${ARC.r},${ARC.r} 0 0 0 ${xy(polar(INDEX, ARC.r, right))} Z`}
        fill="currentColor"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {[0, 10, 20, 30, 40, 50, 60].map((arm) => {
        const [x, y] = polar(INDEX, ARC.labels, ARC.from + arm);
        const [a, b] = [polar(INDEX, ARC.r - 8, ARC.from + arm), polar(INDEX, ARC.r, ARC.from + arm)];
        return (
          <g key={arm}>
            <path d={`M${xy(a)} L${xy(b)}`} stroke="currentColor" />
            <text x={x} y={y + 5} fontSize={14} textAnchor="middle" className="fill-current">
              {formatNumber(2 * arm, 0, locale)}
            </text>
          </g>
        );
      })}
      <path d={`M${xy(INDEX)} L${xy(pointer)}`} stroke="currentColor" strokeWidth={6} strokeLinecap="round" />
    </>
  );
}

/** What the eye sees: the sea in front and the Sun's image over it, two degrees from top to bottom. */
function Telescope({ imageMin }: { imageMin: number }) {
  const hue = useChartHue();
  const clip = useId().replace(/[^\w-]/g, "");
  const per = FIELD.r / FIELD_MIN;
  const seen = Math.abs(imageMin + HALF_SUN_MIN) < FIELD_MIN + HALF_SUN_MIN;
  const { x, y, r } = FIELD;
  return (
    <g>
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill="var(--bg-surface)" />
        <rect x={x - r} y={y} width={2 * r} height={r} fill={hue(SEA)} fillOpacity={0.4} />
        <path d={`M${x - r},${y} h${2 * r}`} stroke="currentColor" />
        {seen && (
          <circle
            data-testid="image"
            cx={x}
            cy={y - per * (imageMin + HALF_SUN_MIN)}
            r={per * HALF_SUN_MIN}
            fill={hue(SUN)}
          />
        )}
      </g>
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={3} />
      {!seen && (
        // An arrow to where the Sun still is.
        <path
          d={imageMin > 0 ? `M${x},${y - r + 10} l9,16 h-18 Z` : `M${x},${y + r - 10} l9,-16 h-18 Z`}
          fill={hue(SUN)}
        />
      )}
    </g>
  );
}

/** The sextant from the side, the eye at the left and the sea at the right; the direction its mirrors look in dashed. */
export function SextantView({ sight, shown }: { sight: Sight; shown: SightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const gaze = sight.reading_deg;
  const degrees = (value: number) => `${formatNumber(value, 1, locale)}°`;
  const [sunX, sunY] = polar(INDEX, SCENE.far, shown.touch_deg);
  const level = HORIZON[1];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sextant.view_sextant")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={22} fontSize={15} className="fill-current">
        {t("experiments.sextant.scene.arm", { angle: degrees(shown.arm_deg) })}
      </text>
      <text x={12} y={43} fontSize={15} className="fill-current">
        {t("experiments.sextant.scene.gaze", { angle: degrees(gaze) })}
      </text>
      <rect x={420} y={level} width={SCENE.width - 420} height={14} fill={hue(SEA)} fillOpacity={0.4} />
      <text x={466} y={level + 32} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.sextant.scene.horizon")}
      </text>
      <Frame armDeg={shown.arm_deg} />
      <path d={`M${EYE_X},${level} H${SCENE.width}`} stroke="currentColor" strokeDasharray="2 4" />
      <path d={`M${xy(INDEX)} h${SCENE.far}`} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="2 4" />
      <path d={arcPath(INDEX, 44, 0, gaze)} fill="none" stroke={hue(SUN)} strokeWidth={2} />
      <path d={arcPath(INDEX, 70, ARC.from, ARC.from + shown.arm_deg)} fill="none" stroke={hue(SEA)} strokeWidth={3} />
      <circle cx={sunX} cy={sunY} r={SCENE.sun} fill={hue(SUN)} />
      <path
        d={`M${xy(polar(INDEX, SCENE.far, gaze))} L${xy(INDEX)} L${xy(HORIZON)} H${EYE_X + 14}`}
        fill="none"
        stroke={hue(SUN)}
        strokeWidth={2}
        strokeDasharray="7 4"
      />
      <Mirror at={INDEX} deg={HORIZON_MIRROR_DEG + shown.arm_deg} />
      <Mirror at={HORIZON} deg={HORIZON_MIRROR_DEG} />
      <rect
        x={130}
        y={level - 9}
        width={92}
        height={18}
        rx={4}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle cx={EYE_X} cy={level} r={6} fill="currentColor" />
      <Telescope imageMin={shown.image_min} />
    </svg>
  );
}

/** The chart: its middle, its ring's radius, and the distances the ring may stand for, nautical miles. */
const CHART = { width: 340, height: 250, x: 170, y: 120, r: 88 } as const;
const RINGS_MILES = [2, 5, 10, 20, 50, 100] as const;

/** The ship in the middle and, if the Sun was near enough to the horizon to be read, the place that reading and clock give. */
export function ChartView({ shown }: { shown: SightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const read = Math.abs(shown.image_min) <= FIELD_MIN;
  const ring = RINGS_MILES.find((miles) => miles >= shown.off_miles) ?? RINGS_MILES[RINGS_MILES.length - 1];
  const { x, y, r } = CHART;
  const per = r / ring;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sextant.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={x} cy={y} r={r} fill={hue(SEA)} fillOpacity={0.12} stroke="currentColor" />
      <path d={`M${x - r},${y} h${2 * r} M${x},${y - r} v${2 * r}`} stroke="currentColor" strokeOpacity={0.35} />
      <text x={x} y={20} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.sextant.chart.north")}
      </text>
      <circle cx={x} cy={y} r={7} fill="none" stroke="currentColor" strokeWidth={2} />
      {read && (
        <circle
          data-testid="found"
          cx={x + per * shown.east_miles}
          cy={y - per * shown.north_miles}
          r={4}
          fill={hue(SUN)}
          stroke="currentColor"
        />
      )}
      <text x={x} y={232} fontSize={13} textAnchor="middle" className="fill-current">
        {read
          ? t("experiments.sextant.chart.ring", { miles: formatNumber(ring, 0, locale) })
          : t("experiments.sextant.chart.unread")}
      </text>
    </svg>
  );
}

const EARTH = { width: 340, height: 264, r: 78, ray: 104 } as const;
const CENTRE: Point = [122, 140];

/** Why the noon height gives the latitude: the ship on the round earth, the Sun's parallel light, and the same angle twice. */
export function EarthView({ sight, shown }: { sight: Sight; shown: SightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { latitude_deg: latitude, declination_deg: declination } = sight;
  const ship = polar(CENTRE, EARTH.r, latitude);
  const zenith = polar(CENTRE, EARTH.r + 40, latitude);
  const sunward = polar(CENTRE, EARTH.r + EARTH.ray, declination);
  const [a, b] = [polar(ship, 42, latitude + 90), polar(ship, 42, latitude - 90)];
  // The Sun's words stand on the side of its rays away from the ship, further off where the ray slants towards them.
  const below = latitude >= declination;
  const slant = 90 * Math.tan(declination * RAD);
  const wordsY = sunward[1] + (below ? 18 + Math.max(0, slant) : -10 - Math.max(0, -slant));
  const degrees = (value: number) => `${formatNumber(value, 1, locale)}°`;
  return (
    <svg
      viewBox={`0 0 ${EARTH.width} ${EARTH.height}`}
      role="img"
      aria-label={t("experiments.sextant.view_earth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {`90° − ${degrees(shown.altitude_deg)} = ${degrees(90 - shown.altitude_deg)}`}
      </text>
      <circle cx={CENTRE[0]} cy={CENTRE[1]} r={EARTH.r} fill={hue(SEA)} fillOpacity={0.15} stroke="currentColor" />
      <path d={`M${CENTRE[0] - EARTH.r},${CENTRE[1]} h${2 * EARTH.r}`} stroke="currentColor" strokeDasharray="3 3" />
      <text x={CENTRE[0] - EARTH.r + 8} y={CENTRE[1] - 6} fontSize={12} className="fill-current">
        {t("experiments.sextant.earth.equator")}
      </text>
      <path
        d={`M${xy(CENTRE)} L${xy(sunward)} M${xy(ship)} L${xy(polar(ship, EARTH.ray, declination))}`}
        stroke={hue(SUN)}
        strokeWidth={2}
      />
      <path d={`M${xy(CENTRE)} L${xy(zenith)}`} stroke="currentColor" strokeWidth={1.5} />
      <path d={`M${xy(a)} L${xy(b)}`} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`${arcPath(CENTRE, 34, declination, latitude)} ${arcPath(ship, 26, declination, latitude)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <circle cx={ship[0]} cy={ship[1]} r={4.5} fill="currentColor" />
      <text
        x={zenith[0] + (below ? -4 : 6)}
        y={zenith[1] + (below ? -5 : 14)}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.sextant.earth.zenith")}
      </text>
      <text x={EARTH.width - 8} y={wordsY} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.sextant.earth.sun")}
      </text>
    </svg>
  );
}
