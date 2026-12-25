/**
 * The drawings of the mirror on the Moon: `SceneView` (Earth and Moon to scale with one pulse on its way, and the light's
 * spots at both ends), `PhotonBars` (what is left of a pulse, step by step) and `ErrorChart` (the average distance's error
 * over the time measured).
 *
 * Apart from `moonmirror-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `moonmirror-sections.tsx` the text. Every number drawn is the port's (`simulate/moonmirror.ts`).
 */

import { useTranslation } from "react-i18next";
import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEAM_ARCSEC, DISTANCE_KM, figures, type Link, type LinkFigures } from "./simulate/moonmirror";
import { STAGE, VIEW_FRAME } from "./stage";

/** The physical colours: the laser's green light, the Moon's ground, the Earth. */
const GREEN = "#16a34a";
const GREY = "#78716c";
const BLUE = "#0284c7";

/** The scene in its own units: the Earth's middle, the way's height, and the spots' discs. */
const SCENE = { width: 360, height: 238, earth: 22, far: 338, way: 44, moonAt: 95, earthAt: 265, discs: 170, disc: 56 };
/** How large the widest spot of the sliders is drawn on either disc. */
const WIDEST = 52;
const EARTH_KM = 6371;
const MOON_KM = 1737;
const PX_PER_KM = (SCENE.far - SCENE.earth) / DISTANCE_KM[1];

/** A number of photons as a reader takes it: as it is up to ten thousand, else before a power of ten. */
export function photonsText(value: number, locale: string): string {
  if (value === 0 || (value >= 10 && value < 1e4)) return formatNumber(value, 0, locale);
  if (value >= 0.001 && value < 10) return formatSig(value, locale, 2);
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  return `${formatNumber(mantissa, 1, locale)}·10${superscriptNumber(exponent)}`;
}

/** Above: Earth and Moon to scale, one pulse on its way. Below: the light's spot on the Moon, and what comes back on Earth. */
export function SceneView({
  link,
  f,
  seconds,
  photons,
}: {
  link: Link;
  f: LinkFigures;
  seconds: number;
  photons: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string> = {}) => t(`experiments.moonmirror.scene.${key}`, o);
  const n = (v: number, d = 0) => formatNumber(v, d, locale);
  const moon = SCENE.earth + link.distance_km * PX_PER_KM;
  // One pulse of the twenty a second: the next one drawn leaves as it comes back.
  const share = (seconds % f.trip_s) / f.trip_s;
  const out = share < 0.5;
  const from = SCENE.earth + EARTH_KM * PX_PER_KM;
  const to = moon - MOON_KM * PX_PER_KM;
  const pulse = from + (to - from) * (out ? 2 * share : 2 - 2 * share);
  const widestKm = (f.beam_km / link.beam_arcsec) * BEAM_ARCSEC[1];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.moonmirror.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={from} y1={SCENE.way} x2={to} y2={SCENE.way} stroke="currentColor" strokeOpacity={0.35} />
      <circle cx={SCENE.earth} cy={SCENE.way} r={EARTH_KM * PX_PER_KM} fill={BLUE} />
      <circle cx={moon} cy={SCENE.way} r={MOON_KM * PX_PER_KM} fill={GREY} stroke={GREY} />
      <circle
        cx={pulse}
        cy={SCENE.way + (out ? -7 : 7)}
        r={out ? 3.5 : 2.5}
        fill={out ? GREEN : "none"}
        stroke={GREEN}
        strokeWidth={1.5}
      />
      <circle cx={SCENE.moonAt} cy={SCENE.discs} r={SCENE.disc} fill={GREY} fillOpacity={0.3} />
      <circle
        cx={SCENE.moonAt}
        cy={SCENE.discs}
        r={(WIDEST * f.beam_km) / widestKm}
        fill={GREEN}
        fillOpacity={0.45}
        stroke={GREEN}
      />
      {link.target !== "ground" && <circle cx={SCENE.moonAt} cy={SCENE.discs} r={2.5} className="fill-current" />}
      <circle cx={SCENE.earthAt} cy={SCENE.discs} r={SCENE.disc} fill={BLUE} fillOpacity={0.2} />
      <circle
        cx={SCENE.earthAt}
        cy={SCENE.discs}
        r={f.return_km === null ? SCENE.disc : WIDEST}
        fill={GREEN}
        fillOpacity={0.18}
        stroke={f.return_km === null ? "none" : GREEN}
      />
      <circle cx={SCENE.earthAt} cy={SCENE.discs} r={2.5} className="fill-current" />
      <g fontSize={13} fontWeight={600} className="fill-current">
        <text x={10} y={20}>
          {s("clock", { t: n(seconds, 1) })}
        </text>
        <text x={SCENE.width - 10} y={20} textAnchor="end">
          {s("counted", { n: photonsText(photons, locale) })}
        </text>
      </g>
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={10} y={70} textAnchor="start">
          {s("earth")}
        </text>
        <text x={SCENE.width / 2} y={70}>
          {s("distance", { d: n(link.distance_km) })}
        </text>
        <text x={SCENE.width - 10} y={70} textAnchor="end">
          {s("moon")}
        </text>
        <text x={SCENE.moonAt} y={104}>
          {s("on_moon", { d: n(f.beam_km, 2) })}
        </text>
        <text x={SCENE.earthAt} y={104}>
          {f.return_km === null ? s("everywhere") : s("on_earth", { d: n(f.return_km, 1) })}
        </text>
      </g>
    </svg>
  );
}

