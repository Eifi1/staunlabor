/**
 * The drawings of the page on the rising front wheel: `SceneView`, `LoadChart`, `HoldChart`, `TrickView`.
 *
 * Apart from `wheelie-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `wheelie-sections.tsx` the text below it, and this file the drawings. Every load, angle and place is the
 * port's (`simulate/wheelie.ts`). Wheels, wheelbase and centre of mass are to one scale; the bike round them and its
 * rider are a sketch of ours, the same for every machine.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G } from "./simulate/constants";
import { BRAKE_FROM_MS, figures, holdMs2, type Machine, type WheelieFigures } from "./simulate/wheelie";
import { STAGE, VIEW_FRAME } from "./stage";

const REAR_HUE = 0;
const FRONT_HUE = 4;
const PULL_HUE = 2;

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the road's height, the room above it, the bars of the loads under it. */
const SCENE = { width: 480, height: 300, road: 236, room: 212, load: 36 } as const;
/** A wheel's radius, the seat's height and the head's middle over it, m: the sketch. */
const WHEEL_M = 0.3;
const SEAT_M = 0.78;
const HEAD_M = 1.36;
/** The road's marks are this far apart, m. */
const MARK_M = 1.5;

/** Where the rider sits, m in front of the rear wheel's foot: a little behind the centre of mass. */
const seatOf = (m: Machine) => Math.min(0.5 * m.wheelbase_m, Math.max(0.2 * m.wheelbase_m, m.centre_m - 0.15));

/** Units a metre: as large as the bike at either balance point still fits over the road. */
function scaleOf(m: Machine, f: WheelieFigures): number {
  const head = seatOf(m) + 0.22;
  const highest = Math.max(
    m.wheelbase_m * Math.sin(Math.max(f.balance_rad, f.nose_balance_rad)) + 2 * WHEEL_M,
    Math.hypot(head, HEAD_M) + 0.13,
    Math.hypot(m.wheelbase_m - head, HEAD_M) + 0.13,
  );
  return SCENE.room / highest;
}

/** A moment of the run: the time, the lifted wheel's angle. */
export interface Moment {
  t: number;
  pitch: number;
}

/** How far the bike has come since the push set in, m. */
function wayOf(push: number, t: number): number {
  return push >= 0 ? (push * t * t) / 2 : BRAKE_FROM_MS * t + (push * t * t) / 2;
}

/** The bike and its rider in metres from the rear tyre's foot, turned `angle` about the foot at `pivot`. */
function Bike({
  m,
  scale,
  angle,
  pivot,
  way,
}: {
  m: Machine;
  scale: number;
  angle: number;
  pivot: number;
  way: number;
}) {
  const L = m.wheelbase_m;
  const x0 = (SCENE.width - L * scale) / 2;
  const at = (x: number, y: number): [number, number] => [x0 + x * scale, SCENE.road - y * scale];
  const seat = seatOf(m);
  const wheel = (x: number) => {
    const [cx, cy] = at(x, WHEEL_M);
    const r = WHEEL_M * scale;
    const turned = way / WHEEL_M;
    return (
      <g key={x}>
        <circle cx={cx} cy={cy} r={r - 3.5} className="fill-surface" stroke="currentColor" strokeWidth={7} />
        {[0, 1, 2].map((i) => {
          const a = turned + (i * Math.PI) / 3;
          const [dx, dy] = [(r - 7) * Math.cos(a), (r - 7) * Math.sin(a)];
          return <line key={i} x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} stroke="currentColor" />;
        })}
      </g>
    );
  };
  const body = [
    at(0.1 * L, SEAT_M + 0.04),
    at(0.48 * L, SEAT_M),
    at(0.7 * L, SEAT_M + 0.14),
    at(0.78 * L, SEAT_M - 0.02),
    at(0.6 * L, 0.3),
    at(0.32 * L, 0.28),
  ];
  const [hip, knee, foot] = [at(seat, SEAT_M + 0.04), at(seat + 0.3, 0.72), at(seat + 0.12, 0.38)];
  const [shoulder, hand, head] = [at(seat + 0.16, 1.2), at(0.76 * L, SEAT_M + 0.18), at(seat + 0.22, HEAD_M)];
  const [px] = at(pivot, 0);
  return (
    <g transform={`rotate(${((angle * 180) / Math.PI).toFixed(3)} ${px.toFixed(2)} ${SCENE.road})`}>
      {wheel(0)}
      {wheel(L)}
      <polyline points={points([at(0, WHEEL_M), at(0.36 * L, 0.36)])} stroke="currentColor" strokeWidth={4} />
      <polyline points={points([at(L, WHEEL_M), at(0.76 * L, SEAT_M + 0.18)])} stroke="currentColor" strokeWidth={4} />
      <polygon points={points(body)} className="fill-surface" stroke="currentColor" strokeWidth={2} />
      <polygon points={points(body)} fill="currentColor" fillOpacity={0.25} />
      <g fill="none" stroke="currentColor" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        <polyline points={points([foot, knee, hip, shoulder, hand])} />
      </g>
      <circle cx={head[0]} cy={head[1]} r={0.12 * scale} fill="currentColor" />
    </g>
  );
}

