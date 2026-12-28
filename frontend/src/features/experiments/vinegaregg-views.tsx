/**
 * The drawings of the page of the egg without a shell: `EggView`, `ShellChart` and `SplitView`.
 *
 * Apart from `vinegaregg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `vinegaregg-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/vinegaregg.ts`); glass,
 * egg and balloon stand to one scale, the cut through the shell is magnified and not to scale, and the bubbles are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CHANGE_H,
  CHANGES,
  HOURS,
  moment,
  percentLeft,
  SHELL,
  split,
  type Moment,
  type Setup,
} from "./simulate/vinegaregg";
import { STAGE, VIEW_FRAME } from "./stage";

const SHELL_FILL = "rgb(222,178,138)";
const SKIN_FILL = "rgb(236,222,200)";
const VINEGAR_FILL = "rgb(226,204,112)";
const WHITE_FILL = "rgb(246,240,206)";
const YOLK_FILL = "rgb(236,164,44)";
const GAS_HUE = 1;

const VIEW = { width: 360, height: 300 } as const;
/** How many px of the drawing a centimetre is: glass, egg and balloon alike. */
const PX_CM = 9;
/** The glass, 6.6 cm across inside: its middle, its half width, its floor and its rim. */
const GLASS = { x: 82, half: 29.7, floor: 284, rim: 158 } as const;
/** The egg lying in it, 5.7 cm long and 4.3 cm high, and how much vinegar it pushes aside, cm³. */
const EGG = { rx: 25.6, ry: 19.4, cm3: 55 } as const;
const GLASS_CM2 = Math.PI * 3.3 ** 2;
/** The cut: from `left` to `right`; the skin lies at `skin`, the shell on it, at most `thickest` high, the egg white below down to `foot`. */
const CUT = { left: 186, right: 344, top: 14, skin: 140, white: 146, foot: 182, thickest: 100 } as const;
const MOST_BUBBLES = 14;
/** Where the rows that name the parts begin: left of the cut, for the longest of them. */
const ROWS_X = 170;
/** Where the first row lies: clear of the dashed line that leads to the cut. */
const ROWS_Y = 204;

/** How many bubbles are drawn: more, the more acid the vinegar still has; none before the start and none once the shell is gone. */
function bubblesOf(setup: Setup, now: Moment): number {
  if (setup.hours === 0 || now.left === 0 || now.strength < 0.05) return 0;
  return Math.min(MOST_BUBBLES, Math.max(1, Math.round(1.5 * now.strength)));
}

/** Where a bubble is on its way up, from 0 at the shell to 1 at the top: each at its own place, moving with the hours. */
const riseOf = (i: number, hours: number) => (i * 0.37 + hours * 0.11) % 1;

