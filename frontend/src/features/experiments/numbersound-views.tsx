/**
 * The drawings of the steps that turn into music: `LadderView`, `ToneChart`, `WorthView`.
 *
 * The page (`numbersound-page.tsx`) holds the state and the play, `numbersound-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/numbersound.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RATE_HZ, TONE_HZ, toneNumber, type Setup } from "./simulate/numbersound";
import { STAGE, VIEW_FRAME } from "./stage";

const ON_HUE = 1;
const OUT_HUE = 0;
const OFF_HUE = 3;

/** The ladder in its own units: the first node beside the loudspeaker, the last at the far end, and the heights from the wire along
 *  the top down to the digits. */
const LADDER = {
  width: 420,
  height: 252,
  first: 126,
  span: 230,
  widest: 56,
  wire: 82,
  rung: 98,
  pivot: 142,
  contact: 164,
  high: 178,
  low: 194,
  digit: 224,
  worth: 242,
} as const;
const RUNG = { width: 12, height: 26 } as const;
/** How far the cone is drawn out at the reference voltage. */
const PUSH = 12;

/** A resistor standing on its wire from `top` to `bottom`. */
function Rung({ x, top, bottom, hue }: { x: number; top: number; bottom: number; hue?: string }) {
  const y = LADDER.rung;
  return (
    <g stroke={hue ?? "currentColor"} strokeWidth={hue ? 2.2 : 1.4} fill="none">
      <path d={`M${x},${top} V${y} M${x},${y + RUNG.height} V${bottom}`} />
      <rect x={x - RUNG.width / 2} y={y} width={RUNG.width} height={RUNG.height} />
    </g>
  );
}

/** One digit's switch: its lever on the reference voltage's rail for a 1, on ground for a 0. */
function DigitSwitch({ x, on }: { x: number; on: boolean }) {
  const hue = useChartHue();
  const { pivot, contact, high, low } = LADDER;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path d={`M${x - 8},${contact} V${high} M${x + 8},${contact} V${low}`} strokeOpacity={0.6} />
      <line
        x1={x}
        y1={pivot}
        x2={x + (on ? -8 : 8)}
        y2={contact}
        stroke={on ? hue(ON_HUE) : "currentColor"}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={x} cy={pivot} r={2.6} fill="currentColor" stroke="none" />
      <circle cx={x - 8} cy={high} r={2} fill="currentColor" stroke="none" />
      <circle cx={x + 8} cy={low} r={2} fill="currentColor" stroke="none" />
    </g>
  );
}

/** The loudspeaker at the ladder's near end, its cone pushed out as far as the voltage goes. */
function Speaker({ share }: { share: number }) {
  const hue = useChartHue();
  const { wire } = LADDER;
  const x = 50 - PUSH * share;
  return (
    <g>
      <path
        d={`M${x},${wire - 9} L${x - 20},${wire - 28} V${wire + 28} L${x},${wire + 9} Z`}
        fill={hue(OUT_HUE)}
        fillOpacity={0.35}
        stroke={hue(OUT_HUE)}
        strokeWidth={1.8}
      />
      <path d={`M${x},${wire} H56`} stroke={hue(OUT_HUE)} strokeWidth={6} />
      <rect x={54} y={wire - 15} width={12} height={30} rx={2} className="fill-current" fillOpacity={0.6} />
    </g>
  );
}

/** The rails under the switches, the reference voltage's and ground's, from the first switch to the far end. */
function Rails({ volts, end }: { volts: string; end: number }) {
  const { first, high, low } = LADDER;
  return (
    <g>
      <path d={`M${first - 14},${high} H${end - 16} M${first - 14},${low} H${end}`} stroke="currentColor" />
      <text x={first - 18} y={high + 3} fontSize={12} textAnchor="end" className="fill-current">
        {volts}
      </text>
      <text x={first - 18} y={low + 5} fontSize={12} textAnchor="end" className="fill-current">
        {"0\u00a0V"}
      </text>
    </g>
  );
}

/**
 * The ladder, the highest digit at the left beside the loudspeaker: a switch for each digit, up to its node through 2R, the nodes R
 * apart, the far end to ground through 2R. Below each switch its digit and what it is worth in the number. The top resistor stands
 * out, with its error, where it is off. The cone's way is drawn in proportion to the voltage, not to scale.
 */
