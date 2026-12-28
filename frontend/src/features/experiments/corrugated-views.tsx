/**
 * The drawings of the folded sheet's page: `SheetView`, `CarryChart`, `TrickView`.
 *
 * Apart from `corrugated-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `corrugated-sections.tsx` the text below it. Every number drawn is the port's (`simulate/corrugated.ts`); how a sheet lies that has
 * given way is only drawn.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LENGTH_M, WALLS, WIDTH_M, bestWalls, figures, type FoldedFigures, type Setup } from "./simulate/corrugated";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues: squeezed above, stretched below; and in the chart what ends it. */
const PUSH_HUE = 4;
const PULL_HUE = 2;
const LIMIT_HUES = { sag: 1, crush: 4, buckle: 2 } as const;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** A load as the page writes it, g: tenths only below ten. */
export const gramText = (grams: number, locale: string) => formatNumber(grams, grams < 10 ? 1 : 0, locale);

/** The view in its own units, one a millimetre from the side: the supports' top, the table, the cut's middle line and its scale. */
const SCENE = { width: 360, height: 262, cx: 180, top: 100, floor: 164, cut: 226, per: 1.4 } as const;
/** How deep a sheet that gave way hangs, and the book's length. */
const HANGS = 44;
const BOOK = 46;
/** The sheet from the side in so many pieces. */
const PIECES = 48;

/** The cut through the folds: each wall's upper half in the squeezed side's colour, its lower half in the stretched side's. */
function Zigzag({ walls, angle_deg, cy }: { walls: number; angle_deg: number; cy: number }) {
  const hue = useChartHue();
  const lean = (angle_deg * Math.PI) / 180;
  const wall = (1000 * WIDTH_M * SCENE.per) / walls;
  const [across, up] = [wall * Math.cos(lean), (wall * Math.sin(lean)) / 2];
  const left = SCENE.cx - (walls * across) / 2;
  const at = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
  const half = (side: 1 | -1) =>
    Array.from({ length: walls }, (_, k) => {
      const rises = k % 2 === 0 ? 1 : -1;
      const middle = left + (k + 0.5) * across;
      // The end of this wall that lies on the asked side of the middle line: up is a smaller y.
      return `M${at(middle, cy)} L${at(middle + (side * rises * across) / 2, cy - side * up)}`;
    }).join(" ");
  if (up < 0.8) {
    return <line x1={left} y1={cy} x2={left + walls * across} y2={cy} stroke="currentColor" strokeWidth={1.6} />;
  }
  return (
    <g fill="none" strokeWidth={1.6} strokeLinecap="round">
      <path d={half(1)} stroke={hue(PUSH_HUE)} />
      <path d={half(-1)} stroke={hue(PULL_HUE)} />
    </g>
  );
}

/** The sheet from the side: a band as deep as its folds are high, bent by its sag, or hanging in the gap. */
function sideOf(setup: Setup, shown: FoldedFigures) {
  const half = setup.span_mm / 2;
  const end = (1000 * LENGTH_M) / 2;
  const kinked = !shown.holds && shown.limit !== "sag";
  const sag = shown.holds ? shown.own_sag_mm + shown.load_sag_mm : HANGS;
  const deep = Math.max(1.2, shown.height_mm);
  const down = (x: number) => {
    const u = (half - Math.abs(x)) / setup.span_mm;
    if (u >= 0) return sag * (kinked ? 2 * u : 3 * u - 4 * u ** 3);
    return shown.holds ? 3 * sag * u : 0;
  };
  // Where the sheet has buckled or been crushed, its folds lie flat.
  const depth = (x: number) => (kinked && Math.abs(x) < 12 ? deep * (0.25 + (0.75 * Math.abs(x)) / 12) : deep);
  const xs = Array.from({ length: PIECES + 1 }, (_, k) => -end + (2 * end * k) / PIECES);
  const line = (y: (x: number) => number) => xs.map((x) => `${(SCENE.cx + x).toFixed(1)},${y(x).toFixed(1)}`).join(" ");
  const under = (x: number) => SCENE.top + down(x);
  return { over: line((x) => under(x) - depth(x)), under: line(under), seat: under(0) - depth(0) };
}

/** What weighs on the middle, drawn as a book: the thicker, the heavier. */
function Book({ load, seat }: { load: number; seat: number }) {
  const locale = useLocale();
  const thick = 6 + load / 100;
  return (
    <g>
      <rect
        x={SCENE.cx - BOOK / 2}
        y={seat - thick}
        width={BOOK}
        height={thick}
        rx={1.5}
        className="fill-current"
        fillOpacity={0.75}
      />
      <text x={SCENE.cx} y={seat - thick - 6} fontSize={12} textAnchor="middle" className="fill-current" {...HALO}>
        {`${formatNumber(load, 0, locale)}${NBSP}g`}
      </text>
    </g>
  );
}

