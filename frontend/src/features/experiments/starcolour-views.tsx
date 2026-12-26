/**
 * The drawings of the page `starcolour`: `StarView`, `MapView`, `TrickView`.
 *
 * Apart from `starcolour-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `starcolour-sections.tsx` the text below it. Every number drawn is the port's (`simulate/starcolour.ts`), the curve Planck's law in
 * `simulate/thermal.ts`; the colours are the site's own way from a wavelength to the screen. Hot stands on the left, as on the
 * astronomers' map.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  REAL,
  REAL_NAMES,
  screen,
  SUN_K,
  TEMPERATURE_K,
  thermometerK,
  type RealName,
  type Star,
  type StarFigures,
} from "./simulate/starcolour";
import { spectralRadiance } from "./simulate/thermal";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's orange for the reader's star. */
const NOW = 3;
/** The colours drawn, nm, and the two filters' mean wavelengths (Wikipedia, "UBV photometric system"). */
const FROM_NM = 390;
const TO_NM = 700;
const TICKS_NM = [400, 500, 600, 700];
const FILTERS = [
  { letter: "B", nm: 442 },
  { letter: "V", nm: 540 },
] as const;

/** One wavelength's colour, as bright as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}
const RAINBOW = Array.from({ length: 32 }, (_, k) => FROM_NM + 10 * k).map((nm) => ({ nm, colour: spectral(nm) }));

/** The star's drawing in its own units: the disc on the left, the curve on the right. */
const VIEW = {
  width: 400,
  height: 200,
  left: 158,
  right: 388,
  top: 30,
  foot: 164,
  disc: 74,
  middle: 97,
  radius: 60,
} as const;
const nmX = (nm: number) => VIEW.left + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (VIEW.right - VIEW.left);
const GRID_NM = Array.from({ length: 63 }, (_, k) => FROM_NM + 5 * k);

/** The star's surface in its colour, and its light by wavelength with the two filters, the strongest visible always as high. */
export function StarView({ temperature, shown }: { temperature: number; shown: StarFigures }) {
  const { t } = useTranslation();
  const id = useId();
  const { path, height } = useMemo(() => {
    const light = (nm: number) => spectralRadiance(nm * 1e-9, temperature);
    const most = Math.max(...GRID_NM.map(light));
    const y = (nm: number) => VIEW.foot - (light(nm) / most) * (VIEW.foot - VIEW.top);
    return { path: GRID_NM.map((nm) => `L${nmX(nm).toFixed(1)},${y(nm).toFixed(1)}`).join(""), height: y };
  }, [temperature]);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.starcolour.view_star")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={id}>
          {RAINBOW.map(({ nm, colour }) => (
            <stop key={nm} offset={(nm - FROM_NM) / (TO_NM - FROM_NM)} stopColor={colour} />
          ))}
        </linearGradient>
      </defs>
      <rect x={6} y={14} width={136} height={166} rx={8} fill="rgb(10 10 16)" />
      <circle
        data-testid="disc"
        data-word={shown.word}
        cx={VIEW.disc}
        cy={VIEW.middle}
        r={VIEW.radius}
        fill={css(shown.screen)}
      />
      <path
        d={`M${VIEW.left},${VIEW.foot}${path}L${VIEW.right},${VIEW.foot}Z`}
        fill={`url(#${id})`}
        fillOpacity={0.55}
      />
      <path d={path.replace("L", "M")} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {FILTERS.map(({ letter, nm }) => (
        <g key={letter}>
          <line x1={nmX(nm)} y1={height(nm)} x2={nmX(nm)} y2={VIEW.foot} stroke="currentColor" strokeWidth={4} />
          <text x={nmX(nm)} y={20} fontSize={14} fontWeight={700} textAnchor="middle" className="fill-current">
            {letter}
          </text>
        </g>
      ))}
      <line x1={VIEW.left} y1={VIEW.foot} x2={VIEW.right} y2={VIEW.foot} stroke="currentColor" />
      {TICKS_NM.map((nm) => (
        <text
          key={nm}
          x={nmX(nm)}
          y={VIEW.foot + 18}
          fontSize={12}
          textAnchor={nm === TO_NM ? "end" : "middle"}
          className="fill-current"
        >
          {nm === TO_NM ? `${nm}\u00a0nm` : nm}
        </text>
      ))}
    </svg>
  );
}

