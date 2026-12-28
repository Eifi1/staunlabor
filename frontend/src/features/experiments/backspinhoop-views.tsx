/**
 * The drawings of the hoop that comes back: `HoopView`, `SpeedChart`, `WaysChart`.
 *
 * The page (`backspinhoop-page.tsx`) holds the state and the play, `backspinhoop-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/backspinhoop.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RADIUS_M, moment, outcome, type Moment, type Outcome, type Throw } from "./simulate/backspinhoop";
import { STAGE, VIEW_FRAME } from "./stage";

const SPEED_HUE = 2;
const RIM_HUE = 4;
const FRICTION_HUE = 3;

/** The scene in its own units: the room left and right of the way is the arrows'. */
const SCENE = { width: 560, height: 264, left: 120, right: 85, floor: 214, words: 24, marks: 252 };
/** Units a metre at most: the hoop is then 150 high. */
const LARGEST = 187;
/** Units of arrow per m/s, and per 1 of the friction coefficient. */
const ARROW = { speed: 9, friction: 133 };
/** Where the three words with their numbers begin: a small square, then the word. */
const WORDS_X = [12, 204, 420];
/** Marks along the floor, m: the first step whose marks stand far enough apart. */
const STEPS = [0.5, 1, 2, 5];
const STEP_ROOM = 58;

/** No minus before what one decimal shows as nought. */
const calm = (v: number) => (Math.abs(v) < 0.05 ? 0 : v);

/** An arrow along the floor's direction from `x`, `long` units, backwards if negative; too short to show, nothing. */
function Arrow({ x, y, long, colour }: { x: number; y: number; long: number; colour: string }) {
  if (Math.abs(long) < 3) return null;
  const tip = x + long;
  const back = tip - Math.sign(long) * Math.min(8, Math.abs(long));
  return (
    <path
      d={`M${x},${y} H${tip} M${back},${y - 5} L${tip},${y} L${back},${y + 5}`}
      fill="none"
      stroke={colour}
      strokeWidth={3}
    />
  );
}