/** The sheet across the gap from the side, with the book on it, and below it the cut through its folds, larger. */
export function SheetView({ setup, shown }: { setup: Setup; shown: FoldedFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, top, floor, width } = SCENE;
  const half = setup.span_mm / 2;
  const side = sideOf(setup, shown);
  return (
    <svg
      viewBox={`0 0 ${width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.corrugated.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, cx + half].map((x) => (
        <rect
          key={x === 0 ? "left" : "right"}
          x={x}
          y={top}
          width={cx - half}
          height={floor - top}
          className="fill-current"
          fillOpacity={0.18}
        />
      ))}
      <line x1={0} y1={floor} x2={width} y2={floor} stroke="currentColor" strokeWidth={1.5} />
      <polygon
        points={`${side.over} ${side.under.split(" ").reverse().join(" ")}`}
        fill={hue(PULL_HUE)}
        fillOpacity={0.15}
      />
      <polyline points={side.under} fill="none" stroke={hue(PULL_HUE)} strokeWidth={2} />
      <polyline points={side.over} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2} />
      {setup.load_g > 0 && <Book load={setup.load_g} seat={side.seat} />}
      <text x={cx} y={floor - 5} fontSize={12} textAnchor="middle" className="fill-current" {...HALO}>
        {`${formatNumber(setup.span_mm, 0, locale)}${NBSP}mm`}
      </text>
      <text x={cx} y={186} fontSize={12} textAnchor="middle" className="fill-current">
        {setup.angle_deg === 0
          ? t("experiments.corrugated.cut_flat")
          : t("experiments.corrugated.cut", {
              walls: String(setup.walls),
              height: formatNumber(shown.height_mm, 1, locale),
            })}
      </text>
      <line
        x1={14}
        y1={SCENE.cut}
        x2={width - 14}
        y2={SCENE.cut}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      <Zigzag walls={setup.walls} angle_deg={setup.angle_deg} cy={SCENE.cut} />
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 360, height: 214, left: 46, right: 344, top: 28, base: 172 } as const;

/** The next round number of the kind 1, 2, 5 at or below a third of `top`. */
function stepOf(top: number): number {
  const ten = 10 ** Math.floor(Math.log10(top / 3));
  return ([5, 2, 1].find((k) => k * ten <= top / 3) ?? 1) * ten;
}

/** What the sheet carries for every number of walls, everything else as set, in the colour of what ends it; the load, and where one is. */
export function CarryChart({ setup, shown }: { setup: Setup; shown: FoldedFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const { angle_deg, span_mm, load_g, grammage } = setup;
  const row = useMemo(
    () =>
      Array.from({ length: WALLS[1] - WALLS[0] + 1 }, (_, k) => {
        const walls = WALLS[0] + k;
        const { carries_g, limit } = figures({ walls, angle_deg, span_mm, load_g, grammage });
        return { walls, carries: carries_g, limit };
      }),
    [angle_deg, span_mm, load_g, grammage],
  );
  const most = 1.12 * Math.max(10, load_g, ...row.map((r) => r.carries));
  const x = (walls: number) => left + ((walls - WALLS[0]) / (WALLS[1] - WALLS[0])) * (right - left);
  const y = (grams: number) => base - (grams / most) * (base - top);
  const step = stepOf(most);
  const ticks = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.corrugated.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ticks.map((grams) => (
        <g key={grams}>
          <line x1={left} y1={y(grams)} x2={right} y2={y(grams)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={left - 5} y={y(grams) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(grams, 0, locale)}
          </text>
        </g>
      ))}
      {[WALLS[0], 20, 40, 60, WALLS[1]].map((walls) => (
        <text key={walls} x={x(walls)} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {walls}
        </text>
      ))}
      {row.slice(1).map((r, k) => (
        <line
          key={r.walls}
          x1={x(row[k].walls)}
          y1={y(row[k].carries)}
          x2={x(r.walls)}
          y2={y(r.carries)}
          stroke={hue(LIMIT_HUES[r.limit])}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      ))}
      <line
        x1={left}
        y1={y(load_g)}
        x2={right}
        y2={y(load_g)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <circle
        cx={x(setup.walls)}
        cy={y(shown.carries_g)}
        r={5}
        fill={hue(LIMIT_HUES[shown.limit])}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      <text x={6} y={16} fontSize={12} className="fill-current">
        {t("experiments.corrugated.chart.carries")}
      </text>
      <text x={(left + right) / 2} y={CHART.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.corrugated.chart.walls")}
      </text>
    </svg>
  );
}

/** What each colour of the chart's line means, in words under it. */
export function ChartLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {(["buckle", "crush", "sag"] as const).map((limit) => (
        <li key={limit} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-1 w-4 rounded"
            style={{ backgroundColor: hue(LIMIT_HUES[limit]) }}
          />
          {t(`experiments.corrugated.chart.${limit}`)}
        </li>
      ))}
    </ul>
  );
}

/** Three foldings of the page's sheet, too few walls, as many as carry the most, and too many, each cut open, with what it carries. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const rows = [
    { walls: WALLS[0], text: 16, cy: 48 },
    { walls: bestWalls(start), text: 96, cy: 114 },
    { walls: WALLS[1], text: 148, cy: 162 },
  ];
  return (
    <svg
      viewBox="0 0 360 178"
      role="img"
      aria-label={t("experiments.corrugated.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ walls, text, cy }) => (
        <g key={walls}>
          <text x={180} y={text} fontSize={12} textAnchor="middle" className="fill-current">
            {t("experiments.corrugated.trick.row", {
              walls: String(walls),
              grams: gramText(figures({ ...start, walls }).carries_g, locale),
            })}
          </text>
          <Zigzag walls={walls} angle_deg={start.angle_deg} cy={cy} />
        </g>
      ))}
    </svg>
  );
}
