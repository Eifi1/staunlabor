/**
 * The drawings of the page on the sprinkler in reverse: `TankView`, `TurnChart`, `BendView`.
 *
 * Apart from `sprinkler-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `sprinkler-sections.tsx` the text below it. Every number drawn is the port's (`simulate/sprinkler.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AFTER_S,
  BORE_M,
  ON_S,
  OUTER_M,
  rpm,
  STEP_S,
  TIP_M,
  type Run,
  type SprinklerFigures,
  type Track,
} from "./simulate/sprinkler";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const PULL_HUE = 4;
const PUSH_HUE = 1;

/** The tank from above: its size, the sprinkler's middle and the scale, pixels a metre. */
const TANK = { width: 420, height: 324, x: 210, y: 156, px: 900 } as const;
/** The dots: how far apart in the tube, how far a jet is drawn, both in metres; how much slower they run than the water. */
const DOT_M = 0.014;
const JET_M = 0.12;
const SLOWED = 10;
/** Where the sucked water is drawn coming from: the directions round a mouth, degrees from the tube's, and how far out. */
const FROM_DEG = [-140, -105, -70, -35, 0, 35, 70, 105, 140];
const REACH_M = 0.036;

const radians = (deg: number) => (deg * Math.PI) / 180;
const written = (value: number, digits: number, locale: string) =>
  formatNumber(value, digits, locale).replace("-", "−");

interface Point {
  x: number;
  y: number;
}

/** A place `out` metres along an arm at `turned` rad and `back` metres behind it, on the drawing. */
function place(turned: number, out: number, back: number): Point {
  const [c, s] = [Math.cos(turned), Math.sin(turned)];
  return { x: TANK.x + TANK.px * (out * c + back * s), y: TANK.y - TANK.px * (out * s - back * c) };
}

/** The moment drawn: how fast the arms turn, how far they have turned, and the pump's share of its full flow. */
interface Moment {
  speed: number;
  angle: number;
  pumping: boolean;
  /** Seconds of water that have run, for the dots. */
  ran: number;
}

/** The track's place at `clock`; `null` for the picture of the steady turning. */
function momentAt(run: Run, shown: SprinklerFigures, turned: Track, clock: number | null): Moment {
  if (clock === null) {
    const steady = run.mode === "blow" ? shown.blow_rpm : -shown.suck_rpm;
    return { speed: (steady * Math.PI) / 30, angle: 0.5, pumping: true, ran: 0 };
  }
  const at = Math.min(turned.speed.length - 1, Math.round(clock / STEP_S));
  return { speed: turned.speed[at], angle: 0.5 + turned.angle[at], pumping: clock < ON_S, ran: Math.min(clock, ON_S) };
}

/** The dots of one jet: thrown out of the mouth along the moving arm's path, each from where the mouth was. */
function jetDots(run: Run, water: number, now: Moment, turned: number, phase: number): Point[] {
  const away = Math.max(0.05, water - Math.abs(now.speed) * run.arm_m);
  const count = Math.floor(JET_M / DOT_M);
  return Array.from({ length: count }, (_, i) => {
    const age = ((i + phase) * DOT_M) / away;
    const then = turned - now.speed * age;
    const mouth = place(then, run.arm_m, TIP_M);
    // Backwards from the arm with the water's own speed, less what the turning mouth gives it.
    const [back, out] = [(water - now.speed * run.arm_m) * age, now.speed * TIP_M * age];
    const [c, s] = [Math.cos(then), Math.sin(then)];
    return {
      x: mouth.x + TANK.px * (out * c + back * s),
      y: mouth.y - TANK.px * (out * s - back * c),
    };
  });
}

/** The water drawn in from every side but the tube's own: slow far out, faster near the mouth. */
function inflowDots(run: Run, turned: number, phase: number): Point[] {
  return FROM_DEG.flatMap((deg, i) =>
    [0, 1, 2].map((ring) => {
      const share = (ring + ((phase + i * 0.37) % 1)) / 3;
      const far = REACH_M * Math.cbrt(1 - share);
      return place(turned, run.arm_m + far * Math.sin(radians(deg)), TIP_M + far * Math.cos(radians(deg)));
    }),
  );
}

