/**
 * The drawings of the cooler's page: `CombView` and `FinsChart`.
 *
 * Apart from `coolingfins-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `coolingfins-sections.tsx` the text below it, and this file the drawings. The comb is to scale, its glow is the port's temperature
 * (`simulate/coolingfins.ts`); the air's strokes move at the port's speed, slowed two hundred times.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { along, FINS, type CoolingfinsFigures, type Setup } from "./simulate/coolingfins";
import { STAGE, VIEW_FRAME } from "./stage";

const AIR_HUE = 0;
const FAN_HUE = 1;
const GLOW = "rgb(220,60,20)";
const METAL = "rgb(150,158,168)";

const VIEW = { width: 360, height: 268 } as const;
/** Units a millimetre, the two drawings' left edges, the comb's foot; the plate's side and thickness and the chip's width, mm. */
const COMB = { per_mm: 3.1, front: 12, above: 193, foot: 188, side_mm: 50, base_mm: 2, chip_mm: 12 } as const;
const SIDE = COMB.side_mm * COMB.per_mm;
/** How many times slower than in truth the air moves, and how far one of its strokes is from the next. */
const SLOWED = 200;
const STROKES = { on: 9, every: 24 } as const;
/** The glow is full this much above the air, K. */
const FULL_GLOW_K = 100;
const STOPS = [0, 0.25, 0.5, 0.75, 1] as const;

/** The air's flow or speed as text: two digits after the point where one would leave next to nothing. */
export const ofAir = (value: number, locale: string) => formatNumber(value, value < 1 ? 2 : 1, locale);

const glow = (warmerK: number) => Math.min(1, warmerK / FULL_GLOW_K);

/** The fins' left edges, mm from the plate's. */
const edges = (setup: Setup, gapMm: number) =>
  Array.from({ length: setup.fins }, (_, k) => k * (setup.thick_mm + gapMm));

/** The comb from the front, on its plate and chip: grey metal, the redder the warmer. */
function Front({ setup, shown }: { setup: Setup; shown: CoolingfinsFigures }) {
  const id = useId();
  const { front, foot, per_mm } = COMB;
  const high = setup.height_mm * per_mm;
  const wide = setup.thick_mm * per_mm;
  const chip = COMB.chip_mm * per_mm;
  const root = shown.warmer_k;
  const base = { x: front, y: foot, width: SIDE, height: COMB.base_mm * per_mm };
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={foot} x2={0} y2={foot - high}>
          {STOPS.map((share) => (
            <stop key={share} offset={share} stopColor={GLOW} stopOpacity={glow(root * along(shown.slender, share))} />
          ))}
        </linearGradient>
      </defs>
      {edges(setup, shown.gap_mm).map((mm) => {
        const fin = { x: front + mm * per_mm, y: foot - high, width: wide, height: high };
        return (
          <g key={mm}>
            <rect {...fin} fill={METAL} />
            <rect {...fin} fill={`url(#${id})`} />
          </g>
        );
      })}
      <rect {...base} fill={METAL} />
      <rect {...base} fill={GLOW} fillOpacity={glow(root)} />
      <rect x={front + (SIDE - chip) / 2} y={foot + base.height} width={chip} height={6} className="fill-current" />
    </g>
  );
}

