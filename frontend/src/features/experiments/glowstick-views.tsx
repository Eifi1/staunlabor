/**
 * The drawings of cold slows the glow: `SticksView`, `TimeView`, `TailView`,
 * `MeasuredView`.
 *
 * Apart from `glowstick-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `glowstick-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/glowstick.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  brightness,
  FAINT,
  GLOW_KJ,
  MEASURED,
  ROOM_C,
  share,
  type GlowstickFigures,
  type StickFigures,
  type Sticks,
} from "./simulate/glowstick";
import { STAGE, VIEW_FRAME } from "./stage";

/** The left and the right stick keep one colour each in every chart. */
const HUES = [0, 1] as const;

/** The picture's clock runs from the first minute to the hundredth hour. */
export const FIRST_MIN = 1;
export const LAST_MIN = 6000;

type Say = (key: string, options?: Record<string, string>) => string;

/** A time as a reader says it: minutes up to a hundred, hours up to two days, then days. */
export function timeParts(minutes: number): { value: number; digits: number; unit: "min" | "h" | "d" } {
  if (minutes < 99.5) return { value: minutes, digits: minutes < 9.95 ? 1 : 0, unit: "min" };
  const hours = minutes / 60;
  if (hours < 48) return { value: hours, digits: 1, unit: "h" };
  return { value: hours / 24, digits: 1, unit: "d" };
}
function useTime(): (minutes: number) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  return (minutes) => {
    const { value, digits, unit } = timeParts(minutes);
    return t(`experiments.glowstick.time.${unit}`, { n: formatNumber(value, digits, locale) });
  };
}

/** A brightness in per cent of a fresh stick at 22 °C, with the digits it deserves. */
export const percentOf = (light: number, locale: string) =>
  light < 0.001 ? `< ${formatNumber(0.1, 1, locale)}` : formatNumber(100 * light, light < 0.1 ? 1 : 0, locale);

/** The scene in its own units: a dark room, two beakers, a stick in each, the words below. */
const SCENE = { width: 560, height: 330, floor: 214 };
const BEAKER = { width: 118, top: 62 };
const STICK = { width: 26, top: 40, foot: 200 };
const PLACES = [146, 414] as const;
/** The brightnesses between which the picture dims a stick from full to out. */
const DARKEST = Math.log10(FAINT);
const BRIGHTEST = Math.log10(14);
/** How strongly a brightness is drawn, 0 to 1: equal steps for equal ratios, near how the eye takes light. */
const strengthOf = (light: number) =>
  Math.min(1, Math.max(0, (Math.log10(Math.max(light, 1e-9)) - DARKEST) / (BRIGHTEST - DARKEST)));

/** The sticks' green, light of about 530 nm on the screen. */
const GLOW = (() => {
  const rgb = linearRgb(matching(530));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
})();

