/**
 * The drawings of the page of the turning field: `SceneView`, `TorqueChart`, `KindsView`.
 *
 * Apart from `rotor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `rotor-sections.tsx` the text below it, and this file the drawings. Every number drawn
 * is the port's (`simulate/rotor.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { coils, currents, field, halves, SYNC_RPM, torque, type Setup, type State } from "./simulate/rotor";
import { STAGE, VIEW_FRAME } from "./stage";

/** The painted bar of the wheel, the torque's curve and the point on it; the coils wear hues 0 to 2. */
const MARK_HUE = 3;
const CURVE_HUE = 0;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Naught, never "−0.0", for what the last digit does not show. */
const plain = (v: number) => (Math.abs(v) < 0.05 ? 0 : v);

/** The scene in its own units: the motor at the left, the currents and the numbers at the right. */
const SCENE = { width: 580, height: 330 };
const MOTOR = { x: 152, y: 165, ring: 124, thick: 40, wheel: 92, bars: 80, unit: 44 };
const BARS = 12;
const PANEL = { left: 334, right: 566, middle: 90, high: 36 };
const POINTS = 48;

/** The point `turn` of a turn clockwise from the top, `r` from the motor's middle. */
function at(turn: number, r: number): [number, number] {
  const a = 2 * Math.PI * turn;
  return [MOTOR.x + r * Math.sin(a), MOTOR.y - r * Math.cos(a)];
}

