/**
 * The drawings of the page of the two wires that measure a glow: `FurnaceView`, `TableChart`, `TrickView`.
 *
 * Apart from `thermocouple-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `thermocouple-sections.tsx` the text below it. Every number drawn is the port's (`simulate/thermocouple.ts`), the
 * furnace's colour that of a black body at its temperature (`simulate/glow.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css } from "./simulate/colour";
import { DRAPER_K, screen } from "./simulate/glow";
import { ZERO_C } from "./simulate/thermal";
import { HOTS_C, figures, table, type Couple, type CoupleFigures, type Pair } from "./simulate/thermocouple";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two wires of each pair, as `experiments.thermocouple.metals` names them, and their hues. */
const WIRES: Record<Pair, { metals: [string, string]; hues: [number, number] }> = {
  k: { metals: ["nicr", "ni"], hues: [2, 4] },
  s: { metals: ["ptrh", "pt"], hues: [3, 5] },
  same: { metals: ["nicr", "nicr"], hues: [2, 2] },
};
const VOLT_HUE = 1;

/** The furnace is dark inside and the meter's display too, in either theme. */
const DARK = "#1b1917";
const PALE = "#e8ecf2";
const BRICK = "#8d7467";
/** At this temperature, K, the glow is drawn at its fullest; it begins at Draper's point. */
const FULL_K = 1273.15;

const SCENE = { width: 560, height: 236, tip: { x: 96, y: 115 }, upper: 98, lower: 132, block: 340, meter: 420 };

