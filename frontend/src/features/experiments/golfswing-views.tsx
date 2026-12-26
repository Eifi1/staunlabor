/**
 * The drawings of the page of the club that takes the swing: `SwingView`, `SpeedChart`, `TimingChart`, `EnergyChart`.
 *
 * Apart from `golfswing-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `golfswing-sections.tsx` the text below it. Every number drawn is the port's (`simulate/golfswing.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARM_M,
  CLUB_M,
  PUSH_FROM_DEG,
  energiesJ,
  headVelocity,
  run,
  type Downswing,
  type State,
  type Swing,
  type SwingFigures,
} from "./simulate/golfswing";
import { STAGE, VIEW_FRAME } from "./stage";

const CLUB_HUE = 0;
const ARMS_HUE = 1;
const PUSH_HUE = 2;

/** The scene in its own units: the shoulders' place, how long a metre is, and the readouts right of every swing. */
const SCENE = { width: 420, height: 312, x: 158, y: 152, metre: 84, texts: 302, ground: 304 };
/** The swing's pictures so far, this far apart in time, seconds. */
const GHOST_S = 0.02;
/** The charts in their own units: words of 12 are read at 10 on a narrow phone. */
const CHART = { width: 420, height: 218, left: 40, right: 406, top: 40, base: 178, text: 12 };
/** The push the timing chart is drawn for while the wrists do not push, N·m; every how many degrees it is worked out. */
const SHOWN_PUSH_NM = 15;
const TIMING_STEP_DEG = 10;

const speedOf = (y: State) => Math.hypot(...headVelocity(y));

/** The head's speed towards the target as it meets the ball. */
const impactMs = ({ states }: Downswing) => headVelocity(states[states.length - 1])[0];

/** The swing `t` seconds after its start, between the two states nearest to it. */
function stateAt({ times_s: times, states }: Downswing, t: number): State {
  const after = times.findIndex((time) => time >= t);
  if (after < 0) return states[states.length - 1];
  if (after === 0) return states[0];
  const part = (t - times[after - 1]) / (times[after] - times[after - 1]);
  return states[after].map((value, i) => states[after - 1][i] + part * (value - states[after - 1][i]));
}

/** Where the hands and the club head are in the drawing. */
function placesOf([arm, , wrist]: State) {
  const hands = [SCENE.x + SCENE.metre * ARM_M * Math.cos(arm), SCENE.y - SCENE.metre * ARM_M * Math.sin(arm)];
  const reach = SCENE.metre * CLUB_M;
  return { hands, head: [hands[0] + reach * Math.cos(arm + wrist), hands[1] - reach * Math.sin(arm + wrist)] };
}

/** Arms and club at one moment, faint for the moments gone by. */
function Links({ state, faint = false }: { state: State; faint?: boolean }) {
  const hue = useChartHue();
  const { hands, head } = placesOf(state);
  return (
    <g opacity={faint ? 0.28 : 1} strokeLinecap="round">
      <line
        x1={hands[0]}
        y1={hands[1]}
        x2={head[0]}
        y2={head[1]}
        stroke={hue(CLUB_HUE)}
        strokeWidth={faint ? 1.5 : 3}
      />
      <line x1={SCENE.x} y1={SCENE.y} x2={hands[0]} y2={hands[1]} stroke={hue(ARMS_HUE)} strokeWidth={faint ? 3 : 8} />
      <circle cx={head[0]} cy={head[1]} r={faint ? 3 : 6.5} fill={hue(CLUB_HUE)} />
      {!faint && <circle cx={hands[0]} cy={hands[1]} r={4.5} className="fill-current" />}
    </g>
  );
}

/** The golfer, a hint behind the two pendulums, and the ground. */
function Golfer() {
  const { x, y, ground } = SCENE;
  return (
    <g stroke="currentColor" opacity={0.22} strokeLinecap="round" fill="none">
      <circle cx={x} cy={y - 24} r={12} strokeWidth={3} />
      <path d={`M${x},${y - 8} L${x},${y + 66} M${x},${y + 66} L${x - 24},${ground - 2}`} strokeWidth={7} />
      <path d={`M${x},${y + 66} L${x + 24},${ground - 2}`} strokeWidth={7} />
      <line x1={8} y1={ground} x2={SCENE.width - 8} y2={ground} strokeWidth={2} />
    </g>
  );
}

/** A speed beside the drawing: what moves, and how fast. */
function Readout({ y, name, speed, colour }: { y: number; name: string; speed: number; colour: string }) {
  const locale = useLocale();
  return (
    <g>
      <rect x={SCENE.texts} y={y - 10} width={4} height={32} fill={colour} />
      <text x={SCENE.texts + 10} y={y} fontSize={12} className="fill-current">
        {name}
      </text>
      <text x={SCENE.texts + 10} y={y + 19} fontSize={16} fontWeight={600} className="fill-current">
        {`${formatNumber(speed, 1, locale)} m/s`}
      </text>
    </g>
  );
}

