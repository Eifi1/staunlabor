/**
 * The drawings of the page "The channel that carries the whale's song": `SeaView`, `SpreadChart`.
 *
 * `whalesong-page.tsx` holds the state and the play, `whalesong-sections.tsx` the text
 * below it. Every ray, depth and speed drawn is the port's (`simulate/whalesong.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOTTOM_M, DRAWN_KM, figures, speed, type Ray, type Setup } from "./simulate/whalesong";
import { STAGE, VIEW_FRAME } from "./stage";

const RAY_HUE = 0;
const AXIS_HUE = 1;
const CHOSEN_HUE = 2;

type Xy = readonly [number, number];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the sound's speed over the depth on the left, the sea with its rays on the right. */
const SCENE = { width: 560, height: 336, top: 44, foot: 272 } as const;
const PROFILE = { left: 50, right: 148, slow: 1450, fast: 1550 } as const;
const SEA = { left: 178, right: 548 } as const;
/** Down to here the source is drawn as a whale, which sings near the surface, m. */
const WHALE_M = 100;
/** Every so many of a ray's points are drawn: a step of 100 m is a quarter of a unit. */
const THIN = 5;
/** The whale, its nose to the right, 24 units long about its middle. */
const WHALE = "M11 1C10 -4 2 -5 -4 -2C-6 -1 -7 -1 -8 -2L-12 -5C-12 -2 -11 0 -9 1C-11 1 -12 2 -12 4L-7 3C-1 6 8 6 11 1Z";

const down = (depthM: number) => SCENE.top + (depthM / BOTTOM_M) * (SCENE.foot - SCENE.top);
const out = (km: number) => SEA.left + (km / DRAWN_KM) * (SEA.right - SEA.left);
const quick = (mS: number) =>
  PROFILE.left + ((mS - PROFILE.slow) / (PROFILE.fast - PROFILE.slow)) * (PROFILE.right - PROFILE.left);

/** Where the sound on a ray is after so many seconds; `null` once it has gone. */
function pulse(ray: Ray, seconds: number): Xy | null {
  const next = ray.ts_s.findIndex((t) => t >= seconds);
  if (next < 0) return null;
  if (next === 0) return [out(ray.xs_km[0]), down(ray.zs_m[0])];
  const part = (seconds - ray.ts_s[next - 1]) / (ray.ts_s[next] - ray.ts_s[next - 1]);
  const between = (v: readonly number[]) => v[next - 1] + part * (v[next] - v[next - 1]);
  return [out(between(ray.xs_km)), down(between(ray.zs_m))];
}

const course = (ray: Ray) =>
  points(
    ray.xs_km.flatMap((x, k) =>
      k % THIN === 0 || k === ray.xs_km.length - 1 ? [[out(x), down(ray.zs_m[k])] as const] : [],
    ),
  );