/** The road, its marks running back under the bike, and the stretch between the tyres' feet. */
function Road({ left, right, scale, way }: { left: number; right: number; scale: number; way: number }) {
  const gap = MARK_M * scale;
  const first = -((way * scale) % gap);
  const marks = Array.from({ length: Math.ceil(SCENE.width / gap) + 1 }, (_, i) => first + i * gap);
  return (
    <g>
      <line x1={0} y1={SCENE.road} x2={SCENE.width} y2={SCENE.road} stroke="currentColor" strokeWidth={2} />
      {marks.map((x, i) => (
        <line key={i} x1={x} y1={SCENE.road} x2={x - 6} y2={SCENE.road + 6} stroke="currentColor" strokeOpacity={0.6} />
      ))}
      <line x1={left} y1={SCENE.road} x2={right} y2={SCENE.road} stroke="currentColor" strokeWidth={5} />
    </g>
  );
}

/** A wheel's load: a bar under its foot, as long as the load is great, and the number beside it. */
function LoadBar({ x, load, whole, hue, text }: { x: number; load: number; whole: number; hue: string; text: string }) {
  return (
    <g>
      <rect x={x - 5} y={SCENE.road + 4} width={10} height={(load / whole) * SCENE.load} fill={hue} />
      <text x={x + 10} y={SCENE.road + 26} fontSize={12} className="fill-current">
        {text}
      </text>
    </g>
  );
}

/** Weight and inertia as one slanted pull, from the centre of mass, wherever it is now, down to the road. */
function Pull({ x, y, push }: { x: number; y: number; push: number }) {
  const hue = useChartHue();
  const foot = x - (push / G) * (SCENE.road - y);
  return (
    <g>
      <defs>
        <marker id="wheelie-pull" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(PULL_HUE)} />
        </marker>
      </defs>
      <line
        x1={x}
        y1={y}
        x2={foot}
        y2={SCENE.road}
        stroke={hue(PULL_HUE)}
        strokeWidth={3}
        markerEnd="url(#wheelie-pull)"
      />
      <circle cx={x} cy={y} r={6} className="fill-surface" stroke={hue(PULL_HUE)} strokeWidth={3} />
    </g>
  );
}

/** The bike from the side at `now`, the loads on its wheels as the push set in, and the slanted pull. */
export function SceneView({ machine, shown, now }: { machine: Machine; shown: WheelieFigures; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.wheelie.scene.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const scale = scaleOf(machine, shown);
  const left = (SCENE.width - machine.wheelbase_m * scale) / 2;
  const right = SCENE.width - left;
  const nose = shown.lifts === "rear";
  const way = wayOf(shown.real_ms2, now.t);
  // The centre of mass, turned with the bike about the foot that stays down.
  const lever = nose ? machine.wheelbase_m - machine.centre_m : machine.centre_m;
  const [r, phi] = [Math.hypot(lever, machine.height_m), Math.atan2(machine.height_m, lever)];
  const out = r * Math.cos(phi + now.pitch) * scale;
  const [cx, cy] = [nose ? right - out : left + out, SCENE.road - r * Math.sin(phi + now.pitch) * scale];
  const whole = machine.mass_kg * G;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wheelie.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Road left={left} right={right} scale={scale} way={way} />
      <Bike
        m={machine}
        scale={scale}
        angle={nose ? now.pitch : -now.pitch}
        pivot={nose ? machine.wheelbase_m : 0}
        way={way}
      />
      <Pull x={cx} y={cy} push={shown.real_ms2} />
      <LoadBar
        x={left}
        load={shown.rear_n}
        whole={whole}
        hue={hue(REAR_HUE)}
        text={w("rear", { n: n(shown.rear_n, 0) })}
      />
      <LoadBar
        x={right}
        load={shown.front_n}
        whole={whole}
        hue={hue(FRONT_HUE)}
        text={w("front", { n: n(shown.front_n, 0) })}
      />
      <g fontSize={12} className="fill-current">
        <text x={10} y={16}>
          {w("time", { s: n(now.t, 2) })}
        </text>
        <text x={SCENE.width - 10} y={16} textAnchor="end">
          {w("angle", { deg: n((now.pitch * 180) / Math.PI, 0) })}
        </text>
      </g>
    </svg>
  );
}

