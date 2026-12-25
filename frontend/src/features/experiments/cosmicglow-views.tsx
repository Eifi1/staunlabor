/**
 * The drawings of the oldest light's page: `GlowView`, `FirasChart`.
 *
 * Apart from `cosmicglow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cosmicglow-sections.tsx` the text below it. Every number drawn is the port's (`simulate/cosmicglow.ts`); how bright
 * the sky is drawn is not to scale, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, onScreen } from "./simulate/colour";
import { brightnessMjy, FIRAS, hill, temperatureK, type CosmicFigures } from "./simulate/cosmicglow";
import { DRAPER_K, screen, VISIBLE_FROM_NM, VISIBLE_TO_NM } from "./simulate/glow";
import { lineColour } from "./simulate/rings";
import { STAGE, VIEW_FRAME } from "./stage";

const GLOW_HUE = 0;
/** The night the glow is laid over in the eye's half. */
const NIGHT = "#05060a";

/** The two skies above and the wavelengths below: 62 units for ten times the wavelength, from 100 nm to 10 mm. */
const SCENE = { width: 360, height: 278, left: 26, decade: 62, first: -7, decades: 5, top: 124, base: 232 };
const SKY = { y: 26, width: 164, height: 70, eye: 10, receiver: 186 };
const HILL_POINTS = 160;
const TICKS = [
  [1e-7, 100, "nm"],
  [1e-6, 1, "µm"],
  [1e-5, 10, "µm"],
  [1e-4, 100, "µm"],
  [1e-3, 1, "mm"],
  [1e-2, 10, "mm"],
] as const;
/** The middle of each kind of light on the axis, m; ultraviolet and radio waves lie at its ends without a word. */
const BANDS = [
  ["visible", 5.3e-7],
  ["infrared", 2.7e-5],
  ["microwave", 3.6e-3],
] as const;
const RAINBOW = 10;

const waveX = (metres: number) => SCENE.left + SCENE.decade * (Math.log10(metres) - SCENE.first);

