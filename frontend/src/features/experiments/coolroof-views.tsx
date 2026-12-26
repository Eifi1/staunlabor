/**
 * The drawings of the cool roof's page: `SceneView`, `DayChart`, `SpectrumChart`, and how a temperature is written.
 *
 * Apart from `coolroof-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `coolroof-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/coolroof.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WINDOW, figures, surfaceC, type CoolroofFigures, type Roof } from "./simulate/coolroof";
import { kelvin, spectralRadiance } from "./simulate/thermal";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** Hotter than this the page names no number, °C: the air's heat was measured on surfaces near the air's temperature. */
export const TRUSTED_C = 100;

export const degrees = (celsius: number, locale: string) =>
  celsius > TRUSTED_C
    ? `>${NBSP}${formatNumber(TRUSTED_C, 0, locale)}${NBSP}°C`
    : `${formatNumber(celsius, 1, locale)}${NBSP}°C`;

/** An hour of the day as a clock shows it. */
const clock = (hour: number) => {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
};

/** The scene in its own units: the five columns' middles, where their arrows begin and end, how wide a watt is and how wide an
 *  arrow at most, and the roof's upper edge. */
const SCENE = {
  width: 400,
  height: 290,
  first: 42,
  apart: 79,
  top: 54,
  foot: 178,
  per: 0.045,
  most: 64,
  roof: 184,
} as const;
const HEAD = 14;

/** One stream of heat or light, as wide as it is strong, its point where it goes. */
function Stream({ x, power, down, colour }: { x: number; power: number; down: boolean; colour: string }) {
  if (power < 0.5) return null;
  const half = Math.max(1, Math.min(SCENE.most, power * SCENE.per) / 2);
  const wing = half + 5;
  const { top, foot } = SCENE;
  const d = down
    ? `M${-half},${top} H${half} V${foot - HEAD} H${wing} L0,${foot} L${-wing},${foot - HEAD} H${-half} Z`
    : `M${-half},${foot} H${half} V${top + HEAD} H${wing} L0,${top} L${-wing},${top + HEAD} H${-half} Z`;
  return <path data-testid={down ? "down" : "up"} transform={`translate(${x} 0)`} d={d} fill={colour} />;
}

