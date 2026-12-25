/**
 * The drawings of the car on its spring and damper: `SceneView`, `BodyChart`, `LoadChart`, `TrickView`.
 *
 * Apart from `shockabsorber-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `shockabsorber-sections.tsx` the text below it, and this file the drawings. Every place and
 * force is the port's (`simulate/shockabsorber.ts`). Wheel, road and movements are to one scale, 180 units a metre;
 * how spring and damper sit between wheel and body is a sketch of ours.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G } from "./simulate/constants";
import {
  BODY_KG,
  RUN_S,
  WHEEL_KG,
  comfortNsm,
  gripNsm,
  ratio,
  roadM,
  shake,
  tyreLoad,
  type Moment,
  type Ride,
} from "./simulate/shockabsorber";
import { STAGE, VIEW_FRAME } from "./stage";

const BODY_HUE = 0;
const SPRING_HUE = 2;
const DAMPER_HUE = 3;
const LOAD_HUE = 4;

const REST_N = (BODY_KG + WHEEL_KG) * G;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the car's corner on the left, the tyre's load as a bar on the right. */
const SCENE = { width: 480, height: 300 } as const;
const PER_M = 180;
/** The road's rest, the wheel's middle (4 units sunk in: the tyre gives way 2 cm at rest), what it carries. */
const CAR = { x: 175, road: 246, hub: 196, bar: 134, body: 74, high: 38, left: 30, right: 320, floor: 262 } as const;
const TYRE = 54;
const BAR = { x: 386, width: 22, zero: 236, each: 44, most: 4 } as const;

/** The spring between two heights, seven bends. */
function coil(x: number, top: number, foot: number): string {
  const bends = Array.from({ length: 8 }, (_, i): [number, number] => [
    x + (i % 2 ? 9 : -9),
    top + 5 + ((foot - top - 10) * i) / 7,
  ]);
  return points([[x, top], ...bends, [x, foot]]);
}

/** The road under the car, the bump running past from the right, a mark every metre. */
function Road({ ride, t }: { ride: Ride; t: number }) {
  const [left, right] = [10, 340];
  const v = ride.speed_kmh / 3.6;
  const along = (px: number) => v * t + (px - CAR.x) / PER_M;
  const top = (px: number) => CAR.road - PER_M * roadM(ride, along(px) / v);
  const surface = Array.from({ length: 111 }, (_, i): [number, number] => [left + 3 * i, top(left + 3 * i)]);
  const first = Math.ceil(along(left));
  const marks = Array.from({ length: 3 }, (_, i) => CAR.x + (first + i - v * t) * PER_M).filter((px) => px <= right);
  return (
    <g>
      <polygon
        points={points([...surface, [right, CAR.floor], [left, CAR.floor]])}
        fill="var(--bg-surface-2)"
        stroke="none"
      />
      <polygon
        points={points([...surface, [right, CAR.floor], [left, CAR.floor]])}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <polyline points={points(surface)} fill="none" stroke="currentColor" strokeWidth={2} />
      {marks.map((px) => (
        <line key={px} x1={px} y1={CAR.floor} x2={px} y2={CAR.floor - 7} stroke="currentColor" />
      ))}
    </g>
  );
}

