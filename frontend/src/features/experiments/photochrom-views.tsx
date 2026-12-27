/**
 * The drawings of the darkening glasses' page: `GlassesView`, `TimeChart`, `WarmthChart`.
 *
 * Apart from `photochrom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `photochrom-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/photochrom.ts`), but for the measured marks of `WarmthChart`.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LESS_UV, figures, type Lens, type PhotochromFigures } from "./simulate/photochrom";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The page's clock ends here, s, and so does the time chart. */
export const LAST_S = 900;

/** Numbers in the page's language. */
function useNumbers() {
  const locale = useLocale();
  return (value: number, digits = 0) => formatNumber(value, digits, locale);
}

/** The dye drawn: so many molecules in rows of ten; which of them are open first goes in steps of 17, which meets each once. */
const MOLECULES = { count: 40, row: 10, step: 17, x: 24, y: 216, dx: 17, dy: 20, r: 6 } as const;
/** The two bars: their length, and how many of 1000 molecules a second fill it (all the sun can open at once). */
const BAR = { x: 216, width: 168, full: 24 } as const;
/** How a screen's brightness follows its value, so that a share of the light looks like one. */
const GAMMA = 2.2;

function Molecules({ open }: { open: number }) {
  const shown = Math.round(MOLECULES.count * open);
  return Array.from({ length: MOLECULES.count }, (_, k) => (
    <circle
      key={k}
      data-testid="molecule"
      data-open={(k * MOLECULES.step) % MOLECULES.count < shown}
      cx={MOLECULES.x + MOLECULES.dx * (k % MOLECULES.row)}
      cy={MOLECULES.y + MOLECULES.dy * Math.floor(k / MOLECULES.row)}
      r={MOLECULES.r}
      fill={(k * MOLECULES.step) % MOLECULES.count < shown ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
    />
  ));
}

/** How many of 1000 molecules open or close in a second, as a number and a bar. */
function RateBar({ y, label, rate, colour }: { y: number; label: string; rate: number; colour: string }) {
  const n = useNumbers();
  const perThousand = 1000 * rate;
  return (
    <g>
      <text x={BAR.x} y={y} fontSize={13} className="fill-current">
        {label}
      </text>
      <text x={BAR.x + BAR.width} y={y} fontSize={13} textAnchor="end" className="fill-current">
        {n(perThousand, 1)}
      </text>
      <rect x={BAR.x} y={y + 7} width={BAR.width} height={12} rx={2} fill="none" stroke="currentColor" />
      <rect
        x={BAR.x}
        y={y + 7}
        width={BAR.width * Math.min(1, perThousand / BAR.full)}
        height={12}
        rx={2}
        fill={colour}
      />
    </g>
  );
}

/** Snowy mountains in the sun, drawn as a picture: its colours are the same by day and night. */
function Landscape() {
  return (
    <g>
      <rect x={0} y={36} width={400} height={150} fill="#9fd0f2" />
      <circle cx={352} cy={58} r={13} fill="#ffe27a" />
      <path d="M0,150 L70,74 L118,122 L186,60 L262,136 L318,92 L400,160 V186 H0 Z" fill="#6f8fae" />
      <path d="M70,74 L46,100 L62,96 L74,106 L90,94 Z M186,60 L156,88 L176,86 L190,98 L214,88 Z" fill="#ffffff" />
      <path d="M0,160 Q110,132 220,156 T400,152 V186 H0 Z" fill="#f4f8fb" />
      <path d="M96,158 l9,-26 l9,26 Z M262,160 l10,-30 l10,30 Z M286,160 l7,-20 l7,20 Z" fill="#2f6b4a" />
    </g>
  );
}

/** The glasses before a winter landscape, as dark as the lens is, and under them its molecules and how many open and close. */
export function GlassesView({ lens, shown }: { lens: Lens; shown: PhotochromFigures }) {
  const { t } = useTranslation();
  const n = useNumbers();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.photochrom.${key}`);
  const whole = Math.floor(lens.seconds);
  const clock = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  const uv = 100 * lens.uv;
  const dark = 1 - shown.light_now ** (1 / GAMMA);
  return (
    <svg viewBox="0 0 400 316" role="img" aria-label={p("view_glasses")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <text x={14} y={25} fontSize={16} fontWeight={600} className="fill-current">
        {`${n(lens.temperature_c)}${NBSP}°C`}
      </text>
      <text x={200} y={25} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {`UV${NBSP}${n(uv, uv > 0 && uv < 10 ? 2 : 0)}${NBSP}%`}
      </text>
      <text x={386} y={25} fontSize={16} fontWeight={600} textAnchor="end" className="fill-current">
        {`${clock}${NBSP}min`}
      </text>
      <Landscape />
      <g stroke="#1d2530" strokeWidth={6} strokeLinejoin="round">
        <rect data-testid="lens" x={48} y={66} width={134} height={94} rx={34} fill="#000" fillOpacity={dark} />
        <rect x={218} y={66} width={134} height={94} rx={34} fill="#000" fillOpacity={dark} />
        <path d="M181,98 Q200,84 219,98 M49,96 L0,84 M351,96 L400,84" fill="none" />
      </g>
      <Molecules open={shown.open_now} />
      <circle cx={24} cy={300} r={6} fill="currentColor" stroke="currentColor" strokeWidth={1.5} />
      <text x={36} y={304} fontSize={13} className="fill-current">
        {p("view.open")}
      </text>
      <circle cx={110} cy={300} r={6} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={122} y={304} fontSize={13} className="fill-current">
        {p("view.closed")}
      </text>
      <RateBar y={222} label={p("view.opening")} rate={shown.opening} colour={hue(0)} />
      <RateBar y={268} label={p("view.closing")} rate={shown.closing} colour={hue(1)} />
    </svg>
  );
}

/** The light over the quarter of an hour since the last change, in its own units. */
const TIME = { width: 360, height: 244, left: 40, right: 340, top: 58, base: 196, samples: 80 } as const;

/** How much light the glass lets through over the time, and the value it goes to. */
export function TimeChart({ lens, shown }: { lens: Lens; shown: PhotochromFigures }) {
  const { t } = useTranslation();
  const n = useNumbers();
  const hue = useChartHue();
  const x = (seconds: number) => TIME.left + (seconds / LAST_S) * (TIME.right - TIME.left);
  const y = (light: number) => TIME.base - light * (TIME.base - TIME.top);
  const curve = Array.from({ length: TIME.samples + 1 }, (_, k) => {
    // Closer together at the start, where the curve bends.
    const seconds = LAST_S * (k / TIME.samples) ** 2;
    return `${x(seconds).toFixed(2)},${y(figures({ ...lens, seconds }).light_now).toFixed(2)}`;
  });
  const now = Math.min(lens.seconds, LAST_S);
  return (
    <svg
      viewBox={`0 0 ${TIME.width} ${TIME.height}`}
      role="img"
      aria-label={t("experiments.photochrom.view_time")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d="M10,18 h20" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={36} y={22} fontSize={13} className="fill-current">
        {t("experiments.photochrom.chart.end")}
      </text>
      <text x={8} y={46} fontSize={13} className="fill-current">
        {t("experiments.photochrom.chart.light")}
      </text>
      <path d={`M${TIME.left},${TIME.top} V${TIME.base} H${TIME.right}`} fill="none" stroke="currentColor" />
      <path
        d={`M${TIME.left},${y(shown.light_end).toFixed(2)} H${TIME.right}`}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(0)} strokeWidth={3} />
      <circle cx={x(now)} cy={y(shown.light_now)} r={5.5} fill={hue(0)} stroke="currentColor" />
      {[0, 50, 100].map((percent) => (
        <text
          key={percent}
          x={TIME.left - 6}
          y={y(percent / 100) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {n(percent)}
        </text>
      ))}
      {[0, 5, 10, 15].map((minutes) => (
        <text
          key={minutes}
          x={x(60 * minutes)}
          y={TIME.base + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {n(minutes)}
        </text>
      ))}
      <text x={TIME.right} y={TIME.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.photochrom.chart.minutes")}
      </text>
    </svg>
  );
}

/** The light at the balance over the lens's temperature, in its own units: from the slider's lowest to its highest. */
const WARMTH = { width: 360, height: 276, left: 40, right: 340, top: 90, base: 228, from: -10, to: 40 } as const;
/** The eleven commercial lenses in simulated sunlight (US 2004/0191520, table 7A): °C, then mean, least and most of the light
 *  let through. The unit test works the means out of the table. */
const MEASURED = [
  { celsius: 10, mean: 0.106, least: 0.06, most: 0.155 },
  { celsius: 35, mean: 0.405, least: 0.28, most: 0.51 },
] as const;

/** How dark the lens gets in the end, over its temperature: in the whole simulated sun and in a quarter of its ultraviolet. */
export function WarmthChart({ lens }: { lens: Lens }) {
  const { t } = useTranslation();
  const n = useNumbers();
  const hue = useChartHue();
  const x = (celsius: number) =>
    WARMTH.left + ((celsius - WARMTH.from) / (WARMTH.to - WARMTH.from)) * (WARMTH.right - WARMTH.left);
  const y = (light: number) => WARMTH.base - light * (WARMTH.base - WARMTH.top);
  const curve = (uv: number) =>
    Array.from({ length: WARMTH.to - WARMTH.from + 1 }, (_, k) => {
      const celsius = WARMTH.from + k;
      const { light_end } = figures({ temperature_c: celsius, uv, seconds: 0, start: 0 });
      return `${x(celsius).toFixed(2)},${y(light_end).toFixed(2)}`;
    }).join(" ");
  const lines = [
    { uv: 1, colour: hue(0), words: t("experiments.photochrom.chart.full") },
    { uv: LESS_UV, colour: hue(1), words: t("experiments.photochrom.chart.quarter") },
  ];
  return (
    <svg
      viewBox={`0 0 ${WARMTH.width} ${WARMTH.height}`}
      role="img"
      aria-label={t("experiments.photochrom.view_warmth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lines.map(({ uv, colour, words }, k) => (
        <g key={uv}>
          <path d={`M10,${14 + 19 * k} h20`} stroke={colour} strokeWidth={3} />
          <text x={36} y={18 + 19 * k} fontSize={13} className="fill-current">
            {words}
          </text>
          <polyline points={curve(uv)} fill="none" stroke={colour} strokeWidth={3} />
        </g>
      ))}
      <path d="M20,45 v14" stroke="currentColor" strokeWidth={2} />
      <circle cx={20} cy={52} r={4} fill="currentColor" />
      <text x={36} y={56} fontSize={13} className="fill-current">
        {t("experiments.photochrom.chart.measured")}
      </text>
      <text x={8} y={79} fontSize={13} className="fill-current">
        {t("experiments.photochrom.chart.light")}
      </text>
      <path d={`M${WARMTH.left},${WARMTH.top} V${WARMTH.base} H${WARMTH.right}`} fill="none" stroke="currentColor" />
      {MEASURED.map(({ celsius, mean, least, most }) => (
        <g key={celsius}>
          <path d={`M${x(celsius)},${y(least)} V${y(most)}`} stroke="currentColor" strokeWidth={2} />
          <circle cx={x(celsius)} cy={y(mean)} r={4} fill="currentColor" />
        </g>
      ))}
      <circle
        cx={x(lens.temperature_c)}
        cy={y(figures(lens).light_end)}
        r={8}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {[0, 50, 100].map((percent) => (
        <text
          key={percent}
          x={WARMTH.left - 6}
          y={y(percent / 100) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {n(percent)}
        </text>
      ))}
      {[-10, 0, 10, 20, 30, 40].map((celsius) => (
        <text
          key={celsius}
          x={x(celsius)}
          y={WARMTH.base + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {n(celsius)}
        </text>
      ))}
      <text x={WARMTH.right} y={WARMTH.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.photochrom.chart.temperature")}
      </text>
    </svg>
  );
}