const PLOT = { width: 340, height: 196, left: 44, right: 328, top: 32, bottom: 160 } as const;

/** The frame of both charts: the two axes' numbers and names. */
function Axes({
  xs,
  ys,
  x,
  y,
  unit,
  nameX,
  nameY,
}: {
  xs: readonly number[];
  ys: readonly number[];
  x: (v: number) => number;
  y: (v: number) => number;
  unit: string;
  nameX: string;
  nameY: string;
}) {
  const locale = useLocale();
  const { left, right, bottom } = PLOT;
  const written = (v: number) => `${v < 0 ? "−" : ""}${formatNumber(Math.abs(v), 0, locale)}`;
  return (
    <g fontSize={10} className="fill-current">
      {ys.map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.7 : 0.2} />
          <text x={left - 5} y={y(v) + 3} textAnchor="end">
            {`${written(v)}${unit}`}
          </text>
        </g>
      ))}
      {xs.map((v) => (
        <text key={v} x={x(v)} y={bottom + 14} textAnchor="middle">
          {written(v)}
        </text>
      ))}
      <text x={right} y={bottom + 28} textAnchor="end">
        {nameX}
      </text>
      <text x={4} y={12}>
        {nameY}
      </text>
    </g>
  );
}

/** The most push the chart and the slider reach either way, m/s². */
export const PUSH_MS2 = 15;
const pushX = (a: number) => PLOT.left + ((a + PUSH_MS2) / (2 * PUSH_MS2)) * (PLOT.right - PLOT.left);
const shareY = (share: number) => PLOT.bottom - (share / 1.4) * (PLOT.bottom - PLOT.top);

