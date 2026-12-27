/**
 * The drawings of the page on a gas's limits: `RoomView`, `LimitsView`, `BurnableChart`. The page holds the state and the play,
 * `gaslimits-sections.tsx` the text below it. Every number is the port's (`simulate/gaslimits.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  burnablePct,
  exactPct,
  GASES,
  NAMES,
  SMELL_PART,
  type GasName,
  type LimitFigures,
  type Setup,
} from "./simulate/gaslimits";
import { STAGE, VIEW_FRAME } from "./stage";

const GAS_HUE = 1;
const OXYGEN_HUE = 0;
/** A gas flame's blue and the burnt gas behind it, the same in both themes. */
const FLAME = "rgb(58 124 255)";
const BURNT = "rgb(255 150 50)";

/** The room with its dots, and the tube with a sample of its air. */
const ROOM = { width: 360, height: 216, x: 34, y: 30, w: 208, h: 136, step: 8, columns: 25, rows: 16 } as const;
const TUBE = { middle: 302, half: 20, top: 46, foot: 162 } as const;
const DOTS = ROOM.columns * ROOM.rows;
/** Each dot's place in the order in which gas fills the room: evenly strewn, by two irrational shares. */
const RANKS = (() => {
  const key = (i: number) => ((i % ROOM.columns) * 0.7548776662 + Math.floor(i / ROOM.columns) * 0.569840291) % 1;
  const order = Array.from({ length: DOTS }, (_, i) => i).sort((a, b) => key(a) - key(b));
  const ranks = new Array<number>(DOTS).fill(0);
  order.forEach((dot, rank) => {
    ranks[dot] = rank;
  });
  return ranks;
})();

/** The room's air, a dot for every quarter of a percent: gas, oxygen and the rest. */
function Dots({ setup, shown }: { setup: Setup; shown: LimitFigures }) {
  const hue = useChartHue();
  const gas = Math.round((setup.share_pct * DOTS) / 100);
  const oxygen = Math.round((shown.oxygen_pct * DOTS) / 100);
  return RANKS.map((rank, i) => {
    const isGas = rank < gas;
    const isOxygen = rank >= DOTS - oxygen;
    return (
      <circle
        key={i}
        cx={ROOM.x + ROOM.step * (1 + (i % ROOM.columns))}
        cy={ROOM.y + ROOM.step * (1 + Math.floor(i / ROOM.columns))}
        r={isGas ? 3 : 2.2}
        fill={isGas ? hue(GAS_HUE) : isOxygen ? hue(OXYGEN_HUE) : "currentColor"}
        fillOpacity={isGas || isOxygen ? 1 : 0.25}
      />
    );
  });
}

