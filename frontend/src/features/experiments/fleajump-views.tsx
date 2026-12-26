/**
 * The drawings of the page of the flea that draws a spring: `FlightView`, `PushView`, `PushChart`, and the moment they show.
 *
 * Apart from `fleajump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fleajump-sections.tsx` the text below it. Every place drawn is the port's (`simulate/fleajump.ts`); the fleas are
 * signs, larger than the scale of their flights.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { muscleSpeed, type FleaFigures, type Flight, type Setup } from "./simulate/fleajump";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the flea with the spring and of the one with muscles alone. */
const SPRING = 0;
const MUSCLE = 2;
/** The hue of what the spring holds. */
const STORED = 1;

/** How long loading, pushing and flying are shown, s; each part in a slow motion of its own. */
const SHOWN = { load: 1.2, push: 1.6, flight: 2.4 } as const;
export const RUN_S = SHOWN.load + SHOWN.push + SHOWN.flight;

/** What the drawings show: the part, how full the spring is (0 to 1), the time since the push began, ms, and since the take-off, s. */
export interface Moment {
  part: "before" | "load" | "push" | "flight" | "done";
  stored: number;
  push_ms: number;
  flight_s: number;
}

/** The moment `seconds` into the run (null: before it). */
export function momentOf(shown: FleaFigures, seconds: number | null): Moment {
  if (seconds === null) return { part: "before", stored: 0, push_ms: 0, flight_s: 0 };
  if (seconds < SHOWN.load) return { part: "load", stored: seconds / SHOWN.load, push_ms: 0, flight_s: 0 };
  const pushing = seconds - SHOWN.load;
  const push_ms = (pushing / SHOWN.push) * Math.max(shown.push_ms, shown.muscle_ms);
  // An even push: the speed grows with the time, the work done with its square.
  const stored = Math.max(0, 1 - (push_ms / shown.push_ms) ** 2);
  if (pushing < SHOWN.push) return { part: "push", stored, push_ms, flight_s: 0 };
  const longest = Math.max(shown.spring.time_s, shown.muscle.time_s);
  const flight_s = Math.min(1, (pushing - SHOWN.push) / SHOWN.flight) * longest;
  return { part: seconds >= RUN_S ? "done" : "flight", stored: 0, push_ms, flight_s };
}

/** Where a flight is after `seconds`: between two of its steps, and where it landed afterwards. */
function placeOf(flight: Flight, seconds: number): { x: number; y: number; passed: number } {
  const next = flight.path.findIndex(([at]) => at > seconds);
  if (next < 1) return { x: flight.range_m, y: 0, passed: flight.path.length };
  const [t0, x0, y0] = flight.path[next - 1];
  const [t1, x1, y1] = flight.path[next];
  const part = (seconds - t0) / (t1 - t0);
  return { x: x0 + part * (x1 - x0), y: y0 + part * (y1 - y0), passed: next };
}

/** The flights' frame: the take-off, the ground, and the room for the farthest and the highest. */
const FIELD = { width: 360, height: 204, left: 44, ground: 164, wide: 288, high: 112 } as const;
/** The marks' steps, cm, and the least room between two, px. */
const STEPS_CM = [1, 2, 5, 10, 20] as const;
const LEAST_PX = 40;

/** The scale's marks every `step` up to `room`, px from the take-off and cm. */
function marksOf(perM: number, room: number): { cm: number; px: number }[] {
  const step = STEPS_CM.find((cm) => (cm / 100) * perM >= LEAST_PX) ?? STEPS_CM[STEPS_CM.length - 1];
  const px = (step / 100) * perM;
  return Array.from({ length: Math.floor(room / px + 1e-9) }, (_, k) => ({ cm: (k + 1) * step, px: (k + 1) * px }));
}

/** The arc flown so far, and the flea at its end. */
function Arc({ flight, seconds, perM, fill }: { flight: Flight; seconds: number; perM: number; fill: string }) {
  const at = placeOf(flight, seconds);
  const spot = (x: number, y: number) =>
    `${(FIELD.left + x * perM).toFixed(1)},${(FIELD.ground - y * perM).toFixed(1)}`;
  const points = [...flight.path.slice(0, at.passed).map(([, x, y]) => spot(x, y)), spot(at.x, at.y)];
  const x = FIELD.left + at.x * perM;
  const y = FIELD.ground - at.y * perM - 5;
  return (
    <g>
      <polyline points={points.join(" ")} fill="none" stroke={fill} strokeWidth={2} />
      <path d={`M${x - 3},${y + 2} l-4,4 M${x + 2},${y + 2} l3,4`} stroke={fill} strokeWidth={1.5} />
      <ellipse cx={x} cy={y} rx={7} ry={4.5} fill={fill} />
    </g>
  );
}

