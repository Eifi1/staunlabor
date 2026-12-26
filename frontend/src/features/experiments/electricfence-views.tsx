/**
 * The drawings of the electric fence's page: `FenceScene` (the energizer, the wire, whoever touches it, the way back
 * through the ground), `CurrentChart` (the current of one pulse, or of two, over fractions of a millisecond) and `ChargeChart`
 * (the charge that has flowed against the line from which fibrillation sets in, from a microsecond to ten seconds).
 *
 * Apart from `electricfence-page.tsx` (the size limits): the page holds the state and the play, `electricfence-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/electricfence.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { chargeMc, currentA, figures, lineMc, socketMc, type Fence } from "./simulate/electricfence";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
const path = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const SCENE = { width: 360, height: 222, ground: 180, back: 200, wire: 100, end: 214, body: 262 } as const;
/** For this share of a second the drawing shows the pulse, far longer than it lasts. */
const FLASH = 0.2;

/** The posts, their insulators, the ground and the rod in it. */
function Meadow() {
  const { ground, wire } = SCENE;
  return (
    <g stroke="currentColor">
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} strokeOpacity={0.6} strokeWidth={1.5} />
      {[136, 202].map((x) => (
        <g key={x}>
          <line x1={x} y1={wire - 12} x2={x} y2={ground} strokeWidth={5} strokeOpacity={0.35} />
          <circle cx={x} cy={wire} r={5} fill="var(--bg-surface)" />
        </g>
      ))}
      <line x1={40} y1={164} x2={40} y2={208} strokeWidth={4} strokeOpacity={0.7} />
    </g>
  );
}

/** Someone beside the wire, a hand on it or not. */
function Person({ touching }: { touching: boolean }) {
  const { body, ground, wire, end } = SCENE;
  const arm: Point[] = touching
    ? [
        [body, 88],
        [240, 97],
        [end, wire],
      ]
    : [
        [body, 88],
        [253, 110],
        [252, 128],
      ];
  return (
    <g stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <circle cx={body} cy={62} r={10} strokeWidth={3} />
      <polyline
        points={path([
          [body, 75],
          [body, 130],
          [251, ground - 3],
        ])}
      />
      <line x1={body} y1={130} x2={273} y2={ground - 3} />
      <polyline
        points={path([
          [body, 88],
          [271, 110],
          [272, 128],
        ])}
      />
      <polyline points={path(arm)} data-testid={touching ? "hand-on" : "hand-off"} />
    </g>
  );
}

/** The energizer, its capacitor filling for a second and emptied by the pulse. */
function Energizer({ filled, colour }: { filled: number; colour: string }) {
  const { t } = useTranslation();
  const high = 34 * filled;
  return (
    <g>
      <rect x={10} y={110} width={86} height={54} rx={5} fill="var(--bg-surface)" stroke="currentColor" />
      <rect x={22} y={154 - high} width={20} height={high} fill={colour} fillOpacity={0.7} />
      <rect x={22} y={120} width={20} height={34} fill="none" stroke="currentColor" />
      <polyline points="70,120 62,138 72,138 64,154" fill="none" stroke="currentColor" strokeWidth={2.4} />
      <text x={10} y={101} fontSize={11} className="fill-current">
        {t("experiments.electricfence.scene.device")}
      </text>
    </g>
  );
}