/** The glass with the egg in its vinegar, and the balloon over its rim that takes the gas. */
function Glass({ setup, now, bubbles }: { setup: Setup; now: Moment; bubbles: number }) {
  const hue = useChartHue();
  const { x, half, floor, rim } = GLASS;
  const level = floor - (PX_CM * (setup.vinegar_ml + EGG.cm3)) / GLASS_CM2;
  const middle = floor - EGG.ry;
  // A ball of the gas's volume; empty, it is a limp rag of rubber.
  const radius = Math.max(4, PX_CM * Math.cbrt((3 * 1000 * now.gas_l) / (4 * Math.PI)));
  const egg = { cx: x, cy: middle, rx: EGG.rx, ry: EGG.ry };
  return (
    <g>
      <rect x={x - half} y={level} width={2 * half} height={floor - level} fill={VINEGAR_FILL} fillOpacity={0.45} />
      <ellipse {...egg} fill={WHITE_FILL} />
      <circle cx={x} cy={middle} r={9} fill={YOLK_FILL} />
      <ellipse
        {...egg}
        fill={SHELL_FILL}
        fillOpacity={Math.min(1, 4 * now.left)}
        stroke="currentColor"
        data-testid="egg"
      />
      {Array.from({ length: bubbles }, (_, i) => (
        <circle
          key={i}
          cx={x - 22 + ((i * 17) % 45)}
          cy={floor - 2 * EGG.ry - riseOf(i, setup.hours) * (floor - 2 * EGG.ry - level)}
          r={1.6}
          fill="none"
          stroke="currentColor"
        />
      ))}
      <path
        d={`M${x - half},${rim} V${floor} H${x + half} V${rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d={`M${x - half},${rim + 5} V${rim} L${x - 5},${rim - 8} H${x + 5} L${x + half},${rim} V${rim + 5}`}
        fill={hue(GAS_HUE)}
        fillOpacity={0.35}
        stroke={hue(GAS_HUE)}
      />
      <circle
        cx={x}
        cy={rim - 8 - radius}
        r={radius}
        fill={hue(GAS_HUE)}
        fillOpacity={0.35}
        stroke={hue(GAS_HUE)}
        strokeWidth={1.5}
        data-testid="balloon"
      />
    </g>
  );
}

/** A piece of the shell from the side, much enlarged: vinegar, shell, skin, egg white. */
function Cut({ setup, now, bubbles }: { setup: Setup; now: Moment; bubbles: number }) {
  const { left, right, top, skin, white, foot, thickest } = CUT;
  const width = right - left;
  const surface = skin - (thickest * setup.shell_g * now.left) / SHELL[1];
  return (
    <g>
      <path
        d={`M107,260 L${left},${top} M107,270 L${left},${foot}`}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 3"
      />
      <rect x={left} y={top} width={width} height={surface - top} fill={VINEGAR_FILL} fillOpacity={0.45} />
      <rect x={left} y={surface} width={width} height={skin - surface} fill={SHELL_FILL} data-testid="shell" />
      <rect x={left} y={skin} width={width} height={white - skin} fill={SKIN_FILL} />
      <rect x={left} y={white} width={width} height={foot - white} fill={WHITE_FILL} />
      <path d={`M${left},${skin} H${right} M${left},${white} H${right}`} stroke="rgb(120,96,70)" />
      {Array.from({ length: bubbles }, (_, i) => (
        <circle
          key={i}
          cx={left + 10 + ((i * 53) % (width - 20))}
          cy={surface - 5 - riseOf(i, setup.hours) * (surface - top - 10)}
          r={3 + (i % 3)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <rect x={left} y={top} width={width} height={foot - top} fill="none" stroke="currentColor" />
    </g>
  );
}

/** An egg in vinegar under a balloon and, much enlarged, a piece of its shell, with what each part is. */
export function EggView({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.vinegaregg.scene.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const bubbles = bubblesOf(setup, now);
  const rows = [
    { key: "gas", fill: hue(GAS_HUE), text: s("gas", { gas: n(now.gas_l, 2) }) },
    { key: "vinegar", fill: VINEGAR_FILL, text: s("vinegar", { acid: n(now.strength, 1) }) },
    { key: "shell", fill: SHELL_FILL, text: s("shell", { left: n(percentLeft(now.left), 0) }) },
    { key: "skin", fill: SKIN_FILL, text: s("skin") },
    { key: "white", fill: WHITE_FILL, text: s("white") },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.vinegaregg.view_egg")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Glass setup={setup} now={now} bubbles={Math.ceil(bubbles / 2)} />
      <Cut setup={setup} now={now} bubbles={bubbles} />
      {rows.map(({ key, fill, text }, i) => (
        <g key={key}>
          <rect
            x={ROWS_X}
            y={ROWS_Y + 19 * i}
            width={18}
            height={12}
            fill={fill}
            fillOpacity={key === "gas" ? 0.35 : key === "vinegar" ? 0.45 : 1}
            stroke="currentColor"
          />
          <text x={ROWS_X + 25} y={ROWS_Y + 11 + 19 * i} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 278, left: 40, right: 344, top: 72, foot: 228 } as const;
const CURVE_STEPS = 120;
const LEFT_HUE = 0;
const chartX = (hours: number) => CHART.left + ((CHART.right - CHART.left) * hours) / HOURS[1];
const chartY = (share: number) => CHART.foot - (CHART.foot - CHART.top) * share;

/** How much of the shell is left over the hours, with the same vinegar throughout and with fresh vinegar after a day, and the hour now. */
export function ShellChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.vinegaregg.chart.${key}`);
  const curves = CHANGES.map((change) => {
    const chosen = change === setup.change;
    const points = Array.from({ length: CURVE_STEPS + 1 }, (_, i) => {
      const hours = (HOURS[1] * i) / CURVE_STEPS;
      return `${chartX(hours).toFixed(1)},${chartY(moment({ ...setup, change }, hours).left).toFixed(1)}`;
    });
    return { change, points: points.join(" "), width: chosen ? 3.5 : 2, dash: change === "day" ? "6 4" : undefined };
  });
  const here = moment(setup, setup.hours);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.vinegaregg.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ change, width, dash }, i) => (
        <g key={change}>
          <line
            x1={12}
            y1={14 + 20 * i}
            x2={40}
            y2={14 + 20 * i}
            stroke={hue(LEFT_HUE)}
            strokeWidth={width}
            strokeDasharray={dash}
          />
          <text x={48} y={18 + 20 * i} fontSize={13} className="fill-current">
            {w(change)}
          </text>
        </g>
      ))}
      <text x={8} y={58} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={chartY(share)}
            x2={CHART.right}
            y2={chartY(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(share) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={chartX(setup.hours)}
        y1={CHART.top}
        x2={chartX(setup.hours)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {curves.map(({ change, points, width, dash }) => (
        <polyline
          key={change}
          points={points}
          fill="none"
          stroke={hue(LEFT_HUE)}
          strokeWidth={width}
          strokeDasharray={dash}
        />
      ))}
      <circle cx={chartX(setup.hours)} cy={chartY(here.left)} r={4.5} fill={hue(LEFT_HUE)} />
      {[0, 1, 2, 3, 4, 5].map((day) => (
        <text
          key={day}
          x={chartX(day * CHANGE_H)}
          y={CHART.foot + 17}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(day * CHANGE_H, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const SPLIT = { width: 360, height: 154, left: 14, long: 332, top: 38, tall: 34, rows: 92 } as const;
const CALCIUM_HUE = 4;
const WATER_HUE = 2;

/** A shell's carbonate as one bar, cut by weight into what stays dissolved, what leaves as gas and what ends in water. */
export function SplitView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [calcium, gas, oxygen] = split();
  const parts = [
    { key: "calcium", share: calcium, from: 0, fill: hue(CALCIUM_HUE) },
    { key: "gas", share: gas, from: calcium, fill: hue(GAS_HUE) },
    { key: "oxygen", share: oxygen, from: calcium + gas, fill: hue(WATER_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SPLIT.width} ${SPLIT.height}`}
      role="img"
      aria-label={t("experiments.vinegaregg.view_split")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map(({ key, share, from, fill }, i) => (
        <g key={key}>
          <rect
            x={SPLIT.left + SPLIT.long * from}
            y={SPLIT.top}
            width={SPLIT.long * share}
            height={SPLIT.tall}
            fill={fill}
            stroke="currentColor"
          />
          <text
            x={SPLIT.left + SPLIT.long * (from + share / 2)}
            y={SPLIT.top - 9}
            fontSize={14}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </text>
          <rect x={SPLIT.left} y={SPLIT.rows + 19 * i} width={18} height={12} fill={fill} stroke="currentColor" />
          <text x={SPLIT.left + 26} y={SPLIT.rows + 11 + 19 * i} fontSize={13} className="fill-current">
            {t(`experiments.vinegaregg.split.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
