/**
 * The drawings of the pump without a motor: `SceneView` (the ram from the
 * side, the source, the drive pipe with its water moving, the two valves, the
 * air vessel and the pipe up to the tank, the head at the ram as a bar),
 * `BeatChart` (the water's speed at the ram over one beat) and `TrickView`
 * (the share of the water lifted over the tank's height, energy's bound and the
 * hammer's).
 *
 * Apart from `ram-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ram-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/ram.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G } from "./simulate/constants";
import { LIFT, OPEN, RUN, areaM2, figures, moment, type Moment, type Ram, type RamFigures } from "./simulate/ram";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER = "#7fb8e0";
const SPEED_HUE = 0;
const LIFT_HUE = 1;
const HEAD_HUE = 2;

/** The first beat's length, from rest: its rise, then the same lift and shut as every beat. */
export function firstBeatS(shown: RamFigures): number {
  return (shown.first_rise_s ?? 0) + shown.lift_s + shown.shut_s;
}

/** Where the drive pipe runs in the drawing: from the source's foot down to the ram. */
const PIPE = { x0: 74, y0: 60, x1: 226, y1: 204 } as const;
const PIPE_PX = Math.hypot(PIPE.x1 - PIPE.x0, PIPE.y1 - PIPE.y0);

/** The water in the drive pipe as dashes that move as far as it moved, back as well as on. */
function DrivePipe({ ram, now }: { ram: Ram; now: Moment }) {
  const moved = (now.lifted_m3 + now.wasted_m3) / areaM2(ram);
  const offset = -((moved * PIPE_PX) / ram.length_m) % 14;
  const line = { x1: PIPE.x0, y1: PIPE.y0, x2: PIPE.x1, y2: PIPE.y1 };
  return (
    <g>
      <line {...line} stroke="currentColor" strokeOpacity={0.35} strokeWidth={11} strokeLinecap="round" />
      <line {...line} stroke={WATER} strokeWidth={7} />
      <line
        {...line}
        stroke="#ffffff"
        strokeOpacity={0.8}
        strokeWidth={3}
        strokeDasharray="3 11"
        strokeDashoffset={offset}
      />
    </g>
  );
}

/** The ram: its body, the waste valve open or shut, the delivery valve, the air vessel and its water. */
function RamBody({ now }: { now: Moment }) {
  const { t } = useTranslation();
  const open = now.phase === OPEN || now.phase === RUN;
  const spurt = open && now.speed_m_s > 0 ? Math.min(1, now.speed_m_s / 2) : 0;
  return (
    <g>
      <rect
        x={222}
        y={196}
        width={52}
        height={18}
        rx={3}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <rect x={236} y={128} width={26} height={62} rx={12} fill="none" stroke="currentColor" />
      <rect x={237} y={160} width={24} height={29} fill={WATER} />
      <rect x={244} y={now.phase === LIFT ? 186 : 189} width={10} height={3} className="fill-current" />
      <rect x={276} y={open ? 204 : 196} width={12} height={3} className="fill-current" />
      <line x1={282} y1={open ? 204 : 196} x2={282} y2={open ? 214 : 206} stroke="currentColor" />
      {spurt > 0 && (
        <g stroke={WATER} strokeWidth={2} fill="none">
          <path d={`M276,200 q${-8 - 10 * spurt},${-14 * spurt} ${-14 - 14 * spurt},0`} />
          <path d={`M288,200 q${8 + 10 * spurt},${-14 * spurt} ${14 + 14 * spurt},0`} />
        </g>
      )}
      <text x={249} y={122} fontSize={8} textAnchor="middle" className="fill-current">
        {t("experiments.ram.scene.vessel")}
      </text>
      <text x={282} y={226} fontSize={8} textAnchor="middle" className="fill-current">
        {t("experiments.ram.scene.waste")}
      </text>
    </g>
  );
}

