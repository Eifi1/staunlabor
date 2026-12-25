/**
 * The drawings of the page of the stone that skips over water: `ThrowView`, `TiltChart`, `ValleyChart`.
 *
 * Apart from `stoneskip-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `stoneskip-sections.tsx` the text below it, `stoneskip-film.ts` what is seen when, and this file the
 * drawings. Every number drawn is the port's (`simulate/stoneskip.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { skipsByTilt, valley, type Flight, type Throw } from "./simulate/stoneskip";
import { STAGE, VIEW_FRAME } from "./stage";
import { momentAt, wayTo, type Film, type Moment } from "./stoneskip-film";

const WATER_HUE = 2;
const STONE_HUE = 4;

/** The whole throw above, in its own units: the water's level, the highest arc's height, the room at the sides. */
const WAY = { width: 560, height: 320, water: 116, tall: 80, left: 24, right: 536 } as const;
/** The stone close up below: the frame's upper edge, the water's level, the disc's length and its middle. */
const NEAR = { top: 146, water: 236, long: 100, middle: 280 } as const;
/** The water's push: its arrow's longest, and how it grows with the root of the force over the weight. */
const PUSH = { most: 66, each: 8 } as const;
/** How far apart the marks on the water stand in the close-up, m. */
const MARK_M = 0.05;

