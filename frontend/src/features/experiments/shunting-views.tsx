/**
 * The drawings of the wagon on the hump: `YardView`, `RunChart`, `HitChart`, `EnergyBars`.
 *
 * The page (`shunting-page.tsx`) holds the state and the play, `shunting-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/shunting.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, BRAKE_END_M, BRAKE_M, figures, HUMP_M, SLOPE, SURE_KJ, TARGET_M_S, type Setup } from "./simulate/shunting";
import { STAGE, VIEW_FRAME } from "./stage";

const ROLLING_HUE = 0;
const STANDING_HUE = 1;
const BRAKE_HUE = 2;
/** An empty open wagon, t: the lightest the page has. */
const EMPTY_T = 22;
const FULLEST_T = 90;

/** The scene in its own units: above the whole yard, in the middle the buffers' energy, below the wagons from near. */
const SCENE = { width: 480, height: 296, left: 16, right: 464, top: 58, line: 84, bar: 142, rail: 262 };
/** The wagons from near: ten units a metre, the rolling wagon's buffers always at `touch`. */
const NEAR = { scale: 10, touch: 250, body: 120, buffer: 10, high: 44, floor: 244 };
/** A post beside the track every so many metres. */
const POST_M = 25;

/** The whole yard, its height much enlarged: the hump, the brake, and the two wagons as small boxes. */
function YardStrip({ setup, way, pushed }: { setup: Setup; way: number; pushed: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, line } = SCENE;
  const stands = BRAKE_END_M + setup.distance_m;
  // Long enough for as far as the two roll on in the film.
  const whole = stands + Math.max(60, at(setup, figures(setup).end_s).pushed_m + 20);
  const x = (m: number) => left + (m / whole) * (right - left);
  const foot = HUMP_M / SLOPE;
  const height = line - (line - top) * Math.max(0, 1 - way / foot);
  const says = (key: string) => t(`experiments.shunting.scene.${key}`);
  return (
    <g>
      <path d={`M${left},${top} L${x(foot)},${line} H${right}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={left} y={42} fontSize={13} className="fill-current">
        {says("hump")}
      </text>
      <rect
        x={x(BRAKE_END_M - BRAKE_M)}
        y={line + 1}
        width={x(BRAKE_END_M) - x(BRAKE_END_M - BRAKE_M)}
        height={7}
        fill={hue(BRAKE_HUE)}
      />
      <text x={x(BRAKE_END_M - BRAKE_M / 2)} y={line + 24} fontSize={13} textAnchor="middle" className="fill-current">
        {says("brake")}
      </text>
      <rect x={x(stands + pushed)} y={line - 11} width={9} height={10} fill={hue(STANDING_HUE)} />
      <text x={right} y={line + 24} fontSize={13} textAnchor="end" className="fill-current">
        {says("standing")}
      </text>
      <rect x={x(way) - 9} y={height - 11} width={9} height={10} fill={hue(ROLLING_HUE)} />
    </g>
  );
}

/** What the buffers have got, as a bar, with a mark at what they take at the least. */
function BufferBar({ energy, most }: { energy: number; most: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, bar } = SCENE;
  const x = (kj: number) => left + (kj / Math.max(2 * SURE_KJ, 1.05 * most)) * (right - left);
  const kj = (value: number) => formatNumber(value, value > 0 && value < 9.95 ? 1 : 0, locale);
  return (
    <g>
      <text x={left} y={bar - 7} fontSize={13} className="fill-current tabular-nums">
        {t("experiments.shunting.scene.buffers", { kj: kj(energy) })}
      </text>
      <rect x={left} y={bar} width={right - left} height={11} fill="currentColor" fillOpacity={0.12} />
      <rect x={left} y={bar} width={x(energy) - left} height={11} fill={hue(ROLLING_HUE)} />
      <line x1={x(SURE_KJ)} y1={bar - 4} x2={x(SURE_KJ)} y2={bar + 15} stroke="currentColor" strokeWidth={2} />
      <text x={x(SURE_KJ) + 6} y={bar + 24} fontSize={13} className="fill-current">
        {t("experiments.shunting.scene.sure", { kj: kj(SURE_KJ) })}
      </text>
    </g>
  );
}

/** An open wagon from the side, its left buffers at `x`: the load as high as it is heavy, its speed above, its mass below the rail. */
function Wagon({ x, mass, speed, colour }: { x: number; mass: number; speed: number; colour: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { body, buffer, high, floor } = NEAR;
  const load = (high * (mass - EMPTY_T)) / (FULLEST_T - EMPTY_T);
  const middle = x + buffer + body / 2;
  return (
    <g>
      <line x1={x} y1={floor - 8} x2={x + 2 * buffer + body} y2={floor - 8} stroke="currentColor" strokeWidth={4} />
      <rect x={x} y={floor - 15} width={3} height={14} fill="currentColor" />
      <rect x={x + 2 * buffer + body - 3} y={floor - 15} width={3} height={14} fill="currentColor" />
      <rect x={x + buffer} y={floor - high} width={body} height={high} fill="var(--bg-surface-2)" />
      <rect x={x + buffer} y={floor - load} width={body} height={load} fill={colour} />
      <rect x={x + buffer} y={floor - high} width={body} height={high} fill="none" stroke={colour} strokeWidth={3} />
      {[22, 40, body - 40, body - 22].map((wheel) => (
        <circle key={wheel} cx={x + buffer + wheel} cy={SCENE.rail - 8} r={8} fill="currentColor" />
      ))}
      <text x={middle} y={floor - high - 8} fontSize={14} textAnchor="middle" className="fill-current tabular-nums">
        {t("experiments.shunting.scene.speed", { speed: formatNumber(speed, 2, locale) })}
      </text>
      <text x={middle} y={SCENE.rail + 20} fontSize={14} textAnchor="middle" className="fill-current tabular-nums">
        {t("experiments.shunting.scene.mass", { mass: formatNumber(mass, 0, locale) })}
      </text>
    </g>
  );
}

/**
 * The yard at one moment. Above, the whole of it with both wagons as small boxes; in the middle, what the buffers have got; below, the
 * rolling wagon from near, the picture travelling with it, the brake sliding by under its wheels and the standing wagon coming up.
 */
export function YardView({ setup, clock }: { setup: Setup; clock: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = at(setup, clock ?? 0);
  const { buffers_kj: energy } = figures(setup);
  const x = (way: number) => NEAR.touch + (way - now.way_m) * NEAR.scale;
  const stands = x(BRAKE_END_M + setup.distance_m + now.pushed_m);
  const first = Math.ceil((now.way_m - NEAR.touch / NEAR.scale) / POST_M);
  const posts = [first, first + 1].map((k) => ({ k, at: x(k * POST_M) }));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.shunting.view_yard")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <YardStrip setup={setup} way={now.way_m} pushed={now.pushed_m} />
      <BufferBar energy={now.part === "together" ? energy : 0} most={energy} />
      {posts.map((post) => (
        <rect key={post.k} x={post.at - 2} y={210} width={4} height={52} fill="currentColor" fillOpacity={0.2} />
      ))}
      <rect
        x={x(BRAKE_END_M - BRAKE_M)}
        y={SCENE.rail - 7}
        width={BRAKE_M * NEAR.scale}
        height={7}
        fill={hue(BRAKE_HUE)}
      />
      <line x1={0} y1={SCENE.rail + 1} x2={SCENE.width} y2={SCENE.rail + 1} stroke="currentColor" strokeWidth={3} />
      <Wagon
        x={NEAR.touch - NEAR.body - 2 * NEAR.buffer}
        mass={setup.wagon_t}
        speed={now.speed_m_s}
        colour={hue(ROLLING_HUE)}
      />
      {stands < SCENE.width && (
        <Wagon
          x={stands}
          mass={setup.standing_t}
          speed={now.part === "together" ? now.speed_m_s : 0}
          colour={hue(STANDING_HUE)}
        />
      )}
    </svg>
  );
}

/** The charts' frame, in their own units; the words of the lines stand above it. */
const CHART = { width: 320, height: 210, left: 34, right: 310, top: 48, base: 178 };

interface Mark {
  at: number;
  text: string;
}

/** The lines' names above a chart, one under the other, each with a piece of its line. */
function Names({ lines }: { lines: readonly { name: string; colour: string; dashed?: boolean }[] }) {
  return (
    <g>
      {lines.map(({ name, colour, dashed }, i) => (
        <g key={name}>
          <line
            x1={6}
            y1={9 + 13 * i}
            x2={26}
            y2={9 + 13 * i}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
          />
          <text x={32} y={12.5 + 13 * i} fontSize={10.5} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A chart's two axes with their marks, and what is written along them. */
function Axes({
  up,
  along,
  high,
  far,
}: {
  up: readonly Mark[];
  along: readonly Mark[];
  /** What is written over the upright axis and under the level one. */
  high: string;
  far: string;
}) {
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {up.map(({ at: y, text }) => (
        <g key={text}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 5} y={y + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {along.map(({ at: x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={4} y={CHART.top - 8} fontSize={10.5} className="fill-current">
        {high}
      </text>
      <text x={CHART.right} y={CHART.base + 27} fontSize={10.5} textAnchor="end" className="fill-current">
        {far}
      </text>
    </g>
  );
}

const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const upwards = (share: number) => CHART.base - share * (CHART.base - CHART.top);

const STEPS = 300;
/** The run chart's highest speed, m/s: above the fastest the hump gives. */
const FASTEST_M_S = 7;

/**
 * The rolling wagon's speed along its way, over the whole run: down the hump, through the brake (shaded), along the track, and at the
 * touch at one stroke down to the speed of both. Dashed the speed at which wagons may touch; the dot is the moment in the picture.
 */
export function RunChart({ setup, clock }: { setup: Setup; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { end_s: end, touch_s: touch } = figures(setup);
  const whole = Math.max(at(setup, end).way_m, BRAKE_END_M + setup.distance_m) + 5;
  const x = (way: number) => across(way / whole);
  const y = (speed: number) => upwards(speed / FASTEST_M_S);
  // Just before and just after the touch, too, so that the drop is upright.
  const times = [...Array.from({ length: STEPS + 1 }, (_, k) => (k / STEPS) * end), touch - 1e-6, touch + 1e-6];
  const line = times
    .sort((a, b) => a - b)
    .map((s) => at(setup, s))
    .map(({ way_m: way, speed_m_s: speed }) => `${x(way).toFixed(1)},${y(speed).toFixed(1)}`)
    .join(" ");
  const now = at(setup, clock);
  const words = "experiments.shunting.chart";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shunting.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.speed_line`), colour: hue(ROLLING_HUE) },
          {
            name: t(`${words}.target`, { speed: formatNumber(TARGET_M_S, 1, locale) }),
            colour: "currentColor",
            dashed: true,
          },
        ]}
      />
      <rect
        x={x(BRAKE_END_M - BRAKE_M)}
        y={CHART.top}
        width={x(BRAKE_M) - x(0)}
        height={CHART.base - CHART.top}
        fill={hue(BRAKE_HUE)}
        fillOpacity={0.25}
      />
      <Axes
        up={[0, 2, 4, 6].map((speed) => ({ at: y(speed), text: formatNumber(speed, 0, locale) }))}
        along={[0, 100, 200, 300, 400, 500]
          .filter((way) => way <= whole)
          .map((way) => ({ at: x(way), text: formatNumber(way, 0, locale) }))}
        high={t(`${words}.speed`)}
        far={t(`${words}.way`)}
      />
      <line
        x1={CHART.left}
        y1={y(TARGET_M_S)}
        x2={CHART.right}
        y2={y(TARGET_M_S)}
        stroke="currentColor"
        strokeDasharray="5 3"
      />
      <polyline points={line} fill="none" stroke={hue(ROLLING_HUE)} strokeWidth={2.5} />
      <circle
        cx={x(now.way_m)}
        cy={y(now.speed_m_s)}
        r={4.5}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The hit chart's ends: the touch, m/s, and the buffers' energy, kJ. */
