/**
 * The drawings of the page of the wind without a fan: `BlowerView`, `WindChart`, `TrickView`.
 *
 * Apart from `ionwind-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `ionwind-sections.tsx` the text below it. Every number drawn is the port's (`simulate/ionwind.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, GAPS_MM, VOLTAGES_KV, type Blower, type WindFigures } from "./simulate/ionwind";
import { STAGE, VIEW_FRAME } from "./stage";

const ION_HUE = 1;
const AIR_HUE = 2;
const FLAME = "#f2a33a";

/** A quantity that spans orders of magnitude, with as many digits as it can use. */
export function amountOf(value: number, locale: string): string {
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : value >= 0.095 || value === 0 ? 2 : 4;
  return formatNumber(value, digits, locale);
}

/** The scene in its own units: the grid's place, the electrodes' ends, the gap's width for 10 mm and a millimetre more. */
const SCENE = { width: 560, height: 256, grid: 300, top: 44, base: 212, near: 57, perMm: 1.7, candle: 408 };
/** The wires seen end on, one above the other. */
const WIRES = 8;
const ROWS = Array.from(
  { length: WIRES },
  (_, k) => SCENE.top + 10 + (k * (SCENE.base - SCENE.top - 20)) / (WIRES - 1),
);
/** The dots for the ions at the strongest push the sliders allow, N on a square metre, and at least so many. */
const IONS = { most: 40, least: 3, push: 8.1 };
/** The strokes of moving air, and how far they run. */
const STROKES = 21;
const RUN = { from: 16, to: 500 };

const share = (x: number) => x - Math.floor(x);