/** The whole throw from the side, up to now: every arc, every touch, and how far on the last one is. */
function WholeWay({ flight, film, clock, now }: { flight: Flight; film: Film; clock: number; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { touches } = flight;
  const last = touches[touches.length - 1];
  const from = momentAt(film, 0).x;
  const to = Math.max(last.at_m + last.covers_m, from + 0.5);
  const x = (m: number) => WAY.left + ((m - from) / (to - from)) * (WAY.right - WAY.left);
  // Under water the way is drawn on the same scale, but not into the words below.
  const y = (m: number) => Math.min(WAY.water + 6, WAY.water - (m / film.top) * WAY.tall);
  const way = wayTo(film, clock)
    .map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`)
    .join(" ");
  const seen = touches.slice(0, now.touch + 1).filter((touch) => touch.at_m <= now.x + 1e-9);
  const ended = clock >= film.length;
  const lastAt = x(last.at_m);
  return (
    <g>
      <rect y={WAY.water} width={WAY.width} height={NEAR.top - WAY.water} fill={hue(WATER_HUE)} fillOpacity={0.15} />
      <line x1={0} y1={WAY.water} x2={WAY.width} y2={WAY.water} stroke={hue(WATER_HUE)} strokeWidth={1.5} />
      <polyline points={way} fill="none" stroke={hue(STONE_HUE)} strokeWidth={1.8} strokeLinejoin="round" />
      {seen.map((touch) => (
        <circle key={touch.at_s} cx={x(touch.at_m)} cy={WAY.water} r={2.6} fill={hue(WATER_HUE)} />
      ))}
      <circle cx={x(now.x)} cy={y(now.z)} r={4.5} fill={hue(STONE_HUE)} stroke="var(--bg-surface-2)" />
      <g fontSize={13} className="fill-current">
        <text x={8} y={18}>
          {t("experiments.stoneskip.scene.skips", { n: formatNumber(now.skips, 0, locale) })}
        </text>
        {ended && last.at_m > 0 && (
          <text x={lastAt} y={WAY.water + 21} textAnchor={lastAt > WAY.width / 2 ? "end" : "start"}>
            {`${formatNumber(last.at_m, 1, locale)} m`}
          </text>
        )}
      </g>
    </g>
  );
}

/** The disc from the side, its rear edge at the origin, its face underneath. */
function Disc({ thrown, turn }: { thrown: Throw; turn: number }) {
  const hue = useChartHue();
  const thick = Math.max(4, (NEAR.long * thrown.thickness_m) / thrown.diameter_m);
  return (
    <rect
      y={-thick}
      width={NEAR.long}
      height={thick}
      rx={Math.min(4, thick / 2)}
      transform={`rotate(${(-turn).toFixed(1)})`}
      fill={hue(STONE_HUE)}
    />
  );
}

/** The stone close up, the drawing travelling with it: its tilt, how deep it dips and how hard the water pushes. */
function CloseUp({ thrown, now }: { thrown: Throw; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const head = useId();
  const clip = useId();
  const tilt = (thrown.tilt_deg * Math.PI) / 180;
  const [s, c] = [Math.sin(tilt), Math.cos(tilt)];
  const scale = NEAR.long / thrown.diameter_m;
  const left = NEAR.middle - (NEAR.long / 2) * c;
  const rear = NEAR.water - now.z * scale + now.toppled * 60;
  // The push stands on the middle of the wet part, at right angles to the face.
  const wet = Math.min(NEAR.long, Math.max(0, -now.z * scale) / s) / 2;
  const foot = { x: left + wet * c, y: rear - wet * s };
  const long = Math.min(PUSH.most, PUSH.each * Math.sqrt(now.load));
  const marks = Array.from({ length: Math.ceil(WAY.width / (MARK_M * scale)) + 2 }, (_, k) => k - 1);
  const aside = (((now.x % MARK_M) + MARK_M) % MARK_M) * scale;
  const words = now.inWater
    ? t("experiments.stoneskip.scene.touch", { n: formatNumber(now.touch + 1, 0, locale) })
    : t("experiments.stoneskip.scene.air");
  return (
    <g>
      <defs>
        <marker id={head} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
        <clipPath id={clip}>
          <rect y={NEAR.top} width={WAY.width} height={WAY.height - NEAR.top} />
        </clipPath>
      </defs>
      <rect y={NEAR.top} width={WAY.width} height={WAY.height - NEAR.top} fill="var(--bg-surface-2)" />
      <g clipPath={`url(#${clip})`}>
        <g transform={`translate(${left.toFixed(1)} ${rear.toFixed(1)})`}>
          <Disc thrown={thrown} turn={thrown.tilt_deg + 100 * now.toppled} />
        </g>
        <rect
          y={NEAR.water}
          width={WAY.width}
          height={WAY.height - NEAR.water}
          fill={hue(WATER_HUE)}
          fillOpacity={0.25}
        />
        <line x1={0} y1={NEAR.water} x2={WAY.width} y2={NEAR.water} stroke={hue(WATER_HUE)} strokeWidth={1.5} />
        {marks.map((k) => (
          <line
            key={k}
            x1={k * MARK_M * scale - aside}
            y1={NEAR.water}
            x2={k * MARK_M * scale - aside}
            y2={NEAR.water + 7}
            stroke={hue(WATER_HUE)}
            strokeWidth={1.5}
          />
        ))}
        {long > 4 && (
          <line
            x1={foot.x + long * s}
            y1={foot.y + long * c}
            x2={foot.x}
            y2={foot.y}
            stroke="currentColor"
            strokeWidth={3}
            markerEnd={`url(#${head})`}
          />
        )}
      </g>
      <line x1={0} y1={NEAR.top} x2={WAY.width} y2={NEAR.top} stroke="currentColor" strokeOpacity={0.4} />
      <g fontSize={13} className="fill-current">
        <text x={8} y={NEAR.top + 20}>
          {words}
        </text>
        {now.load > 0 && (
          <text x={WAY.width - 8} y={NEAR.top + 20} textAnchor="end">
            {t("experiments.stoneskip.scene.load", { times: formatNumber(now.load, 0, locale) })}
          </text>
        )}
      </g>
    </g>
  );
}

/**
 * The throw: above from the side as a whole, the arcs' heights stretched, below the stone close up. In a touch the
 * arrow is the push of the water; it grows with the root of the push, or the late, weak ones would not be seen.
 */
export function ThrowView({
  thrown,
  flight,
  film,
  clock,
}: {
  thrown: Throw;
  flight: Flight;
  film: Film;
  clock: number;
}) {
  const { t } = useTranslation();
  const now = momentAt(film, clock);
  return (
    <svg
      viewBox={`0 0 ${WAY.width} ${WAY.height}`}
      role="img"
      aria-label={t("experiments.stoneskip.view_throw")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WholeWay flight={flight} film={film} clock={clock} now={now} />
      <CloseUp thrown={thrown} now={now} />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 360, height: 184, left: 34, right: 346, top: 26, base: 144 } as const;

/** Upright and level axis with their words and figures, shared by both charts. */
function Axes({
  upright,
  level,
  heights,
  tilts,
  x,
  y,
}: {
  upright: string;
  level: string;
  heights: readonly number[];
  tilts: readonly number[];
  x: (tilt: number) => number;
  y: (value: number) => number;
}) {
  const locale = useLocale();
  return (
    <>
      <path
        d={`M${CHART.left},${CHART.top - 6} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {upright}
        </text>
        <text x={CHART.right} y={CHART.base + 30} textAnchor="end">
          {level}
        </text>
        {heights.map((value) => (
          <text key={value} x={CHART.left - 5} y={y(value) + 3} textAnchor="end">
            {formatNumber(value, 0, locale)}
          </text>
        ))}
        {tilts.map((tilt) => (
          <text key={tilt} x={x(tilt)} y={CHART.base + 14} textAnchor="middle">
            {formatNumber(tilt, 0, locale)}
          </text>
        ))}
      </g>
    </>
  );
}

/** The tilts the skips are counted at, degrees. */
const TILTS = Array.from({ length: 35 }, (_, k) => 2 + 2 * k);

/** How often this throw skips at every tilt, all else the same, and the tilt that is set. */
export function TiltChart({ thrown }: { thrown: Throw }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stoneskip.chart.${key}`);
  const [skips, ...counts] = useMemo(() => skipsByTilt(thrown, [thrown.tilt_deg, ...TILTS]), [thrown]);
  const most = Math.max(4, skips, ...counts);
  const each = most <= 6 ? 1 : most <= 12 ? 2 : most <= 30 ? 5 : 10;
  const heights = Array.from({ length: Math.floor(most / each) + 1 }, (_, k) => k * each);
  const x = (tilt: number) => CHART.left + (tilt / 70) * (CHART.right - CHART.left);
  const y = (count: number) => CHART.base - (count / most) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stoneskip.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TILTS.map((tilt, k) => (
        <rect
          key={tilt}
          x={x(tilt) - 3}
          y={y(counts[k])}
          width={6}
          height={CHART.base - y(counts[k])}
          fill={hue(WATER_HUE)}
          fillOpacity={0.6}
        />
      ))}
      <Axes
        upright={c("axis_skips")}
        level={c("axis_tilt")}
        heights={heights}
        tilts={[0, 10, 20, 30, 40, 50, 60, 70]}
        x={x}
        y={y}
      />
      <circle cx={x(thrown.tilt_deg)} cy={y(skips)} r={4.5} fill={hue(STONE_HUE)} stroke="var(--bg-surface-2)" />
    </svg>
  );
}

/** The tilts of the trick's curve, degrees, and the fastest speed its chart shows, m/s. */
const CURVE = Array.from({ length: 28 }, (_, k) => 4 + 2 * k);
const FAST = 7;

/** The least speed for one skip over the tilt: the model's line, and the experiment's points beside it. */
export function ValleyChart({ thrown }: { thrown: Throw }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stoneskip.trick.${key}`);
  const { least_m_s, measured } = useMemo(() => valley(thrown, CURVE), [thrown]);
  const x = (tilt: number) => CHART.left + (tilt / 60) * (CHART.right - CHART.left);
  const y = (speed: number) => CHART.base - (speed / FAST) * (CHART.base - CHART.top);
  const line = CURVE.flatMap((tilt, k) => {
    const speed = least_m_s[k];
    return speed !== null && speed <= FAST ? [`${x(tilt).toFixed(1)},${y(speed).toFixed(1)}`] : [];
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stoneskip.view_valley")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        upright={c("axis_speed")}
        level={c("axis_tilt")}
        heights={[0, 2, 4, 6]}
        tilts={[0, 10, 20, 30, 40, 50, 60]}
        x={x}
        y={y}
      />
      <polyline points={line.join(" ")} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} strokeLinejoin="round" />
      {measured.map(([tilt, speed]) => (
        <rect key={tilt} x={x(tilt) - 3.5} y={y(speed) - 3.5} width={7} height={7} fill={hue(STONE_HUE)} />
      ))}
      <line x1={x(17)} y1={y(6.2)} x2={x(20)} y2={y(6.2)} stroke={hue(WATER_HUE)} strokeWidth={2} />
      <rect x={x(18.5) - 3.5} y={y(5.3) - 3.5} width={7} height={7} fill={hue(STONE_HUE)} />
      <g fontSize={10} className="fill-current">
        <text x={x(21.5)} y={y(6.2) + 3}>
          {c("model")}
        </text>
        <text x={x(21.5)} y={y(5.3) + 3}>
          {c("measured")}
        </text>
      </g>
    </svg>
  );
}