/** How fast sound runs at every depth of this sea, with the depths' scale. */
function Profile({ surfaceC }: { surfaceC: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const depths = Array.from({ length: 51 }, (_, k) => (k * BOTTOM_M) / 50);
  const kilometres = [0, 1, 2, 3, 4, 5];
  return (
    <g>
      <text x={12} y={18} fontSize={13} fontWeight={600} className="fill-current">
        {t("experiments.whalesong.scene.speed")}
      </text>
      {kilometres.map((km) => (
        <text key={km} x={44} y={down(km * 1000) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {km === 5 ? "5 km" : km}
        </text>
      ))}
      <rect
        x={PROFILE.left}
        y={SCENE.top}
        width={PROFILE.right - PROFILE.left}
        height={SCENE.foot - SCENE.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      <polyline
        points={points(depths.map((z) => [quick(speed(surfaceC, z)), down(z)]))}
        fill="none"
        stroke={hue(AXIS_HUE)}
        strokeWidth={2.5}
      />
      <text x={PROFILE.left} y={SCENE.foot + 17} fontSize={12} textAnchor="middle" className="fill-current">
        {formatNumber(PROFILE.slow, 0, locale)}
      </text>
      <text x={PROFILE.right + 18} y={SCENE.foot + 17} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(PROFILE.fast, 0, locale)} m/s`}
      </text>
    </g>
  );
}

/** The rays from the source: those that stay in, those that touch an edge, dashed to there, and the one followed. */
function Rays({ fan, chosen, seconds }: { fan: readonly Ray[]; chosen: Ray; seconds: number }) {
  const hue = useChartHue();
  const kept = fan.filter((ray) => ray.end === "through");
  const at = pulse(chosen, seconds);
  return (
    <g fill="none">
      {fan
        .filter((ray) => ray.end !== "through")
        .map((ray) => (
          <polyline
            key={ray.angle_deg}
            points={course(ray)}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
        ))}
      {kept.map((ray) => (
        <polyline key={ray.angle_deg} points={course(ray)} stroke={hue(RAY_HUE)} strokeWidth={1.3} />
      ))}
      <polyline
        points={course(chosen)}
        stroke={hue(CHOSEN_HUE)}
        strokeWidth={3}
        strokeDasharray={chosen.end === "through" ? undefined : "7 4"}
      />
      {kept.map((ray) => {
        const dot = pulse(ray, seconds);
        return dot && <circle key={ray.angle_deg} cx={dot[0]} cy={dot[1]} r={3} fill={hue(RAY_HUE)} />;
      })}
      {at && <circle cx={at[0]} cy={at[1]} r={5} fill={hue(CHOSEN_HUE)} />}
    </g>
  );
}

/** What the lines mean, in two rows of two under the sea. */
function Legend({ slowest }: { slowest: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entries = [
    { key: "followed", x: 12, y: 308, color: hue(CHOSEN_HUE), width: 3, dash: undefined },
    { key: "kept", x: 290, y: 308, color: hue(RAY_HUE), width: 1.5, dash: undefined },
    { key: "lost", x: 12, y: 327, color: "currentColor", width: 1.5, dash: "4 4" },
    ...(slowest ? [{ key: "axis", x: 290, y: 327, color: hue(AXIS_HUE), width: 1.5, dash: "10 3 2 3" }] : []),
  ];
  return (
    <g>
      {entries.map(({ key, x, y, color, width, dash }) => (
        <g key={key}>
          <line x1={x} y1={y - 4} x2={x + 26} y2={y - 4} stroke={color} strokeWidth={width} strokeDasharray={dash} />
          <text x={x + 33} y={y} fontSize={12} className="fill-current">
            {t(`experiments.whalesong.scene.${key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * On the left how fast sound runs at every depth, on the right the sea to the same depths, drawn
 * much taller than it is wide: the rays from the source, bent back towards the slowest depth.
 */
export function SeaView({
  setup,
  axisM,
  fan,
  chosen,
  seconds,
}: {
  setup: Setup;
  /** The depth where sound is slowest; naught, and not drawn, in a cold sea. */
  axisM: number;
  fan: readonly Ray[];
  /** The ray the reader follows. */
  chosen: Ray;
  /** How long ago the sound set out, s. */
  seconds: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const source = down(setup.source_m);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.whalesong.view_sea")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Profile surfaceC={setup.surface_c} />
      <text x={SEA.left} y={18} fontSize={13} fontWeight={600} className="fill-current">
        {t("experiments.whalesong.scene.rays", { depth: formatNumber(setup.source_m, 0, locale) })}
      </text>
      <text x={SEA.right} y={18} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(seconds, 0, locale)} s`}
      </text>
      <rect
        x={SEA.left}
        y={SCENE.top}
        width={SEA.right - SEA.left}
        height={SCENE.foot - SCENE.top}
        fill={hue(RAY_HUE)}
        fillOpacity={0.07}
      />
      {axisM > 0 && (
        <line
          x1={PROFILE.left}
          y1={down(axisM)}
          x2={SEA.right}
          y2={down(axisM)}
          stroke={hue(AXIS_HUE)}
          strokeWidth={1.5}
          strokeDasharray="10 3 2 3"
        />
      )}
      <Rays fan={fan} chosen={chosen} seconds={seconds} />
      <line x1={SEA.left} y1={SCENE.top} x2={SEA.right} y2={SCENE.top} stroke="currentColor" strokeWidth={1.5} />
      <line x1={SEA.left} y1={SCENE.foot} x2={SEA.right} y2={SCENE.foot} stroke="currentColor" strokeWidth={4} />
      {setup.source_m <= WHALE_M && (
        <path d={WHALE} transform={`translate(162 ${source.toFixed(1)})`} className="fill-current" />
      )}
      <circle cx={SEA.left} cy={source} r={4.5} className="fill-current" />
      {[0, 50, 100, DRAWN_KM].map((km) => (
        <text
          key={km}
          x={out(km)}
          y={SCENE.foot + 17}
          fontSize={12}
          textAnchor={km === 0 ? "start" : km === DRAWN_KM ? "end" : "middle"}
          className="fill-current"
        >
          {km === DRAWN_KM ? `${km} km` : km}
        </text>
      ))}
      <Legend slowest={axisM > 0} />
    </svg>
  );
}

/** The trick's chart in its own units: the way across, how weak the sound has become up, both by powers of ten. */
const CHART = { width: 340, height: 232, left: 48, right: 330, top: 46, bottom: 206 } as const;
const FURTHEST_KM = 15_000;
/** The powers of ten marked upwards. */
const POWERS = [
  { power: -6, label: "10⁻⁶" },
  { power: -9, label: "10⁻⁹" },
  { power: -12, label: "10⁻¹²" },
  { power: -15, label: "10⁻¹⁵" },
] as const;

/**
 * What is left of the sound with the way: over a sphere it falls to a hundredth for every ten times
 * the way, in the channel, once that is full, only to a tenth. Marked is the gain at the start's distance.
 */
export function SpreadChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { full_km: full, times } = figures(setup);
  if (full === null || times === null) return null;
  const x = (km: number) => CHART.left + (Math.log10(km) / Math.log10(FURTHEST_KM)) * (CHART.right - CHART.left);
  const y = (power: number) => CHART.top + ((-6 - power) / 9) * (CHART.bottom - CHART.top);
  const sphere = (km: number) => -2 * Math.log10(km * 1000);
  const channel = (km: number) => -Math.log10(km * 1000) - Math.log10(full * 1000);
  const here = setup.range_km;
  const lines = [
    { key: "channel", color: hue(RAY_HUE), dash: undefined, from: full, power: channel },
    { key: "sphere", color: "currentColor", dash: "5 4", from: 1, power: sphere },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.whalesong.view_spread")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {POWERS.map(({ power, label }) => (
        <g key={power}>
          <line
            x1={CHART.left}
            y1={y(power)}
            x2={CHART.right}
            y2={y(power)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 5} y={y(power) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {label}
          </text>
        </g>
      ))}
      {[1, 10, 100, 1000, 10_000].map((km) => (
        <text
          key={km}
          x={km === 10_000 ? CHART.right : x(km)}
          y={CHART.bottom + 16}
          fontSize={11}
          textAnchor={km === 10_000 ? "end" : "middle"}
          className="fill-current"
        >
          {km === 10_000 ? `${formatNumber(km, 0, locale)} km` : formatNumber(km, 0, locale)}
        </text>
      ))}
      {lines.map(({ key, color, dash, from, power }, k) => (
        <g key={key}>
          <line
            x1={10}
            y1={12 + 16 * k}
            x2={34}
            y2={12 + 16 * k}
            stroke={color}
            strokeDasharray={dash}
            strokeWidth={2}
          />
          <text x={40} y={16 + 16 * k} fontSize={11} className="fill-current">
            {t(`experiments.whalesong.chart.${key}`)}
          </text>
          <line
            x1={x(from)}
            y1={y(power(from))}
            x2={x(FURTHEST_KM)}
            y2={y(power(FURTHEST_KM))}
            stroke={color}
            strokeDasharray={dash}
            strokeWidth={2}
          />
        </g>
      ))}
      <line
        x1={x(here)}
        y1={y(channel(here))}
        x2={x(here)}
        y2={y(sphere(here))}
        stroke={hue(CHOSEN_HUE)}
        strokeWidth={2.5}
      />
      <text
        x={x(here) + 5}
        y={(y(channel(here)) + y(sphere(here))) / 2 + 7}
        fontSize={12}
        fontWeight={600}
        fill={hue(CHOSEN_HUE)}
      >
        {`${formatNumber(times, 0, locale)}×`}
      </text>
    </svg>
  );
}
