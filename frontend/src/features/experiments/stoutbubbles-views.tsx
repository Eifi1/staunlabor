/**
 * The drawings of the sinking bubbles' page: `SceneView`, `SpeedChart` and `TugView`.
 *
 * Apart from `stoutbubbles-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `stoutbubbles-sections.tsx` the text below it, and this file the drawings. The glass, its slope, the clear film, the bubbles near the wall and
 * their speeds there are the port's (`simulate/stoutbubbles.ts`); how many bubbles there are, and how the stream dies away into the beer
 * beside the film, is drawn freely.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANGLE_DEG, figures, GLASS_M, SLOPE_M, type BubbleFigures, type Setup } from "./simulate/stoutbubbles";
import { STAGE, VIEW_FRAME } from "./stage";

const DOWN_HUE = 0;
const UP_HUE = 1;
const STOUT = "rgb(122,84,54)";
const CLEAR = "rgb(44,24,14)";
const BUBBLE = "rgb(250,236,208)";
const PANE = "rgb(150,175,190)";

/** How many times slower than the glass the near view runs. */
export const SLOWER = 20;

const radians = (deg: number) => (deg * Math.PI) / 180;
const part = (x: number) => x - Math.floor(x);
/** Points spread evenly without a pattern to see (the R2 sequence). */
const spread = (i: number): [number, number] => [part((i + 1) * 0.7548776662), part((i + 1) * 0.569840291)];

/** The whole glass, 1.2 units to a millimetre: straight at the foot, leaning for the slope's 40 mm, straight above. */
const GLASS = { axis: 66, top: 62, perMm: 1.2, foot: 35, middle: 35, foam: 14 } as const;
const BOTTOM = GLASS.top + 1000 * GLASS_M * GLASS.perMm;
const SLOPE_FOOT = BOTTOM - GLASS.foot * GLASS.perMm;
const SLOPE = 1000 * SLOPE_M * GLASS.perMm;

/** The glass's outline for a lean: where the slope begins and ends, as heights and half widths. */
function outline(angleDeg: number) {
  const lean = radians(angleDeg);
  const reach = (SLOPE / 2) * Math.sin(lean);
  const middle = GLASS.middle * GLASS.perMm;
  return { upper: middle + reach, lower: middle - reach, head: SLOPE_FOOT - SLOPE * Math.cos(lean) };
}

type Outline = ReturnType<typeof outline>;

const halfAt = (o: Outline, y: number) => {
  const down = Math.min(1, Math.max(0, (y - o.head) / (SLOPE_FOOT - o.head)));
  return o.upper + (o.lower - o.upper) * down;
};

const RISERS = 64;
const AT_WALL = 14;

/** The bubbles along the slope: carried down it, the faster the lower, or rising along it by themselves. */
function WallBubbles({ o, shown, seconds }: { o: Outline; shown: BubbleFigures; seconds: number }) {
  const sinks = shown.sinking_mm_s > 0;
  // The film's speed grows with the way to the power of two thirds, so the way with the cube of the time.
  const turn = (1000 * SLOPE_M * (sinks ? 3 : 1)) / Math.abs(shown.sinking_mm_s);
  return (
    <g fill={BUBBLE}>
      {[-1, 1].flatMap((side) =>
        Array.from({ length: AT_WALL }, (_, i) => {
          const gone = part((i + 0.5) / AT_WALL + seconds / turn);
          const way = sinks ? gone ** 3 : 1 - gone;
          const y = o.head + way * (SLOPE_FOOT - o.head);
          return (
            <circle
              key={`${side} ${i}`}
              cx={(GLASS.axis + side * (halfAt(o, y) - 3)).toFixed(1)}
              cy={y.toFixed(1)}
              r={1.5}
              fillOpacity={Math.min(1, (1 - gone) / 0.12)}
            />
          );
        }),
      )}
    </g>
  );
}