export function LadderView({ setup, voltage }: { setup: Setup; voltage: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { bits, number, reference_v, off_pct } = setup;
  const { first, wire, pivot, low } = LADDER;
  const pitch = bits > 1 ? Math.min(LADDER.widest, LADDER.span / (bits - 1)) : 0;
  const nodes = Array.from({ length: bits }, (_, i) => ({ digit: bits - 1 - i, x: first + i * pitch }));
  const end = first + (bits - 1) * pitch + 32;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.numbersound.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={LADDER.width / 2} y={28} fontSize={18} fontWeight={600} textAnchor="middle" className="fill-current">
        {t("experiments.numbersound.scene.number", { number: String(number) })}
      </text>
      <Speaker share={voltage / reference_v} />
      <path d={`M66,${wire} H${end}`} stroke="currentColor" strokeWidth={1.4} />
      <text x={70} y={wire - 10} fontSize={14} fontWeight={600} className="fill-current">
        {`${n(voltage, 3)}\u00a0V`}
      </text>
      {nodes.slice(1).map(({ digit, x }) => (
        <g key={digit}>
          <rect
            x={x - pitch / 2 - 8}
            y={wire - 5}
            width={16}
            height={10}
            className="fill-surface"
            stroke="currentColor"
          />
          <text x={x - pitch / 2} y={wire - 10} fontSize={11} textAnchor="middle" className="fill-current">
            R
          </text>
        </g>
      ))}
      <Rails volts={`${n(reference_v, 1)}\u00a0V`} end={end} />
      {nodes.map(({ digit, x }, i) => {
        const on = ((number >> digit) & 1) === 1;
        return (
          <g key={digit}>
            <Rung x={x} top={wire} bottom={pivot} hue={i === 0 && off_pct !== 0 ? hue(OFF_HUE) : undefined} />
            <text x={x + 8} y={LADDER.rung + 17} fontSize={11} className="fill-current">
              2R
            </text>
            <DigitSwitch x={x} on={on} />
            <text
              x={x}
              y={LADDER.digit}
              fontSize={18}
              fontWeight={600}
              textAnchor="middle"
              className={on ? undefined : "fill-current"}
              fill={on ? hue(ON_HUE) : undefined}
            >
              {on ? 1 : 0}
            </text>
            <text x={x} y={LADDER.worth} fontSize={11} textAnchor="middle" className="fill-current">
              {2 ** digit}
            </text>
          </g>
        );
      })}
      <Rung x={end} top={wire} bottom={low} />
      <text x={end + 8} y={LADDER.rung + 17} fontSize={11} className="fill-current">
        2R
      </text>
      {off_pct !== 0 && (
        <text x={first - 10} y={LADDER.rung + 24} fontSize={12} textAnchor="end" className="fill-current">
          {`${off_pct > 0 ? "+" : ""}${n(off_pct, 1)}\u00a0%`}
        </text>
      )}
    </svg>
  );
}

/** The tone's chart in its own units, and how many numbers it shows: about two cycles. */
const CHART = { width: 420, height: 190, left: 40, right: 410, top: 26, base: 160 } as const;
const SHOWN = 50;
/** Up to this many voltages are drawn as lines. */
const MOST_LINES = 16;

/**
 * The tone as it leaves the ladder: each number's voltage held until the next, about two cycles, with the smooth tone it stands for
 * dashed. A dot marks the number on the switches while the tone runs; a number set by hand is a line across.
 */