/** The glow's hill at `tK` as a line over the axis, its top always equally high. */
function hillLine(tK: number): string {
  return Array.from({ length: HILL_POINTS + 1 }, (_, i) => {
    const metres = 10 ** (SCENE.first + (SCENE.decades * i) / HILL_POINTS);
    const y = SCENE.base - (SCENE.base - SCENE.top) * hill(metres, tK);
    return `${waveX(metres).toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

/** A length of light with its unit: µm below a millimetre. */
export function waveOf(metres: number): { value: number; digits: number; unit: string } {
  const [value, unit] = metres < 1e-3 ? [metres * 1e6, "µm"] : [metres * 1e3, "mm"];
  return { value, unit, digits: value < 10 ? 2 : value < 100 ? 1 : 0 };
}

/** A temperature's digits: three figures or so. */
export const kelvinDigits = (tK: number) => (tK >= 100 ? 0 : tK >= 10 ? 1 : 2);

/** The sky for an eye and for a receiver, and below them where the glow's wavelengths lie, now and at the start. */
export function GlowView({ shown }: { shown: CosmicFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.cosmicglow.scene.${key}`);
  const tK = shown.temperature_k;
  const start = useMemo(() => hillLine(temperatureK(1)), []);
  const wave = waveOf(shown.peak_m);
  const label = `${formatNumber(wave.value, wave.digits, locale)}\u00a0${wave.unit} · ${formatNumber(tK, kelvinDigits(tK), locale)}\u00a0K`;
  const sky = css(screen({ temperature_k: Math.max(tK, DRAPER_K), law: "planck" }));
  const step = (VISIBLE_TO_NM - VISIBLE_FROM_NM) / RAINBOW;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cosmicglow.view_glow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["eye", "receiver"] as const).map((who) => (
        <g key={who}>
          <text x={SKY[who] + SKY.width / 2} y={18} fontSize={12} textAnchor="middle" className="fill-current">
            {word(who)}
          </text>
          <rect
            x={SKY[who]}
            y={SKY.y}
            width={SKY.width}
            height={SKY.height}
            rx={6}
            fill={who === "eye" ? NIGHT : hue(GLOW_HUE)}
          />
        </g>
      ))}
      <rect
        x={SKY.eye}
        y={SKY.y}
        width={SKY.width}
        height={SKY.height}
        rx={6}
        fill={sky}
        fillOpacity={shown.light}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {Array.from({ length: RAINBOW }, (_, i) => {
        const from = VISIBLE_FROM_NM + i * step;
        const x = waveX(from * 1e-9);
        return (
          <rect
            key={i}
            x={x}
            y={SCENE.top}
            width={waveX((from + step) * 1e-9) - x}
            height={SCENE.base - SCENE.top}
            fill={css(onScreen(lineColour(from + step / 2)))}
            fillOpacity={0.45}
          />
        );
      })}
      <polyline points={start} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
      <polyline points={hillLine(tK)} fill="none" stroke={hue(GLOW_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <text
        x={Math.min(292, Math.max(68, waveX(shown.peak_m)))}
        y={115}
        fontSize={12.5}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {label}
      </text>
      <line x1={SCENE.left} y1={SCENE.base} x2={waveX(1e-2)} y2={SCENE.base} stroke="currentColor" strokeWidth={1.2} />
      {TICKS.map(([metres, value, unit]) => (
        <g key={metres}>
          <line
            x1={waveX(metres)}
            y1={SCENE.base}
            x2={waveX(metres)}
            y2={SCENE.base + 5}
            stroke="currentColor"
            strokeWidth={1.2}
          />
          <text x={waveX(metres)} y={SCENE.base + 18} fontSize={11.5} textAnchor="middle" className="fill-current">
            {`${value}\u00a0${unit}`}
          </text>
        </g>
      ))}
      {BANDS.map(([key, metres]) => (
        <text
          key={key}
          x={waveX(metres)}
          y={SCENE.base + 37}
          fontSize={11.5}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {word(key)}
        </text>
      ))}
    </svg>
  );
}

/** FIRAS's chart: the frame, the axes' ends, and what they reach to. */
const CHART = { width: 360, height: 232, left: 40, right: 346, top: 28, base: 186, waves: 22, mjy: 650 };
const CURVE_POINTS = 88;

/** The 43 measured points and the black body the visitor lays over them. */
export function FirasChart({ guessK }: { guessK: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (waves: number) => CHART.left + ((CHART.right - CHART.left) * waves) / CHART.waves;
  const y = (mjy: number) => CHART.base - ((CHART.base - CHART.top) * mjy) / CHART.mjy;
  const curve = Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
    const waves = 0.05 + ((CHART.waves - 0.05) * i) / CURVE_POINTS;
    return `${x(waves).toFixed(1)},${y(brightnessMjy(waves, guessK)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cosmicglow.view_firas")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11.5} className="fill-current">
        {t("experiments.cosmicglow.chart.axis_y")}
      </text>
      {[0, 200, 400, 600].map((mjy) => (
        <g key={mjy}>
          <line
            x1={CHART.left}
            y1={y(mjy)}
            x2={CHART.right}
            y2={y(mjy)}
            stroke="currentColor"
            strokeOpacity={mjy === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(mjy) + 4} fontSize={11.5} textAnchor="end" className="fill-current">
            {mjy}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20].map((waves) => (
        <text key={waves} x={x(waves)} y={CHART.base + 16} fontSize={11.5} textAnchor="middle" className="fill-current">
          {waves}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 36}
        fontSize={11.5}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.cosmicglow.chart.axis_x")}
      </text>
      <polyline points={curve} fill="none" stroke={hue(GLOW_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      {FIRAS.map(([waves, mjy]) => (
        <circle key={waves} cx={x(waves)} cy={y(mjy)} r={2.4} className="fill-current" />
      ))}
    </svg>
  );
}