/** The bars in their own units; their track runs over so many powers of ten. */
const BARS = { width: 360, height: 200, left: 10, right: 350, top: 6, row: 42 };
const POWERS = [-5, 18] as const;
const TICKS = [0, 6, 12, 18];

/** What is left of one pulse, on average, at each step: every power of ten is as long as the next. */
export function PhotonBars({ link, f }: { link: Link; f: LinkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.moonmirror.bars.${key}`);
  const x = (power: number) => BARS.left + ((power - POWERS[0]) / (POWERS[1] - POWERS[0])) * (BARS.right - BARS.left);
  const rows: [string, number][] = [
    ["fired", f.fired],
    [link.target === "ground" ? "on_ground" : "hit", f.hit],
    ["caught", f.caught],
    ["counted", f.counted],
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.moonmirror.view_bars")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(([key, value], i) => {
        const top = BARS.top + i * BARS.row;
        return (
          <g key={key} fontSize={12} className="fill-current">
            <text x={BARS.left} y={top + 13}>
              {s(key)}
            </text>
            <text x={BARS.right} y={top + 13} textAnchor="end" fontWeight={600}>
              {photonsText(value, locale)}
            </text>
            <rect x={BARS.left} y={top + 20} width={BARS.right - BARS.left} height={10} fillOpacity={0.08} />
            <rect
              x={BARS.left}
              y={top + 20}
              width={Math.max(1, x(Math.log10(value)) - BARS.left)}
              height={10}
              fill={hue(i === 3 ? 0 : 1)}
            />
            <line x1={x(0)} y1={top + 17} x2={x(0)} y2={top + 33} stroke="currentColor" strokeWidth={1.5} />
          </g>
        );
      })}
      <g fontSize={11.5} className="fill-current">
        {TICKS.map((power) => (
          <text key={power} x={x(power)} y={BARS.height - 8} textAnchor={power === 18 ? "end" : "middle"}>
            {power === 0 ? "1" : `10${superscriptNumber(power)}`}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The chart in its own units, both axes in powers of ten: seconds of measuring, and the error, mm. */
const CHART = { width: 360, height: 214, left: 12, right: 348, top: 12, base: 170 };
const SECONDS = [0.01, 3600] as const;
const ERRORS = [0.1, 60] as const;

/** The error of the average distance over the time measured, for the page's mirror (Apollo 15's where it has none). */
export function ErrorChart({ link }: { link: Link }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(link.target === "ground" ? { ...link, target: "apollo15" } : link);
  const single = f.single_mm ?? 0;
  const at = (value: number, [low, high]: readonly [number, number]) => Math.log(value / low) / Math.log(high / low);
  const x = (seconds: number) => CHART.left + at(seconds, SECONDS) * (CHART.right - CHART.left);
  const y = (error: number) => CHART.base - at(error, ERRORS) * (CHART.base - CHART.top);
  const error = (seconds: number) => single / Math.sqrt(seconds * f.per_second);
  // From the first whole photon on, or the chart's edge.
  const first = Math.max(SECONDS[0], 1 / f.per_second);
  const last = Math.min(SECONDS[1], (single / ERRORS[0]) ** 2 / f.per_second);
  const reached = [f.cm_seconds, f.mm_seconds].map((seconds, i) => [seconds ?? 0, [10, 1][i]] as const);
  const ticks: [number, string][] = [
    [0.1, `${formatNumber(0.1, 1, locale)}\u00a0s`],
    [1, "1\u00a0s"],
    [10, "10\u00a0s"],
    [60, "1\u00a0min"],
    [600, "10\u00a0min"],
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.moonmirror.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {([10, 1] as const).map((mm) => (
        <g key={mm}>
          <line
            x1={CHART.left}
            y1={y(mm)}
            x2={CHART.right}
            y2={y(mm)}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="5 4"
          />
          {/* On the side where the falling line never runs just above. */}
          <text
            x={mm === 10 ? CHART.right : CHART.left}
            y={y(mm) - 5}
            fontSize={12}
            textAnchor={mm === 10 ? "end" : "start"}
            className="fill-current"
          >
            {mm === 10 ? "1\u00a0cm" : "1\u00a0mm"}
          </text>
        </g>
      ))}
      <line x1={x(first)} y1={y(error(first))} x2={x(last)} y2={y(error(last))} stroke={hue(0)} strokeWidth={2.5} />
      {reached
        .filter(([seconds]) => seconds >= first && seconds <= last)
        .map(([seconds, mm]) => (
          <circle key={mm} cx={x(seconds)} cy={y(mm)} r={4.5} fill={hue(0)} stroke="var(--bg-surface)" />
        ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <g fontSize={11.5} textAnchor="middle" className="fill-current">
        {ticks.map(([seconds, label]) => (
          <text key={seconds} x={x(seconds)} y={CHART.base + 16}>
            {label}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 35}>
          {t("experiments.moonmirror.trick.axis")}
        </text>
      </g>
    </svg>
  );
}