/** The roof with everything that comes and goes above it, each stream as wide as its watts, and the two temperatures below. */
export function SceneView({ roof, hour, shown }: { roof: Roof; hour: number; shown: CoolroofFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.coolroof.scene.${key}`, values);
  const streams = [
    { key: "sun", power: shown.sun_w_m2, down: true, colour: hue(1) },
    { key: "back", power: shown.sun_w_m2 - shown.absorbed_w_m2, down: false, colour: hue(1) },
    { key: "sky", power: shown.sky_w_m2, down: true, colour: hue(0) },
    { key: "roof", power: shown.emitted_w_m2, down: false, colour: hue(0) },
    { key: "air", power: Math.abs(shown.air_w_m2), down: shown.air_w_m2 > 0, colour: hue(2) },
  ];
  // The roof as light as it reflects, whatever the page's own colours are.
  const grey = Math.round(35 + 215 * roof.reflects);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.coolroof.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {streams.map(({ key, power, down, colour }, k) => {
        const x = SCENE.first + k * SCENE.apart;
        return (
          <g key={key}>
            <text x={x} y={20} fontSize={12.5} textAnchor="middle" className="fill-current">
              {s(key)}
            </text>
            <text x={x} y={40} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
              {formatNumber(power, 0, locale)}
            </text>
            <Stream x={x} power={power} down={down} colour={colour} />
          </g>
        );
      })}
      {roof.film && (
        <path data-testid="film" d={`M12,${SCENE.roof - 2} H388`} stroke="currentColor" strokeDasharray="6 4" />
      )}
      <rect
        x={12}
        y={SCENE.roof + (roof.film ? 6 : 0)}
        width={376}
        height={14}
        fill={`rgb(${grey},${grey},${grey})`}
        stroke="currentColor"
      />
      <path d={`M40,${SCENE.roof + 21} V282 H360 V${SCENE.roof + 21}`} fill="none" stroke="currentColor" />
      <text x={200} y={226} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {s("surface", { celsius: degrees(shown.surface_c, locale) })}
      </text>
      <text x={200} y={249} fontSize={15} textAnchor="middle" className="fill-current">
        {s("outside", { celsius: degrees(roof.air_c, locale) })}
      </text>
      <text x={200} y={271} fontSize={14} textAnchor="middle" className="fill-current">
        {s("clock", { clock: clock(hour) })}
      </text>
    </svg>
  );
}

/** The day's chart in its own units. */
const DAY = { width: 360, height: 226, left: 42, right: 344, top: 32, base: 180, samples: 96 } as const;
/** The temperature axis: the smallest of these steps that needs no more than so many. */
const STEPS_C = [2, 5, 10, 20] as const;
const MOST_STEPS = 6;

/** The roof over the hours as a strong line, a roof with ordinary white paint in the same weather as a pale one, the air dashed. */
export function DayChart({ roof, ordinary, hour }: { roof: Roof; ordinary: Roof; hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const hours = Array.from({ length: DAY.samples + 1 }, (_, k) => (24 * k) / DAY.samples);
  const over = (one: Roof) => hours.map((h) => Math.min(TRUSTED_C, surfaceC(one, h)));
  const [mine, other] = [over(roof), over(ordinary)];
  const [least, most] = [Math.min(roof.air_c, ...mine, ...other), Math.max(roof.air_c, ...mine, ...other)];
  const step =
    STEPS_C.find((s) => Math.ceil(most / s) - Math.floor(least / s) <= MOST_STEPS) ?? STEPS_C[STEPS_C.length - 1];
  const [low, high] = [step * Math.floor(least / step), step * Math.ceil(most / step)];
  const x = (h: number) => DAY.left + (h / 24) * (DAY.right - DAY.left);
  const y = (celsius: number) => DAY.base - ((celsius - low) / (high - low)) * (DAY.base - DAY.top);
  const line = (curve: readonly number[]) =>
    curve.map((celsius, k) => `${k ? "L" : "M"}${x(hours[k]).toFixed(2)},${y(celsius).toFixed(2)}`).join(" ");
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, k) => low + k * step);
  return (
    <svg
      viewBox={`0 0 ${DAY.width} ${DAY.height}`}
      role="img"
      aria-label={t("experiments.coolroof.view_day")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={17} fontSize={13} className="fill-current">
        {t("experiments.coolroof.chart.celsius")}
      </text>
      <path d={`M${DAY.left},${DAY.top} V${DAY.base} H${DAY.right}`} fill="none" stroke="currentColor" />
      <path d={`M${DAY.left},${y(roof.air_c)} H${DAY.right}`} stroke="currentColor" strokeDasharray="4 4" />
      <path d={line(other)} fill="none" stroke={hue(1)} strokeOpacity={0.6} strokeWidth={2} />
      <path d={line(mine)} fill="none" stroke={hue(0)} strokeWidth={3.5} />
      <circle
        cx={x(hour)}
        cy={y(Math.min(TRUSTED_C, surfaceC(roof, hour)))}
        r={5}
        fill={hue(0)}
        stroke="currentColor"
      />
      {ticks.map((celsius) => (
        <text key={celsius} x={DAY.left - 6} y={y(celsius) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      {[0, 6, 12, 18, 24].map((h) => (
        <text key={h} x={x(h)} y={DAY.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(h, 0, locale)}
        </text>
      ))}
      <text x={DAY.right} y={DAY.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.coolroof.chart.hour")}
      </text>
    </svg>
  );
}

/** The spectrum in its own units: wavelengths in µm, W/m² for each µm upwards. */
const SPECTRUM = {
  width: 360,
  height: 276,
  left: 36,
  right: 344,
  top: 82,
  base: 230,
  from: 4,
  to: 30,
  /** A black surface at 45 °C, the hottest air the page takes, sends 42 at most. */
  most: 45,
} as const;
const PER_UM = 0.25;
const UM = 1e-6;

/** What the roof radiates at the air's temperature, and what the sky sends back: the difference is the window's. */
export function SpectrumChart({ roof }: { roof: Roof }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // At noon or at night, the window is the same.
  const { window_sky: closed, sky_share: sky, sky_w_m2: back } = figures(roof, 0);
  const [from, to] = [WINDOW.low_m / UM, WINDOW.high_m / UM];
  const sent = (um: number) => Math.PI * roof.emits * spectralRadiance(um * UM, kelvin(roof.air_c)) * UM;
  const x = (um: number) =>
    SPECTRUM.left + ((um - SPECTRUM.from) / (SPECTRUM.to - SPECTRUM.from)) * (SPECTRUM.right - SPECTRUM.left);
  const y = (power: number) => SPECTRUM.base - (power / SPECTRUM.most) * (SPECTRUM.base - SPECTRUM.top);
  const line = (a: number, b: number, share: number) =>
    Array.from({ length: Math.round((b - a) / PER_UM) + 1 }, (_, k) => a + k * PER_UM).map(
      (um) => `${x(um).toFixed(2)},${y(share * sent(um)).toFixed(2)}`,
    );
  const roofLine = line(SPECTRUM.from, SPECTRUM.to, 1);
  const inWindow = line(from, to, closed);
  const skyLine = [...line(SPECTRUM.from, from, 1), ...inWindow, ...line(to, SPECTRUM.to, 1)];
  const gap = [...line(from, to, 1), ...[...inWindow].reverse()];
  const through = formatNumber((back * (1 - sky)) / sky, 0, locale);
  const legend = [
    {
      key: "sends",
      words: t("experiments.coolroof.chart.sends"),
      mark: <path d="M10,0 h20" stroke={hue(0)} strokeWidth={3.5} />,
    },
    {
      key: "back",
      words: t("experiments.coolroof.chart.back"),
      mark: <path d="M10,0 h20" stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />,
    },
    {
      key: "gap",
      words: t("experiments.coolroof.chart.gap", { power: `${through}${NBSP}W/m²` }),
      mark: <rect x={10} y={-6} width={20} height={12} fill={hue(0)} fillOpacity={0.3} />,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${SPECTRUM.width} ${SPECTRUM.height}`}
      role="img"
      aria-label={t("experiments.coolroof.view_spectrum")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {legend.map(({ key, words, mark }, k) => (
        <g key={key} transform={`translate(0 ${14 + 20 * k})`}>
          {mark}
          <text x={36} y={4} fontSize={13} className="fill-current">
            {words}
          </text>
        </g>
      ))}
      <path d={`M${gap.join(" L")} Z`} fill={hue(0)} fillOpacity={0.3} />
      <path
        d={`M${SPECTRUM.left},${SPECTRUM.top} V${SPECTRUM.base} H${SPECTRUM.right}`}
        fill="none"
        stroke="currentColor"
      />
      <path d={`M${roofLine.join(" L")}`} fill="none" stroke={hue(0)} strokeWidth={3.5} />
      <path d={`M${skyLine.join(" L")}`} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      {[0, 20, 40].map((power) => (
        <text
          key={power}
          x={SPECTRUM.left - 6}
          y={y(power) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(power, 0, locale)}
        </text>
      ))}
      {[8, 13, 20, 30].map((um) => (
        <text key={um} x={x(um)} y={SPECTRUM.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(um, 0, locale)}
        </text>
      ))}
      <text x={SPECTRUM.right} y={SPECTRUM.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.coolroof.chart.wavelength")}
      </text>
    </svg>
  );
}
