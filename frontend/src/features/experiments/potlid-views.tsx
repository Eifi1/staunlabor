/**
 * The drawings of the lid's page: `PotsView`, `HobChart` and `KeepChart`.
 *
 * Apart from `potlid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `potlid-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/potlid.ts`), the pots and their
 * water are to scale; the steam and the hob's glow only say how much.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  END_MIN,
  HEAT_W,
  HOLD_C,
  losses,
  totalW,
  type PotNow,
  type PotlidFigures,
  type Setup,
} from "./simulate/potlid";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const OPEN_HUE = 1;
const LID_HUE = 0;
const GLOW = "rgb(220,60,20)";
const STEEL = "rgb(150,158,168)";

/** The water's temperature as text: rounded down to the tenth while it still rises, so that it never reads as reached before it is. */
export function warmth(pot: PotNow, hold_c: number, locale: string): string {
  const shown = pot.water_c < hold_c ? Math.floor(10 * pot.water_c) / 10 : hold_c;
  return formatNumber(shown, 1, locale);
}

const VIEW = { width: 360, height: 294 } as const;
/** The pots' middles, the hob's top, and how many units a centimetre takes. */
const POT = { open: 92, covered: 268, foot: 212, per_cm: 5, wall: 3 } as const;
/** Where the three wisps of steam rise, in the pot's width from its middle. */
const WISPS = [-0.3, 0, 0.3] as const;

/** One pot on its hob: steam above, water inside, the hob's glow below, and what it has used and lost. */
function Pot({ setup, pot, lid }: { setup: Setup; pot: PotNow; lid: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, n?: string) => t(`experiments.potlid.scene.${key}`, { n });
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const middle = lid ? POT.covered : POT.open;
  const wide = setup.diameter_cm * POT.per_cm;
  const high = setup.height_cm * POT.per_cm;
  const left = middle - wide / 2;
  const rim = POT.foot - high;
  const litres = (Math.PI * setup.diameter_cm ** 2 * setup.height_cm) / 4000;
  const full = setup.fill_pct / 100 - pot.lost_g / 1000 / litres;
  const steam = lid ? 0 : losses(setup, pot.water_c, false).vapour / losses(setup, HOLD_C[1], false).vapour;
  const steel = { fill: "none", stroke: STEEL, strokeWidth: POT.wall } as const;
  return (
    <g textAnchor="middle">
      <text x={middle} y={19} fontSize={13} className="fill-current">
        {w(lid ? "covered" : "open")}
      </text>
      <text x={middle} y={39} fontSize={16} fontWeight={700} className="fill-current">
        {`${warmth(pot, setup.hold_c, locale)}\u00a0°C`}
      </text>
      <rect
        x={left}
        y={POT.foot - full * high}
        width={wide}
        height={full * high}
        fill={hue(WATER_HUE)}
        fillOpacity={0.5}
      />
      {steam > 0.02 &&
        WISPS.map((at) => (
          <path
            key={at}
            d={`M${middle + at * wide},${rim - 4} q-7,-7 0,-14 t0,-14`}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5 + 4 * steam}
            strokeOpacity={0.25 + 0.55 * steam}
            strokeLinecap="round"
          />
        ))}
      <path d={`M${left},${rim} V${POT.foot} H${left + wide} V${rim}`} {...steel} />
      <path d={`M${left},${rim + 14} h-10 M${left + wide},${rim + 14} h10`} {...steel} strokeWidth={5} />
      {lid && (
        <g>
          <path d={`M${left - 4},${rim - 2} Q${middle},${rim - 20} ${left + wide + 4},${rim - 2} Z`} fill={STEEL} />
          <circle cx={middle} cy={rim - 15} r={5} fill={STEEL} stroke="currentColor" />
        </g>
      )}
      <rect
        x={left - 4}
        y={POT.foot + 3}
        width={wide + 8}
        height={8}
        rx={3}
        fill={GLOW}
        fillOpacity={0.12 + 0.88 * Math.sqrt(pot.heat_w / HEAT_W[1])}
        stroke="currentColor"
      />
      <text x={middle} y={242} fontSize={16} fontWeight={700} className="fill-current">
        {`${n(pot.heat_w)}\u00a0W`}
      </text>
      <text x={middle} y={262} fontSize={13} className="fill-current">
        {w("used", n(pot.heat_wh))}
      </text>
      <text x={middle} y={281} fontSize={13} className="fill-current">
        {w("lost", n(pot.lost_g))}
      </text>
    </g>
  );
}