/** The wheel, and on it the spring, the damper where there is one, and the car's body. */
function Corner({ ride, now, name }: { ride: Ride; now: Moment; name: string }) {
  const hue = useChartHue();
  const { x, left, right } = CAR;
  const hub = CAR.hub - PER_M * now.wheel;
  const bar = CAR.bar - PER_M * now.wheel;
  const body = CAR.body - PER_M * now.body;
  const high = body - (CAR.body - CAR.high);
  const turned = ((ride.speed_kmh / 3.6) * now.t) / 0.3;
  const piston = Math.min(bar - 4, Math.max(bar - 30, body + 42));
  return (
    <g>
      <line
        x1={8}
        y1={CAR.body}
        x2={342}
        y2={CAR.body}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 3"
      />
      <circle cx={x} cy={hub} r={TYRE - 6} className="fill-surface" stroke="currentColor" strokeWidth={12} />
      <circle cx={x + 30 * Math.sin(turned)} cy={hub - 30 * Math.cos(turned)} r={4} fill="currentColor" />
      <path d={`M${x},${hub} V${bar} M${x - 36},${bar} H${x + 36}`} fill="none" stroke="currentColor" strokeWidth={4} />
      <circle cx={x} cy={hub} r={8} fill="currentColor" />
      <polyline points={coil(x - 24, body, bar)} fill="none" stroke={hue(SPRING_HUE)} strokeWidth={3} />
      {ride.damper_nsm > 0 && (
        <g>
          <rect
            x={x + 16}
            y={bar - 34}
            width={16}
            height={34}
            className="fill-surface"
            stroke={hue(DAMPER_HUE)}
            strokeWidth={2.5}
          />
          <line x1={x + 24} y1={body} x2={x + 24} y2={piston} stroke={hue(DAMPER_HUE)} strokeWidth={3} />
          <line x1={x + 17} y1={piston} x2={x + 31} y2={piston} stroke={hue(DAMPER_HUE)} strokeWidth={5} />
        </g>
      )}
      <rect
        x={left}
        y={high}
        width={right - left}
        height={body - high}
        rx={8}
        className="fill-surface"
        stroke={hue(BODY_HUE)}
        strokeWidth={2.5}
      />
      <text x={x} y={(high + body) / 2 + 4} fontSize={12} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** How hard the tyre presses on the road, as a bar beside the load at rest. */
function LoadBar({ load }: { load: number }) {
  const hue = useChartHue();
  const { x, width, zero, each, most } = BAR;
  const share = load / REST_N;
  const drawn = Math.min(share, most) * each;
  return (
    <g>
      <rect
        x={x}
        y={zero - most * each}
        width={width}
        height={most * each}
        className="fill-surface"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <rect x={x} y={zero - drawn} width={width} height={drawn} fill={hue(LOAD_HUE)} />
      {Array.from({ length: most + 1 }, (_, i) => (
        <g key={i}>
          <line
            x1={i === 1 ? x - 8 : x + width}
            y1={zero - i * each}
            x2={x + width + 6}
            y2={zero - i * each}
            stroke="currentColor"
            strokeWidth={i === 1 ? 2 : 1}
          />
          <text x={x + width + 10} y={zero - i * each + 4} fontSize={11} className="fill-current">
            {`${i * 100} %`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The car's corner over the bump, `t` seconds after its foot, and the tyre's load. */
export function SceneView({ ride, now }: { ride: Ride; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.shockabsorber.scene.${key}`, o);
  const cm = now.body * 100;
  const written = formatNumber(Math.abs(cm), 1, locale);
  const sign = Math.abs(cm) < 0.05 ? "" : cm < 0 ? "−" : "+";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.shockabsorber.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Corner ride={ride} now={now} name={w("body")} />
      <Road ride={ride} t={now.t} />
      <LoadBar load={now.load} />
      <g fontSize={12} className="fill-current">
        <text x={10} y={285}>
          {w("time", { s: formatNumber(Math.max(0, now.t), 2, locale) })}
        </text>
        <text x={340} y={285} textAnchor="end">
          {w("height", { cm: `${sign}${written}` })}
        </text>
        <text x={414} y={34} textAnchor="middle">
          {w("load")}
        </text>
        <text x={414} y={262} textAnchor="middle" fontSize={16} fontWeight={600}>
          {`${formatNumber((now.load / REST_N) * 100, 0, locale)} %`}
        </text>
        <text x={414} y={285} textAnchor="middle">
          {now.load === 0 ? w("air") : w("ground")}
        </text>
      </g>
    </svg>
  );
}

const PLOT = { width: 340, height: 190, left: 40, right: 328, top: 30, bottom: 158 } as const;

/** A chart over the time: this drive's line, the same drive without a damper dashed, and where the picture is now. */
function TimeChart({
  name,
  hue,
  until,
  every,
  most,
  least,
  step,
  unit,
  line,
  bare,
  now,
}: {
  name: string;
  hue: string;
  until: number;
  every: number;
  most: number;
  least: number;
  step: number;
  unit: string;
  line: readonly (readonly [number, number])[];
  bare: readonly (readonly [number, number])[] | null;
  now: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, bottom } = PLOT;
  const x = (s: number) => left + (s / until) * (right - left);
  const y = (v: number) => bottom - ((v - least) / (most - least)) * (bottom - top);
  const w = (key: string) => t(`experiments.shockabsorber.chart.${key}`);
  const ticks = Array.from({ length: Math.round((most - least) / step) + 1 }, (_, i) => least + i * step);
  const drawn = (list: readonly (readonly [number, number])[]) => points(list.map(([s, v]) => [x(s), y(v)]));
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.7 : 0.2} />
          <text x={left - 5} y={y(v) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {`${v < 0 ? "−" : ""}${formatNumber(Math.abs(v), step < 1 ? 1 : 0, locale)}${unit}`}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.round(until / every) + 1 }, (_, i) => i * every).map((s) => (
        <text key={s} x={x(s)} y={bottom + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(s, every < 1 ? 1 : 0, locale)}
        </text>
      ))}
      {bare && (
        <polyline points={drawn(bare)} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeDasharray="3 2" />
      )}
      <polyline points={drawn(line)} fill="none" stroke={hue} strokeWidth={2} />
      {now > 0 && now < until && (
        <line x1={x(now)} y1={top} x2={x(now)} y2={bottom} stroke="currentColor" strokeWidth={1.5} />
      )}
      <g fontSize={10} className="fill-current">
        <line x1={left} y1={13} x2={left + 16} y2={13} stroke={hue} strokeWidth={2.5} />
        <text x={left + 20} y={16}>
          {bare ? w("this") : w("without")}
        </text>
        {bare && (
          <>
            <line x1={190} y1={13} x2={206} y2={13} stroke="currentColor" strokeOpacity={0.7} strokeDasharray="3 2" />
            <text x={210} y={16}>
              {w("without")}
            </text>
          </>
        )}
        <text x={right} y={bottom + 27} textAnchor="end">
          {w("axis_time")}
        </text>
      </g>
    </svg>
  );
}

/** What both charts take: the drive, the same without a damper where there is one, and the moment shown. */
interface ChartProps {
  drive: readonly Moment[];
  bare: readonly Moment[] | null;
  now: number;
}

/** How far the body is above or below its rest, all ten seconds. */
export function BodyChart({ drive, bare, now }: ChartProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { line, dashed, step, most } = useMemo(() => {
    const cm = (list: readonly Moment[]) =>
      list.filter((_, i) => i % 4 === 0).map((m): [number, number] => [m.t, m.body * 100]);
    const [line, dashed] = [cm(drive), bare && cm(bare)];
    const far = [...line, ...(dashed ?? [])].reduce((max, [, v]) => Math.max(max, Math.abs(v)), 0);
    const step = [0.5, 1, 2, 5, 10].find((s) => far <= 3 * s) ?? 10;
    return { line, dashed, step, most: Math.ceil(far / step) * step };
  }, [drive, bare]);
  return (
    <TimeChart
      name={t("experiments.shockabsorber.view_body")}
      hue={hue(BODY_HUE)}
      until={RUN_S}
      every={2}
      most={most}
      least={-most}
      step={step}
      unit=""
      line={line}
      bare={dashed}
      now={now}
    />
  );
}

/** The seconds the load's chart shows: the bump and the first hops. */
const LOAD_S = 1.5;

/** The tyre's load in per cent of the load at rest, the first second and a half. */
export function LoadChart({ drive, bare, now }: ChartProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { line, dashed, most } = useMemo(() => {
    const share = (list: readonly Moment[]) =>
      list.filter((m) => m.t <= LOAD_S).map((m): [number, number] => [m.t, (m.load / REST_N) * 100]);
    const [line, dashed] = [share(drive), bare && share(bare)];
    const far = [...line, ...(dashed ?? [])].reduce((max, [, v]) => Math.max(max, v), 0);
    return { line, dashed, most: Math.ceil(far / 100) * 100 };
  }, [drive, bare]);
  return (
    <TimeChart
      name={t("experiments.shockabsorber.view_load")}
      hue={hue(LOAD_HUE)}
      until={LOAD_S}
      every={0.5}
      most={most}
      least={0}
      step={100}
      unit=" %"
      line={line}
      bare={dashed}
      now={now}
    />
  );
}

const TRICK = { width: 340, height: 214, left: 40, right: 328, top: 40, bottom: 176, most: 1.1, high: 2.5 } as const;
/** The damping ratios of real cars, as Mason's notes give them. */
const USUAL = [0.2, 0.4] as const;

/** Shaking and change of load on a rough road for every damper, each over its own least. */
export function TrickView({ ride }: { ride: Ride }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, bottom, most, high } = TRICK;
  const x = (z: number) => left + (z / most) * (right - left);
  const y = (v: number) => bottom - ((v - 1) / (high - 1)) * (bottom - top);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.shockabsorber.trick.${key}`, o);
  // The damper with a ratio of one.
  const full = 1 / ratio({ ...ride, damper_nsm: 1 });
  const curve = (f: (ride: Ride, c: number) => number) =>
    Array.from({ length: 221 }, (_, i) => (i * most) / 220)
      .filter((z) => z > 0)
      .map((z): [number, number] => [z, f(ride, z * full)])
      .filter(([, v]) => v <= high)
      .map(([z, v]): [number, number] => [x(z), y(v)]);
  const least = [
    { key: "shake", hue: hue(BODY_HUE), z: comfortNsm(ride) / full, dash: undefined, f: shake, at: 14 },
    { key: "load", hue: hue(LOAD_HUE), z: gripNsm(ride) / full, dash: "6 3", f: tyreLoad, at: 28 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.shockabsorber.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(USUAL[0])}
        y={top}
        width={x(USUAL[1]) - x(USUAL[0])}
        height={bottom - top}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <g fontSize={10} className="fill-current">
        {[1, 1.5, 2, 2.5].map((v) => (
          <g key={v}>
            <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 1 ? 0.7 : 0.2} />
            <text x={left - 5} y={y(v) + 3} textAnchor="end">
              {`${formatNumber(v, 1, locale)}×`}
            </text>
          </g>
        ))}
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((z) => (
          <text key={z} x={x(z)} y={bottom + 14} textAnchor="middle">
            {formatNumber(z, 1, locale)}
          </text>
        ))}
        <text x={x(0.42)} y={top + 14}>
          {w("usual")}
        </text>
        <text x={right} y={bottom + 29} textAnchor="end">
          {w("axis")}
        </text>
      </g>
      {least.map((l) => (
        <g key={l.key}>
          <polyline points={points(curve(l.f))} fill="none" stroke={l.hue} strokeWidth={2.2} strokeDasharray={l.dash} />
          <circle cx={x(l.z)} cy={y(1)} r={4.5} fill={l.hue} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
          <line
            x1={left}
            y1={l.at - 3}
            x2={left + 20}
            y2={l.at - 3}
            stroke={l.hue}
            strokeWidth={2.5}
            strokeDasharray={l.dash}
          />
          <text x={left + 26} y={l.at} fontSize={10} className="fill-current">
            {w(l.key, { z: formatNumber(l.z, 2, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