const HIT = { speed: 4, energy: 2 * SURE_KJ };

/**
 * The trick: what the buffers get by the speed of the touch, for the reader's wagon and for an empty one, up to twice what the buffers take
 * at the least. The level dashes are that much; the upright ones the speed at which wagons may touch; the dot is the reader's own touch.
 */
export function HitChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (speed: number) => across(speed / HIT.speed);
  const y = (kj: number) => upwards(kj / HIT.energy);
  // Four times the energy at twice the speed: known from the speed at which it is `SURE_KJ`.
  const line = (most: number) => {
    const end = Math.min(HIT.speed, most * Math.SQRT2);
    return Array.from({ length: 61 }, (_, k) => {
      const speed = (k / 60) * end;
      return `${x(speed).toFixed(1)},${y(SURE_KJ * (speed / most) ** 2).toFixed(1)}`;
    }).join(" ");
  };
  const own = figures(setup);
  const words = "experiments.shunting.chart";
  const named = (mass: number) => t(`${words}.wagon`, { mass: formatNumber(mass, 0, locale) });
  const empty = { name: named(EMPTY_T), colour: hue(STANDING_HUE), dashed: true };
  const lines = [{ name: named(setup.wagon_t), colour: hue(ROLLING_HUE) }];
  const both = Math.round(setup.wagon_t) !== EMPTY_T;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shunting.view_hit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names lines={both ? [...lines, empty] : lines} />
      <Axes
        up={[0, 60, 120, 180, 240].map((kj) => ({ at: y(kj), text: formatNumber(kj, 0, locale) }))}
        along={[0, 1, 2, 3, 4].map((speed) => ({ at: x(speed), text: formatNumber(speed, 0, locale) }))}
        high={t(`${words}.energy`)}
        far={t(`${words}.touch`)}
      />
      <path
        d={`M${CHART.left},${y(SURE_KJ)} H${CHART.right} M${x(TARGET_M_S)},${CHART.top} V${CHART.base}`}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      {both && (
        <polyline
          points={line(figures({ ...setup, wagon_t: EMPTY_T }).most_m_s)}
          fill="none"
          stroke={hue(STANDING_HUE)}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      )}
      <polyline points={line(own.most_m_s)} fill="none" stroke={hue(ROLLING_HUE)} strokeWidth={2.5} />
      {own.touch_m_s <= HIT.speed && own.buffers_kj <= HIT.energy && (
        <circle
          cx={x(own.touch_m_s)}
          cy={y(own.buffers_kj)}
          r={4.5}
          fill="currentColor"
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

/** Where the energy of the hump goes: into rolling, the brake and the buffers, and what is still motion after the touch. */
export function EnergyBars({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(setup);
  const bars = [
    ["hump", f.hump_kj, "currentColor"],
    ["brake", f.brake_kj, hue(BRAKE_HUE)],
    ["rolling", f.rolling_kj, hue(STANDING_HUE)],
    ["buffers", f.buffers_kj, hue(ROLLING_HUE)],
    ["motion", f.motion_kj, hue(ROLLING_HUE)],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} 190`}
      role="img"
      aria-label={t("experiments.shunting.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(([key, kj, colour], i) => (
        <g key={key}>
          <text x={10} y={18 + 36 * i} fontSize={10.5} className="fill-current">
            {t(`experiments.shunting.energy.${key}`, { kj: formatNumber(kj, 0, locale) })}
          </text>
          <rect x={10} y={23 + 36 * i} width={(300 * kj) / f.hump_kj} height={11} fill={colour} />
        </g>
      ))}
    </svg>
  );
}