/** A window in the left wall, and the fresh air through it while the room is aired. */
function OpenWindow({ airing }: { airing: boolean }) {
  return (
    <g fill="none" stroke="currentColor">
      <line x1={ROOM.x} y1={68} x2={ROOM.x} y2={118} stroke="var(--bg-surface-2)" strokeWidth={3} />
      <path d={`M${ROOM.x},68 L${ROOM.x - 14},82 M${ROOM.x},118 L${ROOM.x - 14},104`} strokeWidth={2} />
      {airing && <path d="M4,93 h22 m-6,-5 l6,5 l-6,5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

/** The tube a sample is lit in from below: a flame on its way up, or none. */
function Tube({ burns }: { burns: boolean }) {
  const { middle, half, top, foot } = TUBE;
  const [left, right, front] = [middle - half, middle + half, 98];
  return (
    <>
      {burns && (
        <>
          <path
            d={`M${left},${front} Q${middle},${front - 26} ${right},${front} V${foot - 12} Q${right},${foot} ${right - 12},${foot} H${left + 12} Q${left},${foot} ${left},${foot - 12} Z`}
            fill={BURNT}
            fillOpacity={0.3}
          />
          <path
            d={`M${left + 2},${front} Q${middle},${front - 26} ${right - 2},${front}`}
            fill="none"
            stroke={FLAME}
            strokeWidth={5}
            strokeLinecap="round"
          />
        </>
      )}
      <path
        d={`M${left},${top} V${foot - 12} Q${left},${foot} ${left + 12},${foot} H${right - 12} Q${right},${foot} ${right},${foot - 12} V${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      />
    </>
  );
}

/** A room and what its air is made of, and beside it a sample of that air in a tube: does a flame run through it? */
export function RoomView({ setup, shown, airing }: { setup: Setup; shown: LimitFigures; airing: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.gaslimits.scene.${key}`, values);
  const { x, y, w, h, width, height } = ROOM;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.gaslimits.view_room")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={x} y={19} fontSize={14} fontWeight={600} className="fill-current">
        {s("room", {
          room: formatNumber(setup.room_m3, 0, locale),
          litres: formatNumber(shown.litres, 0, locale),
        })}
      </text>
      <Dots setup={setup} shown={shown} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <OpenWindow airing={airing} />
      <Tube burns={shown.verdict === "burns"} />
      <g fontSize={12} className="fill-current">
        <text x={TUBE.middle} y={38} textAnchor="middle">
          {s("sample")}
        </text>
        <text x={TUBE.middle} y={182} textAnchor="middle" fontWeight={700}>
          {s(shown.verdict)}
        </text>
        {(["gas", "oxygen", "rest"] as const).map((part, i) => {
          const at = [x + 4, x + 54, x + 140][i];
          return (
            <g key={part}>
              <circle
                cx={at}
                cy={200}
                r={3}
                fill={part === "rest" ? "currentColor" : hue(part === "gas" ? GAS_HUE : OXYGEN_HUE)}
                fillOpacity={part === "rest" ? 0.35 : 1}
              />
              <text x={at + 8} y={204}>
                {s(part)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** The chart of the four gases: a logarithmic track from a tenth of a percent to pure gas. */
const LIMITS = { width: 360, height: 206, left: 88, right: 346, top: 24, row: 34, decades: 3 } as const;
const along = (pct: number) => LIMITS.left + ((LIMITS.right - LIMITS.left) * (Math.log10(pct) + 1)) / LIMITS.decades;

/** Four gases, each with the band in which it burns, pale before it where it has to be smelled; dashed the reader's share. */
export function LimitsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(GAS_HUE);
  const { width, height, left, right, top, row } = LIMITS;
  const base = top + row * NAMES.length;
  const here = along(setup.share_pct);
  const short = (pct: number) => formatNumber(pct, Number.isInteger(pct) ? 0 : 1, locale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.gaslimits.view_limits")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[0.1, 1, 10, 100].map((pct) => (
          <g key={pct}>
            <line x1={along(pct)} y1={top} x2={along(pct)} y2={base + 4} stroke="currentColor" strokeOpacity={0.2} />
            <text x={along(pct)} y={base + 18} textAnchor={pct === 100 ? "end" : "middle"}>
              {short(pct)}
            </text>
          </g>
        ))}
        <text x={width / 2} y={height - 8} textAnchor="middle">
          {t("experiments.gaslimits.limits.axis")}
        </text>
      </g>
      {NAMES.map((name, i) => {
        const { lower_pct: lower, upper_pct: upper } = GASES[name];
        const y = top + row * i;
        return (
          <g key={name}>
            <text
              x={left - 8}
              y={y + 25}
              fontSize={12}
              fontWeight={setup.gas === name ? 700 : 400}
              textAnchor="end"
              className="fill-current"
            >
              {t(`experiments.gaslimits.gases.${name}`)}
            </text>
            <rect
              x={along(lower / SMELL_PART)}
              y={y + 16}
              width={along(lower) - along(lower / SMELL_PART)}
              height={12}
              fill={hue}
              fillOpacity={0.25}
            />
            <rect x={along(lower)} y={y + 16} width={along(upper) - along(lower)} height={12} fill={hue} />
          </g>
        );
      })}
      <line x1={here} y1={top - 6} x2={here} y2={base} stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {NAMES.map((name, i) => {
          const { lower_pct: lower, upper_pct: upper } = GASES[name];
          const band = `${short(lower)}–${short(upper)}\u00a0%`;
          const middle = along(Math.sqrt(lower * upper));
          const wide = 6.6 * band.length;
          return (
            <g key={name}>
              {/* A ground of its own: the dashed line would stand between the figures. */}
              <rect
                x={middle - wide / 2}
                y={top + row * i + 1}
                width={wide}
                height={13}
                style={{ fill: "var(--bg-surface-2)" }}
              />
              <text x={middle} y={top + row * i + 12}>
                {band}
              </text>
            </g>
          );
        })}
        <text x={Math.min(right - 26, Math.max(left + 26, here))} y={13} fontWeight={600}>
          {t("experiments.gaslimits.limits.now")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 226, left: 36, right: 344, top: 32, foot: 180, most: 25, highest: 12 } as const;
const SHOWN_GAS: GasName = "methane";
const chartX = (pct: number) => CHART.left + ((CHART.right - CHART.left) * pct) / CHART.most;
const chartY = (pct: number) => CHART.foot - ((CHART.foot - CHART.top) * pct) / CHART.highest;

/** Methane: how much of it finds oxygen, over how much there is; the band in which a flame runs shaded. */
export function BurnableChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(GAS_HUE);
  const c = (key: string) => t(`experiments.gaslimits.chart.${key}`);
  const { width, height, left, right, top, foot, most } = CHART;
  const { lower_pct: lower, upper_pct: upper } = GASES[SHOWN_GAS];
  const exact = exactPct(SHOWN_GAS);
  const line = [0, exact, most].map((pct) => `${chartX(pct)},${chartY(burnablePct(SHOWN_GAS, pct))}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.gaslimits.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={chartX(lower)}
        y={top}
        width={chartX(upper) - chartX(lower)}
        height={foot - top}
        fill={hue}
        fillOpacity={0.18}
      />
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <polyline points={line} fill="none" stroke={hue} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={chartX(exact)} cy={chartY(exact)} r={4.5} fill={hue} />
      <g fontSize={12} className="fill-current">
        {[0, 5, 10].map((pct) => (
          <text key={pct} x={left - 6} y={chartY(pct) + 4} textAnchor="end">
            {pct}
          </text>
        ))}
        {[0, 5, 10, 15, 20, 25].map((pct) => (
          <text key={pct} x={chartX(pct)} y={foot + 17} textAnchor="middle">
            {pct}
          </text>
        ))}
        <text x={8} y={16}>
          {c("up")}
        </text>
        <text x={(left + right) / 2} y={height - 9} textAnchor="middle">
          {c("across")}
        </text>
        <text x={chartX(exact)} y={chartY(exact) - 10} textAnchor="middle" fontWeight={600}>
          {`${formatNumber(exact, 1, locale)}\u00a0%`}
        </text>
        <text x={chartX((lower + upper) / 2)} y={foot - 14} textAnchor="middle" fontWeight={600}>
          {c("burns")}
        </text>
      </g>
    </svg>
  );
}
