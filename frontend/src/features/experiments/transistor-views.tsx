/**
 * The drawings of the transistor's page: `SceneView` (one cut open, with its lamp), `PairView`
 * (two on one input), `LoadChart`, `CurveChart` and `SeepChart`.
 *
 * Apart from `transistor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 * Every number drawn is the port's (`simulate/transistor.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  K_A_V2,
  LOW_THRESHOLD_V,
  MOST_GATE_V,
  PAIR_V,
  ROOM_K,
  SUPPLY_V,
  THRESHOLD_V,
  TYPICAL_SWING_V,
  carrierPlace,
  channelV,
  currentA,
  leftShare,
  pair,
  swingV,
  type PairFigures,
  type Setup,
  type TransistorFigures,
} from "./simulate/transistor";
import { STAGE, VIEW_FRAME } from "./stage";

const ELECTRON_HUE = 0;
const GATE_HUE = 1;
const LAMP_HUE = 2;
/** The furthest a gate here is above the threshold. */
const MOST_OVER = MOST_GATE_V - THRESHOLD_V;

const SCENE = { width: 560, height: 290 };
/** The silicon's face, the channel's two ends, and how deep it is drawn per volt. */
const FACE = 160;
const CHANNEL = { from: 210, to: 350, perVolt: 11 };
const MOST_DOTS = 16;

/** The channel as the gate forms it: deep where the gate draws strongly, and its electrons. */
function Channel({ over, drain, clock }: { over: number; drain: number; clock: number }) {
  const hue = useChartHue();
  if (over <= 0) return null;
  const long = CHANNEL.to - CHANNEL.from;
  const depth = (place: number) => CHANNEL.perVolt * channelV(over, drain, place);
  const under = Array.from({ length: 41 }, (_, i) => 1 - i / 40).map(
    (place) => `L${(CHANNEL.from + long * place).toFixed(1)},${(FACE + depth(place)).toFixed(1)}`,
  );
  // As many dots as there is charge: the mean of what the gate draws, over the most.
  const mean = Array.from({ length: 20 }, (_, i) => channelV(over, drain, (i + 0.5) / 20)).reduce((a, b) => a + b) / 20;
  const dots = Math.max(1, Math.round((MOST_DOTS * mean) / MOST_OVER));
  return (
    <g data-testid="channel">
      <path
        d={`M${CHANNEL.from},${FACE} L${CHANNEL.to},${FACE} ${under.join(" ")} Z`}
        fill={hue(ELECTRON_HUE)}
        fillOpacity={0.35}
      />
      {Array.from({ length: dots }, (_, i) => {
        const place = carrierPlace(over, drain, ((i + 0.5) / dots + clock) % 1);
        return (
          <circle
            key={i}
            cx={CHANNEL.from + long * place}
            cy={FACE + 3 + Math.max(0, depth(place) - 6) * ((i * 0.618) % 1)}
            r={3}
            fill={hue(ELECTRON_HUE)}
          />
        );
      })}
    </g>
  );
}

/** The plate, its insulator, and a plus for every piece of its charge. */
function Gate({ gate }: { gate: number }) {
  const hue = useChartHue();
  const pluses = Math.round((10 * gate) / MOST_GATE_V);
  return (
    <g>
      <rect x={200} y={148} width={160} height={12} fill={hue(GATE_HUE)} fillOpacity={0.3} />
      <rect x={200} y={130} width={160} height={18} className="fill-current" fillOpacity={0.25} stroke="currentColor" />
      <g stroke="currentColor" strokeWidth={1.8}>
        {Array.from({ length: pluses }, (_, i) => {
          const x = 280 + (i - (pluses - 1) / 2) * 15;
          return <path key={i} d={`M${x - 3.5},139 H${x + 3.5} M${x},135.5 V142.5`} />;
        })}
      </g>
    </g>
  );
}

/** The lamp in the drain's circuit, as bright as its share of the most this page can give it. */
function Lamp({ watt }: { watt: number }) {
  const hue = useChartHue();
  const bright = Math.sqrt(Math.min(1, watt / 0.5));
  return (
    <g>
      {bright > 0 && <circle cx={500} cy={96} r={18 + 12 * bright} fill={hue(LAMP_HUE)} fillOpacity={0.3 * bright} />}
      <circle
        cx={500}
        cy={96}
        r={16}
        fill={hue(LAMP_HUE)}
        fillOpacity={0.9 * bright}
        stroke="currentColor"
        strokeWidth={2}
        data-testid="lamp"
      />
      <path d="M489,85 L511,107 M489,107 L511,85" stroke="currentColor" strokeWidth={1.6} />
    </g>
  );
}

