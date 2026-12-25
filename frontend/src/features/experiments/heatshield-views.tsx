/**
 * The drawings of the way home from space: `EntryView`, `FlightChart`, `NoseChart`, `AngleChart`.
 *
 * Apart from `heatshield-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `heatshield-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/heatshield.ts`); the form of the shock wave is drawn by eye, its distance ahead of the nose is not.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, lamp, linearRgb, onScreen, tristimulus } from "./simulate/colour";
import {
  CREW_G,
  STAND_OFF,
  STEP_S,
  TOP_M,
  TUNGSTEN_K,
  byAngle,
  figures,
  fly,
  hasCone,
  wallK,
  type Body,
  type Flight,
  type HeatshieldFigures,
} from "./simulate/heatshield";
import { STAGE, VIEW_FRAME } from "./stage";

const HEAT_HUE = 1;
const HEIGHT_HUE = 2;
const HARD_HUE = 4;

/** The buttons' noses: pointed, half a ball, blunt; the radius over the width. */
export const NOSES = [
  ["pointed", 0.01],
  ["ball", 0.5],
  ["blunt", 1.2],
] as const;

export const celsius = (kelvin: number) => kelvin - 273.15;

/** The scene in its own units: the body's middle line, where its widest place stands, and how wide it is drawn. */
const SCENE = { width: 560, height: 250, cy: 148, base: 432, wide: 110 } as const;
/** How far out the shock wave is drawn, in widths, and the rear's length and half its end's width. */
const SHOCK_OUT = 0.84;
const REAR = { long: 0.5, half: 0.28 };
/** The streaks of air: their rows, in units off the middle, how far apart, how long, how far they run in a flight. */
const ROWS = [-88, -66, -44, -22, 0, 22, 44, 66, 88];
const STREAK = { apart: 90, long: 26, run: 3200 };
/** Below this a wall does not glow for the eye; at this one its glow is drawn full, K. */
const DULL_K = 800;
const BRIGHT_K = 2500;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The front in widths, from its foremost point: where the ball ends and how far behind the widest place stands. */
function front(body: Body) {
  const r = body.nose_share;
  const cone = radians(body.cone_deg);
  if (!hasCone(body)) {
    const long = r - Math.sqrt(r * r - 0.25);
    return { r, xt: long, yt: 0.5, long, edge: Math.PI / 2 - Math.asin(0.5 / r) };
  }
  const xt = r * (1 - Math.sin(cone));
  const yt = r * Math.cos(cone);
  return { r, xt, yt, long: xt + (0.5 - yt) / Math.tan(cone), edge: cone };
}

/** How far behind the foremost point the front stands `y` widths off the middle. */
function frontAt(shape: ReturnType<typeof front>, y: number): number {
  const off = Math.abs(y);
  if (off <= shape.yt) return shape.r - Math.sqrt(Math.max(0, shape.r ** 2 - off * off));
  return shape.xt + (off - shape.yt) / Math.tan(shape.edge);
}

/** The shock wave there: a hyperbola round the nose, a little flatter than the front, opening wider than it. */
function shockAt(shape: ReturnType<typeof front>, y: number): number {
  const steep = Math.tan(Math.min(radians(75), shape.edge + radians(15)));
  const round = 1.3 * shape.r;
  return (round / steep ** 2) * (Math.sqrt(1 + ((y * steep) / round) ** 2) - 1) - STAND_OFF * shape.r;
}

/** The colour a black wall of this heat glows in. */
const glowOf = (kelvin: number) => css(onScreen(linearRgb(tristimulus(lamp(Math.max(DULL_K, kelvin))))));

