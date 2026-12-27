/**
 * The drawings of the page `starspectrum`: `SpectrumView`, `StripView`, `ReadyChart`, `TrickView`.
 *
 * Apart from `starspectrum-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `starspectrum-sections.tsx` the text below it, `starspectrum-sort.tsx` the stars to sort, and this file the drawings. Every number
 * drawn is the port's (`simulate/starspectrum.ts`), the glow's curve `glow`'s; the colours are the site's own way from a wavelength
 * to the screen. How wide a line is drawn is this file's choice: wider with `ln(1 + τ)`.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import { radiance } from "./simulate/glow";
import {
  CALCIUM_K,
  CLASS_FROM_K,
  ELEMENTS,
  HELIUM_YELLOW,
  HYDROGEN_RED,
  LINES,
  NAMES,
  ready,
  TEMPERATURE_K,
  type Star,
  type StarFigures,
} from "./simulate/starspectrum";
import { STAGE, VIEW_FRAME } from "./stage";

/** The strip's ends, nm, and the wavelengths its scale names. */
const FROM_NM = 390;
const TO_NM = 700;
const TICKS_NM = [400, 450, 500, 550, 600, 650, 700];
/** The tick that stands without its number: beside the last one, which carries the unit, it would run into it. */
const CROWDED_NM = 650;
const DARK = "rgb(10 10 16)";
/** The palette's blue for what is ready to swallow light, its orange for the star now. */
const READY = 0;
const NOW = 3;

/** One wavelength's colour, as bright as the screen has it; the violet end no darker than the eye can still find. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}
const RAINBOW = Array.from({ length: 32 }, (_, k) => FROM_NM + 10 * k).map((nm) => ({ nm, colour: spectral(nm) }));

const wideNm = (depth: number) => 0.8 + 0.4 * Math.log1p(depth);
const darkOf = (depth: number) => -Math.expm1(-depth);

/** The light with its dark lines, from `x` on: the rainbow equally bright everywhere, so that only the lines tell stars apart. */
function Strip({ depths, x, y, width, height }: { depths: readonly number[]; x: number; y: number } & Size) {
  const id = useId();
  const perNm = width / (TO_NM - FROM_NM);
  return (
    <g>
      <defs>
        <linearGradient id={id}>
          {RAINBOW.map(({ nm, colour }) => (
            <stop key={nm} offset={(nm - FROM_NM) / (TO_NM - FROM_NM)} stopColor={colour} />
          ))}
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={width} height={height} fill={`url(#${id})`} />
      {LINES.map((line, k) => (
        <rect
          key={line.nm}
          x={x + (line.nm - FROM_NM - wideNm(depths[k]) / 2) * perNm}
          y={y}
          width={wideNm(depths[k]) * perNm}
          height={height}
          fill={DARK}
          fillOpacity={darkOf(depths[k])}
        />
      ))}
    </g>
  );
}
interface Size {
  width: number;
  height: number;
}

/** One star's strip alone, for the stars to sort; the button round it has the name. */
export function StripView({ depths }: { depths: readonly number[] }) {
  return (
    <svg viewBox="0 0 330 30" preserveAspectRatio="none" aria-hidden className="h-8 w-full rounded">
      <Strip depths={depths} x={0} y={0} width={330} height={30} />
    </svg>
  );
}

/** The main drawing in its own units: the column of names, the strip, the curve, the scale and the elements' rows. */
const VIEW = { width: 420, height: 300, left: 92, right: 410, strip: 12, tall: 46, curve: 68, foot: 150 } as const;
const ROWS = { top: 182, step: 19, mark: 12 } as const;
const xOf = (nm: number) => VIEW.left + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (VIEW.right - VIEW.left);

/** What the lines leave of the glow at a wavelength, each line a bell as wide as it is drawn. */
function leftAt(nm: number, depths: readonly number[]): number {
  return LINES.reduce((left, line, k) => {
    const off = (nm - line.nm) / (wideNm(depths[k]) / 2);
    return Math.abs(off) > 3 ? left : left * (1 - darkOf(depths[k]) * Math.exp(-off * off));
  }, 1);
}

/** The glow by wavelength, with the lines cut out of it, and dashed without them; the highest of the picture always as high. */
function curves(star: Star, depths: readonly number[]): { glow: string; light: string } {
  const at = (nm: number) => radiance({ temperature_k: star.temperature_k, law: "planck" }, nm);
  const grid = Array.from({ length: 2 * (TO_NM - FROM_NM) + 1 }, (_, k) => FROM_NM + k / 2);
  const values = grid.map(at);
  const most = Math.max(...values);
  const y = (share: number) => VIEW.foot - share * (VIEW.foot - VIEW.curve);
  const path = (shares: number[]) =>
    shares.map((share, k) => `${k ? "L" : "M"}${xOf(grid[k]).toFixed(1)},${y(share).toFixed(1)}`).join("");
  return {
    glow: path(values.map((v) => v / most)),
    light: path(values.map((v, k) => (v / most) * leftAt(grid[k], depths))),
  };
}

