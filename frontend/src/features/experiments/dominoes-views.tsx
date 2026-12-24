/**
 * The drawings of the dominoes' page: `RowView`, `EnergyChart`, `LimitView`.
 *
 * Apart from `dominoes-page.tsx` from the first line (the size limits): the page holds the state and the
 * play, `dominoes-sections.tsx` the text below it, `dominoes-words.ts` how sizes are written. Every tilt
 * and every number drawn is the port's (`simulate/dominoes.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { massOf, powerOfTen, sizeOf, written } from "./dominoes-words";
import {
  FACTOR,
  GAP,
  heightM,
  leading,
  massKg,
  mostFactor,
  storeJ,
  tilts,
  tipJ,
  type Row,
  type Stage,
} from "./simulate/dominoes";
import { STAGE, VIEW_FRAME } from "./stage";

const STONE_HUE = 0;
const NEED_HUE = 3;
const LIMIT_HUE = 1;

/** The scene in its own units: the floor, the room the row has, and the lens above the small stones. */
const SCENE = { width: 560, height: 300, floor: 284, side: 12, tallest: 166, words: 222 };
const LENS = { x: 10, y: 8, width: 198, height: 96, floor: 98, middle: 90, stone: 54 };

/** Where every stone's lower right edge stands, m from the first one's left side: it falls over that edge. */
function edges(row: Row): number[] {
  const out: number[] = [];
  let at = 0;
  for (let n = 0; n < row.stones; n++) {
    const height = heightM(row, n);
    if (n > 0) at += row.gap * height;
    at += row.thickness * height;
    out.push(at);
  }
  return out;
}

/** The stones at their tilts, drawn at `scale` units a metre with the first one's side at `left`. */
function Stones({
  row,
  feet,
  leaning,
  scale,
  left,
  floor,
}: {
  row: Row;
  feet: number[];
  leaning: number[];
  scale: number;
  left: number;
  floor: number;
}) {
  const hue = useChartHue();
  return (
    <g>
      {feet.map((foot, n) => {
        const high = heightM(row, n) * scale;
        const wide = high * row.thickness;
        const x = left + foot * scale;
        const falls = leaning[n] > 0;
        return (
          <rect
            key={n}
            x={x - wide}
            y={floor - high}
            width={wide}
            height={high}
            transform={`rotate(${((leaning[n] * 180) / Math.PI).toFixed(2)} ${x.toFixed(2)} ${floor})`}
            fill={hue(STONE_HUE)}
            fillOpacity={falls ? 0.75 : 0.25}
            stroke={hue(STONE_HUE)}
            strokeWidth={Math.min(1.5, high * 0.06)}
          />
        );
      })}
    </g>
  );
}

/**
 * The row from the side, every stone to one scale, at `t` seconds after the knock; above the small ones a
 * lens that follows the stone in front and keeps it the same size, so the start is seen as well as the end.
 */