/** The air that comes towards the body, up to the shock wave; the lower, the more of it is seen. */
function Streaks({
  nose,
  shape,
  share,
  height,
}: {
  nose: number;
  shape: ReturnType<typeof front>;
  share: number;
  height: number;
}) {
  const shift = (share * STREAK.run) % STREAK.apart;
  return (
    <g stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.15 + 0.7 * (1 - height / TOP_M)} aria-hidden>
      {ROWS.flatMap((row, k) => {
        const ends = nose + shockAt(shape, row / SCENE.wide) * SCENE.wide - 5;
        const first = 8 + ((shift + k * 37) % STREAK.apart);
        const count = Math.max(0, Math.floor((ends - STREAK.long - first) / STREAK.apart) + 1);
        return Array.from({ length: count }, (_, i) => first + i * STREAK.apart).map((x) => (
          <line key={`${row}:${x}`} x1={x} y1={SCENE.cy + row} x2={x + STREAK.long} y2={SCENE.cy + row} />
        ));
      })}
    </g>
  );
}

/**
 * The body from the side, flying to the left: its front as set, the shock wave ahead of it, the hot air between the two,
 * the foremost point glowing as a black wall there would; and in the corners how high, how fast, how much heat, and how
 * hard it brakes at this moment.
 */
export function EntryView({ body, flight, time }: { body: Body; flight: Flight; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, value: string) => `${t(`experiments.heatshield.scene.${key}`)} ${value}`;
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const at = Math.min(flight.height_m.length - 1, Math.round(time / STEP_S));
  const [height, heat] = [flight.height_m[at], flight.heat_w_m2[at] / 1e6];
  const wall = wallK(flight.heat_w_m2[at]);
  const glow = Math.min(1, Math.max(0, (wall - DULL_K) / (BRIGHT_K - DULL_K)));
  const { wide, cy, base } = SCENE;
  const shape = front(body);
  const nose = base - shape.long * wide;
  const point = (x: number, y: number) => `${(nose + x * wide).toFixed(1)},${(cy + y * wide).toFixed(1)}`;
  const across = (out: number) => Array.from({ length: 81 }, (_, k) => (k / 40 - 1) * out);
  const layer = [
    ...across(0.5).map((y) => point(shockAt(shape, y), y)),
    ...across(0.5)
      .reverse()
      .map((y) => point(frontAt(shape, y), y)),
  ];
  const ball = shape.r * wide;
  const outline =
    `M${point(shape.long, -0.5)} L${point(shape.xt, -shape.yt)} ` +
    `A${ball},${ball} 0 0 0 ${point(shape.xt, shape.yt)} L${point(shape.long, 0.5)} ` +
    `L${point(shape.long + REAR.long, REAR.half)} L${point(shape.long + REAR.long, -REAR.half)} Z`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.heatshield.view_entry")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <radialGradient id="heatshield-glow">
          <stop offset="20%" stopColor={glowOf(wall)} stopOpacity={1} />
          <stop offset="100%" stopColor={glowOf(wall)} stopOpacity={0} />
        </radialGradient>
      </defs>
      <Streaks nose={nose} shape={shape} share={time / flight.lasts_s} height={height} />
      <polygon points={layer.join(" ")} fill={hue(HEAT_HUE)} fillOpacity={0.75 * glow} />
      <polyline
        points={across(SHOCK_OUT)
          .map((y) => point(shockAt(shape, y), y))
          .join(" ")}
        fill="none"
        stroke={hue(HEAT_HUE)}
        strokeWidth={2.5}
        strokeOpacity={0.25 + 0.75 * glow}
      />
      <path d={outline} fill="var(--bg-surface-2)" />
      <path d={outline} className="fill-current" fillOpacity={0.25} stroke="currentColor" strokeWidth={2} />
      <circle cx={nose} cy={cy} r={24} fill="url(#heatshield-glow)" opacity={glow} />
      <g fontSize={14} className="fill-current">
        <text x={10} y={21}>
          {s("height", `${n(height / 1000, 0)} km`)}
        </text>
        <text x={10} y={40}>
          {s("speed", `${n(flight.speed_m_s[at] / 1000, 1)} km/s`)}
        </text>
        <text x={550} y={21} textAnchor="end">
          {s("heat", `${n(heat, heat < 10 ? 2 : 0)} MW/m²`)}
        </text>
        <text x={550} y={40} textAnchor="end">
          {s("braking", `${n(flight.braking_g[at], 1)} g`)}
        </text>
      </g>
    </svg>
  );
}