/** Both flights to the same scale: with the spring, and with muscles alone. */
export function FlightView({ shown, moment }: { shown: FleaFigures; moment: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, ground, wide, high } = FIELD;
  const far = Math.max(shown.spring.range_m, shown.muscle.range_m);
  const top = Math.max(shown.spring.height_m, shown.muscle.height_m);
  const perM = Math.min(wide / Math.max(far, 1e-6), high / top);
  const names = [
    { key: "spring", x: left, fill: hue(SPRING) },
    { key: "muscle", x: 200, fill: hue(MUSCLE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
      role="img"
      aria-label={t("experiments.fleajump.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {names.map(({ key, x, fill }) => (
        <g key={key}>
          <rect x={x} y={12} width={14} height={8} rx={2} fill={fill} />
          <text x={x + 20} y={20} fontSize={12} className="fill-current">
            {t(`experiments.fleajump.names.${key}`)}
          </text>
        </g>
      ))}
      <path d={`M${left},${ground - high - 8} V${ground} H${left + wide + 14}`} fill="none" stroke="currentColor" />
      {marksOf(perM, wide).map(({ cm, px }) => (
        <g key={`far-${cm}`}>
          <path d={`M${left + px},${ground} v5`} stroke="currentColor" />
          <text x={left + px} y={ground + 18} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(cm, 0, locale)}
          </text>
        </g>
      ))}
      {marksOf(perM, high).map(({ cm, px }) => (
        <g key={`high-${cm}`}>
          <path d={`M${left - 5},${ground - px} h5`} stroke="currentColor" />
          <text x={left - 9} y={ground - px + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(cm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={left - 9} y={ground + 18} fontSize={11} textAnchor="end" className="fill-current">
        cm
      </text>
      <Arc flight={shown.spring} seconds={moment.flight_s} perM={perM} fill={hue(SPRING)} />
      <Arc flight={shown.muscle} seconds={moment.flight_s} perM={perM} fill={hue(MUSCLE)} />
    </svg>
  );
}

/** The close-up: the ground, the body's middle crouched, how far the push lifts it, half a leg, the two fleas' places. */
const CLOSE = { width: 360, height: 196, ground: 146, crouched: 114, push: 36, half: 30, spring: 96, muscle: 264 };

/** One flea from the side, `lift` of its push (1: the leg is straight, more: in the air); `stored`: how full its spring is. */
function Flea({ x, lift, stored, fill }: { x: number; lift: number; stored: number | null; fill: string }) {
  const hue = useChartHue();
  const y = CLOSE.crouched - lift * CLOSE.push;
  const hip = y + 9;
  const foot = Math.min(CLOSE.ground, CLOSE.ground - (lift - 1) * CLOSE.push);
  const drop = (foot - hip) / 2;
  const knee = Math.sqrt(Math.max(0, CLOSE.half ** 2 - drop ** 2));
  return (
    <g stroke={fill} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${x - 6},${hip} l${-knee},${drop} L${x - 6},${foot} h9`} fill="none" strokeWidth={4} />
      <path d={`M${x + 14},${y + 8} l5,11 M${x + 22},${y + 5} l6,10`} fill="none" strokeWidth={2.5} />
      <ellipse cx={x} cy={y} rx={27} ry={14} fill={fill} />
      <circle cx={x + 28} cy={y - 1} r={8} fill={fill} />
      <circle cx={x + 31} cy={y - 3} r={1.8} fill="var(--bg-surface-2)" stroke="none" />
      {stored !== null && (
        <>
          <circle cx={x - 6} cy={y} r={8} fill="var(--bg-surface-2)" stroke="none" />
          <circle cx={x - 6} cy={y} r={7 * Math.sqrt(stored)} fill={hue(STORED)} stroke="none" />
        </>
      )}
    </g>
  );
}

/** Both fleas pushing off, much slowed: how far each push has come, and how long it took once it is over. */
export function PushView({ setup, shown, moment }: { setup: Setup; shown: FleaFigures; moment: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ms = moment.push_ms;
  // Even force: the way grows with the time squared; even power: with its power 3/2; then on at the take-off speed.
  const springLift =
    ms < shown.push_ms ? (ms / shown.push_ms) ** 2 : 1 + ((ms - shown.push_ms) * setup.speed_m_s) / setup.push_mm;
  const muscleLift =
    ms < shown.muscle_ms
      ? (ms / shown.muscle_ms) ** 1.5
      : 1 + ((ms - shown.muscle_ms) * shown.muscle_m_s) / setup.push_mm;
  const flown = moment.part === "flight" || moment.part === "done";
  const lanes = [
    { key: "spring", x: CLOSE.spring, takes: shown.push_ms, lift: springLift, stored: moment.stored },
    { key: "muscle", x: CLOSE.muscle, takes: shown.muscle_ms, lift: muscleLift, stored: null },
  ];
  const middle = CLOSE.width / 2;
  return (
    <svg
      viewBox={`0 0 ${CLOSE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.fleajump.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M16,${CLOSE.ground + 2} H${CLOSE.width - 16}`} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${middle - 7},${CLOSE.crouched} h14 M${middle},${CLOSE.crouched} v${-CLOSE.push} m-7,0 h14`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={middle} y={CLOSE.crouched - CLOSE.push - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(setup.push_mm, 2, locale)}\u00a0mm`}
      </text>
      {lanes.map(({ key, x, takes, lift, stored }, k) => (
        <g key={key}>
          {/* Once both are off, their places stay empty: they fly in the other drawing. */}
          {!flown && <Flea x={x} lift={lift} stored={stored} fill={hue(k === 0 ? SPRING : MUSCLE)} />}
          <text x={x} y={CLOSE.ground + 20} fontSize={12} textAnchor="middle" className="fill-current">
            {t(`experiments.fleajump.names.${key}`)}
          </text>
          {(flown || ms >= takes) && (
            <text
              x={x}
              y={CLOSE.ground + 38}
              fontSize={12}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {`${formatNumber(takes, 1, locale)}\u00a0ms`}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** The chart of the take-off speed over the push: its frame, the push, mm, on a log scale, and the fastest drawn, m/s. */
const CHART = { width: 340, height: 214, left: 34, right: 322, top: 34, base: 164 } as const;
const SPAN_MM = [0.3, 100] as const;
const FASTEST = 2.2;
const CURVE_POINTS = 80;

/** How fast a push of any length makes muscles alone, against the speed with the spring, which does not depend on it. */
export function PushChart({ setup, shown }: { setup: Setup; shown: FleaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const decades = Math.log10(SPAN_MM[1] / SPAN_MM[0]);
  const x = (mm: number) => left + (Math.log10(mm / SPAN_MM[0]) / decades) * (right - left);
  const y = (speed: number) => base - (speed / FASTEST) * (base - top);
  const curve = useMemo(
    () =>
      Array.from({ length: CURVE_POINTS + 1 }, (_, k) => SPAN_MM[0] * 10 ** ((k / CURVE_POINTS) * decades))
        .map((mm) => ({ mm, speed: muscleSpeed(setup, mm) }))
        .filter((point) => point.speed <= FASTEST),
    [setup, decades],
  );
  const meets = shown.enough_mm >= SPAN_MM[0] && shown.enough_mm <= SPAN_MM[1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fleajump.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top - 6} V${base} H${right}`} fill="none" stroke="currentColor" />
      <path d={`M${left},${y(setup.speed_m_s)} H${right}`} stroke={hue(SPRING)} strokeWidth={2.5} />
      <polyline
        points={curve.map((p) => `${x(p.mm).toFixed(1)},${y(p.speed).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(MUSCLE)}
        strokeWidth={2.5}
      />
      {meets && (
        <circle
          cx={x(shown.enough_mm)}
          cy={y(setup.speed_m_s)}
          r={7}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      <circle cx={x(setup.push_mm)} cy={y(setup.speed_m_s)} r={5} fill={hue(SPRING)} />
      <circle cx={x(setup.push_mm)} cy={y(shown.muscle_m_s)} r={5} fill={hue(MUSCLE)} />
      <text x={6} y={16} fontSize={11} className="fill-current">
        {t("experiments.fleajump.chart.speed")}
      </text>
      {[0, 1, 2].map((speed) => (
        <text key={speed} x={left - 7} y={y(speed) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(speed, 0, locale)}
        </text>
      ))}
      {[1, 10, 100].map((mm) => (
        <g key={mm}>
          <path d={`M${x(mm)},${base} v5`} stroke="currentColor" />
          <text x={x(mm)} y={base + 19} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={base + 38} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.fleajump.chart.push")}
      </text>
    </svg>
  );
}