/**
 * The transistor cut open: silicon with the source on the left and the drain on the right, the
 * insulator and the gate on it, the channel under the gate as deep as it is strong, its electrons;
 * at the drain the lamp and the supply. `clock` counts how far the electrons have come.
 */
export function SceneView({ setup, shown, clock }: { setup: Setup; shown: TransistorFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.transistor.scene.${key}`);
  const volt = (v: number, digits = 2) => `${formatNumber(v, digits, locale)} V`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.transistor.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={100}
        y={FACE}
        width={360}
        height={110}
        className="fill-current"
        fillOpacity={0.08}
        stroke="currentColor"
      />
      {[
        [130, s("source")],
        [350, s("drain")],
      ].map(([x, word]) => (
        <g key={x}>
          <rect
            x={Number(x)}
            y={FACE}
            width={80}
            height={46}
            className="fill-current"
            fillOpacity={0.16}
            stroke="currentColor"
          />
          <text x={Number(x) + 40} y={FACE + 28} fontSize={13} textAnchor="middle" className="fill-current">
            {word}
          </text>
        </g>
      ))}
      <text x={280} y={256} fontSize={13} textAnchor="middle" className="fill-current">
        {s("silicon")}
      </text>
      <Channel over={setup.gate_v - THRESHOLD_V} drain={shown.drain_v} clock={clock} />
      <Gate gate={setup.gate_v} />
      <g fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M170,152 V112 H60 V206" />
        <path d="M44,206 H76 M50,212 H70 M56,218 H64" />
        <path d="M280,130 V62" />
        <path d="M390,152 V96 H484" />
        <path d="M500,80 V48" />
      </g>
      <rect x={156} y={152} width={28} height={8} className="fill-current" />
      <rect x={376} y={152} width={28} height={8} className="fill-current" />
      <Lamp watt={shown.lamp_w} />
      <text x={280} y={34} fontSize={13} textAnchor="middle" className="fill-current">
        {s("gate")}
      </text>
      <text x={280} y={53} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {volt(setup.gate_v)}
      </text>
      <text x={500} y={40} fontSize={14} textAnchor="middle" className="fill-current">
        {`+${volt(setup.supply_v, 1)}`}
      </text>
      <text x={400} y={118} fontSize={14} className="fill-current">
        {volt(shown.drain_v)}
      </text>
      <text x={500} y={148} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(1000 * shown.current_a, 1, locale)} mA`}
      </text>
    </svg>
  );
}