export function ToneChart({
  setup,
  levels,
  at,
}: {
  setup: Setup;
  levels: readonly number[];
  /** The tone's number on the switches now, counted from the start; null for a number set by hand. */
  at: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { bits, reference_v } = setup;
  const from = at === null ? 0 : Math.floor(at / SHOWN) * SHOWN;
  const wide = (CHART.right - CHART.left) / SHOWN;
  const x = (k: number) => CHART.left + (k - from) * wide;
  const y = (volts: number) => CHART.base - (volts / reference_v) * (CHART.base - CHART.top);
  const steps = Array.from({ length: SHOWN }, (_, i) => {
    const height = y(levels[toneNumber(bits, from + i)]).toFixed(1);
    return `${i ? "L" : "M"}${x(from + i).toFixed(1)},${height} H${x(from + i + 1).toFixed(1)}`;
  }).join(" ");
  // A number stands for all heights within its step; the smooth tone is drawn half a step down, through the steps' middles.
  const smooth = Array.from({ length: 4 * SHOWN + 1 }, (_, i) => {
    const k = from + i / 4;
    const height = (1 + Math.sin((2 * Math.PI * TONE_HZ * k) / RATE_HZ)) / 2;
    return `${x(k).toFixed(1)},${y(reference_v * (height - 0.5 / 2 ** bits)).toFixed(1)}`;
  }).join(" ");
  const c = (key: string, values?: Record<string, string>) => t(`experiments.numbersound.chart.${key}`, values);
  const byHand = y(levels[setup.number]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.numbersound.view_tone")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {levels.length <= MOST_LINES &&
        levels.map((volts, i) => (
          <line
            key={i}
            x1={CHART.left}
            y1={y(volts)}
            x2={CHART.right}
            y2={y(volts)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
        ))}
      <path d={`M${CHART.left},${CHART.top - 4} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={CHART.left - 5} y={CHART.top + 5} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(reference_v, 1, locale)}
      </text>
      <text x={CHART.left - 5} y={CHART.base + 4} fontSize={11} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("axis_volts")}
      </text>
      <text x={CHART.right} y={CHART.height - 10} fontSize={11} textAnchor="end" className="fill-current">
        {c("axis_time", { numbers: String(SHOWN), ms: formatNumber((1000 * SHOWN) / RATE_HZ, 1, locale) })}
      </text>
      <polyline points={smooth} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeDasharray="3 3" />
      <path d={steps} fill="none" stroke={hue(OUT_HUE)} strokeWidth={1.8} />
      {at === null ? (
        <line x1={CHART.left} y1={byHand} x2={CHART.right} y2={byHand} stroke={hue(ON_HUE)} strokeWidth={2} />
      ) : (
        <circle cx={x(at + 0.5)} cy={y(levels[toneNumber(bits, at)])} r={4.5} fill={hue(ON_HUE)} />
      )}
    </svg>
  );
}

/** The trick's drawing in its own units: a bar for the highest of four switches and one for the three below it, a unit's width. */
const WORTH = { width: 420, height: 132, left: 24, unit: 46, bar: 30, upper: 34, lower: 88 } as const;

/**
 * What four switches are worth: the highest, 8, and under it the other three laid end to end, 4, 2 and 1, one step short of it. That
 * step, dashed, is the one from 0111 to 1000.
 */
export function WorthView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, unit, bar, upper, lower } = WORTH;
  const bars = [
    { worth: 8, from: 0, y: upper },
    { worth: 4, from: 0, y: lower },
    { worth: 2, from: 4, y: lower },
    { worth: 1, from: 6, y: lower },
  ];
  const w = (key: string) => t(`experiments.numbersound.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${WORTH.width} ${WORTH.height}`}
      role="img"
      aria-label={t("experiments.numbersound.view_worth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left} y={upper - 9} fontSize={12} className="fill-current">
        {w("alone")}
      </text>
      <text x={left} y={lower - 9} fontSize={12} className="fill-current">
        {w("others")}
      </text>
      {bars.map(({ worth, from, y }) => (
        <g key={worth}>
          <rect
            x={left + from * unit}
            y={y}
            width={worth * unit}
            height={bar}
            fill={hue(ON_HUE)}
            fillOpacity={0.2}
            stroke={hue(ON_HUE)}
            strokeWidth={1.5}
          />
          <text
            x={left + (from + worth / 2) * unit}
            y={y + bar / 2 + 5}
            fontSize={14}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {worth}
          </text>
        </g>
      ))}
      <rect
        x={left + 7 * unit}
        y={lower}
        width={unit}
        height={bar}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={left + 7.5 * unit} y={lower + bar / 2 + 5} fontSize={14} textAnchor="middle" className="fill-current">
        +1
      </text>
    </svg>
  );
}
