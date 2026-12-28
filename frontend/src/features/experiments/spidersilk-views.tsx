/**
 * The drawings of the web that swallows an impact: `SceneView`, `StretchChart`, `TrickView`.
 *
 * The page (`spidersilk-page.tsx`) holds the state and the play, `spidersilk-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/spidersilk.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BREAK,
  flight,
  LENGTH_M,
  moment,
  stressMpa,
  type Flight,
  type Moment,
  type Setup,
} from "./simulate/spidersilk";
import { STAGE, VIEW_FRAME } from "./stage";

const THREAD_HUE = 1;
const HEAT_HUE = 2;
const MOTION_HUE = 3;

/** The scene in its own units: the web from the front at its left, from the side at its right, `metre` units a metre there. */
const SCENE = { width: 560, height: 358 };
const FRONT = { x: 124, y: 166, radius: 112, radials: 30, turns: 13, inner: 18, outer: 104 };
const SIDE_ON = { x: 400, top: 44, metre: 1300 };
const BAR = { x: 14, y: 330, width: 532, height: 18, words: 318, starts: [14, 200, 384] };

/** A place in the front view, `turn` radials on from the topmost. */
const spot = (turn: number, radius: number) => {
  const angle = (2 * Math.PI * turn) / FRONT.radials - Math.PI / 2;
  return `${(FRONT.x + radius * Math.cos(angle)).toFixed(1)},${(FRONT.y + radius * Math.sin(angle)).toFixed(1)}`;
};
const RADIALS = Array.from({ length: FRONT.radials }, (_, i) => i);
const SPIRAL = Array.from({ length: FRONT.turns * FRONT.radials + 1 }, (_, i) =>
  spot(i, FRONT.inner + ((FRONT.outer - FRONT.inner) * i) / (FRONT.turns * FRONT.radials)),
).join(" ");

/** The web from the front, its spiral with fewer turns than a real one; the struck radials coloured, with a gap once torn. */
function FrontView({ threads, now }: { threads: number; now: Moment }) {
  const hue = useChartHue();
  const first = -Math.floor((threads - 1) / 2);
  const struck = Array.from({ length: threads }, (_, i) => first + i);
  const middle = first + (threads - 1) / 2;
  const [x, y] = spot(middle, FRONT.radius / 2).split(",");
  return (
    <g fill="none" stroke="currentColor">
      <circle cx={FRONT.x} cy={FRONT.y} r={FRONT.radius} strokeWidth={2} />
      <polyline points={SPIRAL} strokeOpacity={0.45} strokeWidth={0.8} />
      {RADIALS.filter((i) => !struck.some((k) => (k + FRONT.radials) % FRONT.radials === i)).map((i) => (
        <path key={i} d={`M${FRONT.x},${FRONT.y} L${spot(i, FRONT.radius)}`} strokeOpacity={0.7} />
      ))}
      <g stroke={hue(THREAD_HUE)} strokeWidth={3}>
        {struck.map((k) =>
          now.torn ? (
            <path
              key={k}
              d={`M${FRONT.x},${FRONT.y} L${spot(k, 36)} M${spot(k, 76)} L${spot(k, FRONT.radius)}`}
              strokeDasharray="6 3"
            />
          ) : (
            <path key={k} d={`M${FRONT.x},${FRONT.y} L${spot(k, FRONT.radius)}`} />
          ),
        )}
      </g>
      {!now.torn && <circle cx={x} cy={y} r={7} className="fill-current" stroke="none" />}
    </g>
  );
}