const [COOLEST, HOTTEST] = TEMPERATURE_K;
/** The temperature's axis of the map and of the trick's chart, hot on the left. */
const AXIS = { left: 44, right: 388 } as const;
const TICKS_K = [30000, 10000, 5000, 2500];
const kelvinX = (kelvin: number) =>
  AXIS.left + (Math.log(HOTTEST / kelvin) / Math.log(HOTTEST / COOLEST)) * (AXIS.right - AXIS.left);
const STRIP = Array.from({ length: 21 }, (_, k) => k / 20).map((share) => ({
  share,
  colour: css(screen(HOTTEST * (COOLEST / HOTTEST) ** share)),
}));

/** The axis: a strip in the stars' colours, the temperatures, and which end is hot. */
function KelvinAxis({ foot }: { foot: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  return (
    <g fontSize={12} className="fill-current">
      <defs>
        <linearGradient id={id}>
          {STRIP.map(({ share, colour }) => (
            <stop key={share} offset={share} stopColor={colour} />
          ))}
        </linearGradient>
      </defs>
      <rect
        x={AXIS.left}
        y={foot}
        width={AXIS.right - AXIS.left}
        height={9}
        fill={`url(#${id})`}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {TICKS_K.map((kelvin) => (
        <text
          key={kelvin}
          x={kelvinX(kelvin)}
          y={foot + 24}
          textAnchor={kelvin === HOTTEST ? "start" : kelvin === COOLEST ? "end" : "middle"}
        >
          {`${formatNumber(kelvin, 0, locale)}${kelvin === COOLEST ? "\u00a0K" : ""}`}
        </text>
      ))}
      <text x={AXIS.left} y={foot + 40} fontWeight={700}>
        {t("experiments.starcolour.view.hot")}
      </text>
      <text x={AXIS.right} y={foot + 40} fontWeight={700} textAnchor="end">
        {t("experiments.starcolour.view.cool")}
      </text>
    </g>
  );
}

/** Where a star's name stands beside its dot. */
interface Place {
  dx: number;
  dy: number;
  anchor: "start" | "middle" | "end";
}
const ABOVE: Place = { dx: 0, dy: -9, anchor: "middle" };
const BELOW: Place = { dx: 0, dy: 18, anchor: "middle" };
const LEFT: Place = { dx: -9, dy: 2, anchor: "end" };

/** The ten real stars, each in its colour with its name. */
function RealStars({ y, places }: { y: (name: RealName) => number; places: Record<RealName, Place> }) {
  const { t } = useTranslation();
  return REAL_NAMES.map((name) => {
    const x = kelvinX(REAL[name].temperature_k);
    const { dx, dy, anchor } = places[name];
    return (
      <g key={name}>
        <circle cx={x} cy={y(name)} r={5} fill={css(screen(REAL[name].temperature_k))} stroke="currentColor" />
        <text x={x + dx} y={y(name) + dy} fontSize={11.5} textAnchor={anchor} className="fill-current">
          {t(`experiments.starcolour.stars.${name}`)}
        </text>
      </g>
    );
  });
}

/** The map in its own units; its scale in powers of ten of the Sun's light. */
const MAP = { width: 400, height: 292, top: 32, foot: 242, most: 9, least: -6.5 } as const;
const TICKS_L: readonly (readonly [number, string])[] = [
  [9, "10⁹"],
  [6, "10⁶"],
  [3, "10³"],
  [0, "1"],
  [-3, "10⁻³"],
  [-6, "10⁻⁶"],
];
const lightY = (log: number) => MAP.top + ((MAP.most - log) / (MAP.most - MAP.least)) * (MAP.foot - MAP.top);
const SIZES = [0.01, 1, 100];
/** Clear of the reader's ring, which may lie round any of them. */
const OVER: Place = { dx: 0, dy: -14, anchor: "middle" };
const UNDER: Place = { dx: 0, dy: 22, anchor: "middle" };
const MAP_PLACES: Record<RealName, Place> = {
  bellatrix: OVER,
  sirius_b: { dx: -8, dy: 22, anchor: "start" },
  rigel: OVER,
  sirius: OVER,
  procyon: OVER,
  sun: UNDER,
  arcturus: UNDER,
  aldebaran: { dx: 13, dy: 15, anchor: "start" },
  // To the left: over its dot runs the line of a million Suns.
  betelgeuse: { dx: -14, dy: 4, anchor: "end" },
  proxima: { dx: 17, dy: 22, anchor: "end" },
};
/** The light of a star of this size at the scale's end, as a power of ten. */
const endLog = (radius: number, kelvin: number) => 2 * Math.log10(radius) + 4 * Math.log10(kelvin / SUN_K);

/** The astronomers' map: light over temperature, ten real stars, lines of equal size and the reader's star in a ring. */
export function MapView({ star, shown }: { star: Star; shown: StarFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.starcolour.view_map")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} fontWeight={700} className="fill-current">
        {t("experiments.starcolour.view.light")}
      </text>
      {TICKS_L.map(([log, words]) => (
        <g key={log}>
          <line
            x1={AXIS.left}
            y1={lightY(log)}
            x2={AXIS.right}
            y2={lightY(log)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={AXIS.left - 6} y={lightY(log) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {words}
          </text>
        </g>
      ))}
      {SIZES.map((radius) => (
        <g key={radius}>
          <line
            x1={AXIS.left}
            y1={lightY(endLog(radius, HOTTEST))}
            x2={AXIS.right}
            y2={lightY(endLog(radius, COOLEST))}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
          <text x={AXIS.left + 3} y={lightY(endLog(radius, HOTTEST)) - 6} fontSize={11.5} className="fill-current">
            {`${formatNumber(radius, radius < 1 ? 2 : 0, locale)}\u00a0R☉`}
          </text>
        </g>
      ))}
      <RealStars y={(name) => lightY(Math.log10(REAL[name].luminosity_sun))} places={MAP_PLACES} />
      <circle
        data-testid="now"
        cx={kelvinX(star.temperature_k)}
        cy={lightY(Math.log10(shown.luminosity_sun))}
        r={9}
        fill="none"
        stroke={hue(NOW)}
        strokeWidth={3}
      />
      <KelvinAxis foot={MAP.foot} />
    </svg>
  );
}

/** The trick's chart: the measured colour index over the temperature, the bluest at the foot. */
const TRICK = { width: 400, height: 272, top: 30, foot: 222, most: 2.9, least: -0.7 } as const;
const TICKS_INDEX = [2, 1, 0];
const indexY = (index: number) =>
  TRICK.top + ((TRICK.most - index) / (TRICK.most - TRICK.least)) * (TRICK.foot - TRICK.top);
/** From the hottest temperature's index, -0.484, to the coolest's, 2.823. */
const CURVE = Array.from({ length: 111 }, (_, k) => -0.48 + 0.03 * k)
  .map((index, k) => `${k ? "L" : "M"}${kelvinX(thermometerK(index)).toFixed(1)},${indexY(index).toFixed(1)}`)
  .join("");
const TRICK_PLACES: Record<RealName, Place> = {
  bellatrix: { dx: 9, dy: -4, anchor: "start" },
  sirius_b: ABOVE,
  rigel: ABOVE,
  sirius: BELOW,
  procyon: { dx: -6, dy: -7, anchor: "end" },
  sun: { dx: 9, dy: 10, anchor: "start" },
  arcturus: LEFT,
  aldebaran: LEFT,
  betelgeuse: LEFT,
  proxima: { dx: 14, dy: 18, anchor: "end" },
};

/** The colour as a thermometer: the formula's line for black bodies, and the ten stars as measured. */
export function TrickView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.starcolour.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} fontWeight={700} className="fill-current">
        {t("experiments.starcolour.view.index")}
      </text>
      {TICKS_INDEX.map((index) => (
        <g key={index}>
          <line
            x1={AXIS.left}
            y1={indexY(index)}
            x2={AXIS.right}
            y2={indexY(index)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={AXIS.left - 8} y={indexY(index) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {index}
          </text>
        </g>
      ))}
      <path d={CURVE} fill="none" stroke="currentColor" strokeWidth={2} strokeOpacity={0.7} />
      <RealStars y={(name) => indexY(REAL[name].index)} places={TRICK_PLACES} />
      <KelvinAxis foot={TRICK.foot} />
    </svg>
  );
}