/**
 * A star's light spread out: on top the strip with its dark lines, under it on the same scale how bright each colour is, and then a
 * row for each element with the places of its lines, strong where the star shows them and faint where it does not.
 */
export function SpectrumView({ star, shown }: { star: Star; shown: StarFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, strip, tall, foot } = VIEW;
  const { glow, light } = useMemo(() => curves(star, shown.depths), [star, shown.depths]);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.starspectrum.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11.5} className="fill-current">
        <text x={8} y={strip + tall / 2 + 4}>
          {t("experiments.starspectrum.view.light")}
        </text>
        <text x={8} y={(VIEW.curve + foot) / 2 + 4}>
          {t("experiments.starspectrum.view.bright")}
        </text>
        {TICKS_NM.map((nm) => (
          <text key={nm} x={xOf(nm)} y={foot + 16} textAnchor={nm === TO_NM ? "end" : "middle"}>
            {nm === TO_NM ? `${nm}\u00a0nm` : nm === CROWDED_NM ? null : nm}
          </text>
        ))}
      </g>
      <Strip depths={shown.depths} x={left} y={strip} width={right - left} height={tall} />
      <path d={glow} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 3" />
      <path d={light} fill="none" stroke={hue(READY)} strokeWidth={1.5} strokeLinejoin="round" />
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      {TICKS_NM.map((nm) => (
        <line key={nm} x1={xOf(nm)} y1={foot} x2={xOf(nm)} y2={foot + 4} stroke="currentColor" />
      ))}
      {NAMES.map((name, row) => {
        const seen = shown.shown.includes(name);
        const y = ROWS.top + row * ROWS.step;
        return (
          <g key={name} data-testid={seen ? `seen-${name}` : `hidden-${name}`}>
            <text x={8} y={y + 10} fontSize={11.5} fontWeight={seen ? 700 : 400} className="fill-current">
              {t(`experiments.starspectrum.elements.${name}`)}
            </text>
            <line
              x1={left}
              y1={y + ROWS.mark}
              x2={right}
              y2={y + ROWS.mark}
              stroke="currentColor"
              strokeOpacity={0.3}
            />
            {LINES.map((line, k) =>
              line.element === name ? (
                <line
                  key={line.nm}
                  x1={xOf(line.nm)}
                  y1={y}
                  x2={xOf(line.nm)}
                  y2={y + ROWS.mark}
                  stroke={seen ? hue(READY) : "currentColor"}
                  strokeOpacity={0.3 + 0.7 * darkOf(shown.depths[k])}
                  strokeWidth={seen ? 2 : 1}
                />
              ) : null,
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in its own units, and its five curves: a line whose ready share each shows, and the sign written over its top. */
const CHART = { width: 400, height: 216, left: 14, right: 388, top: 26, foot: 160 } as const;
const HELIUM_IONIZED = LINES.findIndex((line) => line.element === "helium" && line.lost === 1);
const CALCIUM_NEUTRAL = LINES.findIndex((line) => line.element === "calcium" && line.lost === 0);
const CURVES: readonly { line: number; sign: string }[] = [
  { line: CALCIUM_NEUTRAL, sign: "Ca" },
  { line: CALCIUM_K, sign: "Ca⁺" },
  { line: HYDROGEN_RED, sign: "H" },
  { line: HELIUM_YELLOW, sign: "He" },
  { line: HELIUM_IONIZED, sign: "He⁺" },
];
const TICKS_K = [3000, 5000, 10000, 20000, 40000];
const [COOLEST, HOTTEST] = TEMPERATURE_K;
const GRID_K = Array.from({ length: 121 }, (_, k) => COOLEST * (HOTTEST / COOLEST) ** (k / 120));
const chartX = (kelvin: number) =>
  CHART.left + (Math.log(kelvin / COOLEST) / Math.log(HOTTEST / COOLEST)) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.foot - share * (CHART.foot - CHART.top);

/**
 * How many atoms are ready to swallow their line's light, over the star's temperature, each curve against its own highest: calcium
 * whole and short of an electron, hydrogen, helium whole and short of one. Below, the classes' letters.
 */
export function ReadyChart({ star }: { star: Star }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const pressure = star.electron_pa;
  const drawn = useMemo(
    () =>
      CURVES.map(({ line, sign }) => {
        const shares = GRID_K.map((temperature_k) => ready(LINES[line], { temperature_k, electron_pa: pressure }));
        const most = Math.max(...shares);
        const top = chartX(GRID_K[shares.indexOf(most)]);
        const path = shares
          .map((share, k) => `${k ? "L" : "M"}${chartX(GRID_K[k]).toFixed(1)},${chartY(share / most).toFixed(1)}`)
          .join("");
        return { sign, path, top: Math.min(CHART.right - 10, Math.max(CHART.left + 9, top)) };
      }),
    [pressure],
  );
  const now = chartX(star.temperature_k);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.starspectrum.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={now} y1={CHART.top} x2={now} y2={CHART.foot} stroke={hue(NOW)} strokeWidth={2} />
      {drawn.map(({ sign, path, top }, k) => (
        <g key={sign}>
          <path
            d={path}
            fill="none"
            stroke={hue(READY)}
            strokeWidth={sign === "H" ? 3 : 1.5}
            strokeOpacity={k % 2 ? 0.6 : 1}
          />
          <text x={top} y={CHART.top - 8} fontSize={12.5} fontWeight={700} textAnchor="middle" className="fill-current">
            {sign}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      {CLASS_FROM_K.map(([letter, fromK], k) => {
        const from = Math.max(COOLEST, fromK);
        const to = k === 0 ? HOTTEST : CLASS_FROM_K[k - 1][1];
        return (
          <g key={letter} className="fill-current">
            <line
              x1={chartX(to)}
              y1={CHART.foot}
              x2={chartX(to)}
              y2={CHART.foot + 26}
              stroke="currentColor"
              strokeOpacity={0.4}
            />
            <text
              x={(chartX(from) + chartX(to)) / 2}
              y={CHART.foot + 18}
              fontSize={13}
              fontWeight={700}
              textAnchor="middle"
            >
              {letter}
            </text>
          </g>
        );
      })}
      {TICKS_K.map((kelvin) => (
        <text
          key={kelvin}
          x={chartX(kelvin)}
          y={CHART.foot + 44}
          fontSize={11}
          textAnchor={kelvin === COOLEST ? "start" : kelvin === HOTTEST ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(kelvin, 0, locale)}${kelvin === HOTTEST ? "\u00a0K" : ""}`}
        </text>
      ))}
    </svg>
  );
}

/** The trick's drawing in its own units: from one atom in ten thousand million at the left to one for each of hydrogen at the right. */
const TRICK = { width: 400, height: 200, left: 100, right: 384, top: 34, step: 34, decades: 10 } as const;
const TRICK_ROWS = [HYDROGEN_RED, HELIUM_YELLOW, CALCIUM_K, LINES.findIndex((line) => line.element === "sodium")];
const TRICK_TICKS: readonly (readonly [number, string])[] = [
  [0, "1"],
  [-3, "10⁻³"],
  [-6, "10⁻⁶"],
  [-9, "10⁻⁹"],
];
const trickX = (log: number) => TRICK.right + (log / TRICK.decades) * (TRICK.right - TRICK.left);

/** For four elements in a star: how many atoms there are for each of hydrogen (ring), and how many of them are ready (dot). */
export function TrickView({ star }: { star: Star }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const foot = TRICK.top + TRICK_ROWS.length * TRICK.step - 8;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.starspectrum.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TRICK_TICKS.map(([log, words]) => (
        <g key={log}>
          <line x1={trickX(log)} y1={14} x2={trickX(log)} y2={foot} stroke="currentColor" strokeOpacity={0.25} />
          <text x={trickX(log)} y={foot + 18} fontSize={12} textAnchor="middle" className="fill-current">
            {words}
          </text>
        </g>
      ))}
      {TRICK_ROWS.map((index, row) => {
        const line = LINES[index];
        const y = TRICK.top + row * TRICK.step;
        const there = Math.log10(ELEMENTS[line.element].amount);
        const now = there + Math.log10(ready(line, star));
        const off = now < -TRICK.decades;
        const end = trickX(Math.max(-TRICK.decades, now));
        return (
          <g key={line.nm}>
            <text x={8} y={y + 4} fontSize={12.5} className="fill-current">
              {t(`experiments.starspectrum.elements.${line.element}`)}
            </text>
            <line x1={end} y1={y} x2={trickX(there)} y2={y} stroke={hue(READY)} strokeWidth={2} strokeOpacity={0.6} />
            {off ? (
              <path data-testid="off" d={`M${end - 4},${y} l9,-6 v12 Z`} fill={hue(READY)} />
            ) : (
              <circle cx={end} cy={y} r={6} fill={hue(READY)} />
            )}
            <circle cx={trickX(there)} cy={y} r={7} fill="var(--bg-surface-2)" stroke={hue(READY)} strokeWidth={2} />
          </g>
        );
      })}
    </svg>
  );
}
