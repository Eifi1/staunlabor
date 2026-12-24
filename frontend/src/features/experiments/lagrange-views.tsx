/**
 * The drawings of the page of the five Lagrange points: `ScenesView`, `HillView`, `DriftView`.
 *
 * Apart from `lagrange-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `lagrange-sections.tsx` the text below it, and this file the drawings.
 * Every place is the port's (`simulate/lagrange.ts`), in the frame that turns with the two bodies.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ground, PAIRS, place, POINTS, run, share, type Point, type Run, type Setup } from "./simulate/lagrange";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of the larger body, the smaller one, the five points and the probe. */
const LARGE_HUE = 3;
const SMALL_HUE = 0;
const POINT_HUE = 2;
const PROBE_HUE = 4;

type Place = readonly [number, number];

const wayOf = (places: readonly Place[]) => places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Words over lines: the ground's colour behind them. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** Both halves in the drawing's units: the whole orbit left, `k` its radius; the close-up's window right. */
const SCENE = { width: 560, height: 280, cx: 135, cy: 137, k: 100, foot: 270 };
const NEAR = { x: 292, y: 8, width: 260, height: 264, cx: 422, cy: 136, half: 84, title: 26, foot: 262 };
/** L1 and L2 are drawn at least so far from the smaller body, or the earth's dot would hide them. */
const LEAST_GAP = 26;

/** What the probe has done of its way by the share `at` of the time: its places, the last one now. */
function flownOf(way: Run, at: number): Place[] {
  const until = at * way.turns;
  const flown = way.path.filter(([turns], i) => i === 0 || turns <= until);
  return flown.map(([, x, y]) => [x, y] as const);
}