/** The candle behind the grid, its flame leaning by `lean` degrees. */
function Candle({ lean }: { lean: number }) {
  const { candle, base } = SCENE;
  return (
    <g>
      <rect x={candle - 9} y={140} width={18} height={base - 140 + 16} rx={2} className="fill-current" opacity={0.35} />
      <line x1={candle} y1={140} x2={candle} y2={131} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${candle},135 C${candle - 13},124 ${candle - 8},108 ${candle},86 C${candle + 8},108 ${candle + 13},124 ${candle},135 Z`}
        fill={FLAME}
        transform={`rotate(${lean.toFixed(2)} ${candle} 133)`}
      />
    </g>
  );
}

/**
 * The blower from the side: the thin wires end on, the earthed grid behind them, the ions on their way across, the air that
 * is dragged along and the candle it leans. `ions` and `air` are how far each has moved, in crossings.
 */
export function BlowerView({
  blower,
  shown,
  ions,
  air,
}: {
  blower: Blower;
  shown: WindFigures;
  ions: number;
  air: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { grid, top, base } = SCENE;
  const wide = SCENE.near + (blower.gap_mm - GAPS_MM[0]) * SCENE.perMm;
  const wires = grid - wide;
  const push = (shown.force_mn * 1e-3) / (blower.area_cm2 * 1e-4);
  const dots =
    shown.state === "wind" ? Math.min(IONS.most, Math.max(IONS.least, Math.round((IONS.most * push) / IONS.push))) : 0;
  const word = (x: number, y: number, text: string, anchor: "middle" | "end" = "middle") => (
    <text x={x} y={y} textAnchor={anchor} fontSize={15} className="fill-current">
      {text}
    </text>
  );
  const long = 8 + 10 * shown.wind_m_s;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ionwind.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.state === "wind" &&
        Array.from({ length: STROKES }, (_, k) => {
          const x = RUN.from + share(k * 0.618034 + air) * (RUN.to - RUN.from);
          const y = (ROWS[k % (WIRES - 1)] + ROWS[(k % (WIRES - 1)) + 1]) / 2;
          return (
            <line key={k} x1={x} y1={y} x2={x + long} y2={y} stroke={hue(AIR_HUE)} strokeWidth={2.5} opacity={0.6} />
          );
        })}
      <line x1={wires} y1={top} x2={wires} y2={base} stroke="currentColor" strokeOpacity={0.25} />
      {ROWS.map((y) => (
        <g key={y}>
          <circle cx={wires} cy={y} r={2.2} className="fill-current" />
          <circle cx={grid} cy={y} r={6} className="fill-current" opacity={0.7} />
        </g>
      ))}
      {Array.from({ length: dots }, (_, k) => (
        <circle
          key={k}
          cx={wires + 4 + share(k * 0.618034 + ions) * (wide - 12)}
          cy={top + 6 + share(k * 0.754878) * (base - top - 12)}
          r={3.2}
          fill={hue(ION_HUE)}
        />
      ))}
      {shown.state === "spark" && (
        <polyline
          points={[0, 0.2, 0.36, 0.55, 0.7, 0.86, 1]
            .map((s, i) => `${(wires + s * wide).toFixed(1)},${ROWS[3] + (i % 6 === 0 ? 0 : i % 2 ? 12 : -9)}`)
            .join(" ")}
          fill="none"
          stroke={hue(ION_HUE)}
          strokeWidth={3}
        />
      )}
      <Candle lean={shown.lean_deg} />
      {word(wires, 26, `${formatNumber(blower.voltage_kv, 1, locale)} kV`)}
      {word(grid + 6, 26, "0 kV")}
      <path d={`M${wires},222 v8 M${grid},222 v8 M${wires},226 H${grid}`} stroke="currentColor" fill="none" />
      {word((wires + grid) / 2, 246, `${formatNumber(blower.gap_mm, 0, locale)} mm`)}
      {word(546, 26, `${t("experiments.ionwind.play.wind_short")} ${amountOf(shown.wind_m_s, locale)} m/s`, "end")}
    </svg>
  );
}

/** The chart's frame, in its own units, and its highest wind, m/s. */
const CHART = { width: 320, height: 184, left: 30, right: 308, base: 154, top: 26, most: 4 };

/** The wind over the voltage for the gap and the onset as set, up to where it sparks (shaded), and the setting as a dot. */
export function WindChart({ blower, shown }: { blower: Blower; shown: WindFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.ionwind.chart.${key}`);
  const highest = VOLTAGES_KV[1];
  const end = Math.min(highest, shown.spark_kv);
  const x = (kv: number) => CHART.left + (kv / highest) * (CHART.right - CHART.left);
  const y = (wind: number) => CHART.base - (wind / CHART.most) * (CHART.base - CHART.top);
  const points = Array.from({ length: 61 }, (_, i) => (i * end) / 60)
    .map((kv) => `${x(kv).toFixed(1)},${y(figures({ ...blower, voltage_kv: kv }).wind_m_s).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ionwind.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {end < highest && (
        <>
          <rect
            x={x(end)}
            y={CHART.top}
            width={CHART.right - x(end)}
            height={CHART.base - CHART.top}
            className="fill-current"
            opacity={0.18}
          />
          <text x={CHART.right} y={15} fontSize={10} textAnchor="end" className="fill-current">
            {c("spark")}
          </text>
        </>
      )}
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polyline points={points} fill="none" stroke={hue(AIR_HUE)} strokeWidth={3} />
      <circle cx={x(blower.voltage_kv)} cy={y(shown.wind_m_s)} r={4.5} fill={hue(ION_HUE)} />
      <text x={6} y={15} fontSize={10} className="fill-current">
        {c("wind")}
      </text>
      {[0, 1, 2, 3, 4].map((wind) => (
        <text key={wind} x={CHART.left - 6} y={y(wind) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {wind}
        </text>
      ))}
      {[0, 10, 20, 30].map((kv) => (
        <text key={kv} x={x(kv)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {kv}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {c("voltage")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: a lane in air, a lane in a vacuum, from the wire to the grid. */
const TRICK = { width: 330, height: 176, from: 24, to: 306, air: 56, vacuum: 142 };
/** Where the ion hits molecules on its way, as shares of the gap, and where it is after equal times in a vacuum. */
const HITS = Array.from({ length: 11 }, (_, k) => (k + 1) / 12);
const FALLS = Array.from({ length: 6 }, (_, k) => (k / 5) ** 2);

/**
 * One ion's way across the same gap: in air it hits molecule after molecule and drives each a little on, in a vacuum it falls
 * faster and faster and hits only the grid. At the right how much push each has handed on, the vacuum's taken as one.
 */
export function TrickView({ shown }: { shown: WindFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.ionwind.trick.${key}`);
  const at = (s: number) => TRICK.from + s * (TRICK.to - TRICK.from);
  const zigzag = [0, ...HITS, 1].map((s, i, all) => {
    const side = i === 0 || i === all.length - 1 ? 0 : i % 2 ? -9 : 9;
    return [at(s), TRICK.air + side] as const;
  });
  const lane = (y: number, name: string, times: number) => (
    <g>
      <circle cx={TRICK.from - 6} cy={y} r={3} className="fill-current" />
      <circle cx={TRICK.to + 8} cy={y} r={8} className="fill-current" opacity={0.7} />
      <text x={12} y={y - 32} fontSize={11} className="fill-current">
        {name}
      </text>
      <text x={318} y={y - 32} fontSize={12} fontWeight={600} textAnchor="end" className="fill-current">
        {`${formatNumber(times, 0, locale)} ×`}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ionwind.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lane(TRICK.air, c("air"), shown.push_times ?? 0)}
      <polyline
        points={zigzag.map(([x, y]) => `${x.toFixed(1)},${y}`).join(" ")}
        fill="none"
        stroke={hue(ION_HUE)}
        strokeWidth={1.5}
      />
      {zigzag.slice(1, -1).map(([x, y], i) => {
        const molecule = y + (i % 2 ? 7 : -7);
        return (
          <g key={x}>
            <circle cx={x} cy={molecule} r={4} fill={hue(AIR_HUE)} />
            <line x1={x + 5} y1={molecule} x2={x + 15} y2={molecule} stroke={hue(AIR_HUE)} strokeWidth={2} />
          </g>
        );
      })}
      <circle cx={at(0.5)} cy={TRICK.air + 9} r={4} fill={hue(ION_HUE)} />
      <line x1={12} y1={88} x2={318} y2={88} stroke="currentColor" strokeOpacity={0.25} />
      {lane(TRICK.vacuum, c("vacuum"), 1)}
      <line
        x1={at(0)}
        y1={TRICK.vacuum}
        x2={at(1)}
        y2={TRICK.vacuum}
        stroke={hue(ION_HUE)}
        strokeWidth={1.5}
        strokeDasharray="3 4"
      />
      {FALLS.map((s) => (
        <circle key={s} cx={at(s)} cy={TRICK.vacuum} r={4} fill={hue(ION_HUE)} opacity={0.35 + 0.65 * s} />
      ))}
    </svg>
  );
}