/** One arm: its tube, the water in it and the water at its mouth. */
function Arm({ run, shown, now, turned }: { run: Run; shown: SprinklerFigures; now: Moment; turned: number }) {
  const hue = useChartHue();
  const at = (out: number, back: number) => {
    const { x, y } = place(turned, out, back);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  const line = `M${at(0, 0)} L${at(run.arm_m, 0)} L${at(run.arm_m, TIP_M)}`;
  const long = run.arm_m + TIP_M;
  const phase = ((now.ran * shown.water_ms) / SLOWED / DOT_M) % 1;
  const along = run.mode === "blow" ? phase : 1 - phase;
  const inside = Array.from({ length: Math.floor(long / DOT_M) }, (_, i) => {
    const way = (i + along) * DOT_M;
    return way < run.arm_m ? place(turned, way, 0) : place(turned, run.arm_m, way - run.arm_m);
  });
  const blowing = run.mode === "blow";
  const outside = blowing ? jetDots(run, shown.water_ms, now, turned, phase) : inflowDots(run, turned, phase);
  return (
    <g>
      <path d={line} fill="none" stroke="currentColor" strokeWidth={OUTER_M * TANK.px} strokeLinejoin="round" />
      <path d={line} fill="none" stroke="var(--bg-surface)" strokeWidth={BORE_M * TANK.px - 1} strokeLinejoin="round" />
      {now.pumping && (
        <g fill={hue(WATER_HUE)}>
          {inside.map(({ x, y }, i) => (
            <circle key={i} cx={x} cy={y} r={2.2} />
          ))}
          {outside.map(({ x, y }, i) => (
            <circle key={`o${i}`} cx={x} cy={y} r={2} fillOpacity={blowing ? 1 - (0.75 * i) / outside.length : 0.75} />
          ))}
        </g>
      )}
    </g>
  );
}

/** An arrow round the sprinkler: which way it turns; none while it stands. */
function TurnArrow({ run, speed }: { run: Run; speed: number }) {
  const hue = useChartHue();
  if (Math.abs(rpm(speed)) < 0.005) return null;
  const r = Math.hypot(run.arm_m, TIP_M) * TANK.px + 9;
  const way = Math.sign(speed);
  const at = (deg: number, off = 0): string =>
    `${(TANK.x + (r + off) * Math.cos(radians(deg))).toFixed(1)},${(TANK.y - (r + off) * Math.sin(radians(deg))).toFixed(1)}`;
  const [from, to] = [-45 - way * 22, -45 + way * 22];
  return (
    <g fill="none" stroke={hue(PULL_HUE)} strokeWidth={4}>
      <path d={`M${at(from)} A${r},${r} 0 0 ${way > 0 ? 0 : 1} ${at(to)}`} />
      <polygon points={`${at(to + way * 6)} ${at(to, 8)} ${at(to, -8)}`} fill={hue(PULL_HUE)} stroke="none" />
    </g>
  );
}

/** The sprinkler from above in its tank; `clock` is null for the picture of its steady turning. */
export function TankView({
  run,
  shown,
  turned,
  clock,
}: {
  run: Run;
  shown: SprinklerFigures;
  turned: Track;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.sprinkler.scene.${key}`);
  const now = momentAt(run, shown, turned, clock);
  const turns = Math.abs(rpm(now.speed));
  // Words stand on the water: a rim in the ground's colour keeps the dots off them.
  const halo = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
  return (
    <svg
      viewBox={`0 0 ${TANK.width} ${TANK.height}`}
      role="img"
      aria-label={t("experiments.sprinkler.view_tank")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={0} width={TANK.width} height={TANK.height} fill={hue(WATER_HUE)} fillOpacity={0.08} />
      {[0, Math.PI].map((half) => (
        <Arm key={half} run={run} shown={shown} now={now} turned={now.angle + half} />
      ))}
      <circle cx={TANK.x} cy={TANK.y} r={13} className="fill-surface" stroke="currentColor" strokeWidth={3} />
      <circle cx={TANK.x} cy={TANK.y} r={4} fill={hue(WATER_HUE)} />
      <TurnArrow run={run} speed={now.speed} />
      <g className="fill-current" fontSize={14}>
        <text x={12} y={22} fontWeight={600} {...halo}>
          {w(now.pumping ? run.mode : "off")}
        </text>
        <text x={TANK.width - 12} y={22} textAnchor="end" {...halo}>
          {clock === null ? w("settled") : `${written(clock, 1, locale)} s`}
        </text>
        <text x={12} y={TANK.height - 12} fontWeight={600} {...halo}>
          {`${written(turns, turns < 9.95 ? 2 : 0, locale)} ${w("per_minute")}`}
        </text>
      </g>
    </svg>
  );
}

const PLOT = { width: 340, height: 200, left: 40, right: 328, top: 32, bottom: 162 } as const;

/** A step for about five lines across `span`: 1, 2 or 5 times a power of ten. */
function stepOf(span: number): number {
  const raw = span / 5;
  const ten = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * ten).find((step) => step >= raw) ?? 10 * ten;
}

/** How fast the arms turn over the time: the pump on, then off; dashed, where the turning settles. */
export function TurnChart({
  run,
  shown,
  turned,
  clock,
}: {
  run: Run;
  shown: SprinklerFigures;
  turned: Track;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.sprinkler.chart.${key}`);
  const end = ON_S + AFTER_S;
  const speeds = turned.speed.map(rpm);
  // At least half a turn a minute each way, or a sprinkler that stands would fill the chart with nothing.
  const high = Math.max(0.5, ...speeds) * 1.08;
  const low = Math.min(run.mode === "blow" ? 0 : -0.5, ...speeds) * 1.08;
  const step = stepOf(high - low);
  const marks = Array.from(
    { length: Math.floor(high / step) - Math.ceil(low / step) + 1 },
    (_, i) => (Math.ceil(low / step) + i) * step,
  );
  const x = (s: number) => PLOT.left + (s / end) * (PLOT.right - PLOT.left);
  const y = (v: number) => PLOT.bottom - ((v - low) / (high - low)) * (PLOT.bottom - PLOT.top);
  const steady = run.mode === "blow" ? shown.blow_rpm : -shown.suck_rpm;
  const points = speeds.flatMap((v, i) => (i % 5 === 0 ? [`${x(i * STEP_S).toFixed(1)},${y(v).toFixed(1)}`] : []));
  const at = clock === null ? null : Math.min(speeds.length - 1, Math.round(clock / STEP_S));
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.sprinkler.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(ON_S)}
        y={PLOT.top}
        width={PLOT.right - x(ON_S)}
        height={PLOT.bottom - PLOT.top}
        fill="currentColor"
        fillOpacity={0.1}
      />
      <g fontSize={10} className="fill-current">
        {marks.map((v) => (
          <g key={v}>
            <line
              x1={PLOT.left}
              y1={y(v)}
              x2={PLOT.right}
              y2={y(v)}
              stroke="currentColor"
              strokeOpacity={Math.abs(v) < step / 2 ? 0.6 : 0.2}
            />
            <text x={PLOT.left - 5} y={y(v) + 3} textAnchor="end">
              {written(Math.abs(v) < step / 2 ? 0 : v, step < 1 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
        {[0, 5, 10, 15, 20, 25].map((s) => (
          <text key={s} x={x(s)} y={PLOT.bottom + 14} textAnchor="middle">
            {written(s, 0, locale)}
          </text>
        ))}
        <text x={PLOT.right} y={PLOT.bottom + 30} textAnchor="end">
          {w("axis_time")}
        </text>
        <text x={8} y={17}>
          {w("axis_speed")}
        </text>
        <text x={PLOT.right} y={17} textAnchor="end">
          {w("off")}
        </text>
      </g>
      <line
        x1={PLOT.left}
        y1={y(steady)}
        x2={x(ON_S)}
        y2={y(steady)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="6 3"
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(PULL_HUE)} strokeWidth={2.5} />
      {at !== null && clock !== null && <circle cx={x(clock)} cy={y(speeds[at])} r={4.5} fill={hue(PULL_HUE)} />}
    </svg>
  );
}

/** The bend's drawing: one panel's width, where its tube stands, and how wide the tube is. */
const BEND = { panel: 210, height: 236, wall: 140, mouth: 58, top: 66, wide: 34, foot: 158 } as const;

/** A force's words under the bend, a square of its arrow's colour before them. */
function Named({ y, colour, words }: { y: number; colour: string; words: string }) {
  return (
    <text x={BEND.panel / 2} y={y} fontWeight={600}>
      <tspan style={{ fill: colour }}>■ </tspan>
      {words}
    </text>
  );
}

/** One bent tip, large: its mouth to the left, its end wall to the right, and the forces along the tip. */
function Bend({ mode, force }: { mode: Run["mode"]; force: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.sprinkler.bend.${key}`);
  const { wall, mouth, top, wide, foot } = BEND;
  const low = top + wide;
  const middle = top + wide / 2;
  const blowing = mode === "blow";
  const arrow = (from: number, to: number, y: number, colour: string, width = 5) => {
    const way = Math.sign(to - from);
    return (
      <g fill={colour} stroke={colour}>
        <line x1={from} y1={y} x2={to - way * 8} y2={y} strokeWidth={width} />
        <polygon points={`${to},${y} ${to - way * 11},${y - 7} ${to - way * 11},${y + 7}`} stroke="none" />
      </g>
    );
  };
  return (
    <g>
      <text x={BEND.panel / 2} y={22} textAnchor="middle" fontSize={14} fontWeight={600} className="fill-current">
        {w(mode)}
      </text>
      <path
        d={`M${mouth},${top} L${wall},${top} L${wall},${foot} M${mouth},${low} L${wall - wide},${low} L${wall - wide},${foot}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      {/* The water's way through the bend. */}
      <g fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} strokeDasharray="5 4">
        <path d={`M${wall - wide / 2},${foot} L${wall - wide / 2},${middle} L${mouth - 30},${middle}`} />
      </g>
      <polygon
        points={
          blowing
            ? `${mouth - 40},${middle} ${mouth - 29},${middle - 6} ${mouth - 29},${middle + 6}`
            : `${mouth + 14},${middle} ${mouth + 3},${middle - 6} ${mouth + 3},${middle + 6}`
        }
        fill={hue(WATER_HUE)}
      />
      {blowing ? (
        arrow(wall + 4, wall + 54, middle, hue(PUSH_HUE))
      ) : (
        <>
          {arrow(wall + 4, wall + 54, middle - 11, hue(PUSH_HUE))}
          {arrow(wall + 56, wall + 6, middle + 11, hue(PULL_HUE))}
        </>
      )}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {blowing ? (
          <Named y={foot + 26} colour={hue(PUSH_HUE)} words={`${w("jet")} ${force}`} />
        ) : (
          <>
            <Named y={foot + 20} colour={hue(PULL_HUE)} words={`${w("pull")} ${force}`} />
            <Named y={foot + 37} colour={hue(PUSH_HUE)} words={`${w("impact")} ${force}`} />
          </>
        )}
        <text x={BEND.panel / 2} y={foot + 62}>
          {blowing ? w("rest_blow") : w("rest_suck")}
        </text>
      </g>
    </g>
  );
}

/** Why sucking is not blowing backwards: the forces on one bent tip, blowing on the left, sucking on the right. */
export function BendView({ shown }: { shown: SprinklerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const force = `${formatNumber(shown.mouth_mn, 0, locale)} mN`;
  return (
    <svg
      viewBox={`0 0 ${2 * BEND.panel} ${BEND.height}`}
      role="img"
      aria-label={t("experiments.sprinkler.view_bend")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={BEND.panel} y1={12} x2={BEND.panel} y2={BEND.height - 12} stroke="currentColor" strokeOpacity={0.3} />
      <Bend mode="blow" force={force} />
      <g transform={`translate(${BEND.panel} 0)`}>
        <Bend mode="suck" force={force} />
      </g>
    </svg>
  );
}
