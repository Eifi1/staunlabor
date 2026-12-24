/**
 * The drawings of the blue glow's page: `ConeView`, `SpectrumView`.
 *
 * Apart from `cherenkov-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `cherenkov-sections.tsx` the text below it, and this file the drawings.
 * Every speed, wave, angle and colour is the port's (`simulate/cherenkov.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WATER, fronts, glowRgb, power, type CherenkovFigures, type Setup } from "./simulate/cherenkov";
import { WAVELENGTHS_NM, css, linearRgb, matching, onScreen } from "./simulate/colour";
import { STAGE, VIEW_FRAME } from "./stage";

/** The runners' colours: the electron, the light in empty space. */
const ELECTRON_HUE = 2;
const VACUUM_HUE = 4;
/** Dark water in either theme, or the pale glow could not be seen; and what is written on it. */
const WATER_FILL = "rgb(8 22 48)";
const ON_WATER = "rgb(255 255 255)";
const GLOW = css(glowRgb());

/** The scene: where the electron starts, how far light in empty space comes, the water's top, middle and foot, the race's lines. */
const SCENE = {
  width: 520,
  height: 354,
  from: 170,
  scale: 330,
  top: 28,
  axis: 150,
  foot: 272,
  race: [294, 316, 338],
} as const;
/** The arrow along which the light leaves: its longest, the shortest worth drawing, its head, the angle's arc. */
const ARROW = { longest: 100, least: 24, head: 9, arc: 36 } as const;

/** The light's way at its angle to the electron's, and the angle's arc. */
function LightArrow({ angle, reach }: { angle: number; reach: number }) {
  const length = Math.min(ARROW.longest, reach);
  if (length < ARROW.least) return null;
  const [dx, dy] = [Math.cos(angle), -Math.sin(angle)];
  const at = (along: number, aside: number) =>
    `${(SCENE.from + along * dx - aside * dy).toFixed(1)},${(SCENE.axis + along * dy + aside * dx).toFixed(1)}`;
  const arc = Math.min(ARROW.arc, length * 0.6);
  return (
    <g stroke={ON_WATER} strokeWidth={2} fill="none">
      <polyline points={`${at(0, 0)} ${at(length - ARROW.head, 0)}`} />
      <polygon
        points={`${at(length, 0)} ${at(length - ARROW.head, 5)} ${at(length - ARROW.head, -5)}`}
        fill={ON_WATER}
        stroke="none"
      />
      <path d={`M${SCENE.from + arc},${SCENE.axis} A${arc},${arc} 0 0 0 ${at(arc, 0)}`} strokeWidth={1.4} />
    </g>
  );
}

/** The electron on its way, the waves behind it and, if it outruns them, the cone they pile up in. */
function Water({ setup, shown }: { setup: Setup; shown: CherenkovFigures }) {
  const hue = useChartHue();
  const id = useId();
  const { from, scale, top, axis, foot, width } = SCENE;
  const electron = from + shown.beta * setup.passed * scale;
  const reach = shown.light * setup.passed * scale;
  const angle = shown.angle_deg === null ? null : (shown.angle_deg * Math.PI) / 180;
  const edge = angle === null ? null : { x: from + reach * Math.cos(angle), y: reach * Math.sin(angle) };
  return (
    <g>
      <clipPath id={id}>
        <rect x={0} y={top} width={width} height={foot - top} />
      </clipPath>
      <rect x={0} y={top} width={width} height={foot - top} fill={WATER_FILL} />
      <g clipPath={`url(#${id})`}>
        <line
          x1={from}
          y1={axis}
          x2={from + scale}
          y2={axis}
          stroke={ON_WATER}
          strokeOpacity={0.5}
          strokeDasharray="2 5"
        />
        {edge && (
          <polygon
            points={`${electron},${axis} ${edge.x},${axis - edge.y} ${from},${axis} ${edge.x},${axis + edge.y}`}
            fill={GLOW}
            fillOpacity={0.28}
          />
        )}
        {fronts(setup).map(([centre, radius]) => (
          <circle
            key={centre}
            cx={from + centre * scale}
            cy={axis}
            r={radius * scale}
            fill="none"
            stroke={GLOW}
            strokeWidth={1.3}
            strokeOpacity={edge ? 0.7 : 0.4}
            strokeDasharray={edge ? undefined : "4 4"}
          />
        ))}
        {edge && (
          <polyline
            data-testid="cone"
            points={`${edge.x},${axis - edge.y} ${electron},${axis} ${edge.x},${axis + edge.y}`}
            fill="none"
            stroke={GLOW}
            strokeWidth={4}
            strokeLinejoin="round"
          />
        )}
        {angle !== null && <LightArrow angle={angle} reach={reach} />}
        <circle cx={electron} cy={axis} r={6} fill={hue(ELECTRON_HUE)} stroke={ON_WATER} strokeWidth={1.5} />
      </g>
    </g>
  );
}