/** The comb from above: the air's strokes run through the gaps, from the front edge to the back. */
function Above({ setup, shown, metres }: { setup: Setup; shown: CoolingfinsFigures; metres: number }) {
  const hue = useChartHue();
  const { above, foot, per_mm } = COMB;
  const top = foot - SIDE;
  const gap = shown.gap_mm * per_mm;
  const wide = setup.thick_mm * per_mm;
  const moved = ((metres * 1000 * per_mm) / SLOWED) % STROKES.every;
  return (
    <g>
      <rect x={above} y={top} width={SIDE} height={SIDE} fill={METAL} fillOpacity={0.2} />
      {edges(setup, shown.gap_mm).map((mm, k) => {
        const x = above + mm * per_mm;
        return (
          <g key={mm}>
            <rect x={x} y={top} width={wide} height={SIDE} fill={METAL} />
            <rect
              x={x}
              y={top}
              width={wide}
              height={SIDE}
              fill={GLOW}
              fillOpacity={glow(shown.warmer_k * along(shown.slender, 1))}
            />
            {k < setup.fins - 1 && (
              <line
                x1={x + wide + gap / 2}
                y1={foot + 10}
                x2={x + wide + gap / 2}
                y2={top}
                stroke={hue(AIR_HUE)}
                strokeWidth={Math.min(3, 0.7 * gap)}
                strokeDasharray={`${STROKES.on} ${STROKES.every - STROKES.on}`}
                strokeDashoffset={-moved}
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

/** The cooler from the front and from above, with the chip's heat, the plate's temperature and the air. */
export function CombView({ setup, shown, metres }: { setup: Setup; shown: CoolingfinsFigures; metres: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const w = (key: string, value?: string) => t(`experiments.coolingfins.scene.${key}`, { value });
  const left = COMB.front + SIDE / 2;
  const right = COMB.above + SIDE / 2;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.coolingfins.view_comb")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Front setup={setup} shown={shown} />
      <Above setup={setup} shown={shown} metres={metres} />
      <g textAnchor="middle" fontSize={13} className="fill-current">
        <text x={left} y={20}>
          {w("front")}
        </text>
        <text x={right} y={20}>
          {w("above")}
        </text>
        <text x={left} y={224} fontSize={16} fontWeight={700}>
          {`${n(shown.plate_c)}\u00a0°C`}
        </text>
        <text x={left} y={246}>
          {w("chip", n(setup.power_w))}
        </text>
        <text x={right} y={224} fontSize={16} fontWeight={700}>
          {`${ofAir(shown.flow_l_s, locale)}\u00a0L/s`}
        </text>
        <text x={right} y={246}>
          {w("speed", ofAir(shown.speed_m_s, locale))}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 46, right: 346, top: 58, foot: 212 } as const;
/** The chart ends at so many times the lowest temperature: a comb choked or nearly bare would flatten all the rest. */
const TALLEST = 5;
/** The steps between two ticks, K: the finest that divides the axis into five at most. */
const TICK_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500] as const;
const FIN_TICKS = [4, 10, 20, 30, 40] as const;
const STEADY_DASH = "7 4";
/** Where the two curves are named: one above the other. */
const LEGEND = [20, 41] as const;

const finsX = (fins: number) => CHART.left + ((CHART.right - CHART.left) * (fins - FINS[0])) / (FINS[1] - FINS[0]);

/** How much warmer than the air the plate gets with each number of fins: with the fan, and in a steady wind; and the reader's comb. */
export function FinsChart({
  setup,
  shown,
  fan,
  steady,
}: {
  setup: Setup;
  shown: CoolingfinsFigures;
  fan: readonly number[];
  steady: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.coolingfins.chart.${key}`);
  const most = TALLEST * Math.min(...fan);
  const y = (warmerK: number) => CHART.foot - ((CHART.foot - CHART.top) * warmerK) / most;
  const step = TICK_STEPS.find((s) => most / s <= 5) ?? 500;
  const points = (values: readonly number[]) =>
    values
      .flatMap((value, k) => (value <= most ? [`${finsX(FINS[0] + k).toFixed(1)},${y(value).toFixed(1)}`] : []))
      .join(" ");
  const curves = [
    { key: "fan", values: fan, stroke: hue(FAN_HUE), dash: undefined },
    { key: "steady", values: steady, stroke: hue(AIR_HUE), dash: STEADY_DASH },
  ];
  const at = finsX(setup.fins);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.coolingfins.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step).map((value) => (
        <g key={value}>
          <line
            x1={CHART.left}
            y1={y(value)}
            x2={CHART.right}
            y2={y(value)}
            stroke="currentColor"
            strokeOpacity={value === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(value) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(value, 0, locale)}
          </text>
        </g>
      ))}
      {FIN_TICKS.map((value) => (
        <g key={value}>
          <line x1={finsX(value)} y1={CHART.foot} x2={finsX(value)} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={finsX(value)} y={CHART.foot + 19} fontSize={13} textAnchor="middle" className="fill-current">
            {value}
          </text>
        </g>
      ))}
      {curves.map(({ key, values, stroke, dash }, i) => (
        <g key={key}>
          <polyline points={points(values)} fill="none" stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
          <line
            x1={12}
            y1={LEGEND[i] - 4}
            x2={36}
            y2={LEGEND[i] - 4}
            stroke={stroke}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={43} y={LEGEND[i]} fontSize={13} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      {shown.warmer_k <= most ? (
        <circle cx={at} cy={y(shown.warmer_k)} r={6} className="fill-current" />
      ) : (
        <path d={`M${at - 7},${CHART.top + 9} h14 L${at},${CHART.top - 3} Z`} className="fill-current" />
      )}
      <text x={CHART.width / 2} y={CHART.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis")}
      </text>
    </svg>
  );
}