/** Both wheels' loads, in per cent of the whole weight, for every push the tyres pass on; and where the bike is now. */
export function LoadChart({ machine, shown }: { machine: Machine; shown: WheelieFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.wheelie.chart.${key}`);
  const { left, top, bottom } = PLOT;
  const whole = machine.mass_kg * G;
  const curves = useMemo(() => {
    const steps = Array.from({ length: 121 }, (_, i) => figures(machine, (i / 60 - 1) * PUSH_MS2));
    const line = (load: (f: WheelieFigures) => number) =>
      points(steps.map((f) => [pushX(f.real_ms2), shareY(load(f) / (machine.mass_kg * G))]));
    return { rear: line((f) => f.rear_n), front: line((f) => f.front_n) };
  }, [machine]);
  const now = pushX(shown.real_ms2);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.wheelie.view_load")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={[-15, -10, -5, 0, 5, 10, 15]}
        ys={[0, 50, 100]}
        x={pushX}
        y={(v) => shareY(v / 100)}
        unit=" %"
        nameX={w("axis_push")}
        nameY={w("axis_load")}
      />
      <polyline points={curves.rear} fill="none" stroke={hue(REAR_HUE)} strokeWidth={2.5} />
      <polyline points={curves.front} fill="none" stroke={hue(FRONT_HUE)} strokeWidth={2.5} strokeDasharray="6 3" />
      <line x1={now} y1={top} x2={now} y2={bottom} stroke="currentColor" />
      <circle cx={now} cy={shareY(shown.rear_n / whole)} r={4} fill={hue(REAR_HUE)} />
      <circle cx={now} cy={shareY(shown.front_n / whole)} r={4} fill={hue(FRONT_HUE)} />
      <g fontSize={10} className="fill-current">
        <line x1={left} y1={24} x2={left + 18} y2={24} stroke={hue(REAR_HUE)} strokeWidth={2.5} />
        <text x={left + 22} y={27}>
          {w("rear")}
        </text>
        <line x1={190} y1={24} x2={208} y2={24} stroke={hue(FRONT_HUE)} strokeWidth={2.5} strokeDasharray="6 3" />
        <text x={212} y={27}>
          {w("front")}
        </text>
      </g>
    </svg>
  );
}

/** The push that holds the lifted wheel at each angle, falling to naught at the balance point, and the push held now. */
export function HoldChart({ machine, shown, pitch }: { machine: Machine; shown: WheelieFigures; pitch: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.wheelie.chart.${key}`);
  const braking = shown.real_ms2 < 0;
  // Braking is the same turn, seen from the front wheel's foot.
  const seen = braking ? { ...machine, centre_m: machine.wheelbase_m - machine.centre_m } : machine;
  const end = braking ? shown.nose_balance_rad : shown.balance_rad;
  const [limit, held] = [holdMs2(seen, 0), Math.abs(shown.real_ms2)];
  const { left, right, top, bottom } = PLOT;
  const most = Math.max(limit, held) * 1.05;
  const stepY = [1, 2, 5, 10, 20, 50].find((s) => most / s <= 5) ?? 100;
  const degrees = (end * 180) / Math.PI;
  const stepX = [1, 2, 5, 10, 15, 20].find((s) => degrees / s <= 6) ?? 30;
  const x = (deg: number) => left + (deg / degrees) * (right - left);
  const y = (a: number) => bottom - (a / most) * (bottom - top);
  const ticks = (last: number, step: number) => Array.from({ length: Math.floor(last / step) + 1 }, (_, i) => i * step);
  const curve = Array.from({ length: 81 }, (_, i): [number, number] => {
    const at = (i / 80) * end;
    return [x((at * 180) / Math.PI), y(Math.max(0, holdMs2(seen, at)))];
  });
  const colour = hue(braking ? REAR_HUE : FRONT_HUE);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.wheelie.view_hold")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={ticks(degrees, stepX)}
        ys={ticks(most, stepY)}
        x={x}
        y={y}
        unit=""
        nameX={w("axis_angle")}
        nameY={w(braking ? "axis_brake" : "axis_hold")}
      />
      <polyline points={points(curve)} fill="none" stroke={colour} strokeWidth={2.5} />
      <line
        x1={left}
        y1={y(held)}
        x2={right}
        y2={y(held)}
        stroke={hue(PULL_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <circle cx={x((pitch * 180) / Math.PI)} cy={y(held)} r={4.5} fill={hue(PULL_HUE)} />
      <g fontSize={10} className="fill-current">
        <line x1={left} y1={24} x2={left + 18} y2={24} stroke={colour} strokeWidth={2.5} />
        <text x={left + 22} y={27}>
          {w("needed")}
        </text>
        <line x1={190} y1={24} x2={208} y2={24} stroke={hue(PULL_HUE)} strokeWidth={2} strokeDasharray="5 3" />
        <text x={212} y={27}>
          {w("held")}
        </text>
      </g>
    </svg>
  );
}

const TRICK = { width: 340, height: 190, road: 146, base: 150, high: 112 } as const;

/** The slanted pull three times: standing, at the throttle that lifts the front wheel, at the brake that lifts the rear. */
export function TrickView({ machine }: { machine: Machine }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.wheelie.trick.${key}`, o);
  const f = figures(machine, 0);
  const scale = Math.min(TRICK.base / machine.wheelbase_m, TRICK.high / machine.height_m);
  const left = (TRICK.width - machine.wheelbase_m * scale) / 2;
  const right = TRICK.width - left;
  const [cx, cy] = [left + machine.centre_m * scale, TRICK.road - machine.height_m * scale];
  const g = (a: number) => formatNumber(a / G, 2, locale);
  const wheel = WHEEL_M * scale;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.wheelie.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[left, right].map((x) => (
        <circle
          key={x}
          cx={x}
          cy={TRICK.road - wheel}
          r={wheel}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ))}
      <line x1={12} y1={TRICK.road} x2={TRICK.width - 12} y2={TRICK.road} stroke="currentColor" />
      <line x1={left} y1={TRICK.road} x2={right} y2={TRICK.road} stroke="currentColor" strokeWidth={5} />
      <line x1={cx} y1={cy} x2={cx} y2={TRICK.road} stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />
      <line x1={cx} y1={cy} x2={left} y2={TRICK.road} stroke={hue(FRONT_HUE)} strokeWidth={3} />
      <line x1={cx} y1={cy} x2={right} y2={TRICK.road} stroke={hue(REAR_HUE)} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={6} className="fill-surface" stroke={hue(PULL_HUE)} strokeWidth={3} />
      <g fontSize={11} className="fill-current">
        <text x={cx} y={cy - 12} textAnchor="middle">
          {w("centre")}
        </text>
        <text x={left} y={TRICK.road + 18} textAnchor="middle">
          {w("throttle", { g: g(f.liftoff_ms2) })}
        </text>
        <text x={right} y={TRICK.road + 18} textAnchor="middle">
          {w("brake", { g: g(f.tip_ms2) })}
        </text>
        <text x={left} y={TRICK.road + 33} textAnchor="middle" fontSize={10}>
          {w("front_lifts")}
        </text>
        <text x={right} y={TRICK.road + 33} textAnchor="middle" fontSize={10}>
          {w("rear_lifts")}
        </text>
      </g>
    </svg>
  );
}
