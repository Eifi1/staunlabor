/**
 * The drawings of the summer smog's page: `SceneView`, `DayChart`, `NoxChart`.
 *
 * Apart from `smog-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `smog-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/smog.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PARK_NOX_PPB, figures, type Air, type Smog, type SmogFigures } from "./simulate/smog";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The gases as they are written in every language. */
const O3 = "O₃";
const NO2 = "NO₂";
const NO = "NO";

/** Numbers in the page's language. */
function useNumbers() {
  const locale = useLocale();
  return (value: number, digits = 0) => formatNumber(value, digits, locale);
}

/** Hours as a clock shows them, to the minute that has begun. */
function clockOf(hour: number): string {
  const minutes = Math.floor(60 * hour + 1e-6);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** The scene, in its own units: two halves side by side under one sky. */
const SCENE = { width: 400, height: 292, half: 200, sky: 34, ground: 136, foot: 150 } as const;
/** A half's bars: where they begin and how long a full one is, and how many ppb fill it. */
const BAR = { x: 50, width: 104, end: 188, top: 201, row: 29, full: 100 } as const;
/** The exhaust is drawn at its thickest from here on, ppb. */
const THICK_PPB = 200;

/** The sky by the Sun's height: night blue to day blue; clouds as grey as they hold light back. A picture, the same in both modes. */
function Sky({ smog, height }: { smog: Smog; height: number }) {
  const day = Math.min(1, Math.max(0, (height + 6) / 18));
  return (
    <g>
      <rect x={0} y={SCENE.sky} width={SCENE.width} height={SCENE.foot - SCENE.sky} fill="#1b2a49" />
      <rect
        x={0}
        y={SCENE.sky}
        width={SCENE.width}
        height={SCENE.foot - SCENE.sky}
        fill="#9fd0f2"
        fillOpacity={day.toFixed(3)}
      />
      {height > 0 && (
        <circle
          data-testid="sun"
          cx={200 + 15 * (smog.hour - 12)}
          cy={SCENE.ground - 1.2 * height}
          r={14}
          fill="#ffd84d"
        />
      )}
      <rect
        x={0}
        y={SCENE.sky}
        width={SCENE.width}
        height={SCENE.foot - SCENE.sky}
        fill="#7c8794"
        fillOpacity={(0.9 * (1 - smog.sun)).toFixed(3)}
      />
    </g>
  );
}

/** The park's trees on the left, the street's houses and its car on the right. */
function Places({ nox }: { nox: number }) {
  const smoke = Math.min(1, nox / THICK_PPB);
  return (
    <g>
      <rect x={0} y={SCENE.ground} width={SCENE.half} height={SCENE.foot - SCENE.ground} fill="#6fa25a" />
      <rect x={SCENE.half} y={SCENE.ground} width={SCENE.half} height={SCENE.foot - SCENE.ground} fill="#5c6068" />
      <path d="M37,138 v-26 h6 v26 Z M147,138 v-22 h6 v22 Z" fill="#6b4a2f" />
      <circle cx={40} cy={96} r={22} fill="#2f7a45" />
      <circle cx={150} cy={102} r={18} fill="#3b8a50" />
      <path d="M212,136 v-50 h36 v50 Z M352,136 v-58 h36 v58 Z" fill="#b98f78" />
      <path
        d="M219,94 h8 v9 h-8 Z M233,94 h8 v9 h-8 Z M219,112 h8 v9 h-8 Z M233,112 h8 v9 h-8 Z M359,86 h8 v9 h-8 Z M373,86 h8 v9 h-8 Z M359,104 h8 v9 h-8 Z M373,104 h8 v9 h-8 Z"
        fill="#f3e6b8"
      />
      <g data-testid="exhaust" fill="#4b4b4b" fillOpacity={(0.15 + 0.75 * smoke).toFixed(3)}>
        <circle cx={281} cy={135} r={3 + 2 * smoke} />
        <circle cx={271} cy={130} r={4 + 4 * smoke} />
        <circle cx={258} cy={122} r={5 + 6 * smoke} />
      </g>
      <path d="M286,138 v-10 l10,-2 l8,-10 h20 l9,10 l11,3 v9 Z" fill="#b8352c" />
      <path d="M301,125 l5,-6 h7 v6 Z M316,119 h7 l6,6 h-13 Z" fill="#dcecf5" />
      <g fill="#1d2530">
        <circle cx={300} cy={139} r={6} />
        <circle cx={331} cy={139} r={6} />
      </g>
    </g>
  );
}

/** A half's name, its nitrogen oxides, and its three gases as bars with their numbers, ppb. */
function Bars({ place, left, name, nox, air }: { place: string; left: number; name: string; nox: number; air: Air }) {
  const n = useNumbers();
  const hue = useChartHue();
  const gases = [
    { gas: O3, ppb: air.ozone },
    { gas: NO2, ppb: air.no2 },
    { gas: NO, ppb: air.no },
  ];
  return (
    <g transform={`translate(${left} 0)`} className="fill-current">
      <text x={100} y={168} fontSize={15} fontWeight={600} textAnchor="middle">
        {name}
      </text>
      <text x={100} y={186} fontSize={12.5} textAnchor="middle">
        {`${NO}${NBSP}+${NBSP}${NO2}: ${n(nox)}${NBSP}ppb`}
      </text>
      {gases.map(({ gas, ppb }, k) => (
        <g key={gas}>
          <text x={10} y={BAR.top + 12 + BAR.row * k} fontSize={14}>
            {gas}
          </text>
          <rect
            x={BAR.x}
            y={BAR.top + BAR.row * k}
            width={BAR.width}
            height={15}
            rx={2}
            fill="none"
            stroke="currentColor"
          />
          <rect
            data-testid={`${place}-${k}`}
            x={BAR.x}
            y={BAR.top + BAR.row * k}
            width={(BAR.width * Math.min(1, ppb / BAR.full)).toFixed(2)}
            height={15}
            rx={2}
            fill={hue(k)}
          />
          <text x={BAR.end} y={BAR.top + 12 + BAR.row * k} fontSize={14} fontWeight={600} textAnchor="end">
            {n(ppb)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The park and the street under the same Sun, and what is in the air of each. */
export function SceneView({ smog, shown }: { smog: Smog; shown: SmogFigures }) {
  const { t } = useTranslation();
  const n = useNumbers();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.smog.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={23} fontSize={16} fontWeight={600} className="fill-current">
        {clockOf(smog.hour)}
      </text>
      <text x={388} y={23} fontSize={14} textAnchor="end" className="fill-current">
        {`${t("experiments.smog.view.height")} ${n(shown.height_deg)}°`}
      </text>
      <Sky smog={smog} height={shown.height_deg} />
      <Places nox={smog.nox_ppb} />
      <path d={`M${SCENE.half},${SCENE.foot} V${SCENE.height - 8}`} stroke="currentColor" strokeOpacity={0.35} />
      <Bars place="park" left={0} name={t("experiments.smog.view.park")} nox={PARK_NOX_PPB} air={shown.park} />
      <Bars
        place="street"
        left={SCENE.half}
        name={t("experiments.smog.view.street")}
        nox={smog.nox_ppb}
        air={shown.street}
      />
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 360, height: 258, left: 40, right: 344, top: 76, base: 210 } as const;

/** A chart's axes: the ppb upwards to `top`, `ticks` along the foot with the words under them. */
function Axes({ top, ticks, last, foot }: { top: number; ticks: readonly number[]; last: number; foot: string }) {
  const { t } = useTranslation();
  const n = useNumbers();
  return (
    <g className="fill-current">
      <text x={8} y={64} fontSize={13}>
        ppb
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={CHART.left - 6}
          y={CHART.base - share * (CHART.base - CHART.top) + 4}
          fontSize={12}
          textAnchor="end"
        >
          {n(share * top)}
        </text>
      ))}
      {ticks.map((tick) => (
        <text
          key={tick}
          x={CHART.left + (tick / last) * (CHART.right - CHART.left)}
          y={CHART.base + 17}
          fontSize={12}
          textAnchor="middle"
        >
          {n(tick)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 37} fontSize={13} textAnchor="end">
        {t(`experiments.smog.chart.${foot}`)}
      </text>
    </g>
  );
}

/** Where a value stands in a chart, and a line through many. */
const across = (value: number, last: number) => CHART.left + (value / last) * (CHART.right - CHART.left);
const up = (ppb: number, top: number) => CHART.base - (ppb / top) * (CHART.base - CHART.top);
const line = (points: { x: number; y: number }[], last: number, top: number) =>
  points.map(({ x, y }) => `${across(x, last).toFixed(2)},${up(y, top).toFixed(2)}`).join(" ");
/** The chart's top: the next even twenty over the most it has to show. */
const topOver = (ppb: number) => 20 * Math.ceil(ppb / 20);

/** The ozone over the whole day, in the park and at the street, and the hour it is. */
export function DayChart({ smog, shown }: { smog: Smog; shown: SmogFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const top = topOver(smog.ox_ppb);
  const day = Array.from({ length: 97 }, (_, k) => ({ hour: k / 4, now: figures({ ...smog, hour: k / 4 }) }));
  const places = [
    { key: "park", dash: undefined, ozone: (f: SmogFigures) => f.park.ozone },
    { key: "street", dash: "7 5", ozone: (f: SmogFigures) => f.street.ozone },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.smog.view_day")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {places.map(({ key, dash }, k) => (
        <g key={key}>
          <path d={`M10,${16 + 20 * k} h28`} stroke={hue(0)} strokeWidth={3} strokeDasharray={dash} />
          <text x={46} y={20 + 20 * k} fontSize={13} className="fill-current">
            {t(`experiments.smog.chart.${key}`)}
          </text>
        </g>
      ))}
      <Axes top={top} ticks={[0, 6, 12, 18, 24]} last={24} foot="hours" />
      <path
        d={`M${across(smog.hour, 24).toFixed(2)},${CHART.top} V${CHART.base}`}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      {places.map(({ key, dash, ozone }) => (
        <g key={key}>
          <polyline
            points={line(
              day.map(({ hour, now }) => ({ x: hour, y: ozone(now) })),
              24,
              top,
            )}
            fill="none"
            stroke={hue(0)}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <circle cx={across(smog.hour, 24)} cy={up(ozone(shown), top)} r={5} fill={hue(0)} stroke="currentColor" />
        </g>
      ))}
    </svg>
  );
}

/** The right end of the exhaust's axis, ppb: the slider's. */
export const MOST_NOX_PPB = 200;

/** Ozone, nitrogen dioxide and the two together over the exhaust in the air, at this hour under this sky. */
export function NoxChart({ smog }: { smog: Smog }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const airs = Array.from({ length: 101 }, (_, k) => {
    const nox = (MOST_NOX_PPB * k) / 100;
    return { nox, air: figures({ ...smog, nox_ppb: nox }).street };
  });
  const top = topOver(airs[100].air.oxidant);
  const here = figures(smog).street;
  const at = across(Math.min(smog.nox_ppb, MOST_NOX_PPB), MOST_NOX_PPB);
  const curves = [
    { key: "both", colour: "currentColor", dash: "7 5", of: (air: Air) => air.oxidant },
    { key: "ozone", colour: hue(0), dash: undefined, of: (air: Air) => air.ozone },
    { key: "no2", colour: hue(1), dash: undefined, of: (air: Air) => air.no2 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.smog.view_nox")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, colour, dash }, k) => (
        <g key={key} transform={`translate(${[0, 0, 170][k]} ${[0, 20, 20][k]})`}>
          <path d="M10,16 h28" stroke={colour} strokeWidth={3} strokeDasharray={dash} />
          <text x={46} y={20} fontSize={13} className="fill-current">
            {t(`experiments.smog.chart.${key}`)}
          </text>
        </g>
      ))}
      <Axes top={top} ticks={[0, 50, 100, 150, 200]} last={MOST_NOX_PPB} foot="nox" />
      <path d={`M${at.toFixed(2)},${CHART.top} V${CHART.base}`} stroke="currentColor" strokeOpacity={0.4} />
      {curves.map(({ key, colour, dash, of }) => (
        <g key={key}>
          <polyline
            points={line(
              airs.map(({ nox, air }) => ({ x: nox, y: of(air) })),
              MOST_NOX_PPB,
              top,
            )}
            fill="none"
            stroke={colour}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <circle cx={at} cy={up(of(here), top)} r={5} fill={colour} stroke="currentColor" />
        </g>
      ))}
    </svg>
  );
}