/** One beaker with its stick, and below it how bright it is, how soon that halves, and what it has given. */
function Stick({ x, celsius, stick, hue }: { x: number; celsius: number; stick: StickFigures; hue: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useTime();
  const s: Say = (key, o) => t(`experiments.glowstick.scene.${key}`, o);
  const strength = strengthOf(stick.brightness);
  const [left, right] = [x - BEAKER.width / 2, x + BEAKER.width / 2];
  const bar = { x: x - 110, width: 220, y: 312 };
  return (
    <g>
      <ellipse cx={x} cy={122} rx={104} ry={104} fill="url(#glowstick-halo)" opacity={strength} />
      <path
        d={`M${left},${BEAKER.top + 22}H${right}V${SCENE.floor - 8}Q${right},${SCENE.floor} ${right - 8},${SCENE.floor}H${left + 8}Q${left},${SCENE.floor} ${left},${SCENE.floor - 8}Z`}
        fill="#7fb4e6"
        fillOpacity={0.16}
      />
      <rect
        x={x - STICK.width / 2}
        y={STICK.top}
        width={STICK.width}
        height={STICK.foot - STICK.top}
        rx={11}
        fill="#2c3a33"
        stroke="#9fb0a6"
      />
      <rect
        x={x - STICK.width / 2 + 2}
        y={STICK.top + 2}
        width={STICK.width - 4}
        height={STICK.foot - STICK.top - 4}
        rx={9}
        fill={GLOW}
        opacity={strength}
      />
      <path
        d={`M${left},${BEAKER.top}V${SCENE.floor - 8}Q${left},${SCENE.floor} ${left + 8},${SCENE.floor}H${right - 8}Q${right},${SCENE.floor} ${right},${SCENE.floor - 8}V${BEAKER.top}`}
        fill="none"
        stroke="#d5dee8"
        strokeWidth={2}
      />
      <g fill="#f2f5f8" textAnchor="middle">
        <text x={x} y={240} fontSize={20} fontWeight={600}>
          {formatNumber(celsius, 0, locale)} °C
        </text>
        <text x={x} y={262} fontSize={16}>
          {s("light", { light: percentOf(stick.brightness, locale) })}
        </text>
        <text x={x} y={282} fontSize={16}>
          {s("half", { time: time(stick.half_min) })}
        </text>
        <text x={x} y={304} fontSize={16}>
          {s("given", { given: formatNumber(100 * stick.given, 0, locale) })}
        </text>
      </g>
      <rect x={bar.x} y={bar.y} width={bar.width} height={9} fill="none" stroke="#d5dee8" strokeOpacity={0.6} />
      <rect x={bar.x} y={bar.y} width={bar.width * stick.given} height={9} fill={hue} />
    </g>
  );
}

/**
 * The two sticks in their water in a dark room, as bright as the model says, the time
 * since the snap above them; the bar at the foot is the share of all its light a stick
 * has given.
 */
export function SticksView({ sticks, minutes, now }: { sticks: Sticks; minutes: number; now: GlowstickFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const time = useTime();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.glowstick.view_sticks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <radialGradient id="glowstick-halo">
          <stop offset="0" stopColor={GLOW} stopOpacity={0.75} />
          <stop offset="0.45" stopColor={GLOW} stopOpacity={0.22} />
          <stop offset="1" stopColor={GLOW} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={SCENE.width} height={SCENE.height} fill="#0d131b" />
      <text x={SCENE.width / 2} y={24} fontSize={18} textAnchor="middle" fill="#f2f5f8">
        {t("experiments.glowstick.scene.time", { time: time(minutes) })}
      </text>
      <Stick x={PLACES[0]} celsius={sticks.left_c} stick={now.left} hue={hue(HUES[0])} />
      <Stick x={PLACES[1]} celsius={sticks.right_c} stick={now.right} hue={hue(HUES[1])} />
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 200, left: 38, right: 301, base: 168, top: 26 };
type Dot = readonly [x: number, y: number];
const line = (dots: readonly Dot[]) => dots.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const upwards = (share: number) => CHART.base - share * (CHART.base - CHART.top);

interface Tick {
  at: number;
  text: string;
}

/** The two axes with their ticks and words. */
function Axes({ x, y, along, up }: { x: readonly Tick[]; y: readonly Tick[]; along: string; up: string }) {
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {x.map(({ at, text }) => (
        <g key={text}>
          <line x1={at} x2={at} y1={CHART.base} y2={CHART.base + 3} stroke="currentColor" />
          <text x={at} y={CHART.base + 12} textAnchor="middle">
            {text}
          </text>
        </g>
      ))}
      {y.map(({ at, text }) => (
        <text key={text} x={CHART.left - 4} y={at + 3} textAnchor="end">
          {text}
        </text>
      ))}
      <text x={4} y={12}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const DECADES_MIN = Math.log10(LAST_MIN / FIRST_MIN);
const minuteAt = (minutes: number) => across(Math.log10(minutes / FIRST_MIN) / DECADES_MIN);
const MOMENTS = Array.from({ length: 121 }, (_, k) => FIRST_MIN * 10 ** ((k / 120) * DECADES_MIN));
/** The time's ticks: the minute, and the number and unit written there. */
const TIME_TICKS = [
  [1, 1, "min"],
  [10, 10, "min"],
  [60, 1, "h"],
  [600, 10, "h"],
  [6000, 100, "h"],
] as const;
/** The lowest brightness the chart shows, as a power of ten. */
const LOWEST = -3;

/**
 * Both sticks' light over the time, each step on both axes ten times as much: flat while
 * a stick has its stock, then a plunge; the warm one starts higher and falls first. The
 * dots are now, the dashed line is where the page counts a stick as gone out.
 */
export function TimeView({ sticks, minutes, now }: { sticks: Sticks; minutes: number; now: GlowstickFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const highest = Math.max(1, Math.ceil(Math.log10(Math.max(now.left.pace, now.right.pace))));
  const y = (light: number) => upwards((Math.log10(light) - LOWEST) / (highest - LOWEST));
  const curves = useMemo(() => {
    const height = (light: number) => upwards((Math.log10(light) - LOWEST) / (highest - LOWEST));
    return [sticks.left_c, sticks.right_c].map((celsius) =>
      MOMENTS.map((m) => [m, brightness(celsius, sticks.energy_kj, m)] as const)
        .filter(([, light]) => light >= 10 ** LOWEST)
        .map(([m, light]): Dot => [minuteAt(m), height(light)]),
    );
  }, [sticks, highest]);
  const powers = Array.from({ length: highest - LOWEST + 1 }, (_, k) => LOWEST + k);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glowstick.view_time")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={TIME_TICKS.map(([m, n, unit]) => ({
          at: minuteAt(m),
          text: t(`experiments.glowstick.time.${unit}`, { n: formatNumber(n, 0, locale) }),
        }))}
        y={powers.map((p) => ({ at: y(10 ** p), text: formatNumber(100 * 10 ** p, p < -2 ? 1 : 0, locale) }))}
        along={t("experiments.glowstick.chart.axis_time")}
        up={t("experiments.glowstick.chart.axis_light")}
      />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(FAINT)}
        y2={y(FAINT)}
        stroke="currentColor"
        strokeDasharray="3 3"
        strokeOpacity={0.6}
      />
      {curves.map((dots, k) => (
        <polyline key={k} points={line(dots)} fill="none" stroke={hue(HUES[k])} strokeWidth={2.2} />
      ))}
      {[now.left, now.right].map(({ brightness: light }, k) =>
        light < 10 ** LOWEST ? null : (
          <circle key={k} cx={minuteAt(minutes)} cy={y(light)} r={4.2} fill={hue(HUES[k])} stroke="currentColor" />
        ),
      )}
      {[sticks.left_c, sticks.right_c].map((celsius, k) => (
        <g key={k} fontSize={9} className="fill-current">
          <line x1={196} x2={212} y1={9 + 12 * k} y2={9 + 12 * k} stroke={hue(HUES[k])} strokeWidth={2.2} />
          <text x={217} y={12 + 12 * k}>
            {t(`experiments.glowstick.chart.${k ? "right" : "left"}`, { c: formatNumber(celsius, 0, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's two temperatures, °C, and its axes: the energy up to 100 kJ/mol, the share down to 10⁻²⁰. */
const TRICK = [0, 60] as const;
const TRICK_MOST_KJ = 100;
const TRICK_POWERS = 20;
const energyAt = (kj: number) => across(kj / TRICK_MOST_KJ);
const powerAt = (part: number) => upwards(1 + Math.log10(part) / TRICK_POWERS);

/**
 * The trick: the share of molecules with at least so much energy, over the energy, at two
 * temperatures. Both lines start at all of them; far out, where the reaction needs its
 * energy, they are far apart. Each step down is ten thousand times fewer.
 */
export function TailView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glowstick.view_tail")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={[0, 20, 40, 60, 80, 100].map((kj) => ({ at: energyAt(kj), text: formatNumber(kj, 0, locale) }))}
        y={[
          { at: powerAt(1), text: "1" },
          ...["⁻⁴", "⁻⁸", "⁻¹²", "⁻¹⁶", "⁻²⁰"].map((p, k) => ({ at: powerAt(10 ** (-4 * (k + 1))), text: `10${p}` })),
        ]}
        along={t("experiments.glowstick.chart.axis_energy")}
        up={t("experiments.glowstick.chart.axis_share")}
      />
      <line
        x1={energyAt(GLOW_KJ)}
        x2={energyAt(GLOW_KJ)}
        y1={CHART.top + 34}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <text x={energyAt(GLOW_KJ) - 5} y={CHART.base - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.glowstick.chart.needed", { kj: formatNumber(GLOW_KJ, 1, locale) })}
      </text>
      {TRICK.map((celsius, k) => {
        // The share at naught is all of them; the line is straight, as the exponent is.
        const end = Math.log10(share(celsius, TRICK_MOST_KJ));
        const part = share(celsius, GLOW_KJ);
        return (
          <g key={celsius}>
            <line
              x1={energyAt(0)}
              y1={powerAt(1)}
              x2={energyAt(TRICK_MOST_KJ)}
              y2={upwards(1 + end / TRICK_POWERS)}
              stroke={hue(HUES[k])}
              strokeWidth={2.2}
            />
            <circle cx={energyAt(GLOW_KJ)} cy={powerAt(part)} r={3.8} fill={hue(HUES[k])} stroke="currentColor" />
            <g fontSize={9} className="fill-current">
              <line
                x1={150}
                x2={166}
                y1={23 + 12 * (1 - k)}
                y2={23 + 12 * (1 - k)}
                stroke={hue(HUES[k])}
                strokeWidth={2.2}
              />
              <text x={171} y={26 + 12 * (1 - k)}>
                {t("experiments.glowstick.chart.one_in", {
                  c: formatNumber(celsius, 0, locale),
                  n: formatNumber(1e-9 / part, 1e-9 / part < 10 ? 1 : 0, locale),
                })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** The measured light's axes: minutes and foot-lamberts; the reading the line goes through. */
const LAB = { minutes: 220, light: 25, from: 30 };
const LAB_AT = MEASURED.find(([m]) => m === LAB.from)?.[1] ?? 0;

/**
 * Fourteen real sticks on average against the model: the points are the readings, the
 * line halves in equal times through the reading after half an hour, dashed before it,
 * where the real sticks fade much faster.
 */
export function MeasuredView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (m: number) => across(m / LAB.minutes);
  const height = (light: number) => upwards(light / LAB.light);
  const model = (from: number, to: number) =>
    Array.from({ length: 31 }, (_, k): Dot => {
      const m = from + ((to - from) * k) / 30;
      const light = brightness(ROOM_C, GLOW_KJ, m) / brightness(ROOM_C, GLOW_KJ, LAB.from);
      return [at(m), height(LAB_AT * light)];
    });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glowstick.view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={[0, 60, 120, 180].map((m) => ({ at: at(m), text: formatNumber(m, 0, locale) }))}
        y={[0, 5, 10, 15, 20, 25].map((light) => ({ at: height(light), text: formatNumber(light, 0, locale) }))}
        along={t("experiments.glowstick.chart.axis_minutes")}
        up={t("experiments.glowstick.chart.axis_lamberts")}
      />
      <polyline points={line(model(0, LAB.from))} fill="none" stroke={hue(2)} strokeWidth={2} strokeDasharray="4 3" />
      <polyline points={line(model(LAB.from, LAB.minutes))} fill="none" stroke={hue(2)} strokeWidth={2.2} />
      {MEASURED.map(([m, light]) => (
        <circle key={m} cx={at(m)} cy={height(light)} r={3.2} fill="currentColor" />
      ))}
    </svg>
  );
}