/** The fence from the side. `phase` is how much of the second since the last pulse has gone, 0 to 1. */
export function FenceScene({ fence, touching, phase }: { fence: Fence; touching: boolean; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(0);
  const { width, height, ground, back, wire, end, body } = SCENE;
  const { peak_a, touched_kv } = figures(fence);
  const lit = phase < FLASH;
  const p = (key: string, value?: string) => t(`experiments.electricfence.scene.${key}`, { v: value });
  const live: Point[] = [
    [96, 124],
    [112, 124],
    [112, wire],
    [end, wire],
  ];
  const through: Point[] = [
    [end, wire],
    [240, 97],
    [body, 88],
    [body, 130],
    [251, ground],
    [251, back],
    [40, back],
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.electricfence.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Meadow />
      <Energizer filled={phase} colour={colour} />
      <polyline points={path(live)} fill="none" stroke="currentColor" strokeWidth={2} />
      <Person touching={touching} />
      {touching && (
        <polyline
          points={path([
            [251, ground],
            [251, back],
            [40, back],
          ])}
          fill="none"
          stroke="currentColor"
          strokeDasharray="5 4"
          strokeOpacity={0.6}
        />
      )}
      {lit && (
        <g fill="none" stroke={colour} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" data-testid="pulse">
          <polyline points={path(live)} />
          {touching && <polyline points={path(through)} strokeOpacity={0.85} />}
        </g>
      )}
      <text x={162} y={80} fontSize={12} textAnchor="middle" className="fill-current">
        {p("volts", formatNumber(touching ? touched_kv : fence.voltage_kv, 1, locale))}
      </text>
      <text x={350} y={32} fontSize={12} textAnchor="end" className="fill-current">
        {touching ? p("amps", formatNumber(peak_a, 1, locale)) : p("none")}
      </text>
      <text x={50} y={194} fontSize={11} className="fill-current">
        {p("rod")}
      </text>
      {touching && (
        <text x={190} y={215} fontSize={11} textAnchor="middle" className="fill-current">
          {p("back")}
        </text>
      )}
    </svg>
  );
}

/** What the lines of a chart mean: a stroke of each one's colour and its name. */
export function LineKey({ names }: { names: readonly { name: string; colour: string; dashed?: boolean }[] }) {
  return (
    <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      {names.map(({ name, colour, dashed }) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <svg aria-hidden width={22} height={6} className="shrink-0">
            <line x1={0} y1={3} x2={22} y2={3} stroke={colour} strokeWidth={3} strokeDasharray={dashed ? "5 3" : ""} />
          </svg>
          {name}
        </span>
      ))}
    </span>
  );
}

const PULSE = { width: 360, height: 186, left: 40, right: 350, top: 32, foot: 144 } as const;

/** The time the axis is long, ms: five time constants or more, a round number. */
function windowMs(longest: number): number {
  const least = 5 * longest;
  const ten = 10 ** Math.floor(Math.log10(least));
  return ten * ([1, 2, 5].find((n) => n * ten >= least) ?? 10);
}