/** The coils on their ring, each a pair across the wheel, the stronger filled the stronger its current. */
function Coils({ setup, now }: { setup: Setup; now: number[] }) {
  const hue = useChartHue();
  const { x, y, ring, thick } = MOTOR;
  return (
    <>
      <circle cx={x} cy={y} r={ring} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={thick} />
      {coils(setup).map(({ axis }, i) => {
        // Beside its coil, on the ring: a word on a filled block could not be read.
        const [lx, ly] = at(axis + 0.05, ring);
        return (
          <g key={i}>
            {[0, 0.5].map((side) => (
              <rect
                key={side}
                data-testid={side === 0 ? `coil-${i + 1}` : undefined}
                x={x - 18}
                y={y - ring - 17}
                width={36}
                height={34}
                rx={5}
                fill={hue(i)}
                fillOpacity={0.1 + 0.9 * Math.abs(now[i])}
                stroke={hue(i)}
                strokeWidth={2}
                transform={`rotate(${360 * (axis + side)} ${x} ${y})`}
              />
            ))}
            <text x={lx} y={ly + 6} fontSize={17} fontWeight={600} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** The wheel with its bars, one of them painted. */
function Wheel({ turns }: { turns: number }) {
  const hue = useChartHue();
  const { x, y, wheel, bars } = MOTOR;
  return (
    <g data-testid="wheel" transform={`rotate(${(360 * (turns % 1)).toFixed(1)} ${x} ${y})`}>
      <circle cx={x} cy={y} r={wheel} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: BARS - 1 }, (_, i) => {
        const [bx, by] = at((i + 1) / BARS, bars);
        return <circle key={i} cx={bx} cy={by} r={4} fill="currentColor" fillOpacity={0.55} />;
      })}
      <circle cx={x} cy={y - bars} r={8} fill={hue(MARK_HUE)} stroke="currentColor" />
    </g>
  );
}

/** Every coil's own field, thin, and their sum, the thick arrow; dashed the way its tip goes. */
function FieldArrow({ setup, cycles, now }: { setup: Setup; cycles: number; now: number[] }) {
  const hue = useChartHue();
  const { x, y, unit } = MOTOR;
  const sum = field(setup, cycles);
  const long = Math.hypot(sum.x, sum.y);
  const turn = Math.atan2(sum.y, sum.x) / (2 * Math.PI);
  const reach = unit * (halves(setup)[0] + halves(setup)[1]);
  return (
    <>
      {setup.phases === 1 ? (
        <line x1={x} y1={y - reach} x2={x} y2={y + reach} stroke="currentColor" strokeDasharray="4 4" opacity={0.5} />
      ) : (
        <circle cx={x} cy={y} r={reach} fill="none" stroke="currentColor" strokeDasharray="4 4" opacity={0.5} />
      )}
      {coils(setup).map(({ axis }, i) => {
        const [ex, ey] = at(axis, unit * now[i]);
        return <line key={i} x1={x} y1={y} x2={ex} y2={ey} stroke={hue(i)} strokeWidth={4} strokeLinecap="round" />;
      })}
      {long > 0.1 && (
        <g data-testid="field" transform={`rotate(${(360 * turn).toFixed(1)} ${x} ${y})`} className="fill-current">
          <line x1={x} y1={y} x2={x} y2={y - unit * long + 8} stroke="currentColor" strokeWidth={6} />
          <path d={`M${x},${(y - unit * long).toFixed(1)} l-9,16 h18 Z`} />
        </g>
      )}
    </>
  );
}

/** The currents over one cycle, and where in it the moment shown is. */
function Currents({ setup, cycles, now }: { setup: Setup; cycles: number; now: number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, middle, high } = PANEL;
  const wide = right - left;
  const curves = useMemo(() => {
    const samples = Array.from({ length: POINTS + 1 }, (_, i) => currents(setup, i / POINTS));
    return samples[0].map((_, coil) =>
      line(samples.map((all, i) => [left + (i / POINTS) * wide, middle - high * all[coil]])),
    );
  }, [setup, left, wide, middle, high]);
  const x = left + (cycles % 1) * wide;
  return (
    <>
      <text x={left} y={34} fontSize={16} fontWeight={600} className="fill-current">
        {t("experiments.rotor.scene.currents")}
      </text>
      <line x1={left} y1={middle} x2={right} y2={middle} stroke="currentColor" strokeOpacity={0.4} />
      {curves.map((points, i) => (
        <polyline key={i} points={points} fill="none" stroke={hue(i)} strokeWidth={2.4} />
      ))}
      <line x1={x} y1={middle - high - 6} x2={x} y2={middle + high + 6} stroke="currentColor" strokeWidth={1.5} />
      {now.map((v, i) => (
        <circle key={i} cx={x} cy={middle - high * v} r={5} fill={hue(i)} stroke="currentColor" />
      ))}
    </>
  );
}

/** Which way something goes round, as the drawing shows it. */
const wayOf = (v: number) => (v > 0 ? " ↻" : v < 0 ? " ↺" : "");

/** The motor from the front: the coils that stand still, the field between them and the wheel it takes along. */
export function SceneView({ setup, state }: { setup: Setup; state: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, n?: number, digits = 0) =>
    t(`experiments.rotor.scene.${key}`, n === undefined ? undefined : { n: formatNumber(n, digits, locale) });
  const now = currents(setup, state.cycles);
  const rpm = Math.abs(state.rpm) < 0.5 ? 0 : state.rpm;
  // The motor's pull the way the wheel goes; on a standing wheel the way the field does.
  const way = Math.sign(state.rpm) || (setup.swapped ? -1 : 1);
  const rows = [
    setup.phases === 1 ? s("swings") : s("field", SYNC_RPM) + wayOf(setup.swapped ? -1 : 1),
    s("wheel", Math.abs(rpm)) + wayOf(rpm),
    s("pulls", plain(way * torque(setup, state.rpm)), 1),
    s("brakes", setup.load_nm, 1),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rotor.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Coils setup={setup} now={now} />
      <Wheel turns={state.turns} />
      <FieldArrow setup={setup} cycles={state.cycles} now={now} />
      <Currents setup={setup} cycles={state.cycles} now={now} />
      {rows.map((text, i) => (
        <text key={i} x={PANEL.left} y={170 + 30 * i} fontSize={17} className="fill-current">
          {text}
        </text>
      ))}
      <text x={PANEL.left} y={306} fontSize={14} className="fill-current" opacity={0.75}>
        {s("slowed")}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 180, left: 36, right: 330, top: 26, base: 148 };
const NM_STEPS = [2, 5, 10, 20, 50, 100] as const;
/** How finely a curve is drawn, turns a minute. */
const EVERY_RPM = 15;

/** Words on a chart, small and in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** Round ticks from `low` to `high`, at most seven of them. */
function ticksOf(low: number, high: number): number[] {
  const step = NM_STEPS.find((s) => (high - low) / s <= 6) ?? NM_STEPS[NM_STEPS.length - 1];
  const first = Math.ceil(low / step - 1e-9);
  const count = Math.floor(high / step + 1e-9) - first + 1;
  return Array.from({ length: count }, (_, i) => (first + i) * step);
}

/** A torque's curve from `from` to the field's speed. */
const curveOf = (s: Setup, from: number): [number, number][] =>
  Array.from({ length: (SYNC_RPM - from) / EVERY_RPM + 1 }, (_, i) => {
    const rpm = from + i * EVERY_RPM;
    return [rpm, torque(s, rpm)];
  });

/** Torque over the wheel's speed: the frame, the two axes and their ticks, and what `draw` puts in. */
function Chart({
  label,
  speeds,
  low,
  high,
  draw,
}: {
  label: string;
  speeds: readonly number[];
  low: number;
  high: number;
  draw: (x: (rpm: number) => number, y: (nm: number) => number) => ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const last = speeds[speeds.length - 1];
  const x = (rpm: number) => left + ((rpm - speeds[0]) / (last - speeds[0])) * (right - left);
  const y = (nm: number) => base - ((nm - low) / (high - low)) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {ticksOf(low, high).map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.6 : 0.15} />
          <Words x={left - 4} y={y(v) + 3.5} anchor="end">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={12}>
        Nm
      </Words>
      {speeds.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 3} stroke="currentColor" />
          <Words x={x(v)} y={base + 13} anchor={v === last ? "end" : "middle"}>
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={right} y={CHART.height - 5} anchor="end">
        {t("experiments.rotor.chart.axis_speed")}
      </Words>
      {draw(x, y)}
    </svg>
  );
}

/** The motor's torque at every speed, either way round, the load that brakes, and where the wheel is now. */
export function TorqueChart({ setup, rpm }: { setup: Setup; rpm: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curve = useMemo(() => curveOf(setup, -SYNC_RPM), [setup]);
  const load = setup.load_nm;
  // The load is drawn on the side the wheel can carry it: with one coil on both.
  const sides = setup.phases === 1 ? [1, -1] : [setup.swapped ? -1 : 1];
  const all = [...curve.map(([, nm]) => nm), ...sides.map((side) => side * load)];
  const [low, high] = [1.08 * Math.min(0, ...all), 1.08 * Math.max(0, ...all)];
  return (
    <Chart
      label={t("experiments.rotor.view_torque")}
      speeds={[-SYNC_RPM, -SYNC_RPM / 2, 0, SYNC_RPM / 2, SYNC_RPM]}
      low={low}
      high={high}
      draw={(x, y) => (
        <>
          {sides.map((side) => (
            <line
              key={side}
              x1={x(0)}
              y1={y(side * load)}
              x2={x(side * SYNC_RPM)}
              y2={y(side * load)}
              stroke="currentColor"
              strokeDasharray="5 4"
            />
          ))}
          <polyline
            points={line(curve.map(([n, nm]) => [x(n), y(nm)]))}
            fill="none"
            stroke={hue(CURVE_HUE)}
            strokeWidth={2.4}
          />
          <circle
            data-testid="now"
            cx={x(rpm)}
            cy={y(torque(setup, rpm))}
            r={5}
            fill={hue(MARK_HUE)}
            stroke="currentColor"
          />
          <Words x={CHART.right} y={14} anchor="end">
            {t("experiments.rotor.chart.load")}
          </Words>
        </>
      )}
    />
  );
}

/** The trick's three motors: the same coils, three, two or one of them with a current. */
const KINDS = [
  { phases: 3, hue: 0, dash: undefined },
  { phases: 2, hue: 1, dash: "7 2" },
  { phases: 1, hue: 2, dash: "2 2" },
] as const;

/** The torque of three, two and one coil at every speed up to the field's: only one of them has none at rest. */
export const KindsView = memo(function KindsView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = useMemo(() => KINDS.map(({ phases }) => curveOf({ ...start, phases, swapped: false }, 0)), [start]);
  const all = curves.flat().map(([, nm]) => nm);
  return (
    <Chart
      label={t("experiments.rotor.view_kinds")}
      speeds={[0, SYNC_RPM / 3, (2 * SYNC_RPM) / 3, SYNC_RPM]}
      low={Math.min(0, ...all)}
      high={1.05 * Math.max(...all)}
      draw={(x, y) =>
        KINDS.map(({ phases, hue: index, dash }, i) => {
          const left = CHART.left + 6 + 98 * i;
          return (
            <g key={phases}>
              <polyline
                points={line(curves[i].map(([n, nm]) => [x(n), y(nm)]))}
                fill="none"
                stroke={hue(index)}
                strokeWidth={2.4}
                strokeDasharray={dash}
              />
              <line
                x1={left}
                y1={9}
                x2={left + 16}
                y2={9}
                stroke={hue(index)}
                strokeWidth={2.4}
                strokeDasharray={dash}
              />
              <Words x={left + 20} y={12}>
                {t(`experiments.rotor.chart.kind_${phases}`)}
              </Words>
            </g>
          );
        })
      }
    />
  );
});
