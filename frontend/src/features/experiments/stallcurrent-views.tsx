/**
 * The drawings of the blocked motor's page: `MotorView`, `SpeedChart` and `WarmChart`.
 *
 * Apart from `stallcurrent-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `stallcurrent-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/stallcurrent.ts`);
 * the motor's shape is drawn freely, and the drum turns a hundred times slower than the motor.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COLD,
  figures,
  LIMIT_C,
  ROOM_C,
  run,
  VOLTS,
  type Heat,
  type MotorFigures,
  type Setup,
} from "./simulate/stallcurrent";
import { STAGE, VIEW_FRAME } from "./stage";

const STEEL = "rgb(150,158,168)";
const SHINE = "rgb(206,212,220)";
const DARK = "rgb(84,92,104)";
const BACK_HUE = 0;
const REST_HUE = 1;

/** The winding's colour, from copper at the room's temperature to a glaring red at the limit. */
function windingColour(c: number): string {
  const share = Math.min(1, Math.max(0, (c - ROOM_C) / (LIMIT_C - ROOM_C)));
  const mix = (from: number, to: number) => Math.round(from + (to - from) * share);
  return `rgb(${mix(170, 240)},${mix(108, 30)},${mix(66, 20)})`;
}

const VIEW = { width: 360, height: 280 } as const;
/** The bar that stands for the supply's voltage, twelve volts wide, and the one for the winding's temperature. */
const BAR = { left: 14, wide: 332, y: 198, high: 16 } as const;
const WARM = { left: 66, wide: 220, y: 259, high: 11 } as const;
const DRUM = { x: 236, wide: 34, middle: 90, radius: 44 } as const;
const MARKS = 6;

/** The drum on the shaft, seen from the side, its marks passing as it turns; and the two jaws that hold it. */
function Drum({ turn, held }: { turn: number; held: boolean }) {
  const jaw = held ? 0 : 14;
  const top = DRUM.middle - DRUM.radius;
  const foot = DRUM.middle + DRUM.radius;
  return (
    <g>
      <rect x={204} y={84} width={32} height={12} fill={SHINE} stroke="currentColor" />
      <rect x={DRUM.x} y={top} width={DRUM.wide} height={2 * DRUM.radius} rx={3} fill={STEEL} stroke="currentColor" />
      {Array.from({ length: MARKS }, (_, i) => {
        const angle = 2 * Math.PI * (turn + i / MARKS);
        const facing = Math.cos(angle);
        if (facing <= 0.05) return null;
        const high = 6 * facing;
        return (
          <rect
            key={i}
            x={DRUM.x + 1}
            y={DRUM.middle - (DRUM.radius - 4) * Math.sin(angle) - high / 2}
            width={DRUM.wide - 2}
            height={high}
            fill={DARK}
          />
        );
      })}
      <rect x={DRUM.x - 5} y={top - 16 - jaw} width={DRUM.wide + 10} height={16} rx={3} fill={DARK} />
      <rect x={DRUM.x - 5} y={foot + jaw} width={DRUM.wide + 10} height={16} rx={3} fill={DARK} />
    </g>
  );
}

/** The supply, the two wires with the current's dashes on them, and the motor cut open on its winding. */
function Circuit({ setup, shown, heat, flow }: { setup: Setup; shown: MotorFigures; heat: Heat; flow: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const wires = ["M36 62V40H124V56", "M124 124V150H36V118"];
  return (
    <g>
      {wires.map((wire) => (
        <g key={wire} fill="none">
          <path d={wire} stroke={DARK} strokeWidth={6} />
          <path
            d={wire}
            stroke={hue(REST_HUE)}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray="3 13"
            strokeDashoffset={-(flow % 16)}
          />
        </g>
      ))}
      <rect
        x={8}
        y={62}
        width={58}
        height={56}
        rx={4}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={37} y={95} fontSize={14} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${n(setup.volts, 1)}\u00a0V`}
      </text>
      <text x={80} y={27} fontSize={16} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${n(shown.current_a, 2)}\u00a0A`}
      </text>
      <rect x={84} y={56} width={120} height={68} rx={8} fill={STEEL} stroke="currentColor" />
      <rect x={98} y={66} width={92} height={48} rx={3} fill={DARK} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={101 + 10 * i} y={68} width={7} height={44} rx={3} fill={windingColour(heat.winding_c)} />
      ))}
      <text x={144} y={171} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.stallcurrent.scene.winding", { n: n(heat.winding_c, 0) })}
      </text>
    </g>
  );
}