/** The whole orbit: both bodies, the five points and the probe, L1 and L2 pulled away from the smaller body. */
function OrbitHalf({ setup, flown, time }: { setup: Setup; flown: readonly Place[]; time: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const mu = share(setup.ratio);
  const small = SCENE.cx + SCENE.k * (1 - mu);
  const large = SCENE.cx - SCENE.k * mu;
  const stretchOf = (point: Point) => {
    if (point !== "L1" && point !== "L2") return 1;
    return Math.max(1, LEAST_GAP / (SCENE.k * Math.abs(place(mu, point)[0] - 1 + mu)));
  };
  const drawn = ([x, y]: Place, stretch: number): Place =>
    stretch === 1
      ? [SCENE.cx + SCENE.k * x, SCENE.cy - SCENE.k * y]
      : [small + stretch * SCENE.k * (x - 1 + mu), SCENE.cy - stretch * SCENE.k * y];
  const stretch = stretchOf(setup.point);
  const way = flown.map((p) => drawn(p, stretch));
  const probe = way[way.length - 1];
  const s = (key: string) => t(`experiments.lagrange.scene.${key}`);
  return (
    <>
      <circle cx={large} cy={SCENE.cy} r={SCENE.k} fill="none" stroke="currentColor" strokeOpacity={0.45} />
      <path
        d={`M${SCENE.cx - 100},${SCENE.cy - 62} A118,118 0 0 0 ${SCENE.cx - 114},${SCENE.cy - 30} m-6,-9 l6,9 l8,-7`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeWidth={1.5}
      />
      <circle cx={large} cy={SCENE.cy} r={13} fill={hue(LARGE_HUE)} />
      <text x={large} y={SCENE.cy + 32} fontSize={14} textAnchor="middle" className="fill-current">
        {s(`${setup.pair}_large`)}
      </text>
      <circle cx={small} cy={SCENE.cy} r={7} fill={hue(SMALL_HUE)} />
      <text x={small} y={SCENE.cy + 32} fontSize={14} textAnchor="middle" className="fill-current" {...HALO}>
        {s(`${setup.pair}_small`)}
      </text>
      {POINTS.map((point) => {
        const [x, y] = drawn(place(mu, point), stretchOf(point));
        const chosen = point === setup.point;
        return (
          <g key={point}>
            <circle cx={x} cy={y} r={chosen ? 6 : 4} fill="none" stroke={hue(POINT_HUE)} strokeWidth={2} />
            <text
              x={x}
              y={point === "L5" ? y + 22 : y - 13}
              fontSize={14}
              fontWeight={chosen ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
              {...HALO}
            >
              {point}
            </text>
          </g>
        );
      })}
      <polyline points={wayOf(way)} fill="none" stroke={hue(PROBE_HUE)} strokeWidth={2.25} />
      <circle cx={probe[0]} cy={probe[1]} r={4.5} fill={hue(PROBE_HUE)} stroke="var(--bg-surface-2)" />
      <text x={SCENE.cx} y={SCENE.foot} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {time}
      </text>
    </>
  );
}

/** The window of the close-up: its middle and half its width, round the whole way, the point and, at L1 and L2, the smaller body. */
function windowOf(setup: Setup, way: Run): { x: number; y: number; half: number } {
  const mu = share(setup.ratio);
  const point = place(mu, setup.point);
  const near = setup.point === "L1" || setup.point === "L2";
  const all: Place[] = [...way.path.map(([, x, y]) => [x, y] as const), point];
  if (near) all.push([1 - mu, 0]);
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const half = Math.max(right - left, high - low) / 2;
  return { x: (left + right) / 2, y: (low + high) / 2, half: half > 0 ? half : 0.01 };
}

/** The longest round length, 1, 2 or 5 and noughts, that is no longer than `most`. */
function roundBelow(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most));
  return power * (most >= 5 * power ? 5 : most >= 2 * power ? 2 : 1);
}

/** The close-up: the point, the probe's start and its way, the orbit's line, and a scale in kilometres. */
function NearHalf({ setup, way, flown }: { setup: Setup; way: Run; flown: readonly Place[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const middle = useMemo(() => windowOf(setup, way), [setup, way]);
  const mu = share(setup.ratio);
  const k = NEAR.half / middle.half;
  const drawn = ([x, y]: Place): Place => [NEAR.cx + k * (x - middle.x), NEAR.cy - k * (y - middle.y)];
  // The orbit through the window as many short pieces: a whole circle would be a million units wide.
  const toward = Math.atan2(middle.y, middle.x + mu);
  const reach = Math.min(Math.PI, 3 * middle.half);
  const orbit = Array.from({ length: 81 }, (_, i) => toward + ((i - 40) / 40) * reach).map((a) =>
    drawn([Math.cos(a) - mu, Math.sin(a)]),
  );
  const trail = flown.map(drawn);
  const probe = trail[trail.length - 1];
  const [px, py] = drawn(place(mu, setup.point));
  const [sx, sy] = drawn([1 - mu, 0]);
  const bar = roundBelow(1.2 * middle.half * PAIRS[setup.pair].distance_km);
  const long = (bar / PAIRS[setup.pair].distance_km) * k;
  const showsSmall = setup.point === "L1" || setup.point === "L2";
  return (
    <>
      <clipPath id={clip}>
        <rect x={NEAR.x} y={NEAR.y} width={NEAR.width} height={NEAR.height} />
      </clipPath>
      <rect
        x={NEAR.x}
        y={NEAR.y}
        width={NEAR.width}
        height={NEAR.height}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <g clipPath={`url(#${clip})`}>
        <polyline points={wayOf(orbit)} fill="none" stroke="currentColor" strokeOpacity={0.4} />
        {showsSmall && (
          <>
            <circle cx={sx} cy={sy} r={8} fill={hue(SMALL_HUE)} />
            <text
              x={sx}
              y={sy + 26}
              fontSize={14}
              textAnchor="middle"
              className="fill-current"
              {...HALO}
              stroke="var(--bg-surface)"
            >
              {t(`experiments.lagrange.scene.${setup.pair}_small`)}
            </text>
          </>
        )}
        <polyline points={wayOf(trail)} fill="none" stroke={hue(PROBE_HUE)} strokeWidth={2.25} />
        <circle cx={px} cy={py} r={6} fill="none" stroke={hue(POINT_HUE)} strokeWidth={2.5} />
        <circle cx={probe[0]} cy={probe[1]} r={5} fill={hue(PROBE_HUE)} stroke="var(--bg-surface)" strokeWidth={1.5} />
      </g>
      <text x={NEAR.cx} y={NEAR.title} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.lagrange.scene.near", { point: setup.point })}
      </text>
      <path
        d={`M${NEAR.cx - long / 2},${NEAR.foot - 22} v6 h${long} v-6`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={NEAR.cx} y={NEAR.foot} fontSize={14} textAnchor="middle" className="fill-current">
        {/* One million is written out: "1 millions de km" would be wrong. */}
        {bar > 1e6
          ? `${formatNumber(bar / 1e6, 0, locale)} ${t("experiments.lagrange.play.mkm")}`
          : `${formatNumber(bar, 0, locale)} km`}
      </text>
    </>
  );
}

/** The whole orbit and beside it a close-up of the chosen point, the probe `at` this share of the time shown. */
export function ScenesView({ setup, way, at, time }: { setup: Setup; way: Run; at: number; time: string }) {
  const { t } = useTranslation();
  const flown = flownOf(way, at);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.lagrange.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <OrbitHalf setup={setup} flown={flown} time={time} />
      <NearHalf setup={setup} way={way} flown={flown} />
    </svg>
  );
}

/** The hill's drawing: its edges, and the ground's height at its top and foot. */
const HILL = { width: 560, height: 220, left: 14, right: 546, top: 48, bottom: 176, high: -0.5, low: -3, foot: 208 };
const DEGREES = Array.from({ length: 173 }, (_, i) => 8 + 2 * i);

/** The ground along the orbit, once round from the smaller body to itself: two hilltops, a dip on the far side. */
export function HillView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (deg: number) => HILL.left + (deg / 360) * (HILL.right - HILL.left);
  const y = (deg: number) => {
    const h = Math.max(HILL.low, ground((deg * Math.PI) / 180));
    return HILL.bottom - ((h - HILL.low) / (HILL.high - HILL.low)) * (HILL.bottom - HILL.top);
  };
  const line = wayOf(DEGREES.map((deg) => [x(deg), y(deg)] as const));
  const marks = [
    { point: "L4", deg: 60 },
    { point: "L3", deg: 180 },
    { point: "L5", deg: 300 },
  ];
  return (
    <svg
      viewBox={`0 0 ${HILL.width} ${HILL.height}`}
      role="img"
      aria-label={t("experiments.lagrange.view_hill")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon
        points={`${x(8)},${HILL.bottom} ${line} ${x(352)},${HILL.bottom}`}
        className="fill-current"
        fillOpacity={0.12}
      />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={2} />
      {[0, 360].map((deg) => (
        <circle key={deg} cx={x(deg)} cy={HILL.bottom - 8} r={9} fill={hue(SMALL_HUE)} />
      ))}
      {marks.map(({ point, deg }) => (
        <g key={point}>
          <circle cx={x(deg)} cy={y(deg) - 7} r={6} fill={hue(PROBE_HUE)} />
          <text x={x(deg)} y={y(deg) - 20} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
            {point}
          </text>
        </g>
      ))}
      {[0, 60, 180, 300, 360].map((deg) => (
        <text
          key={deg}
          x={x(deg)}
          y={HILL.foot}
          fontSize={14}
          textAnchor={deg === 0 ? "start" : deg === 360 ? "end" : "middle"}
          className="fill-current"
        >
          {`${deg}°`}
        </text>
      ))}
    </svg>
  );
}

/** The two windows of the comparison, each a tenth of the bodies' distance to either side of L4. */
const DRIFT = { width: 560, height: 268, title: 22, top: 34, size: 226, centres: [146, 414], half: 0.1 };
/** The probe of the comparison: beside L4 of earth and moon. */
const DRIFT_SETUP: Setup = { pair: "moon", ratio: PAIRS.moon.ratio, point: "L4", offset_pct: 5 };

/** The same start beside L4 twice: with the Coriolis force, and with it left out. */
export function DriftView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const ways = useMemo(() => [run(DRIFT_SETUP), run(DRIFT_SETUP, false)], []);
  const [px, py] = place(share(DRIFT_SETUP.ratio), "L4");
  const k = DRIFT.size / 2 / DRIFT.half;
  const cy = DRIFT.top + DRIFT.size / 2;
  return (
    <svg
      viewBox={`0 0 ${DRIFT.width} ${DRIFT.height}`}
      role="img"
      aria-label={t("experiments.lagrange.view_drift")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ways.map((way, i) => {
        const cx = DRIFT.centres[i];
        const drawn = way.path.map(([, x, y]) => [cx + k * (x - px), cy - k * (y - py)] as const);
        const edge = { x: cx - DRIFT.size / 2, y: DRIFT.top, width: DRIFT.size, height: DRIFT.size };
        return (
          <g key={cx}>
            <text x={cx} y={DRIFT.title} fontSize={15} textAnchor="middle" className="fill-current">
              {t(`experiments.lagrange.drift.${i === 0 ? "with" : "without"}`)}
            </text>
            <clipPath id={`${clip}-${i}`}>
              <rect {...edge} />
            </clipPath>
            <rect {...edge} fill="var(--bg-surface)" stroke="currentColor" strokeOpacity={0.5} />
            <g clipPath={`url(#${clip}-${i})`}>
              <polyline points={wayOf(drawn)} fill="none" stroke={hue(PROBE_HUE)} strokeWidth={2} />
              <circle cx={cx} cy={cy} r={6} fill="none" stroke={hue(POINT_HUE)} strokeWidth={2.5} />
              <circle cx={drawn[0][0]} cy={drawn[0][1]} r={5} fill={hue(PROBE_HUE)} stroke="var(--bg-surface)" />
            </g>
            <text x={cx - 14} y={cy + 36} fontSize={14} textAnchor="end" className="fill-current">
              L4
            </text>
          </g>
        );
      })}
    </svg>
  );
}
