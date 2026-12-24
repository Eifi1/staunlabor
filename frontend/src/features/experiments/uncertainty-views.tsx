/**
 * The drawings of the narrower, the wider: `SceneView`, `WidthChart`, `TrickView`.
 *
 * Apart from `uncertainty-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `uncertainty-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/uncertainty.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, onScreen } from "./simulate/colour";
import { laserColour } from "./simulate/slits";
import {
  beam,
  BEST_FRESNEL,
  FAR_HALF,
  halfStrip,
  LIGHT_M,
  lands,
  TRAVELLERS,
  type Setup,
  type SlitFigures,
  type Traveller,
} from "./simulate/uncertainty";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the field's top and foot, plate and screen, the strip and the curve beside it. */
const SCENE = {
  width: 580,
  height: 330,
  top: 34,
  foot: 284,
  plate: 150,
  screen: 410,
  strip: 30,
  curve: 456,
  most: 100,
};
const MIDDLE = (SCENE.top + SCENE.foot) / 2;
/** How much of the screen is shown, µm, and how long the measure beside the plate is, µm. */
const FIELD: Record<Traveller, { shown: number; measure: number }> = {
  light: { shown: 9000, measure: 1000 },
  electron: { shown: 56, measure: 10 },
  c70: { shown: 30, measure: 5 },
};
/** Steps from slit to screen the beam is drawn in, and places from the screen's middle to its edge. */
const PARTS = 40;
const PLACES = 60;
/** The screen's own dark, in light and dark mode alike, as the double slit's wall. */
const ROOM = "#0b0d12";

/** What a width is said in: millimetres for the light, micrometres for electrons and molecules. */
export const widthUnit = (traveller: Traveller) => (traveller === "light" ? "mm" : "µm");

/** A width, µm, in that unit, with three digits at most. */
export function widthText(traveller: Traveller, um: number, locale: string): string {
  const v = traveller === "light" ? um / 1000 : um;
  return `${formatNumber(v, v < 9.995 ? 2 : 1, locale)} ${widthUnit(traveller)}`;
}

/** A wavelength in nanometres for the light, in picometres for the others. */
export const waveText = (traveller: Traveller, wave_m: number, locale: string) =>
  traveller === "light"
    ? `${formatNumber(wave_m * 1e9, 0, locale)} nm`
    : `${formatNumber(wave_m * 1e12, wave_m < 1e-11 ? 1 : 0, locale)} pm`;

/** The light's own red, or a hue of the chart for what has no colour. */
function useBeamColour(traveller: Traveller): string {
  const hue = useChartHue();
  return traveller === "light" ? css(onScreen(laserColour(LIGHT_M * 1e9))) : hue(0);
}