/** The two curves' frame, in their own units: height above, heat flow below, one time under both. */
const WAY = { width: 360, height: 236, left: 38, right: 348 } as const;
const PANELS = { height: { top: 24, base: 100 }, heat: { top: 134, base: 208 } } as const;
/** So many points of a flight are drawn. */
const POINTS = 240;

/** Height and heat flow over the time, with a ring at the hottest moment and a line where the body is now. */
export function FlightChart({ flight, shown, time }: { flight: Flight; shown: HeatshieldFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.heatshield.chart.${key}`);
  const last = flight.height_m.length - 1;
  const x = (seconds: number) => WAY.left + (seconds / shown.lasts_s) * (WAY.right - WAY.left);
  const peak = shown.peak_w_m2;
  const curves = [
    { key: "height", values: flight.height_m, most: TOP_M, colour: hue(HEIGHT_HUE), ticks: [0, 50_000, 100_000] },
    { key: "heat", values: flight.heat_w_m2, most: peak, colour: hue(HEAT_HUE), ticks: [0, peak] },
  ] as const;
  const written = (key: string, tick: number) => {
    if (tick === 0) return "0";
    return key === "height"
      ? formatNumber(tick / 1000, 0, locale)
      : formatNumber(tick / 1e6, tick < 1e7 ? 2 : 0, locale);
  };
  return (
    <svg
      viewBox={`0 0 ${WAY.width} ${WAY.height}`}
      role="img"
      aria-label={t("experiments.heatshield.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {curves.map(({ key, values, most, colour, ticks }) => {
        const { top, base } = PANELS[key];
        const y = (value: number) => base - (value / most) * (base - top);
        const points = Array.from({ length: POINTS + 1 }, (_, k) => Math.round((k * last) / POINTS));
        const hottest = values[Math.round(shown.peak_s / STEP_S)];
        return (
          <g key={key}>
            <path d={`M${WAY.left},${top - 4} V${base} H${WAY.right}`} fill="none" stroke="currentColor" />
            <polyline
              points={points.map((k) => `${x(k * STEP_S).toFixed(1)},${y(values[k]).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={colour}
              strokeWidth={2}
            />
            <circle cx={x(shown.peak_s)} cy={y(hottest)} r={4.5} fill="none" stroke="currentColor" strokeWidth={1.5} />
            <line x1={x(time)} y1={top - 4} x2={x(time)} y2={base} stroke="currentColor" strokeDasharray="2 3" />
            <text x={4} y={top - 11} fontSize={10} className="fill-current">
              {c(key)}
            </text>
            {ticks.map((tick) => (
              <text key={tick} x={WAY.left - 5} y={y(tick) + 3} fontSize={10} textAnchor="end" className="fill-current">
                {written(key, tick)}
              </text>
            ))}
          </g>
        );
      })}
      <text x={WAY.left} y={PANELS.heat.base + 16} fontSize={10} className="fill-current">
        0
      </text>
      <text x={WAY.right} y={PANELS.heat.base + 16} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(shown.lasts_s, 0, locale)} s`}
      </text>
    </svg>
  );
}

/** The three noses' bars, in their own units. */
const BARS = { width: 360, height: 142, left: 72, right: 346, top: 30, each: 34, most: 6000 } as const;

/** The same body with a pointed, a ball's and a blunt nose: how hot a black wall would get, and where tungsten melts. */
export function NoseChart({ start }: { start: Body }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const walls = useMemo(
    () =>
      NOSES.map(([key, nose_share]) => {
        const body = { ...start, nose_share };
        return { key, wall: celsius(figures(body, fly(body)).wall_k) };
      }),
    [start],
  );
  const x = (degrees: number) => BARS.left + (degrees / BARS.most) * (BARS.right - BARS.left);
  const degrees = (value: number) => `${formatNumber(value, 0, locale)} °C`;
  const melts = celsius(TUNGSTEN_K);
  const foot = BARS.top + 3 * BARS.each;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.heatshield.view_noses")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {walls.map(({ key, wall }, k) => (
        <g key={key} fontSize={11} className="fill-current">
          <rect
            x={BARS.left}
            y={BARS.top + k * BARS.each + 6}
            width={x(wall) - BARS.left}
            height={20}
            fill={hue(wall > melts ? HARD_HUE : HEIGHT_HUE)}
          />
          <text x={BARS.left - 6} y={BARS.top + k * BARS.each + 20} textAnchor="end">
            {t(`experiments.heatshield.play.${key}`)}
          </text>
          <text x={x(wall) + 5} y={BARS.top + k * BARS.each + 20}>
            {degrees(wall)}
          </text>
        </g>
      ))}
      <line x1={BARS.left} y1={BARS.top} x2={BARS.left} y2={foot} stroke="currentColor" />
      <line x1={x(melts)} y1={BARS.top - 8} x2={x(melts)} y2={foot} stroke="currentColor" strokeDasharray="4 3" />
      <text x={x(melts)} y={15} fontSize={11} textAnchor="middle" className="fill-current">
        {`${t("experiments.heatshield.trick.tungsten")} ${degrees(melts)}`}
      </text>
    </svg>
  );
}

/** The path's angles of the last chart, degrees; its frame, and the hardest braking it shows, in weights. */
const ANGLES = Array.from({ length: 21 }, (_, k) => 4 + k / 4);
const FAN = { width: 360, height: 176, left: 34, right: 348, top: 26, base: 136, most: 40 } as const;

/** Home from the Moon at 11 km/s: how hard the capsule brakes by the angle it comes in at, and where it does not stay. */
export function AngleChart({ start }: { start: Body }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.heatshield.trick.${key}`);
  const paths = useMemo(() => byAngle({ ...start, speed_km_s: 11 }, ANGLES), [start]);
  const each = (FAN.right - FAN.left) / ANGLES.length;
  const x = (angle: number) => FAN.left + ((angle - ANGLES[0]) / 0.25 + 0.5) * each;
  const y = (g: number) => FAN.base - (g / FAN.most) * (FAN.base - FAN.top);
  const outs = paths.filter(({ ending }) => ending === "out").length;
  return (
    <svg
      viewBox={`0 0 ${FAN.width} ${FAN.height}`}
      role="img"
      aria-label={t("experiments.heatshield.view_angles")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={FAN.left}
        y={FAN.top}
        width={outs * each}
        height={FAN.base - FAN.top}
        className="fill-current"
        fillOpacity={0.18}
      />
      {paths.map(({ path_deg, most_g, ending }) => (
        <rect
          key={path_deg}
          x={x(path_deg) - each / 2 + 1.5}
          y={y(most_g)}
          width={each - 3}
          height={FAN.base - y(most_g)}
          className={ending === "out" ? "fill-current" : undefined}
          fill={ending === "out" ? undefined : hue(most_g > CREW_G ? HARD_HUE : HEIGHT_HUE)}
        />
      ))}
      <path d={`M${FAN.left},${FAN.top - 6} V${FAN.base} H${FAN.right}`} fill="none" stroke="currentColor" />
      <line x1={FAN.left} y1={y(CREW_G)} x2={FAN.right} y2={y(CREW_G)} stroke="currentColor" strokeDasharray="4 3" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("axis_g")}
        </text>
        <text x={FAN.right} y={FAN.base + 32} textAnchor="end">
          {c("axis_angle")}
        </text>
        {[0, 10, 20, 30, 40].map((g) => (
          <text key={g} x={FAN.left - 5} y={y(g) + 3} textAnchor="end">
            {formatNumber(g, 0, locale)}
          </text>
        ))}
        {[4, 5, 6, 7, 8, 9].map((angle) => (
          <text key={angle} x={x(angle)} y={FAN.base + 14} textAnchor="middle">
            {`${angle}°`}
          </text>
        ))}
      </g>
    </svg>
  );
}