export function RowView({ row, run, t }: { row: Row; run: Stage[]; t: number }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const feet = useMemo(() => edges(row), [row]);
  const leaning = tilts(row, run, t);
  const last = row.stones - 1;
  const tall = heightM(row, last);
  const extent = feet[last] + tall;
  const scale = Math.min((SCENE.width - 2 * SCENE.side) / extent, SCENE.tallest / tall);
  const left = (SCENE.width - extent * scale) / 2;

  const [k, since] = leading(run, t);
  const { head, seconds, stops } = run[k];
  // A row that stops falls back: the lens stays on its last stone.
  const share = stops || head === last ? 0 : since / seconds;
  const focus = head === last ? feet[last] : feet[head] + share * (feet[head + 1] - feet[head]);
  const lens = LENS.stone / (heightM(row, head) * row.factor ** share);

  const p = (key: string, o?: Record<string, string>) => say(`experiments.dominoes.scene.${key}`, o);
  const total = run.reduce((sum, stage) => sum + stage.seconds, 0);
  const seen = (value: number) => formatNumber(value, 1, locale);
  const lines = [
    p("time", { t: seen(Math.min(t, total)), total: seen(total) }),
    p("front", { n: String(head + 1), height: written(sizeOf(heightM(row, head)), locale) }),
    // Over the last, large stones the lens no longer enlarges.
    lens / scale < 1.5 ? "" : p("lens", { times: formatNumber(lens / scale, 0, locale) }),
    p("last", { height: written(sizeOf(tall), locale), mass: written(massOf(massKg(row, last)), locale) }),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("experiments.dominoes.view_row")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="dominoes-lens">
          <rect x={LENS.x} y={LENS.y} width={LENS.width} height={LENS.height} rx={6} />
        </clipPath>
      </defs>
      <line x1={0} y1={SCENE.floor} x2={SCENE.width} y2={SCENE.floor} stroke="currentColor" />
      <Stones row={row} feet={feet} leaning={leaning} scale={scale} left={left} floor={SCENE.floor} />
      <g clipPath="url(#dominoes-lens)">
        <Stones
          row={row}
          feet={feet}
          leaning={leaning}
          scale={lens}
          left={LENS.middle - focus * lens}
          floor={LENS.floor}
        />
        <line x1={LENS.x} y1={LENS.floor} x2={LENS.x + LENS.width} y2={LENS.floor} stroke="currentColor" />
      </g>
      <rect
        x={LENS.x}
        y={LENS.y}
        width={LENS.width}
        height={LENS.height}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {lines.map((line, i) => (
        <text key={i} x={SCENE.words} y={26 + 22 * i} fontSize={13} className="fill-current">
          {line}
        </text>
      ))}
    </svg>
  );
}

/** The energies' chart in its own units; the legend stands above the plot. */
const CHART = { width: 320, height: 200, left: 42, right: 308, base: 170, top: 42 };

/** Every stone's two energies on a scale of powers of ten: what it takes to tip it, and what it gives as it
 *  falls; dashed, the knock. Stones that fell are filled. */