/** The body from the side, a part of it painted, by which one sees it turn: a hoop, a full disc or a full ball. */
function Body({ x, y, r, turns, inertia }: { x: number; y: number; r: number; turns: number; inertia: number }) {
  const hue = useChartHue();
  const colour = hue(RIM_HUE);
  // Turning backwards is anticlockwise; whole turns are left out, so that the angle stays short.
  const angle = -360 * (turns - Math.floor(turns));
  const thick = Math.max(3, 0.08 * r);
  const edge = r - thick / 2;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y}) rotate(${angle.toFixed(2)})`}>
      {inertia === 1 ? (
        <>
          <circle r={edge} fill="none" stroke="currentColor" strokeWidth={thick} />
          <path d={`M0,${-edge} A${edge},${edge} 0 0 1 ${edge},0`} fill="none" stroke={colour} strokeWidth={thick} />
        </>
      ) : (
        <>
          <circle r={r - 1} fill="currentColor" fillOpacity={0.18} stroke="currentColor" strokeWidth={2} />
          <path
            // The disc has a painted quarter, the ball a painted segment, as an orange has.
            d={
              inertia === 0.5
                ? `M0,0 V${-r} A${r},${r} 0 0 1 ${r},0 Z`
                : `M0,${-r} Q${r},0 0,${r} Q${-r / 3},0 0,${-r} Z`
            }
            fill={colour}
            fillOpacity={0.75}
          />
        </>
      )}
    </g>
  );
}

/** The three arrows' words: how fast it runs, how fast its rim turns, both backwards negative, and the friction. */
function Words({ now }: { now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const speed = (v: number) => `\u00a0${formatNumber(calm(v), 1, locale)}\u00a0m/s`;
  const words = [
    { key: "speed", colour: hue(SPEED_HUE), value: speed(now.speed_m_s) },
    { key: "rim", colour: hue(RIM_HUE), value: speed(-now.rim_m_s) },
    { key: "friction", colour: hue(FRICTION_HUE), value: "" },
  ];
  return (
    <g>
      {words.map(({ key, colour, value }, i) => (
        <g key={key}>
          <rect x={WORDS_X[i]} y={SCENE.words - 11} width={12} height={12} rx={2} fill={colour} />
          <text x={WORDS_X[i] + 18} y={SCENE.words} fontSize={15} className="fill-current tabular-nums">
            {`${t(`experiments.backspinhoop.scene.${key}`)}${value}`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The floor with its marks, m from the throw, and a dashed line where the throw was. */
function Floor({ origin, scale }: { origin: number; scale: number }) {
  const locale = useLocale();
  const { width, floor, marks } = SCENE;
  const step = STEPS.find((s) => s * scale >= STEP_ROOM) ?? STEPS[STEPS.length - 1];
  const first = Math.ceil((28 - origin) / scale / step);
  const last = Math.floor((width - 28 - origin) / scale / step);
  const places = Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
  return (
    <g>
      <line x1={0} y1={floor} x2={width} y2={floor} stroke="currentColor" strokeWidth={2} />
      <line
        x1={origin}
        y1={42}
        x2={origin}
        y2={floor}
        stroke="currentColor"
        strokeDasharray="5 5"
        strokeOpacity={0.6}
      />
      {places.map((m) => (
        <g key={m}>
          <line x1={origin + m * scale} y1={floor} x2={origin + m * scale} y2={floor + 6} stroke="currentColor" />
          <text x={origin + m * scale} y={marks} fontSize={15} textAnchor="middle" className="fill-current">
            {`${formatNumber(m, step < 1 ? 1 : 0, locale)}\u00a0m`}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The body `clock` seconds after the throw (at the throw without a clock), from the side and to scale, on a floor long enough for all
 * of its way until `end`: an arrow from its middle for its speed, one at its top for its rim's, and at the floor the friction, as long
 * as it slips.
 */
export function HoopView({
  thrown,
  shown,
  clock,
  end,
}: {
  thrown: Throw;
  shown: Outcome;
  clock: number | null;
  end: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = moment(thrown, clock ?? 0);
  const places = [0, shown.out_m ?? 0, moment(thrown, end).x_m];
  const [lowest, farthest] = [Math.min(...places), Math.max(...places)];
  const room = SCENE.width - SCENE.left - SCENE.right;
  const scale = Math.min(LARGEST, room / Math.max(farthest - lowest, 0.1));
  const origin = SCENE.left + (room - (farthest - lowest) * scale) / 2 - lowest * scale;
  const r = RADIUS_M * scale;
  const x = origin + now.x_m * scale;
  const slips = clock !== null && clock < shown.grips_s;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.backspinhoop.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Floor origin={origin} scale={scale} />
      <Body x={x} y={SCENE.floor - r} r={r} turns={now.turns} inertia={thrown.inertia} />
      <Arrow x={x} y={SCENE.floor - r} long={ARROW.speed * now.speed_m_s} colour={hue(SPEED_HUE)} />
      <Arrow x={x} y={SCENE.floor - 2 * r - 8} long={-ARROW.speed * now.rim_m_s} colour={hue(RIM_HUE)} />
      {slips && (
        <Arrow x={x} y={SCENE.floor + 13} long={-ARROW.friction * thrown.friction} colour={hue(FRICTION_HUE)} />
      )}
      <Words now={now} />
    </svg>
  );
}

/** The charts' frame, in their own units, and the room kept free above and below the lines. */
const CHART = { width: 320, height: 204, left: 44, right: 310, top: 24, base: 172, room: 18 };
/** Two marks nearer than this would print over each other. */
const MARK_GAP = 11;

/** `values` without those whose mark would touch one before. */
function apartFrom(values: readonly number[], y: (v: number) => number): number[] {
  return values.reduce<number[]>(
    (kept, v) => (kept.some((k) => Math.abs(y(k) - y(v)) < MARK_GAP) ? kept : [...kept, v]),
    [],
  );
}

/** The frame of a chart: its two axes, the title above the upright one, the marks at its left. */
function Axes({ title, marks, y }: { title: string; marks: readonly number[]; y: (v: number) => number }) {
  const locale = useLocale();
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={4} y={14} fontSize={10} className="fill-current">
        {title}
      </text>
      {marks.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 3} y1={y(v)} x2={CHART.left} y2={y(v)} stroke="currentColor" />
          <text x={CHART.left - 5} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(calm(v), 1, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The body's speed and its rim's over the time, backwards below nought: two straight lines that run towards each other. Where they
 * meet it stops slipping and rolls; below nought that is homewards. An upright line marks the moment now.
 */
export function SpeedChart({
  thrown,
  shown,
  clock,
  end,
}: {
  thrown: Throw;
  shown: Outcome;
  clock: number | null;
  end: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = [-shown.rim_m_s, thrown.speed_m_s];
  const [from, to] = [CHART.base - CHART.room, CHART.top + CHART.room];
  const x = (s: number) => CHART.left + (s / end) * (CHART.right - CHART.left);
  const y = (v: number) => from + ((v - low) / (high - low || 1)) * (to - from);
  const slips = Math.min(shown.grips_s, end);
  const [there, last] = [moment(thrown, slips), moment(thrown, end)];
  const lines = [
    { key: "speed", at: [high, there.speed_m_s, last.speed_m_s], under: -6, colour: hue(SPEED_HUE) },
    { key: "rim", at: [low, -there.rim_m_s, -last.rim_m_s], under: 13, colour: hue(RIM_HUE) },
  ];
  // The word under the mark stays inside the frame, wherever the mark is.
  const words = Math.min(Math.max(x(slips), CHART.left + 62), CHART.right - 62);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.backspinhoop.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeOpacity={0.4} />
      <Axes title={t("experiments.backspinhoop.chart.speed")} marks={apartFrom([0, high, low], y)} y={y} />
      {lines.map(({ key, at, under, colour }) => (
        <g key={key}>
          <polyline
            points={`${x(0)},${y(at[0])} ${x(slips)},${y(at[1])} ${x(end)},${y(at[2])}`}
            fill="none"
            stroke={colour}
            strokeWidth={2.5}
          />
          <text x={CHART.left + 5} y={y(at[0]) + under} fontSize={10} className="fill-current">
            {t(`experiments.backspinhoop.scene.${key}`)}
          </text>
        </g>
      ))}
      {shown.grips_s < end && shown.grips_s > 0 && (
        <>
          <line
            x1={x(slips)}
            y1={y(there.speed_m_s)}
            x2={x(slips)}
            y2={CHART.base + 4}
            stroke="currentColor"
            strokeDasharray="3 3"
          />
          <text x={words} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
            {`${formatNumber(shown.grips_s, 2, locale)}\u00a0s`}
          </text>
          <text x={words} y={CHART.base + 26} fontSize={10} textAnchor="middle" className="fill-current">
            {t("experiments.backspinhoop.chart.grips")}
          </text>
        </>
      )}
      {clock !== null && (
        <line x1={x(clock)} y1={CHART.top} x2={x(clock)} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
      )}
    </svg>
  );
}

/** The trick's chart: the page's throw with these turns a second and with just as many as it needs, over 3 s and 2.2 m. */
const SPINS = [0.5, 2, 4];
const WAYS = { seconds: 3, metres: 2.2, samples: 90, label: 0.55 };

/** The way of one throw as the chart shows it: until it is home, or leaves the chart above or at its right. */
function wayOf(thrown: Throw): { s: number; x_m: number }[] {
  const until = Math.min(outcome(thrown).home_s ?? WAYS.seconds, WAYS.seconds);
  const points = Array.from({ length: WAYS.samples + 1 }, (_, i) => {
    const s = (i / WAYS.samples) * until;
    return { s, x_m: moment(thrown, s).x_m };
  });
  const leaves = points.findIndex(({ x_m }) => x_m > WAYS.metres);
  return leaves < 0 ? points : points.slice(0, leaves);
}

/** Where a way's spin is written: a way home at its side, low down, where the others are far (the first one home at its left, for at its
 *  right comes the next); one that leaves the chart beside its end, one that stays under it. */
function nameOf(
  points: readonly { s: number; x_m: number }[],
  x: (s: number) => number,
  y: (m: number) => number,
  first: boolean,
) {
  const last = points[points.length - 1];
  if (last.x_m < WAYS.label) {
    const low = [...points].reverse().find(({ x_m }) => x_m >= WAYS.label) ?? last;
    if (first) return { at: { x: x(low.s) - 7, y: y(low.x_m) + 3 }, anchor: "end" as const };
    return { at: { x: x(low.s) + 5, y: y(low.x_m) + 3 }, anchor: "start" as const };
  }
  if (last.s < WAYS.seconds) return { at: { x: x(last.s) + 6, y: y(last.x_m) + 10 }, anchor: "start" as const };
  return { at: { x: x(last.s) - 8, y: y(last.x_m) + 15 }, anchor: "end" as const };
}

/**
 * How far from the throw the hoop is over the time, thrown equally fast with four different spins: all four run along one curve, and
 * each leaves it where it begins to roll.
 */
export function WaysChart({ thrown }: { thrown: Throw }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const needed = outcome(thrown).needed_per_s;
  const x = (s: number) => CHART.left + (s / WAYS.seconds) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / WAYS.metres) * (CHART.base - CHART.top);
  const ways = [...SPINS, needed].map((spin) => {
    const points = wayOf({ ...thrown, spin_per_s: spin });
    return { spin, points, ...nameOf(points, x, y, spin === Math.max(...SPINS)) };
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.backspinhoop.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes title={t("experiments.backspinhoop.chart.way")} marks={[0, 0.5, 1, 1.5, 2]} y={y} />
      {ways.map(({ spin, points, at, anchor }) => (
        <g key={spin}>
          <polyline
            points={points.map(({ s, x_m }) => `${x(s).toFixed(1)},${y(x_m).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(spin === thrown.spin_per_s ? SPEED_HUE : RIM_HUE)}
            strokeWidth={spin === thrown.spin_per_s ? 3 : 1.8}
          />
          <text x={at.x} y={at.y} fontSize={11} textAnchor={anchor} className="fill-current">
            {formatNumber(spin, spin === needed ? 2 : 1, locale)}
          </text>
        </g>
      ))}
      {[1, 2, 3].map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(s, 0, locale)}\u00a0s`}
        </text>
      ))}
    </svg>
  );
}