/** The three runners set off together: light in empty space, the electron, light in the substance. */
function Race({ setup, shown }: { setup: Setup; shown: CherenkovFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const here = Math.abs(setup.index - WATER) < 0.005 ? "water" : "substance";
  const runners = [
    { key: "vacuum", speed: 1, stroke: hue(VACUUM_HUE) },
    { key: "electron", speed: shown.beta, stroke: hue(ELECTRON_HUE) },
    { key: here, speed: shown.light, stroke: GLOW },
  ];
  const { from, scale } = SCENE;
  return (
    <g>
      {runners.map((runner, i) => {
        const y = SCENE.race[i];
        const x = from + runner.speed * setup.passed * scale;
        return (
          <g key={runner.key}>
            <text x={10} y={y + 5} fontSize={14} className="fill-current">
              {t(`experiments.cherenkov.scene.${runner.key}`)}
            </text>
            <line x1={from} y1={y} x2={from + scale} y2={y} stroke="currentColor" strokeOpacity={0.3} />
            <line x1={from} y1={y} x2={x} y2={y} stroke={runner.stroke} strokeWidth={5} />
            <circle cx={x} cy={y} r={6} fill={runner.stroke} stroke="currentColor" />
          </g>
        );
      })}
    </g>
  );
}

/**
 * The electron flying through the water with the waves that run out from its way, and under it the race
 * to the same scale: the electron stands below itself. The cone is cut through its middle.
 */
export function ConeView({ setup, shown }: { setup: Setup; shown: CherenkovFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const heading =
    shown.angle_deg === null
      ? t("experiments.cherenkov.scene.none")
      : t("experiments.cherenkov.scene.angle", { deg: formatNumber(shown.angle_deg, 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cherenkov.view_cone")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={19} fontSize={14} fontWeight={600} className="fill-current">
        {heading}
      </text>
      <Water setup={setup} shown={shown} />
      <Race setup={setup} shown={shown} />
    </svg>
  );
}

/** One wavelength's colour, as strong as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((channel) => channel / top)));
}

/** The spectrum's frame, in its own units, and the patch of the whole glow's colour. */
const CHART = { width: 320, height: 190, left: 14, right: 308, top: 26, base: 158 } as const;
const PATCH = { x: 212, y: 30, width: 84, height: 30 } as const;
const FROM_NM = WAVELENGTHS_NM[0];
const TO_NM = WAVELENGTHS_NM[WAVELENGTHS_NM.length - 1];
const chartX = (nm: number) => CHART.left + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (CHART.right - CHART.left);

/** How strong the glow is at every visible wavelength, in that wavelength's colour, and the colour of all together. */
export function SpectrumView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const wide = chartX(FROM_NM + 5) - chartX(FROM_NM);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cherenkov.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={CHART.left} y={16} fontSize={11} className="fill-current">
        {t("experiments.cherenkov.spectrum.power")}
      </text>
      {WAVELENGTHS_NM.slice(0, -1).map((nm) => {
        const height = (power(nm) / power(FROM_NM)) * (CHART.base - CHART.top);
        return (
          <rect
            key={nm}
            x={chartX(nm)}
            y={CHART.base - height}
            width={wide + 0.3}
            height={height}
            fill={spectral(nm)}
          />
        );
      })}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[400, 500, 600, 700].map((nm) => (
        <text key={nm} x={chartX(nm)} y={CHART.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(nm, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 28} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.cherenkov.spectrum.wavelength")}
      </text>
      <rect {...PATCH} rx={4} fill={GLOW} stroke="currentColor" />
      <text
        x={PATCH.x + PATCH.width / 2}
        y={PATCH.y + PATCH.height + 14}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.cherenkov.spectrum.together")}
      </text>
    </svg>
  );
}