/** The head at the ram as a bar, to the highest tank's or the tank's; the tank's marked. */
function HeadBar({ ram, shown, now }: { ram: Ram; shown: RamFigures; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [x, top, foot] = [318, 96, 214];
  const most = Math.max(shown.ceiling_m, ram.delivery_m);
  const yOf = (m: number) => foot - (Math.max(0, m) / most) * (foot - top);
  return (
    <g>
      <rect x={x} y={top} width={10} height={foot - top} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <rect x={x} y={yOf(now.head_m)} width={10} height={foot - yOf(now.head_m)} fill={hue(HEAD_HUE)} />
      <line
        x1={x - 4}
        y1={yOf(ram.delivery_m)}
        x2={x + 14}
        y2={yOf(ram.delivery_m)}
        stroke="currentColor"
        strokeDasharray="3 2"
      />
      <text x={x + 5} y={top - 6} fontSize={8} textAnchor="middle" className="fill-current">
        {t("experiments.ram.scene.head", { m: formatNumber(now.head_m, 0, locale) })}
      </text>
    </g>
  );
}

/**
 * The ram from the side, not to scale: the source top left, its fall marked;
 * the drive pipe down to the ram, its water as moving dashes; the waste valve
 * spurting while open; the delivery valve under the air vessel; the pipe up to
 * the tank top right, its lift marked; the head at the ram as a bar with the
 * tank's head dashed; the beats and the water lifted so far.
 */
export function SceneView({ ram, shown, now }: { ram: Ram; shown: RamFigures; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const lifted = now.lifted_m3 * 1000;
  return (
    <svg
      viewBox="0 0 400 240"
      role="img"
      aria-label={t("experiments.ram.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={10} y={30} width={70} height={34} fill="none" stroke="currentColor" />
      <rect x={11} y={38} width={68} height={25} fill={WATER} />
      <text x={45} y={22} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.ram.scene.source")}
      </text>
      <line x1={22} y1={38} x2={22} y2={205} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="2 3" />
      <text x={26} y={150} fontSize={9} className="fill-current">
        {`${formatNumber(ram.supply_m, 1, locale)} m`}
      </text>
      <DrivePipe ram={ram} now={now} />
      <RamBody now={now} />
      <polyline points="262,170 290,170 290,64 344,64 344,50" fill="none" stroke={WATER} strokeWidth={3} />
      <rect x={338} y={20} width={52} height={30} fill="none" stroke="currentColor" />
      <rect x={339} y={34} width={50} height={15} fill={WATER} />
      <text x={364} y={14} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.ram.scene.tank")}
      </text>
      <line x1={392} y1={34} x2={392} y2={205} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="2 3" />
      <text x={388} y={120} fontSize={9} textAnchor="end" className="fill-current">
        {`${formatNumber(ram.delivery_m, 0, locale)} m`}
      </text>
      <HeadBar ram={ram} shown={shown} now={now} />
      <text x={150} y={92} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.ram.scene.speed", { v: formatNumber(now.speed_m_s, 2, locale) })}
      </text>
      <text x={388} y={80} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.ram.scene.lifted", { l: formatNumber(lifted, 2, locale) })}
      </text>
      <text x={200} y={236} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.ram.scene.beats", { n: formatNumber(now.beats, 0, locale) })}
      </text>
    </svg>
  );
}

/** About five round ticks from `low` to `high`. */
function ticks(low: number, high: number) {
  const raw = Math.max(high - low, 1e-9) / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const from = Math.floor(low / step) * step;
  const to = Math.ceil(high / step) * step;
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const marks = Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  return { from, to, digits, marks };
}

const CHART = { width: 400, height: 190, left: 40, right: 384, top: 16, foot: 156 };
const SAMPLES = 600;

/** The beat drawn: its start on the ram's clock, its length, the speeds sampled across it; where
 *  the valve never shuts, three of the rise's time constants from rest. */
function beatCurve(ram: Ram) {
  const shown = figures(ram);
  const start = shown.beats ? firstBeatS(shown) : 0;
  const span = shown.period_s ?? (3 * shown.top_m_s * ram.length_m) / (G * ram.supply_m);
  const times = Array.from({ length: SAMPLES + 1 }, (_, i) => (span * i) / SAMPLES);
  return { start, span, times, speeds: times.map((s) => moment(ram, start + Math.min(s, span * 0.99999)).speed_m_s) };
}

/**
 * Where in the drawn beat the ram is now. The first beat rises from rest, the
 * steady one from a back flow: from naught on the two run alike, so the first
 * beat's moment sits on the curve shifted by what the back flow takes.
 */
function dotAt(shown: RamFigures, curve: { start: number; span: number }, clock: number): number {
  if (!shown.beats) return Math.min(clock, curve.span);
  if (clock >= curve.start) return (clock - curve.start) % curve.span;
  return Math.min(clock + (shown.rise_s ?? 0) - (shown.first_rise_s ?? 0), curve.span);
}

/**
 * The water's speed at the ram over one beat, from the waste valve's opening:
 * rising, the valve's speed dashed; the waves' steps down while it is lifted,
 * that stretch shaded; a dot where the ram is now. Where the valve never shuts,
 * the speed from rest, levelling off below the dashed line.
 */
export function BeatChart({ ram, shown, now, clock }: { ram: Ram; shown: RamFigures; now: Moment; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = useMemo(() => beatCurve(ram), [ram]);
  const xAxis = ticks(0, curve.span);
  const yAxis = ticks(Math.min(0, ...curve.speeds), Math.max(ram.closing_m_s, ...curve.speeds) * 1.1);
  const xOf = (s: number) => CHART.left + (s / xAxis.to) * (CHART.right - CHART.left);
  const yOf = (v: number) => CHART.foot - ((v - yAxis.from) / (yAxis.to - yAxis.from)) * (CHART.foot - CHART.top);
  const line = curve.times.map((s, i) => `${xOf(s).toFixed(1)},${yOf(curve.speeds[i]).toFixed(1)}`).join(" ");
  const inBeat = dotAt(shown, curve, clock);
  const lift = shown.rise_s === null ? null : { from: xOf(shown.rise_s), to: xOf(shown.rise_s + shown.lift_s) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ram.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      // A chart, not a picture: on a phone it stays in the column (`phone-stage.ts`).
      data-no-dock
    >
      {lift && lift.to > lift.from && (
        <rect
          x={lift.from}
          y={CHART.top}
          width={lift.to - lift.from}
          height={CHART.foot - CHART.top}
          fill={hue(LIFT_HUE)}
          fillOpacity={0.18}
        />
      )}
      <line x1={CHART.left} y1={yOf(0)} x2={CHART.right} y2={yOf(0)} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.foot} stroke="currentColor" />
      {xAxis.marks.map((m) => (
        <text key={m} x={xOf(m)} y={CHART.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(m, xAxis.digits, locale)}
        </text>
      ))}
      {yAxis.marks.map((m) => (
        <text key={m} x={CHART.left - 4} y={yOf(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(m, yAxis.digits, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.ram.chart.axis_t")}
      </text>
      <text x={CHART.left + 4} y={CHART.top - 4} fontSize={9} className="fill-current">
        {t("experiments.ram.chart.axis_v")}
      </text>
      <line
        x1={CHART.left}
        y1={yOf(ram.closing_m_s)}
        x2={CHART.right}
        y2={yOf(ram.closing_m_s)}
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <text x={CHART.left + 4} y={yOf(ram.closing_m_s) - 4} fontSize={9} className="fill-current">
        {t("experiments.ram.chart.closing", { v: formatNumber(ram.closing_m_s, 2, locale) })}
      </text>
      <polyline points={line} fill="none" stroke={hue(SPEED_HUE)} strokeWidth={2} />
      <circle cx={xOf(inBeat)} cy={yOf(now.speed_m_s)} r={4} fill={hue(SPEED_HUE)} />
    </svg>
  );
}

/** The trick's tanks, from half a metre above the source to past the higher of the ceiling and the
 *  reader's tank, and the share each lifts. */
function trickCurve(ram: Ram) {
  const shown = figures(ram);
  const highest = Math.min(500, Math.max(shown.ceiling_m, ram.delivery_m) * 1.15);
  const lowest = ram.supply_m + 0.5;
  const heights = Array.from({ length: 121 }, (_, i) => lowest + ((highest - lowest) * i) / 120);
  const shares = heights.map((h) => (h < shown.ceiling_m ? figures({ ...ram, delivery_m: h }).share : 0));
  return { shown, highest, lowest, heights, shares };
}

const TRICK = { width: 320, height: 220, left: 44, right: 304, top: 14, foot: 186 };
/** The trick's share axis: powers of ten of a percent. */
const [LOG_LOW, LOG_HIGH] = [-1, 2];

/**
 * The trick: the share of the water from the source that reaches the tank,
 * over the tank's height, on a scale of powers of ten. Energy's bound, the fall
 * over the lift, dashed; the page's ram just under it, falling to naught at the
 * hammer's ceiling, a dashed upright; a dot at the reader's tank.
 */
export function TrickView({ ram }: { ram: Ram }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { shown, highest, lowest, heights, shares } = useMemo(() => trickCurve(ram), [ram]);
  const xOf = (h: number) => TRICK.left + (h / highest) * (TRICK.right - TRICK.left);
  const yOf = (share: number) =>
    TRICK.foot -
    ((Math.log10(Math.max(share * 100, 10 ** LOG_LOW)) - LOG_LOW) / (LOG_HIGH - LOG_LOW)) * (TRICK.foot - TRICK.top);
  const bound = heights.map((h) => `${xOf(h).toFixed(1)},${yOf(ram.supply_m / h).toFixed(1)}`).join(" ");
  const model = heights
    .map((h, i) => [h, shares[i]] as const)
    .filter(([h]) => h < shown.ceiling_m)
    .map(([h, share]) => `${xOf(h).toFixed(1)},${yOf(share).toFixed(1)}`)
    .join(" ");
  const xAxis = ticks(0, highest);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ram.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      {[-1, 0, 1, 2].map((p) => (
        <text
          key={p}
          x={TRICK.left - 4}
          y={yOf(10 ** p / 100) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(10 ** p, p < 0 ? 1 : 0, locale)}
        </text>
      ))}
      {xAxis.marks
        .filter((m) => m <= highest)
        .map((m) => (
          <text key={m} x={xOf(m)} y={TRICK.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(m, xAxis.digits, locale)}
          </text>
        ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.ram.trick.axis_h")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.ram.trick.axis_share")}
      </text>
      <polyline points={bound} fill="none" stroke="currentColor" strokeDasharray="5 4" />
      <text x={xOf(lowest) + 6} y={yOf(ram.supply_m / lowest) + 12} fontSize={9} className="fill-current">
        {t("experiments.ram.trick.energy")}
      </text>
      {shown.beats && <polyline points={model} fill="none" stroke={hue(SPEED_HUE)} strokeWidth={2} />}
      <line
        x1={xOf(shown.ceiling_m)}
        y1={TRICK.top}
        x2={xOf(shown.ceiling_m)}
        y2={TRICK.foot}
        stroke={hue(HEAD_HUE)}
        strokeDasharray="5 4"
      />
      <text x={xOf(shown.ceiling_m) - 4} y={TRICK.top + 10} fontSize={9} textAnchor="end" fill={hue(HEAD_HUE)}>
        {t("experiments.ram.trick.ceiling", { m: formatNumber(shown.ceiling_m, 1, locale) })}
      </text>
      {shown.beats && shown.share > 0 && (
        <>
          <circle cx={xOf(ram.delivery_m)} cy={yOf(shown.share)} r={4} fill={hue(SPEED_HUE)} />
          <text x={xOf(ram.delivery_m) + 7} y={yOf(shown.share) + 14} fontSize={9} fill={hue(SPEED_HUE)}>
            {t("experiments.ram.trick.here", { p: formatNumber(100 * shown.share, 2, locale) })}
          </text>
        </>
      )}
    </svg>
  );
}