/** The screen from the front, as bright as the wave lands there, and the same as a curve. */
function Screen({ setup, colour }: { setup: Setup; colour: string }) {
  const { top, foot, screen, strip, curve, most } = SCENE;
  const half = FIELD[setup.traveller].shown / 2;
  const found = Array.from({ length: PLACES + 1 }, (_, i) => lands(setup, (half * i) / PLACES));
  const peak = Math.max(...found);
  const places = Array.from({ length: 2 * PLACES + 1 }, (_, i) => found[Math.abs(i - PLACES)] / peak);
  const y = (i: number) => top + ((foot - top) * i) / (2 * PLACES);
  return (
    <g>
      <defs>
        <linearGradient id="uncertainty-screen" x1={0} y1={0} x2={0} y2={1}>
          {places.map((share, i) => (
            <stop
              key={i}
              offset={(i / (2 * PLACES)).toFixed(4)}
              stopColor={colour}
              stopOpacity={Number(share.toFixed(3))}
            />
          ))}
        </linearGradient>
      </defs>
      <rect x={screen} y={top} width={strip} height={foot - top} fill={ROOM} />
      <rect
        data-testid="screen-light"
        x={screen}
        y={top}
        width={strip}
        height={foot - top}
        fill="url(#uncertainty-screen)"
      />
      <rect x={screen} y={top} width={strip} height={foot - top} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <line x1={curve} y1={top} x2={curve} y2={foot} stroke="currentColor" strokeOpacity={0.4} />
      <polyline
        points={places.map((share, i) => `${(curve + most * share).toFixed(1)},${y(i).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={colour}
        strokeWidth={2.5}
      />
    </g>
  );
}

/** The measure the drawing's widths can be held against, standing beside the plate. */
function Measure({ traveller, perUm }: { traveller: Traveller; perUm: number }) {
  const locale = useLocale();
  const { measure } = FIELD[traveller];
  const long = measure * perUm;
  const v = traveller === "light" ? measure / 1000 : measure;
  return (
    <g>
      <path
        d={`M16,${MIDDLE - long / 2} h8 m-4,0 v${long} m-4,0 h8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={28} y={MIDDLE + 5} fontSize={14} className="fill-current">
        {`${formatNumber(v, 0, locale)} ${widthUnit(traveller)}`}
      </text>
    </g>
  );
}

/**
 * From above: the wave comes from the left in straight fronts, the plate lets a piece of it through,
 * and the coloured beam holds half of what got through on its way to the screen; at the right the
 * screen from the front with the brightness beside it. Across, everything is to scale.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: SlitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useBeamColour(setup.traveller);
  const { traveller, slit_um, screen_m } = setup;
  const { width, height, top, foot, plate, screen, strip } = SCENE;
  const perUm = (foot - top) / FIELD[traveller].shown;
  // A slit too narrow to be seen is still drawn as one.
  const gap = Math.max(2, slit_um * perUm);
  const edge = beam(setup, PARTS).map((um, k) => ({
    x: plate + ((screen - plate) * k) / PARTS,
    half: Math.max(1, (um * perUm) / 2),
  }));
  const side = (sign: number) => edge.map(({ x, half }) => `${x.toFixed(1)},${(MIDDLE + sign * half).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.uncertainty.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="uncertainty-room">
          <rect x={plate} y={top} width={screen - plate} height={foot - top} />
        </clipPath>
      </defs>
      <text x={16} y={22} fontSize={16} className="fill-current">
        {t(`experiments.uncertainty.scene.${traveller}`, { wave: waveText(traveller, shown.wave_m, locale) })}
      </text>
      {[82, 97, 112, 127].map((x) => (
        <line key={x} x1={x} y1={top} x2={x} y2={foot} stroke={colour} strokeWidth={3} strokeOpacity={0.6} />
      ))}
      <Measure traveller={traveller} perUm={perUm} />
      <g clipPath="url(#uncertainty-room)">
        <polygon
          data-testid="beam"
          points={[...side(-1), ...side(1).reverse()].join(" ")}
          fill={colour}
          fillOpacity={0.35}
          stroke={colour}
          strokeWidth={1.5}
        />
      </g>
      <rect
        data-testid="jaw"
        x={plate - 8}
        y={top}
        width={8}
        height={MIDDLE - gap / 2 - top}
        className="fill-current"
      />
      <rect x={plate - 8} y={MIDDLE + gap / 2} width={8} height={foot - MIDDLE - gap / 2} className="fill-current" />
      <Screen setup={setup} colour={colour} />
      <text x={plate - 4} y={height - 24} fontSize={16} textAnchor="middle" className="fill-current">
        {t("experiments.uncertainty.scene.slit")}
      </text>
      <text x={plate - 4} y={height - 6} fontSize={16} textAnchor="middle" className="fill-current">
        {widthText(traveller, slit_um, locale)}
      </text>
      <text x={(plate + screen) / 2} y={height - 24} fontSize={16} textAnchor="middle" className="fill-current">
        {`${formatNumber(screen_m, 2, locale)} m`}
      </text>
      <text x={screen + strip / 2} y={height - 24} fontSize={16} textAnchor="middle" className="fill-current">
        {t("experiments.uncertainty.scene.screen")}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 190, left: 40, right: 328, top: 26, base: 152 };

function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** 1, 2, 5, 10, 20 … as far as they lie between two widths, in the chart's unit. */
function ticksBetween(least: number, most: number): number[] {
  const all = [-2, -1, 0, 1, 2].flatMap((power) => [1, 2, 5].map((n) => Number((n * 10 ** power).toPrecision(1))));
  return all.filter((v) => v >= least * 0.999 && v <= most * 1.001);
}

/**
 * How wide the spot is for every slit, both on a scale of equal ratios: the curve comes down with the
 * shadow (dashed, half the slit) and goes up with the fan (dashed, one over the slit); the dot is now.
 */
export function WidthChart({ setup, shown }: { setup: Setup; shown: SlitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useBeamColour(setup.traveller);
  const { left, right, top, base } = CHART;
  const { traveller, screen_m } = setup;
  const [wave, , leastSlit, mostSlit] = TRAVELLERS[traveller];
  // √(λL), µm: the one length the whole picture scales with.
  const scale = Math.sqrt(wave * screen_m) * 1e6;
  const fan = FAR_HALF * scale ** 2;
  const low = 0.6 * scale * Math.sqrt(BEST_FRESNEL) * halfStrip(BEST_FRESNEL);
  const high = 1.2 * Math.max(fan / leastSlit, mostSlit / 2);
  const x = (um: number) => left + (Math.log(um / leastSlit) / Math.log(mostSlit / leastSlit)) * (right - left);
  const y = (um: number) => base - (Math.log(um / low) / Math.log(high / low)) * (base - top);
  const curve = useMemo(
    () =>
      Array.from({ length: 61 }, (_, i) => {
        const slit = leastSlit * (mostSlit / leastSlit) ** (i / 60);
        return [slit, slit * halfStrip((slit / scale) ** 2)] as const;
      }),
    [leastSlit, mostSlit, scale],
  );
  const inUnit = traveller === "light" ? 1000 : 1;
  const label = (v: number) => formatNumber(v, v < 1 ? 1 : 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.uncertainty.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {ticksBetween(leastSlit / inUnit, mostSlit / inUnit).map((v) => (
        <g key={v}>
          <line x1={x(v * inUnit)} y1={base} x2={x(v * inUnit)} y2={base + 3} stroke="currentColor" />
          <Words x={x(v * inUnit)} y={base + 14} anchor="middle">
            {label(v)}
          </Words>
        </g>
      ))}
      {ticksBetween(low / inUnit, high / inUnit).map((v) => (
        <g key={v}>
          <line x1={left - 3} y1={y(v * inUnit)} x2={left} y2={y(v * inUnit)} stroke="currentColor" />
          <Words x={left - 6} y={y(v * inUnit) + 3.5} anchor="end">
            {label(v)}
          </Words>
        </g>
      ))}
      <g stroke="currentColor" strokeDasharray="4 3" strokeOpacity={0.7}>
        <line x1={x(2 * low)} y1={base} x2={x(mostSlit)} y2={y(mostSlit / 2)} />
        <line x1={x(leastSlit)} y1={y(fan / leastSlit)} x2={x(fan / low)} y2={base} />
      </g>
      {/* Each word over its line's upper end, from where the line falls away under it. */}
      <Words x={right - 14} y={y(mostSlit / 2) + 1} anchor="end">
        {t("experiments.uncertainty.chart.shadow")}
      </Words>
      <Words x={left + 14} y={y(fan / leastSlit) + 1}>
        {t("experiments.uncertainty.chart.fan")}
      </Words>
      <polyline
        points={curve.map(([slit, half]) => `${x(slit).toFixed(1)},${y(half).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={colour}
        strokeWidth={2.5}
      />
      <circle
        data-testid="spot-now"
        cx={x(setup.slit_um)}
        cy={y(shown.half_um)}
        r={5}
        fill={colour}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <Words x={6} y={13}>
        {t("experiments.uncertainty.chart.axis_spot", { unit: widthUnit(traveller) })}
      </Words>
      <Words x={right} y={CHART.height - 6} anchor="end">
        {t("experiments.uncertainty.chart.axis_slit", { unit: widthUnit(traveller) })}
      </Words>
    </svg>
  );
}

/** The trick's drawing: the first slit's width and the momentum it leaves open, in the drawing's units. */
const TRICK = { width: 340, height: 176, base: 150, wide: 92, high: 28 };

/** Three slits, each half as wide as the one before: the place across, the sideways momentum up, `h` the area. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { base, wide, high } = TRICK;
  const slits = [
    { middle: 66, part: 1, place: "a", kick: "h/a" },
    { middle: 180, part: 2, place: "a/2", kick: "2 h/a" },
    { middle: 280, part: 4, place: "a/4", kick: "4 h/a" },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.uncertainty.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} y1={base} x2={TRICK.width - 10} y2={base} stroke="currentColor" />
      {slits.map(({ middle, part, place, kick }) => (
        <g key={part}>
          <rect
            x={middle - wide / part / 2}
            y={base - high * part}
            width={wide / part}
            height={high * part}
            fill={hue(0)}
            fillOpacity={0.3}
            stroke={hue(0)}
            strokeWidth={2}
          />
          <text x={middle} y={base + 17} fontSize={13} textAnchor="middle" className="fill-current">
            {place}
          </text>
          <text x={middle} y={base - high * part - 8} fontSize={13} textAnchor="middle" className="fill-current">
            {kick}
          </text>
        </g>
      ))}
    </svg>
  );
}