/** Where the supply's voltage goes: the motor's own takes its part away, the rest drives the current. */
function VoltageBar({ shown }: { shown: MotorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 1, locale);
  const width = (volts: number) => (BAR.wide * volts) / VOLTS[1];
  const rows = [
    { key: "back", hue: BACK_HUE, volts: shown.back_v, y: 231 },
    { key: "rest", hue: REST_HUE, volts: shown.rest_v, y: 249 },
  ];
  return (
    <g>
      <rect x={BAR.left} y={BAR.y} width={width(shown.back_v)} height={BAR.high} fill={hue(BACK_HUE)} />
      <rect
        x={BAR.left + width(shown.back_v)}
        y={BAR.y}
        width={width(shown.rest_v)}
        height={BAR.high}
        fill={hue(REST_HUE)}
      />
      <rect x={BAR.left} y={BAR.y} width={BAR.wide} height={BAR.high} fill="none" stroke="currentColor" />
      {rows.map((row) => (
        <g key={row.key}>
          <rect x={BAR.left} y={row.y - 10} width={14} height={11} fill={hue(row.hue)} />
          <text x={BAR.left + 21} y={row.y} fontSize={13} className="fill-current">
            {t(`experiments.stallcurrent.scene.${row.key}`, { n: n(row.volts) })}
          </text>
        </g>
      ))}
    </g>
  );
}

interface MotorViewProps {
  setup: Setup;
  shown: MotorFigures;
  heat: Heat;
  /** The drum's turns, and how far the wires' dashes have come. */
  turn: number;
  flow: number;
}