/** The current through the body over one pulse, its surface the charge; the mains' beside it where asked. */
export function CurrentChart({
  fences,
  label,
  mains = false,
}: {
  fences: readonly Fence[];
  label: string;
  mains?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, foot } = PULSE;
  const shown = fences.map(figures);
  const most = Math.max(...shown.map((f) => f.peak_a));
  const long = windowMs(Math.max(...shown.map((f) => f.tau_ms)));
  const x = (ms: number) => left + ((right - left) * ms) / long;
  const y = (amps: number) => foot - ((foot - top) * amps) / most;
  const socket = shown[0].socket_ma / 1000;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <text x={8} y={17} fontSize={11.5} className="fill-current">
        {t("experiments.electricfence.chart.current")}
      </text>
      {[0, most / 2, most].map((amps) => (
        <g key={amps}>
          <line x1={left} y1={y(amps)} x2={right} y2={y(amps)} stroke="currentColor" strokeOpacity={amps ? 0.2 : 0.6} />
          <text x={left - 5} y={y(amps) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(amps, amps ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {[0, long / 2, long].map((ms, i) => (
        <text
          key={ms}
          x={x(ms)}
          y={foot + 15}
          fontSize={11}
          textAnchor={(["start", "middle", "end"] as const)[i]}
          className="fill-current"
        >
          {formatNumber(ms, ms ? 2 : 0, locale)}
        </text>
      ))}
      {fences.map((fence, i) => {
        const course = Array.from({ length: 101 }, (_, k): Point => {
          const at = long * (k / 100) ** 2;
          return [x(at), y(currentA(fence, at))];
        });
        return (
          <g key={`${fence.voltage_kv} ${fence.energy_j} ${fence.body_ohm}`}>
            <polygon points={path([[left, foot], ...course, [right, foot]])} fill={hue(i)} fillOpacity={0.22} />
            <polyline
              points={path([[left, foot], ...course])}
              fill="none"
              stroke={hue(i)}
              strokeWidth={2.4}
              strokeDasharray={i ? "6 3" : undefined}
              strokeLinejoin="round"
            />
          </g>
        );
      })}
      {mains && (
        <>
          <line
            x1={left}
            y1={y(socket)}
            x2={right}
            y2={y(socket)}
            stroke={hue(1)}
            strokeWidth={2}
            strokeDasharray="6 3"
          />
          <text x={right - 2} y={y(socket) - 7} fontSize={11} textAnchor="end" className="fill-current">
            {t("experiments.electricfence.chart.socket_a", { v: formatNumber(socket, 2, locale) })}
          </text>
        </>
      )}
      <text x={(left + right) / 2} y={foot + 33} fontSize={11.5} textAnchor="middle" className="fill-current">
        {t("experiments.electricfence.chart.ms")}
      </text>
    </svg>
  );
}

const CHARGE = { width: 360, height: 236, left: 44, right: 350, top: 28, foot: 192 } as const;
/** The axes' ends as powers of ten: ms and mC. */
const TIMES = [-3, 4] as const;
const CHARGES = [-2, 3] as const;
/** The next pulse: a fence's charge is drawn up to it, ms. */
const NEXT_MS = 1000;
const TICKS_MS = [
  [0.001, "1 µs"],
  [1, "1 ms"],
  [1000, "1 s"],
] as const;

/** The charge that has flowed since the touch, both axes in powers of ten: the pulse levels off, the mains go on. */
export function ChargeChart({ fence }: { fence: Fence }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, foot } = CHARGE;
  const x = (ms: number) => left + ((right - left) * (Math.log10(ms) - TIMES[0])) / (TIMES[1] - TIMES[0]);
  const y = (mc: number) => foot - ((foot - top) * (Math.log10(mc) - CHARGES[0])) / (CHARGES[1] - CHARGES[0]);
  const course = (charge: (ms: number) => number, last: number): Point[] =>
    Array.from({ length: 281 }, (_, k) => 10 ** (TIMES[0] + k / 40))
      .filter((ms) => ms <= last * 1.0001 && charge(ms) >= 10 ** CHARGES[0] && charge(ms) <= 10 ** CHARGES[1])
      .map((ms) => [x(ms), y(charge(ms))]);
  const { socket_ms } = figures(fence);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.electricfence.view_charge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11.5} className="fill-current">
        {t("experiments.electricfence.chart.charge")}
      </text>
      {[0.01, 1, 100].map((mc) => (
        <g key={mc}>
          <line x1={left} y1={y(mc)} x2={right} y2={y(mc)} stroke="currentColor" strokeOpacity={mc < 0.1 ? 0.6 : 0.2} />
          <text x={left - 5} y={y(mc) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(mc, mc < 0.1 ? 2 : 0, locale)}
          </text>
        </g>
      ))}
      {TICKS_MS.map(([ms, name]) => (
        <g key={name}>
          <line x1={x(ms)} y1={top} x2={x(ms)} y2={foot} stroke="currentColor" strokeOpacity={0.15} />
          <text x={x(ms)} y={foot + 15} fontSize={11} textAnchor="middle" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <polyline points={path(course(lineMc, 1e4))} fill="none" stroke="currentColor" strokeWidth={3.4} />
      <polyline
        points={path(course(socketMc, 1e4))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2.4}
        strokeDasharray="6 3"
      />
      <polyline
        points={path(course((ms) => chargeMc(fence, ms), NEXT_MS))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.8}
      />
      <circle cx={x(socket_ms)} cy={y(socketMc(socket_ms))} r={4.5} fill={hue(1)} />
      <text
        x={x(socket_ms) - 8}
        y={y(socketMc(socket_ms)) - 9}
        fontSize={11.5}
        textAnchor="end"
        className="fill-current"
      >
        {formatNumber(socket_ms / 1000, 2, locale)}
        {"\u00a0s"}
      </text>
      <text x={(left + right) / 2} y={foot + 34} fontSize={11.5} textAnchor="middle" className="fill-current">
        {t("experiments.electricfence.chart.since")}
      </text>
    </svg>
  );
}