/** The furnace cut open with the joint in it, the two wires out to the terminal, copper from there to the meter. */
export function FurnaceView({
  couple,
  shown,
  counted,
}: {
  couple: Couple;
  shown: CoupleFigures;
  /** Whether the meter's second line has the cold end added. */
  counted: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { tip, upper, lower, block, meter } = SCENE;
  const { metals, hues } = WIRES[couple.pair];
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const kelvin = couple.hot_c + ZERO_C;
  const glow = Math.min(1, Math.max(0, (kelvin - DRAPER_K) / (FULL_K - DRAPER_K)));
  const reading = counted ? shown.read_c : shown.uncorrected_c;
  const word = (x: number, y: number, text: string, size = 14) => (
    <text x={x} y={y} textAnchor="middle" fontSize={size} className="fill-current">
      {text}
    </text>
  );
  const wires = [
    `M${tip.x},${tip.y} L${tip.x + 28},${upper} L${block},${upper}`,
    `M${tip.x},${tip.y} L${tip.x + 28},${lower} L${block},${lower}`,
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.thermocouple.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={14} y={30} width={168} height={170} rx={6} fill={BRICK} />
      <rect x={36} y={54} width={118} height={122} rx={4} fill={DARK} />
      <rect
        x={36}
        y={54}
        width={118}
        height={122}
        rx={4}
        fill={css(screen({ temperature_k: kelvin, law: "planck" }))}
        opacity={glow}
      />
      <rect x={150} y={upper - 7} width={32} height={lower - upper + 14} fill={DARK} />
      {wires.map((d, i) => (
        <g key={i} fill="none" strokeLinejoin="round">
          <path d={d} stroke={DARK} strokeWidth={8} />
          <path d={d} stroke={hue(hues[i])} strokeWidth={5} />
        </g>
      ))}
      <circle cx={tip.x} cy={tip.y} r={8} fill={PALE} stroke={DARK} strokeWidth={2} />
      <g stroke="currentColor" strokeWidth={2}>
        <line x1={block + 26} y1={upper} x2={meter} y2={upper} />
        <line x1={block + 26} y1={lower} x2={meter} y2={lower} />
      </g>
      <rect x={block} y={upper - 16} width={26} height={lower - upper + 32} rx={3} fill={BRICK} />
      <circle cx={block + 13} cy={upper} r={5} fill={PALE} stroke={DARK} />
      <circle cx={block + 13} cy={lower} r={5} fill={PALE} stroke={DARK} />
      {word(98, 221, `${n(couple.hot_c, 0)} °C`, 16)}
      {word(261, upper - 14, t(`experiments.thermocouple.metals.${metals[0]}`))}
      {word(261, lower + 24, t(`experiments.thermocouple.metals.${metals[1]}`))}
      {word(block + 13, lower + 38, t("experiments.thermocouple.terminal"))}
      {word(block + 13, lower + 58, `${n(couple.cold_c, 0)} °C`, 16)}
      <rect x={meter} y={62} width={128} height={106} rx={8} fill={DARK} stroke="currentColor" />
      <text x={meter + 64} y={105} textAnchor="middle" fontSize={21} fontWeight={600} fill={PALE}>
        {`${n(shown.volts_mv, 2)} mV`}
      </text>
      <text x={meter + 64} y={141} textAnchor="middle" fontSize={18} fill={PALE}>
        {`${reading === null ? "–" : n(reading, 1)} °C`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units; the voltages of both pairs on one scale. */
const CHART = { width: 320, height: 192, left: 34, right: 308, base: 160, top: 34, high_mv: 60, wide_c: 1300 };
const POINTS = 52;

/** The tables of both pairs over the temperature, the chosen one bold, the two ends on it and the voltage between. */
export function TableChart({ couple, shown }: { couple: Couple; shown: CoupleFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (tC: number) => CHART.left + (tC / CHART.wide_c) * (CHART.right - CHART.left);
  const y = (mv: number) => CHART.base - (mv / CHART.high_mv) * (CHART.base - CHART.top);
  const curve = (pair: Pair) =>
    Array.from({ length: POINTS + 1 }, (_, i) => (i * HOTS_C[1]) / POINTS)
      .map((tC) => `${x(tC).toFixed(1)},${y(table(pair, tC)[0]).toFixed(1)}`)
      .join(" ");
  const pairs: Pair[] = couple.pair === "same" ? ["k", "s", "same"] : ["k", "s"];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.thermocouple.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top - 4} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {pairs.map((pair) => (
        <polyline
          key={pair}
          points={curve(pair)}
          fill="none"
          stroke={pair === "same" ? "currentColor" : hue(WIRES[pair].hues[0])}
          strokeWidth={pair === couple.pair ? 3 : 1.5}
        />
      ))}
      <line
        x1={x(couple.cold_c)}
        y1={y(shown.cold_mv)}
        x2={x(couple.hot_c)}
        y2={y(shown.cold_mv)}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <line
        x1={x(couple.hot_c)}
        y1={y(shown.cold_mv)}
        x2={x(couple.hot_c)}
        y2={y(shown.hot_mv)}
        stroke={hue(VOLT_HUE)}
        strokeWidth={3}
      />
      <circle cx={x(couple.cold_c)} cy={y(shown.cold_mv)} r={4} className="fill-current" />
      <circle cx={x(couple.hot_c)} cy={y(shown.hot_mv)} r={4} className="fill-current" />
      {(["k", "s"] as const).map((pair, i) => (
        <g key={pair}>
          <line
            x1={CHART.left}
            y1={10 + 11 * i}
            x2={CHART.left + 14}
            y2={10 + 11 * i}
            stroke={hue(WIRES[pair].hues[0])}
            strokeWidth={pair === couple.pair ? 3 : 1.5}
          />
          <text x={CHART.left + 19} y={13 + 11 * i} fontSize={9} className="fill-current">
            {t(`experiments.thermocouple.play.pairs.${pair}`)}
          </text>
        </g>
      ))}
      {[0, 20, 40, 60].map((mv) => (
        <text key={mv} x={CHART.left - 5} y={y(mv) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {mv}
        </text>
      ))}
      <text x={CHART.left - 5} y={CHART.top - 9} fontSize={9} textAnchor="end" className="fill-current">
        mV
      </text>
      {[0, 200, 400, 600, 800, 1000, 1200].map((tC) => (
        <text key={tC} x={x(tC)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {tC}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 26} fontSize={9} textAnchor="end" className="fill-current">
        °C
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: a row a cold end, its bar on one scale of millivolts. */
const TRICK = { width: 330, height: 172, left: 48, full: 264, row: 46, top: 42, tall: 16 };
/** The cold ends of its rows, °C, all with 1000 °C at the hot one. */
const ROWS_C = [0, 20, 50];

/** The same 1000 °C from three cold ends: what the meter sees, and what the cold end's table adds to it. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number) => formatNumber(v, 2, locale);
  const rows = ROWS_C.map((cold_c) => ({ cold_c, ...figures({ pair: "k", hot_c: 1000, cold_c }) }));
  const scale = TRICK.full / rows[0].hot_mv;
  const end = TRICK.left + TRICK.full;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.thermocouple.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={end} y={15} fontSize={11} fontWeight={600} textAnchor="end" className="fill-current">
        {`${n(rows[0].hot_mv)} mV = ${formatNumber(1000, 0, locale)} °C`}
      </text>
      <line x1={end} y1={20} x2={end} y2={TRICK.height - 8} stroke="currentColor" strokeDasharray="3 3" />
      {rows.map((row, i) => {
        const y = TRICK.top + TRICK.row * i;
        const measured = row.volts_mv * scale;
        return (
          <g key={row.cold_c}>
            <text x={TRICK.left - 6} y={y + 12} fontSize={10} textAnchor="end" className="fill-current">
              {`${row.cold_c} °C`}
            </text>
            <rect x={TRICK.left} y={y} width={measured} height={TRICK.tall} fill={hue(VOLT_HUE)} />
            <rect
              x={TRICK.left + measured}
              y={y}
              width={row.cold_mv * scale}
              height={TRICK.tall}
              fill={hue(WIRES.k.hues[1])}
            />
            <text x={TRICK.left} y={y - 5} fontSize={10} className="fill-current">
              {`${n(row.volts_mv)} mV + ${n(row.cold_mv)} mV`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