/** The glass in its own size and time: its foam, the bubbles that rise in it, and those at the slope. */
function Glass({ setup, shown, seconds }: { setup: Setup; shown: BubbleFigures; seconds: number }) {
  const { axis, top, foam } = GLASS;
  const o = outline(setup.angle_deg);
  const corners = [
    [o.upper, top],
    [o.upper, o.head],
    [o.lower, SLOPE_FOOT],
    [o.lower, BOTTOM],
  ];
  const points = [
    ...corners.map(([half, y]) => `${axis - half},${y}`),
    ...[...corners].reverse().map(([half, y]) => `${axis + half},${y}`),
  ].join(" ");
  const surface = top + foam;
  const high = BOTTOM - surface - 4;
  return (
    <g>
      <polygon points={points} fill={STOUT} />
      <rect x={axis - o.upper} y={top} width={2 * o.upper} height={foam} fill={BUBBLE} />
      <g fill={BUBBLE} fillOpacity={0.55}>
        {Array.from({ length: RISERS }, (_, i) => {
          const [x, y] = spread(i);
          const at = surface + 2 + high * part(y - (seconds * shown.own_mm_s * GLASS.perMm) / high);
          return <circle key={i} cx={(axis + (2 * x - 1) * (halfAt(o, at) - 9)).toFixed(1)} cy={at.toFixed(1)} r={1} />;
        })}
      </g>
      <WallBubbles o={o} shown={shown} seconds={seconds} />
      <polygon points={points} fill="none" stroke={PANE} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

/** The near view: a window 3.5 mm wide on the wall at the slope's lower end, 60 units to a millimetre. */
const NEAR = {
  left: 140,
  top: 62,
  width: 210,
  height: 180,
  wallX: 300,
  wallY: 152,
  perMm: 60,
  deep: 260,
  long: 380,
} as const;
/** The film's speeds as bars: from this height down, the fastest as long as this. */
const PROFILE = { from: -52, longest: 78, bars: 5 } as const;

/** The bubbles near the wall, in the wall's own directions: `across` from the film's edge, along the wall downwards. */
function NearBubbles({ setup, shown, seconds }: { setup: Setup; shown: BubbleFigures; seconds: number }) {
  const { perMm, deep, long } = NEAR;
  const film = shown.film_mm * perMm;
  const rising = shown.own_mm_s * Math.cos(radians(setup.angle_deg));
  const crowds = setup.angle_deg < 0;
  return (
    <g fill={BUBBLE}>
      {Array.from({ length: Math.round(20 * setup.gas_percent) }, (_, i) => {
        const [x, y] = spread(i);
        const across = deep * (crowds ? x * x : x);
        const speed = (film > 0 ? shown.stream_mm_s * Math.exp(-across / film) : 0) - rising;
        const along = part(y + (seconds * speed * perMm) / (SLOWER * long)) - 0.5;
        const r = (setup.bubble_um / 2000) * perMm;
        return <circle key={i} cx={(-film - r - across).toFixed(1)} cy={(along * long).toFixed(1)} r={r.toFixed(2)} />;
      })}
    </g>
  );
}

/** How fast the clear film runs at each distance from the wall: naught at the wall, fastest at its inner edge. */
function Profile({ film }: { film: number }) {
  const hue = useChartHue();
  const { from, longest, bars } = PROFILE;
  const ends = Array.from({ length: bars + 1 }, (_, i) => {
    const y = i / bars;
    return { x: -film * y, foot: from + longest * (2 * y - y * y) };
  });
  return (
    <g stroke={hue(DOWN_HUE)} strokeWidth={1.5} fill="none">
      <line x1={0} y1={from} x2={-film} y2={from} />
      {ends.slice(1).map(({ x, foot }) => (
        <line key={x} x1={x} y1={from} x2={x} y2={foot} />
      ))}
      <polyline points={ends.map(({ x, foot }) => `${x.toFixed(1)},${foot.toFixed(1)}`).join(" ")} strokeWidth={2.5} />
    </g>
  );
}

function Near({ setup, shown, seconds }: { setup: Setup; shown: BubbleFigures; seconds: number }) {
  const clip = useId();
  const { left, top, width, height, wallX, wallY, perMm, long } = NEAR;
  const film = shown.film_mm * perMm;
  return (
    <g>
      <clipPath id={clip}>
        <rect x={left} y={top} width={width} height={height} rx={8} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={left} y={top} width={width} height={height} fill={STOUT} />
        <g transform={`translate(${wallX} ${wallY}) rotate(${setup.angle_deg})`}>
          <rect x={-film} y={-long / 2} width={film} height={long} fill={CLEAR} />
          <NearBubbles setup={setup} shown={shown} seconds={seconds} />
          {film > 0 && <Profile film={film} />}
          <rect x={0} y={-long / 2} width={9} height={long} fill={PANE} />
          <rect x={9} y={-long / 2} width={160} height={long} fill="var(--bg-surface-2)" />
        </g>
      </g>
      <rect x={left} y={top} width={width} height={height} rx={8} fill="none" stroke="currentColor" />
    </g>
  );
}

/** The glass with its bubbles, and beside it the wall from near: the clear film that runs down and what goes with it. */
export function SceneView({ setup, shown, seconds }: { setup: Setup; shown: BubbleFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.stoutbubbles.scene.${key}`, values);
  const middle = NEAR.left + NEAR.width / 2;
  const spot = GLASS.axis + outline(setup.angle_deg).lower;
  return (
    <svg
      viewBox="0 0 360 284"
      role="img"
      aria-label={t("experiments.stoutbubbles.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Glass setup={setup} shown={shown} seconds={seconds} />
      <Near setup={setup} shown={shown} seconds={seconds} />
      <g fill="none" stroke="currentColor">
        <circle cx={spot} cy={SLOPE_FOOT - 5} r={6} strokeWidth={1.5} />
        <line x1={spot + 6} y1={SLOPE_FOOT - 5} x2={NEAR.left} y2={SLOPE_FOOT - 5} strokeDasharray="3 3" />
      </g>
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={GLASS.axis} y={30}>
          {w("glass")}
        </text>
        <text x={GLASS.axis} y={47}>
          {w("real_time")}
        </text>
        <text x={middle} y={30}>
          {w("near")}
        </text>
        <text x={middle} y={47}>
          {w("slower", { times: String(SLOWER) })}
        </text>
        <text x={middle} y={264}>
          {shown.film_mm > 0 ? w("film", { mm: formatNumber(shown.film_mm, 2, locale) }) : w("no_film")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 50, right: 344, top: 34, foot: 212 } as const;
const CEILINGS = [10, 20, 50, 100, 200] as const;
/** How much of the fullest speed the chart leaves above the line of rest, for the bubbles that rise. */
const ABOVE = 0.14;

/** What the bubbles at the wall do for every lean of the wall, down below the line of rest; the dot is the glass set. */
export function SpeedChart({ setup, shown }: { setup: Setup; shown: BubbleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.stoutbubbles.chart.${key}`);
  const at = (angle: number) => figures({ ...setup, angle_deg: angle }).sinking_mm_s;
  const [least, most] = ANGLE_DEG;
  const full = CEILINGS.find((c) => c >= at(most)) ?? CEILINGS[CEILINGS.length - 1];
  const across = (angle: number) => CHART.left + ((CHART.right - CHART.left) * (angle - least)) / (most - least);
  const down = (speed: number) => CHART.top + ((CHART.foot - CHART.top) * (speed / full + ABOVE)) / (1 + ABOVE);
  const line = (from: number, steps: number, step: number) =>
    Array.from({ length: steps + 1 }, (_, i) => from + i * step)
      .map((angle) => `${across(angle).toFixed(1)},${down(at(angle)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stoutbubbles.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <text x={12} y={20}>
          {w("speed")}
        </text>
        {[0, full / 2, full].map((speed) => (
          <g key={speed}>
            <line
              x1={CHART.left}
              y1={down(speed)}
              x2={CHART.right}
              y2={down(speed)}
              stroke="currentColor"
              strokeOpacity={speed === 0 ? 1 : 0.2}
            />
            <text x={CHART.left - 6} y={down(speed) + 4} textAnchor="end">
              {formatNumber(speed, 0, locale)}
            </text>
          </g>
        ))}
        {[-20, -10, 0, 10, 20].map((angle) => (
          <g key={angle}>
            <line x1={across(angle)} y1={CHART.foot} x2={across(angle)} y2={CHART.foot + 5} stroke="currentColor" />
            <text x={across(angle)} y={CHART.foot + 19} textAnchor="middle">
              {formatNumber(angle, 0, locale)}
            </text>
          </g>
        ))}
        <text x={across(least / 2)} y={down(0) + 24} textAnchor="middle">
          {w("rise")}
        </text>
        <text x={CHART.right} y={down(0) + 24} textAnchor="end">
          {w("sink")}
        </text>
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {w("axis")}
        </text>
      </g>
      <polyline points={line(least, 20, 1)} fill="none" stroke={hue(UP_HUE)} strokeWidth={2.5} strokeDasharray="5 4" />
      <polyline points={line(0, 80, 0.25)} fill="none" stroke={hue(DOWN_HUE)} strokeWidth={2.5} />
      <circle
        cx={across(setup.angle_deg)}
        cy={down(shown.sinking_mm_s)}
        r={6}
        fill={hue(setup.angle_deg > 0 ? DOWN_HUE : UP_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The stream and a bubble's own speed against it, as two bars on one scale. */
export function TugView({ shown }: { shown: BubbleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = 332;
  const rows = [
    { key: "down", hue: DOWN_HUE, speed: shown.stream_mm_s, digits: 1, y: 22 },
    { key: "up", hue: UP_HUE, speed: shown.own_mm_s, digits: 2, y: 72 },
  ];
  return (
    <svg
      viewBox="0 0 360 108"
      role="img"
      aria-label={t("experiments.stoutbubbles.view_tug")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((row) => (
        <g key={row.key}>
          <text x={14} y={row.y} fontSize={13} className="fill-current">
            {t(`experiments.stoutbubbles.tug.${row.key}`, { n: formatNumber(row.speed, row.digits, locale) })}
          </text>
          <rect x={14} y={row.y + 7} width={(wide * row.speed) / shown.stream_mm_s} height={18} fill={hue(row.hue)} />
        </g>
      ))}
    </svg>
  );
}