/** The insect, seen from the side, its middle at the origin. */
function Insect({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y})`} className="fill-current">
      <ellipse cx={-4} cy={-10} rx={5} ry={11} transform="rotate(-28 -4 -10)" fillOpacity={0.4} />
      <ellipse cx={3} cy={-10} rx={5} ry={11} transform="rotate(14 3 -10)" fillOpacity={0.4} />
      <ellipse rx={12} ry={6} />
      <circle cx={13} r={5} />
      <path d="M-5,5 l-3,8 M1,5 l0,9 M7,4 l3,8" stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

/** The struck radial from the side, from the frame above to the hub below, pulled out of the web where the insect is; to scale. */
function SideView({ now }: { now: Moment }) {
  const hue = useChartHue();
  const { x, top, metre } = SIDE_ON;
  const hub = top + LENGTH_M * metre;
  const middle = (top + hub) / 2;
  const at = x + now.offset_m * metre;
  const bend = now.offset_m < 0 && now.heat_uj === 0 ? x : at;
  return (
    <g fill="none">
      <path d={`M${x},${top} V${hub}`} stroke="currentColor" strokeDasharray="3 4" strokeOpacity={0.5} />
      {now.torn ? (
        <path
          d={`M${x},${top} q-4,30 9,58 M${x},${hub} q16,-14 8,-52`}
          stroke={hue(THREAD_HUE)}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ) : (
        <polyline
          points={`${x},${top} ${bend.toFixed(1)},${middle} ${x},${hub}`}
          stroke={hue(THREAD_HUE)}
          strokeWidth={3}
        />
      )}
      <path d={`M${x - 16},${top} h32`} stroke="currentColor" strokeWidth={4} />
      <circle cx={x} cy={hub} r={5} className="fill-current" />
      <path d={`M476,276 v8 h${0.05 * metre} v-8`} stroke="currentColor" strokeWidth={1.5} />
      <Insect x={at} y={middle} />
    </g>
  );
}

/** Where the insect's energy is: still in its motion, in the stretched thread, or turned to heat; the whole bar is what it brought. */
function EnergyBar({ now }: { now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const parts = [
    { key: "motion", value: now.motion_uj, fill: hue(MOTION_HUE) },
    { key: "stretch", value: now.stretch_uj, fill: hue(THREAD_HUE) },
    { key: "heat", value: now.heat_uj, fill: hue(HEAT_HUE) },
  ];
  const all = now.motion_uj + now.stretch_uj + now.heat_uj;
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, part) => sum + part.value, 0) / all);
  return (
    <g>
      {parts.map(({ key, value, fill }, i) => (
        <g key={key}>
          <rect
            x={BAR.x + BAR.width * starts[i]}
            y={BAR.y}
            width={Math.max(0, (BAR.width * value) / all)}
            height={BAR.height}
            fill={fill}
          />
          <rect x={BAR.starts[i]} y={BAR.words - 12} width={13} height={13} fill={fill} />
          <text x={BAR.starts[i] + 19} y={BAR.words} fontSize={15} className="fill-current">
            {t(`experiments.spidersilk.scene.${key}`)}
          </text>
        </g>
      ))}
      <rect x={BAR.x} y={BAR.y} width={BAR.width} height={BAR.height} fill="none" stroke="currentColor" />
    </g>
  );
}

/** The catch: the web from the front, the struck radial from the side with the insect in it, and below them where the energy is. */
export function SceneView({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spidersilk.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FrontView threads={setup.threads} now={now} />
      <SideView now={now} />
      <EnergyBar now={now} />
      <g fontSize={17} className="fill-current">
        <text x={364} y={26} textAnchor="end">
          {`${formatNumber(Math.round(1000 * now.offset_m) / 10 || 0, 1, locale)}\u00a0cm`}
        </text>
        <text x={546} y={26} textAnchor="end">
          {`${formatNumber(now.speed_m_s, 2, locale)}\u00a0m/s`}
        </text>
        <text x={476 + 25 * (SIDE_ON.metre / 1000)} y={268} fontSize={15} textAnchor="middle">
          {`${formatNumber(5, 0, locale)}\u00a0cm`}
        </text>
      </g>
    </svg>
  );
}

/** The two charts in their own units; the trick's is taller by the line that names its curves. */
const CHART = { width: 340, height: 210, left: 36, right: 328, top: 28, base: 168 };
const POINTS = 90;

/** The frame of a chart, its lines' numbers and its two axes' words. */
function Axes({
  across,
  up,
  words,
}: {
  across: readonly { at: number; says: string }[];
  up: readonly { at: number; says: string }[];
  words: { up: string; across: string };
}) {
  return (
    <g fontSize={10} className="fill-current">
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {across.map(({ at, says }) => (
        <text key={at} x={at} y={CHART.base + 14} textAnchor="middle">
          {says}
        </text>
      ))}
      {up.map(({ at, says }) => (
        <text key={at} x={CHART.left - 5} y={at + 3.5} textAnchor="end">
          {says}
        </text>
      ))}
      <text x={6} y={14}>
        {words.up}
      </text>
      <text x={CHART.right} y={CHART.base + 30} textAnchor="end">
        {words.across}
      </text>
    </g>
  );
}

/** The stretch chart's ends, % and MPa, and its lines. */
const STRETCH = { most: 30, stress: 1300, across: [0, 5, 10, 15, 20, 25, 30], up: [0, 300, 600, 900, 1200] } as const;

/**
 * The silk's stress over its stretch: the way out drawn whole up to the break, the way back of the first pull dashed; the coloured area is
 * what the thread keeps as heat (torn, all it took up), and the dot is the thread now.
 */
export function StretchChart({ caught, now }: { caught: Flight; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (pct: number) => CHART.left + (pct / STRETCH.most) * (CHART.right - CHART.left);
  const y = (mpa: number) => CHART.base - (mpa / STRETCH.stress) * (CHART.base - CHART.top);
  const place = (pct: number, share: number) =>
    `${x(pct).toFixed(1)},${y(share * stressMpa(Math.min(BREAK, pct / 100))).toFixed(1)}`;
  const kept = caught.torn ? 0 : 1 - caught.setup.loss_pct / 100;
  const farthest = moment(caught, 0.999999 * caught.pulls[0].times_s[caught.pulls[0].times_s.length - 1]).strain_pct;
  const upTo = (most: number, share: number) =>
    Array.from({ length: POINTS + 1 }, (_, i) => place((most * i) / POINTS, share));
  const words = (key: string) => t(`experiments.spidersilk.chart.${key}`);
  const [dotX, dotY] = place(now.strain_pct, now.back ? kept : 1).split(",");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spidersilk.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={[...upTo(farthest, 1), ...upTo(farthest, kept).reverse()].join(" ")}
        fill={hue(HEAT_HUE)}
        fillOpacity={0.35}
      />
      <Axes
        across={STRETCH.across.map((pct) => ({ at: x(pct), says: formatNumber(pct, 0, locale) }))}
        up={STRETCH.up.map((mpa) => ({ at: y(mpa), says: formatNumber(mpa, 0, locale) }))}
        words={{ up: words("up"), across: words("across") }}
      />
      <polyline points={upTo(100 * BREAK, 1).join(" ")} fill="none" stroke={hue(THREAD_HUE)} strokeWidth={2} />
      {!caught.torn && (
        <polyline
          points={upTo(farthest, kept).join(" ")}
          fill="none"
          stroke={hue(THREAD_HUE)}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      )}
      <path
        d={`M${x(100 * BREAK)},${y(stressMpa(BREAK))} m-5,-5 l10,10 m0,-10 l-10,10`}
        stroke="currentColor"
        strokeWidth={2}
      />
      {!now.torn && <circle cx={dotX} cy={dotY} r={4.5} fill={hue(THREAD_HUE)} stroke="currentColor" />}
    </svg>
  );
}

/** The trick's chart: its span, s and cm, its lines, and the loss of the thread like rubber, %. */
const TRICK = {
  span: 1,
  most: 7,
  times: [0, 0.25, 0.5, 0.75, 1],
  up: [-6, -3, 0, 3, 6],
  loss: 5,
  height: 224,
} as const;
const TRICK_POINTS = 500;

/** The same insect in two threads: how far out of the web it is over a second, in silk and in a thread that keeps only 5 % as heat. */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (s: number) => CHART.left + (s / TRICK.span) * (CHART.right - CHART.left);
  const y = (cm: number) => (CHART.top + CHART.base) / 2 - (cm / TRICK.most) * ((CHART.base - CHART.top) / 2);
  const swing = (loss_pct: number) => {
    const caught = flight({ ...setup, loss_pct });
    return Array.from({ length: TRICK_POINTS + 1 }, (_, i) => {
      const at = (TRICK.span * i) / TRICK_POINTS;
      return `${x(at).toFixed(1)},${y(100 * moment(caught, at).offset_m).toFixed(1)}`;
    }).join(" ");
  };
  const words = (key: string) => t(`experiments.spidersilk.trick.${key}`);
  const curves = [
    { key: "rubber", points: swing(TRICK.loss), stroke: hue(HEAT_HUE), width: 1.2, at: 178 },
    { key: "silk", points: swing(setup.loss_pct), stroke: hue(THREAD_HUE), width: 2.5, at: 36 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.spidersilk.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={TRICK.times.map((s) => ({ at: x(s), says: formatNumber(s, 2, locale) }))}
        up={TRICK.up.map((cm) => ({ at: y(cm), says: formatNumber(cm, 0, locale) }))}
        words={{ up: words("up"), across: words("across") }}
      />
      <path d={`M${CHART.left},${y(0)} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.4} />
      {curves.map(({ key, points, stroke, width, at }) => (
        <g key={key}>
          <polyline points={points} fill="none" stroke={stroke} strokeWidth={width} />
          <path d={`M${at},213 h16`} stroke={stroke} strokeWidth={width + 0.5} />
          <text x={at + 21} y={216.5} fontSize={10} className="fill-current">
            {words(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}