export function EnergyChart({ row, fell }: { row: Row; fell: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const last = row.stones - 1;
  const knock = row.knock * tipJ(row, 0);
  const low = Math.floor(Math.log10(Math.min(knock, tipJ(row, 0))));
  const high = Math.ceil(Math.log10(storeJ(row, last)));
  const step = Math.ceil((high - low) / 5);
  const ticks = Array.from({ length: Math.floor((high - low) / step) + 1 }, (_, k) => low + k * step);
  const x = (n: number) => CHART.left + 10 + (n * (CHART.right - CHART.left - 20)) / last;
  const y = (joule: number) => CHART.base - ((Math.log10(joule) - low) / (high - low)) * (CHART.base - CHART.top);
  const c = (key: string) => t(`experiments.dominoes.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dominoes.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ticks.map((power) => (
        <g key={power}>
          <line
            x1={CHART.left}
            y1={y(10 ** power)}
            x2={CHART.right}
            y2={y(10 ** power)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={CHART.left - 4} y={y(10 ** power) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {powerOfTen(power)}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        y1={y(knock)}
        x2={CHART.right}
        y2={y(knock)}
        stroke="currentColor"
        strokeDasharray="4 3"
        strokeWidth={1.4}
      />
      {Array.from({ length: row.stones }, (_, n) => {
        const [needs, gives] = [y(tipJ(row, n)), y(storeJ(row, n))];
        return (
          <g key={n}>
            <line x1={x(n)} y1={needs} x2={x(n)} y2={gives} stroke="currentColor" strokeOpacity={0.35} />
            <circle
              cx={x(n)}
              cy={gives}
              r={3.6}
              fill={n < fell ? hue(STONE_HUE) : "var(--bg-surface-2)"}
              stroke={hue(STONE_HUE)}
              strokeWidth={1.4}
            />
            <rect x={x(n) - 3} y={needs - 3} width={6} height={6} fill={hue(NEED_HUE)} />
          </g>
        );
      })}
      <circle cx={10} cy={10} r={3.6} fill={hue(STONE_HUE)} />
      <text x={18} y={13} fontSize={9} className="fill-current">
        {c("gives")}
      </text>
      <rect x={7} y={21} width={6} height={6} fill={hue(NEED_HUE)} />
      <text x={18} y={27} fontSize={9} className="fill-current">
        {c("needs")}
      </text>
      <line x1={196} y1={10} x2={212} y2={10} stroke="currentColor" strokeDasharray="4 3" strokeWidth={1.4} />
      <text x={216} y={13} fontSize={9} className="fill-current">
        {c("knock")}
      </text>
      <text x={x(0)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
        1
      </text>
      <text x={x(last)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
        {row.stones}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 6}
        fontSize={9}
        textAnchor="middle"
        className="fill-current"
      >
        {c("axis_stone")}
      </text>
      <text x={4} y={CHART.height - 6} fontSize={9} className="fill-current">
        {c("axis_energy")}
      </text>
    </svg>
  );
}

/** The largest factor's chart in its own units, the factor from 1 to a little over the thinnest stones' best. */
const MAP = { width: 320, height: 200, left: 30, right: 308, base: 168, top: 24, low: 1, high: 2.6, points: 46 };

/** Which steps a long row takes, over the gap: under the curve it goes on falling, above it a stone stays
 *  standing; on the right the gap itself is the bound. The page's row is the ring. */
export function LimitView({ row }: { row: Row }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { thickness } = row;
  const curve = useMemo(
    () =>
      Array.from({ length: MAP.points }, (_, k) => {
        const gap = GAP[0] + ((GAP[1] - GAP[0]) * k) / (MAP.points - 1);
        return [gap, mostFactor(gap, thickness)] as const;
      }),
    [thickness],
  );
  const x = (gap: number) => MAP.left + gap * (MAP.right - MAP.left);
  const y = (factor: number) => MAP.base - ((factor - MAP.low) / (MAP.high - MAP.low)) * (MAP.base - MAP.top);
  const line = curve.map(([gap, most]) => `${x(gap).toFixed(1)},${y(most).toFixed(1)}`).join(" ");
  const c = (key: string) => t(`experiments.dominoes.limit.${key}`);
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.dominoes.view_limit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon
        points={`${x(GAP[0])},${MAP.base} ${line} ${x(GAP[1])},${MAP.base}`}
        fill={hue(LIMIT_HUE)}
        fillOpacity={0.18}
      />
      <polyline points={line} fill="none" stroke={hue(LIMIT_HUE)} strokeWidth={2} />
      <line x1={MAP.left} y1={MAP.base} x2={MAP.right} y2={MAP.base} stroke="currentColor" />
      <line x1={MAP.left} y1={MAP.base} x2={MAP.left} y2={MAP.top} stroke="currentColor" />
      {[1, 1.5, 2, 2.5].map((factor) => (
        <text key={factor} x={MAP.left - 4} y={y(factor) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(factor, 1, locale)}
        </text>
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((gap) => (
        <text key={gap} x={x(gap)} y={MAP.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(gap * 100, 0, locale)}
        </text>
      ))}
      <text x={x(0.4)} y={y(1.08)} fontSize={10} textAnchor="middle" className="fill-current">
        {c("goes_on")}
      </text>
      <text x={MAP.right} y={MAP.top + 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("stops")}
      </text>
      <circle
        cx={x(row.gap)}
        cy={y(Math.min(FACTOR[1], row.factor))}
        r={5}
        fill="none"
        stroke={hue(STONE_HUE)}
        strokeWidth={2.4}
      />
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("axis_factor")}
      </text>
      <text x={MAP.right} y={MAP.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_gap")}
      </text>
    </svg>
  );
}