/** The motor on its supply, the voltage's two parts and the winding on its way to the limit. */
export function MotorView({ setup, shown, heat, turn, flow }: MotorViewProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.stallcurrent.${key}`);
  const share = (heat.winding_c - ROOM_C) / (LIMIT_C - ROOM_C);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={w("view_motor")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Circuit setup={setup} shown={shown} heat={heat} flow={flow} />
      <Drum turn={turn} held={setup.held} />
      <text x={282} y={88} fontSize={16} fontWeight={700} className="fill-current">
        {formatNumber(shown.speed_rpm, 0, locale)}
      </text>
      <text x={282} y={105} fontSize={13} className="fill-current">
        {w("rpm")}
      </text>
      <VoltageBar shown={shown} />
      <text x={BAR.left} y={WARM.y + 10} fontSize={13} className="fill-current">
        {`${ROOM_C}\u00a0°C`}
      </text>
      <rect
        x={WARM.left}
        y={WARM.y}
        width={WARM.wide * share}
        height={WARM.high}
        fill={windingColour(heat.winding_c)}
      />
      <rect x={WARM.left} y={WARM.y} width={WARM.wide} height={WARM.high} fill="none" stroke="currentColor" />
      <text x={BAR.left + BAR.wide} y={WARM.y + 10} fontSize={13} textAnchor="end" className="fill-current">
        {`${LIMIT_C}\u00a0°C`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 270, left: 34, right: 344, top: 68, foot: 224 } as const;
const MOST = { rpm: 5000, amps: 6, seconds: 10 } as const;
const along = (value: number, most: number) => CHART.left + ((CHART.right - CHART.left) * value) / most;
const above = (share: number) => CHART.foot - (CHART.foot - CHART.top) * share;

/** A chart's frame of numbers: lines across with their values at the left, ticks below, the words of the axis under them. */
function Axes({
  across,
  below,
  axis,
}: {
  across: { share: number; text: string }[];
  below: { x: number; text: string }[];
  axis: string;
}) {
  return (
    <g>
      {across.map(({ share, text }) => (
        <g key={text}>
          <line
            x1={CHART.left}
            y1={above(share)}
            x2={CHART.right}
            y2={above(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={above(share) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {below.map(({ x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.foot} x2={x} y2={CHART.foot + 5} stroke="currentColor" />
          <text
            x={x}
            y={CHART.foot + 19}
            fontSize={13}
            textAnchor={x === CHART.right ? "end" : "middle"}
            className="fill-current"
          >
            {text}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {axis}
      </text>
    </g>
  );
}

/** A line of the legend above a chart. */
function Legend({ y, colour, dash, text }: { y: number; colour: string; dash?: string; text: string }) {
  return (
    <g>
      <line x1={12} y1={y - 4} x2={36} y2={y - 4} stroke={colour} strokeWidth={3} strokeDasharray={dash} />
      <text x={43} y={y} fontSize={13} className="fill-current">
        {text}
      </text>
    </g>
  );
}

/** The current at every speed, with the winding as warm as it is now; the motor's place on it, and what the winding bears for good. */
export function SpeedChart({
  setup,
  shown,
  heat,
  lasting,
}: {
  setup: Setup;
  shown: MotorFigures;
  heat: Heat;
  lasting: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.stallcurrent.chart.${key}`, values);
  // The line runs from the standing motor to the one that turns with no load.
  const idle = figures({ ...setup, held: false, load_mnm: 0 }, heat.winding_c);
  const y = (amps: number) => above(amps / MOST.amps);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stallcurrent.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend y={20} colour={hue(REST_HUE)} text={w("current")} />
      <Legend y={40} colour="currentColor" dash="5 4" text={w("lasting", { n: formatNumber(lasting, 2, locale) })} />
      <Axes
        across={[0, 2, 4, 6].map((amps) => ({ share: amps / MOST.amps, text: String(amps) }))}
        below={[0, 1000, 2000, 3000, 4000, 5000].map((rpm) => ({
          x: along(rpm, MOST.rpm),
          text: formatNumber(rpm, 0, locale),
        }))}
        axis={w("axis_speed")}
      />
      <line
        x1={CHART.left}
        y1={y(lasting)}
        x2={CHART.right}
        y2={y(lasting)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <line
        x1={CHART.left}
        y1={y(shown.stall_a)}
        x2={along(idle.speed_rpm, MOST.rpm)}
        y2={y(idle.current_a)}
        stroke={hue(REST_HUE)}
        strokeWidth={2.5}
      />
      <circle
        cx={along(shown.speed_rpm, MOST.rpm)}
        cy={y(shown.current_a)}
        r={6}
        fill={hue(REST_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}

const TURNING: Setup = { volts: 12, load_mnm: 10, held: false, seconds: 0 };
/** The three runs of the trick's chart: held on all the voltage, held on half of it, and turning. */
const RUNS = [
  { key: "held", hue: 1, dash: undefined, setup: { ...TURNING, held: true } },
  { key: "half", hue: 2, dash: "7 4", setup: { ...TURNING, volts: 6, held: true } },
  { key: "turning", hue: 0, dash: "2 3", setup: TURNING },
] as const;
const EVERY_S = 0.25;

/** The winding's temperatures over ten seconds from cold, up to the limit. */
function warming(setup: Setup): Heat[] {
  const points = [COLD];
  for (let i = 1; i <= MOST.seconds / EVERY_S; i += 1) {
    const next = run(setup, points[points.length - 1], EVERY_S);
    points.push(next);
    if (next.winding_c >= LIMIT_C) break;
  }
  return points;
}

/** How the winding warms in its first ten seconds: held on twelve volts, held on six, and turning. */
export function WarmChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.stallcurrent.warm.${key}`);
  const lines = useMemo(() => RUNS.map((row) => ({ ...row, points: warming(row.setup) })), []);
  const y = (c: number) => above(c / LIMIT_C);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stallcurrent.view_warm")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={[0, 25, 50, 75, 100].map((c) => ({ share: c / LIMIT_C, text: String(c) }))}
        below={[0, 2, 4, 6, 8, 10].map((s) => ({ x: along(s, MOST.seconds), text: String(s) }))}
        axis={w("axis")}
      />
      {lines.map((row, i) => (
        <g key={row.key}>
          <Legend y={18 + 18 * i} colour={hue(row.hue)} dash={row.dash} text={w(row.key)} />
          <polyline
            points={row.points
              .map((p) => `${along(p.seconds, MOST.seconds).toFixed(1)},${y(p.winding_c).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={hue(row.hue)}
            strokeWidth={2.5}
            strokeDasharray={row.dash}
          />
        </g>
      ))}
    </svg>
  );
}