/** One of the pair, standing: its plate at the left and its way, as wide as it is open. */
function Tap({ y, over }: { y: number; over: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const open = Math.max(0, Math.min(1, over / MOST_OVER));
  const word = open === 0 ? "shut" : over < PAIR_V / 2 - THRESHOLD_V + 0.1 ? "part" : "open";
  return (
    <g>
      <rect x={248} y={y} width={8} height={60} className="fill-current" fillOpacity={0.5} />
      <rect x={256} y={y} width={6} height={60} fill={hue(GATE_HUE)} fillOpacity={0.4} />
      <rect x={262} y={y} width={36} height={60} className="fill-current" fillOpacity={0.08} stroke="currentColor" />
      {open > 0 && <rect x={262} y={y} width={5 + 25 * open} height={60} fill={hue(ELECTRON_HUE)} fillOpacity={0.6} />}
      <text x={310} y={y + 34} fontSize={14} className="fill-current">
        {t(`experiments.transistor.scene.${word}`)}
      </text>
    </g>
  );
}

/** The pair on one input: the upper opens at a low voltage, the lower at a high one; the output
 *  between them as a column from naught to the supply. */
export function PairView({ input, shown }: { input: number; shown: PairFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.transistor.scene.${key}`);
  const volt = (v: number) => `${formatNumber(v, 2, locale)} V`;
  const high = (180 * shown.out_v) / PAIR_V;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.transistor.view_pair")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M280,30 V58 M280,118 V178 M280,238 V262" />
        <path d="M264,262 H296 M270,268 H290 M276,274 H284" />
        <path d="M248,88 H180 V208 H248 M180,148 H124" />
        <path d="M280,148 H410" />
      </g>
      <circle cx={280} cy={148} r={3.5} className="fill-current" />
      <circle cx={180} cy={148} r={3.5} className="fill-current" />
      <Tap y={58} over={PAIR_V - input - THRESHOLD_V} />
      <Tap y={178} over={input - THRESHOLD_V} />
      <text x={280} y={22} fontSize={14} textAnchor="middle" className="fill-current">
        {`+${formatNumber(PAIR_V, 1, locale)} V`}
      </text>
      <text x={66} y={138} fontSize={13} textAnchor="middle" className="fill-current">
        {s("input")}
      </text>
      <text x={66} y={160} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {volt(input)}
      </text>
      <text x={450} y={138} fontSize={13} textAnchor="middle" className="fill-current">
        {s("output")}
      </text>
      <text x={450} y={160} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {volt(shown.out_v)}
      </text>
      <rect
        x={506}
        y={238 - high}
        width={24}
        height={high}
        fill={hue(LAMP_HUE)}
        fillOpacity={0.8}
        data-testid="level"
      />
      <rect x={506} y={58} width={24} height={180} fill="none" stroke="currentColor" />
      {shown.through_a > 0 && (
        <text x={292} y={170} fontSize={13} className="fill-current">
          {`${formatNumber(1000 * shown.through_a, 1, locale)} mA`}
        </text>
      )}
    </svg>
  );
}

const CHART = { width: 340, height: 190, left: 34, right: 324, top: 24, base: 156 };

/** The two axes, their ends' numbers and words. */
function Axes({ most, end, up, along }: { most: string; end: string; up: string; along: string }) {
  const { left, right, top, base } = CHART;
  return (
    <g>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <text x={left - 4} y={top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {most}
      </text>
      <text x={right} y={base + 11} fontSize={9} textAnchor="end" className="fill-current">
        {end}
      </text>
      <text x={left} y={base + 11} fontSize={9} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={6} y={12} fontSize={9} className="fill-current">
        {up}
      </text>
      <text x={right} y={base + 26} fontSize={9} textAnchor="end" className="fill-current">
        {along}
      </text>
    </g>
  );
}

const polyline = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The gates whose curves stand faintly behind the one set. */
const FAMILY_V = [2.6, 2.8, 3.0, 3.2] as const;
const CHART_MA = 180;

/** What the transistor lets through at each voltage left to it, at the gate set and faintly at four
 *  others; the lamp's line, falling; where they meet, the point both agree on. */
export function LoadChart({ setup, shown }: { setup: Setup; shown: TransistorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.transistor.chart.${key}`);
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + (v / SUPPLY_V[1]) * (right - left);
  const y = (a: number) => base - (Math.min(1000 * a, CHART_MA) / CHART_MA) * (base - top);
  const curve = (gate: number) => {
    // Up to the chart's top only: a curve that leaves it ends there.
    const points = Array.from({ length: 161 }, (_, i) => (i * SUPPLY_V[1]) / 160)
      .map((v) => [v, currentA(gate, v)] as const)
      .filter(([, a]) => 1000 * a <= CHART_MA);
    return polyline(points.map(([v, a]) => [x(v), y(a)] as const));
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.transistor.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        most={formatNumber(CHART_MA, 0, locale)}
        end={formatNumber(SUPPLY_V[1], 0, locale)}
        up={c("axis_i")}
        along={c("axis_v")}
      />
      {FAMILY_V.map((gate) => (
        <g key={gate}>
          <polyline points={curve(gate)} fill="none" stroke={hue(ELECTRON_HUE)} strokeOpacity={0.55} />
          <text
            x={right}
            y={y((K_A_V2 / 2) * (gate - THRESHOLD_V) ** 2) - 3}
            fontSize={8}
            textAnchor="end"
            className="fill-current"
          >
            {`${formatNumber(gate, 1, locale)} V`}
          </text>
        </g>
      ))}
      <line
        x1={x(0)}
        y1={y(setup.supply_v / setup.load_ohm)}
        x2={x(setup.supply_v)}
        y2={base}
        stroke={hue(LAMP_HUE)}
        strokeWidth={2}
      />
      <polyline points={curve(setup.gate_v)} fill="none" stroke={hue(ELECTRON_HUE)} strokeWidth={2.4} />
      <circle cx={x(shown.drain_v)} cy={y(shown.current_a)} r={4.5} className="fill-current" />
    </svg>
  );
}

/** The most the pair lets straight through, at half the supply, A: the thin curve's height. */
const MOST_THROUGH_A = pair(PAIR_V / 2).through_a;

/** The pair's output over its input, and thin, on a scale of its own, the current straight through. */
export function CurveChart({ input, shown }: { input: number; shown: PairFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.transistor.curve.${key}`, o);
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + (v / PAIR_V) * (right - left);
  const y = (v: number) => base - (v / PAIR_V) * (base - top);
  // Hundredths of a volt: the fall at the half stands between two of them.
  const inputs = Array.from({ length: 501 }, (_, i) => i / 100);
  const [five, most] = [formatNumber(PAIR_V, 0, locale), formatNumber(1000 * MOST_THROUGH_A, 0, locale)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.transistor.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes most={five} end={five} up={c("axis_out")} along={c("axis_in")} />
      <polyline
        points={polyline(inputs.map((v) => [x(v), y((pair(v).through_a / MOST_THROUGH_A) * 2.5)] as const))}
        fill="none"
        stroke={hue(GATE_HUE)}
        strokeWidth={1.4}
      />
      <polyline
        points={polyline(inputs.map((v) => [x(v), y(pair(v).out_v)] as const))}
        fill="none"
        stroke={hue(LAMP_HUE)}
        strokeWidth={2.4}
      />
      <circle cx={x(input)} cy={y(shown.out_v)} r={4.5} className="fill-current" />
      <text x={x(2.7)} y={y(2.2)} fontSize={9} className="fill-current">
        {c("through", { ma: most })}
      </text>
    </svg>
  );
}

/** How far below the threshold the seep's chart goes, V, and its powers of ten. */
const SEEP = { volt: 0.5, powers: 9 } as const;

/** What is left of the threshold's current below it, each line of the grid a tenth of the one above:
 *  at best and as is typical, and where a chip's low threshold of 0.2 V leaves a gate at naught. */
export function SeepChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.transistor.trick.${key}`);
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + (v / SEEP.volt) * (right - left);
  const y = (share: number) => top - (Math.log10(share) / SEEP.powers) * (base - top);
  const lines = [
    { key: "typical", swing: TYPICAL_SWING_V, tone: LAMP_HUE },
    { key: "ideal", swing: swingV(ROOM_K), tone: ELECTRON_HUE },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.transistor.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: SEEP.powers }, (_, i) => y(10 ** -(i + 1))).map((at) => (
        <line key={at} x1={left} x2={right} y1={at} y2={at} stroke="currentColor" strokeOpacity={0.15} />
      ))}
      <Axes most="1" end={formatNumber(1000 * SEEP.volt, 0, locale)} up={c("axis_y")} along={c("axis_x")} />
      <line
        x1={x(LOW_THRESHOLD_V)}
        x2={x(LOW_THRESHOLD_V)}
        y1={top}
        y2={base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={x(LOW_THRESHOLD_V)} y={base + 11} fontSize={9} textAnchor="middle" className="fill-current">
        {formatNumber(1000 * LOW_THRESHOLD_V, 0, locale)}
      </text>
      {lines.map(({ key, swing, tone }) => (
        <g key={key}>
          <line
            x1={x(0)}
            y1={y(1)}
            x2={x(SEEP.volt)}
            y2={y(leftShare(SEEP.volt, swing))}
            stroke={hue(tone)}
            strokeWidth={2.2}
          />
          <circle cx={x(LOW_THRESHOLD_V)} cy={y(leftShare(LOW_THRESHOLD_V, swing))} r={4} fill={hue(tone)} />
        </g>
      ))}
      <text x={x(0.25)} y={y(10 ** -2.3)} fontSize={9} className="fill-current">
        {c("typical")}
      </text>
      <text x={x(0.19)} y={y(10 ** -5.6)} fontSize={9} textAnchor="end" className="fill-current">
        {c("ideal")}
      </text>
    </svg>
  );
}