/** Two equal pots on two equal hobs, one with a lid: how warm, what the hob gives now, what it has given and what has evaporated. */
export function PotsView({ setup, shown }: { setup: Setup; shown: PotlidFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.potlid.view_pots")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Pot setup={setup} pot={shown.open} lid={false} />
      <Pot setup={setup} pot={shown.covered} lid />
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 46, right: 346, top: 62, foot: 212 } as const;
const wattsY = (value: number, most: number) => CHART.foot - ((CHART.foot - CHART.top) * value) / most;
/** Where the legend's entries stand: two in a row. */
const ROWS = [
  [12, 20],
  [190, 20],
  [12, 41],
] as const;
/** The steps between two ticks, W: the finest that divides the axis into five at most. */
const TICK_STEPS = [25, 50, 100, 200, 250, 500] as const;

interface Entry {
  text: string;
  hue: number;
  dash?: string;
  area?: boolean;
}

/** A chart of watts: its axes with their ticks, its legend, and what is drawn in it. */
function Chart({
  label,
  most,
  ticks,
  x,
  axis,
  legend,
  children,
}: {
  label: string;
  most: number;
  ticks: readonly number[];
  x: (value: number) => number;
  axis: string;
  legend: readonly Entry[];
  children: ReactNode;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const step = TICK_STEPS.find((s) => most / s <= 5) ?? 500;
  const watts = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {watts.map((value) => (
        <g key={value}>
          <line
            x1={CHART.left}
            y1={wattsY(value, most)}
            x2={CHART.right}
            y2={wattsY(value, most)}
            stroke="currentColor"
            strokeOpacity={value === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={wattsY(value, most) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(value, 0, locale)}
          </text>
        </g>
      ))}
      {children}
      {legend.map(({ text, hue: colour, dash, area }, i) => (
        <g key={text}>
          <line
            x1={ROWS[i][0]}
            y1={ROWS[i][1] - 4}
            x2={ROWS[i][0] + 24}
            y2={ROWS[i][1] - 4}
            stroke={hue(colour)}
            strokeWidth={area ? 11 : 3}
            strokeOpacity={area ? 0.3 : 1}
            strokeDasharray={dash}
          />
          <text x={ROWS[i][0] + 31} y={ROWS[i][1]} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {ticks.map((value) => (
        <g key={value}>
          <line x1={x(value)} y1={CHART.foot} x2={x(value)} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={x(value)} y={CHART.foot + 19} fontSize={13} textAnchor="middle" className="fill-current">
            {value}
          </text>
        </g>
      ))}
      <text x={196} y={CHART.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {axis}
      </text>
    </svg>
  );
}

const minutesX = (minutes: number) => CHART.left + ((CHART.right - CHART.left) * minutes) / END_MIN;
const LID_DASH = "7 4";

/** What each hob gives over the ninety minutes: all it has, then only what the pot loses; and the clock's time now. */
export function HobChart({ setup, shown }: { setup: Setup; shown: PotlidFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.potlid.${key}`);
  const most = 1.05 * setup.heat_w;
  const line = (pot: PotNow, keeps: number) => {
    const full = `${minutesX(0)},${wattsY(setup.heat_w, most)}`;
    const until = minutesX(pot.reach_s === null ? END_MIN : pot.reach_s / 60).toFixed(1);
    const last =
      pot.reach_s === null ? "" : ` ${until},${wattsY(keeps, most)} ${minutesX(END_MIN)},${wattsY(keeps, most)}`;
    return `${full} ${until},${wattsY(setup.heat_w, most)}${last}`;
  };
  const now = minutesX(setup.minutes);
  return (
    <Chart
      label={w("view_hob")}
      most={most}
      ticks={[0, 30, 60, 90]}
      x={minutesX}
      axis={w("chart.axis_time")}
      legend={[
        { text: w("scene.open"), hue: OPEN_HUE },
        { text: w("scene.covered"), hue: LID_HUE, dash: LID_DASH },
      ]}
    >
      <line x1={now} y1={CHART.top} x2={now} y2={CHART.foot} stroke="currentColor" strokeOpacity={0.6} />
      <polyline
        points={line(shown.open, totalW(shown.open_losses))}
        fill="none"
        stroke={hue(OPEN_HUE)}
        strokeWidth={3}
      />
      <polyline
        points={line(shown.covered, totalW(shown.covered_losses))}
        fill="none"
        stroke={hue(LID_HUE)}
        strokeWidth={3}
        strokeDasharray={LID_DASH}
      />
    </Chart>
  );
}

const degreesX = (c: number) => CHART.left + ((CHART.right - CHART.left) * (c - HOLD_C[0])) / (HOLD_C[1] - HOLD_C[0]);
/** Every other degree from 40 to 98. */
const DEGREES = Array.from({ length: 30 }, (_, k) => HOLD_C[0] + 2 * k);

/** What the reader's pot needs at each temperature, open and covered, and how much of it the open one loses with its vapour. */
export function KeepChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.potlid.${key}`);
  const open = DEGREES.map((c) => losses(setup, c, false));
  const covered = DEGREES.map((c) => totalW(losses(setup, c, true)));
  const most = 1.05 * totalW(open[open.length - 1]);
  const points = (values: readonly number[]) =>
    values.map((value, k) => `${degreesX(DEGREES[k]).toFixed(1)},${wattsY(value, most).toFixed(1)}`).join(" ");
  const totals = open.map(totalW);
  // The vapour's share lies under the open pot's line, down to what is left without it.
  const rest = open.map((lost, k) => totals[k] - lost.vapour);
  const area = `${points(totals)} ${points(rest).split(" ").reverse().join(" ")}`;
  const now = degreesX(setup.hold_c);
  return (
    <Chart
      label={w("view_keep")}
      most={most}
      ticks={[40, 60, 80, 90]}
      x={degreesX}
      axis={w("chart.axis_water")}
      legend={[
        { text: w("scene.open"), hue: OPEN_HUE },
        { text: w("scene.covered"), hue: LID_HUE, dash: LID_DASH },
        { text: w("chart.vapour"), hue: WATER_HUE, area: true },
      ]}
    >
      <polygon points={area} fill={hue(WATER_HUE)} fillOpacity={0.3} />
      <polyline points={points(totals)} fill="none" stroke={hue(OPEN_HUE)} strokeWidth={3} />
      <polyline points={points(covered)} fill="none" stroke={hue(LID_HUE)} strokeWidth={3} strokeDasharray={LID_DASH} />
      <line x1={now} y1={CHART.top} x2={now} y2={CHART.foot} stroke="currentColor" strokeOpacity={0.6} />
    </Chart>
  );
}