/**
 * The downswing seen square to its plane, `t` seconds after its start: the arms from the shoulders to the hands, the club
 * from the hands to its head, their earlier places faint and evenly spaced in time, the ball where the club meets it.
 */
export function SwingView({ swung, t }: { swung: Downswing; t: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => tr(`experiments.golfswing.scene.${key}`);
  const now = stateAt(swung, t);
  const ball = placesOf(swung.states[swung.states.length - 1]).head;
  // At the ball the page's lines give the speed towards the target, a tenth less than the whole: the readout ends on theirs.
  const head = t >= swung.times_s[swung.times_s.length - 1] ? impactMs(swung) : speedOf(now);
  const gone = Array.from({ length: Math.floor(t / GHOST_S) + 1 }, (_, k) => k * GHOST_S);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={tr("experiments.golfswing.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Golfer />
      <line
        x1={ball[0] + 9}
        y1={ball[1] + 4}
        x2={ball[0] + 9}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {gone.map((time) => (
        <Links key={time} state={stateAt(swung, time)} faint />
      ))}
      <Links state={now} />
      <circle cx={ball[0] + 9} cy={ball[1]} r={4} className="fill-surface stroke-current" strokeWidth={1.5} />
      <Readout y={24} name={s("head")} speed={head} colour={hue(CLUB_HUE)} />
      <Readout y={72} name={s("hands")} speed={ARM_M * now[1]} colour={hue(ARMS_HUE)} />
      <text x={SCENE.texts} y={122} fontSize={12} className="fill-current">
        {`${formatNumber(t, 3, locale)} s`}
      </text>
      <text x={SCENE.width - 12} y={SCENE.ground - 10} fontSize={12} textAnchor="end" className="fill-current">
        {`${s("target")} →`}
      </text>
    </svg>
  );
}

interface ChartProps {
  label: string;
  /** What is measured upwards, written over the axis, and its two ends. */
  up: string;
  low: number;
  high: number;
  /** What is measured to the right, and its end as written there. */
  across: string;
  end: string;
  children: ReactNode;
}

const upwards = (value: number, low: number, high: number) =>
  CHART.base - ((value - low) / (high - low)) * (CHART.base - CHART.top);
const onwards = (part: number) => CHART.left + part * (CHART.right - CHART.left);

/** The charts' frame: two axes, what they measure and their ends. */
function Chart({ label, up, low, high, across, end, children }: ChartProps) {
  const locale = useLocale();
  const words = { fontSize: CHART.text, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top} L${CHART.left},${CHART.base} L${CHART.right},${CHART.base}`}
        fill="none"
        stroke="currentColor"
      />
      <text x={8} y={16} {...words}>
        {up}
      </text>
      <text x={CHART.left - 5} y={CHART.top + 9} textAnchor="end" {...words}>
        {formatNumber(high, 0, locale)}
      </text>
      <text x={CHART.left - 5} y={CHART.base} textAnchor="end" {...words}>
        {formatNumber(low, 0, locale)}
      </text>
      <text x={CHART.left} y={CHART.base + 16} textAnchor="middle" {...words}>
        0
      </text>
      <text x={CHART.right} y={CHART.base + 16} textAnchor="end" {...words}>
        {end}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 8} textAnchor="middle" {...words}>
        {across}
      </text>
      {children}
    </svg>
  );
}

/** The lines' names in the corner no line comes to: top left, where the club is still slow. */
function Legend({ entries }: { entries: readonly (readonly [string, string])[] }) {
  const longest = Math.max(...entries.map(([name]) => name.length));
  return (
    <g>
      {/* A ground, since the line of the release may stand anywhere behind the words. */}
      <rect
        x={CHART.left + 6}
        y={CHART.top - 1}
        width={34 + 7 * longest}
        height={36}
        style={{ fill: "var(--bg-surface-2)" }}
      />
      {entries.map(([name, colour], k) => (
        <g key={name}>
          <rect x={CHART.left + 12} y={CHART.top + 6 + 18 * k} width={14} height={4} fill={colour} />
          <text x={CHART.left + 32} y={CHART.top + 12 + 18 * k} fontSize={CHART.text} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Two quantities over the swing's time, the arms' and the club's, and when the wrists let go. */
function OverTime({
  swung,
  label,
  up,
  step,
  club,
  arms,
  names,
  t,
}: {
  swung: Downswing;
  label: string;
  up: string;
  /** The upward axis ends at the next multiple of this. */
  step: number;
  club: (y: State) => number;
  arms: (y: State) => number;
  names: readonly [string, string];
  t?: number;
}) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { times_s: times, states, release } = swung;
  const whole = times[times.length - 1];
  const high = step * Math.ceil(Math.max(...states.map((y) => Math.max(club(y), arms(y)))) / step);
  const line = (of: (y: State) => number) =>
    states.map((y, k) => `${onwards(times[k] / whole).toFixed(1)},${upwards(of(y), 0, high).toFixed(1)}`).join(" ");
  const freed = onwards(times[release] / whole);
  const now = t === undefined ? null : stateAt(swung, t);
  return (
    <Chart
      label={label}
      up={up}
      low={0}
      high={high}
      across={tr("experiments.golfswing.chart.time")}
      end={formatNumber(whole, 3, locale)}
    >
      <line x1={freed} y1={CHART.top - 6} x2={freed} y2={CHART.base} stroke="currentColor" strokeDasharray="4 3" />
      <text
        x={Math.max(freed, CHART.left + 110)}
        y={CHART.top - 11}
        fontSize={CHART.text}
        textAnchor="middle"
        className="fill-current"
      >
        {tr("experiments.golfswing.chart.release")}
      </text>
      <polyline points={line(arms)} fill="none" stroke={hue(ARMS_HUE)} strokeWidth={2.5} />
      <polyline points={line(club)} fill="none" stroke={hue(CLUB_HUE)} strokeWidth={2.5} />
      {now &&
        ([arms, club] as const).map((of, k) => (
          <circle
            key={names[k]}
            cx={onwards(Math.min(1, (t ?? 0) / whole))}
            cy={upwards(of(now), 0, high)}
            r={4.5}
            fill={hue(k === 0 ? ARMS_HUE : CLUB_HUE)}
          />
        ))}
      <Legend
        entries={[
          [names[0], hue(CLUB_HUE)],
          [names[1], hue(ARMS_HUE)],
        ]}
      />
    </Chart>
  );
}

/** How fast the club head and the hands are, from the top of the swing to the ball. */
export function SpeedChart({ swung, t }: { swung: Downswing; t: number }) {
  const { t: tr } = useTranslation();
  return (
    <OverTime
      swung={swung}
      label={tr("experiments.golfswing.view_speeds")}
      up={tr("experiments.golfswing.chart.speed")}
      step={10}
      club={speedOf}
      arms={(y) => ARM_M * y[1]}
      names={[tr("experiments.golfswing.scene.head"), tr("experiments.golfswing.scene.hands")]}
      t={t}
    />
  );
}

/** The energy of motion of the club and of the arms over the same time: the trick. */
export function EnergyChart({ swung }: { swung: Downswing }) {
  const { t: tr } = useTranslation();
  return (
    <OverTime
      swung={swung}
      label={tr("experiments.golfswing.view_energy")}
      up={tr("experiments.golfswing.chart.energy")}
      step={50}
      club={(y) => energiesJ(y)[1]}
      arms={(y) => energiesJ(y)[0]}
      names={[tr("experiments.golfswing.chart.club"), tr("experiments.golfswing.chart.arms")]}
    />
  );
}

/** The head's speed at the ball over when the wrists begin to push, against the same swing without a push. */
export function TimingChart({ swing, shown }: { swing: Swing; shown: SwingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cock_deg, shoulder_nm } = swing;
  const push_nm = swing.push_nm > 0 ? swing.push_nm : SHOWN_PUSH_NM;
  const [first, last] = PUSH_FROM_DEG;
  const points = useMemo(
    () =>
      Array.from({ length: (last - first) / TIMING_STEP_DEG + 1 }, (_, k) => {
        const push_from_deg = first + k * TIMING_STEP_DEG;
        return [push_from_deg, impactMs(run({ cock_deg, shoulder_nm, push_nm, push_from_deg }))] as const;
      }),
    [cock_deg, shoulder_nm, push_nm, first, last],
  );
  const speeds = [...points.map(([, speed]) => speed), shown.free_ms];
  // Room under the lowest line for its words, and whole numbers at the ends.
  const low = Math.floor(Math.min(...speeds) - 1.5);
  const high = Math.ceil(Math.max(...speeds) + 0.5);
  const x = (deg: number) => onwards((deg - first) / (last - first));
  const free = upwards(shown.free_ms, low, high);
  return (
    <Chart
      label={t("experiments.golfswing.view_timing")}
      up={t("experiments.golfswing.chart.impact")}
      low={low}
      high={high}
      across={t("experiments.golfswing.chart.from")}
      end={`${formatNumber(last, 0, locale)}°`}
    >
      <line x1={CHART.left} y1={free} x2={CHART.right} y2={free} stroke={hue(CLUB_HUE)} strokeDasharray="5 4" />
      <text x={CHART.right - 4} y={free + 15} fontSize={CHART.text} textAnchor="end" className="fill-current">
        {t("experiments.golfswing.chart.free")}
      </text>
      <polyline
        points={points.map(([deg, speed]) => `${x(deg)},${upwards(speed, low, high).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(PUSH_HUE)}
        strokeWidth={2.5}
      />
      {swing.push_nm > 0 && (
        <circle cx={x(swing.push_from_deg)} cy={upwards(shown.speed_ms, low, high)} r={5} fill={hue(PUSH_HUE)} />
      )}
      <text x={CHART.right} y={16} fontSize={CHART.text} textAnchor="end" className="fill-current">
        {t("experiments.golfswing.chart.push", { push: formatNumber(push_nm, 0, locale) })}
      </text>
    </Chart>
  );
}
