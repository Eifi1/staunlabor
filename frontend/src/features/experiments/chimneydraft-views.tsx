/**
 * The drawings of the page of the chimney that draws: `SceneView`, `HeightChart`, `HeatChart`.
 *
 * Apart from `chimneydraft-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `chimneydraft-sections.tsx` the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/chimneydraft.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DIAMETERS_M,
  HEIGHTS_M,
  INSIDE_C,
  densityKgM3,
  figures,
  type Chimney,
  type ChimneyFigures,
} from "./simulate/chimneydraft";
import { STAGE, VIEW_FRAME } from "./stage";

const WARM_HUE = 4;
const COLD_HUE = 2;

/** The scene in its own units: the columns' foot and the ground, the middle of the outside column and of the flue. */
const SCENE = { width: 560, height: 284, foot: 226, ground: 258, outside: 190, flue: 330 };
/** How tall and wide the columns are drawn between the sliders' ends, on a logarithmic scale. */
const TALL = [46, 186] as const;
const WIDE = [24, 48] as const;
/** Each dot stands for this much drawing times density: some 80 in the start's outside column. */
const DOT_AREA = 40;

const digitsOf = (v: number) => (Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0);
const share = (v: number, [low, high]: readonly [number, number]) => Math.log(v / low) / Math.log(high / low);
const between = (at: number, [from, to]: readonly [number, number]) => from + at * (to - from);
const fraction = (v: number) => v - Math.floor(v);

/** Dots for a column's air, as many as it is dense, shifted up by `drift` and round again. */
function Air({
  middle,
  wide,
  tall,
  density,
  drift,
  tone,
}: {
  middle: number;
  wide: number;
  tall: number;
  density: number;
  drift: number;
  tone: string;
}) {
  return (
    <g fill={tone}>
      {Array.from({ length: Math.round((wide * tall * density) / DOT_AREA) }, (_, k) => (
        <circle
          key={k}
          cx={(middle - wide / 2 + 3 + fraction(k * 0.754877666) * (wide - 6)).toFixed(1)}
          cy={(SCENE.foot - 2 - fraction(k * 0.618033989 + drift / tall) * (tall - 4)).toFixed(1)}
          r={1.8}
        />
      ))}
    </g>
  );
}

/** The arrow between the columns' feet: into the flue, or out of it where the air comes down. */
function Draught({ from, to, down }: { from: number; to: number; down: boolean }) {
  const [tail, tip] = down ? [to, from] : [from, to];
  const sign = Math.sign(tip - tail);
  const y = (SCENE.foot + SCENE.ground) / 2;
  return (
    <g>
      <line x1={tail} y1={y} x2={tip - sign * 8} y2={y} stroke="currentColor" strokeWidth={4} />
      <path d={`M${tip},${y} l${-sign * 11},-7 v14 Z`} className="fill-current" />
    </g>
  );
}

/**
 * The flue with its hearth on the right, and on the left, dashed, a column of the air outside, as tall and as wide: the
 * more dots, the denser the air. The flue's dots drift the way the air goes. Between the feet the pull, beside each
 * column its temperature and its weight.
 */
export function SceneView({ chimney, shown, drift }: { chimney: Chimney; shown: ChimneyFigures; drift: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const p = (key: string, values?: Record<string, string>) => t(`experiments.chimneydraft.play.${key}`, values);
  const { width, height, foot, ground, outside, flue } = SCENE;
  const tall = between(share(chimney.height_m, HEIGHTS_M), TALL);
  const wide = between(share(chimney.diameter_m, DIAMETERS_M), WIDE);
  const top = foot - tall;
  const warm = chimney.inside_c > chimney.outside_c;
  const weight = (kg: number) => p("weight", { kg: n(kg, kg < 100 ? 1 : 0) });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.chimneydraft.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={2} />
      <rect
        x={outside - wide / 2}
        y={top}
        width={wide}
        height={tall}
        fill="none"
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <Air
        middle={outside}
        wide={wide}
        tall={tall}
        density={densityKgM3(chimney.outside_c)}
        drift={0}
        tone={hue(COLD_HUE)}
      />
      <rect
        x={flue - wide / 2}
        y={top}
        width={wide}
        height={tall}
        fill={hue(warm ? WARM_HUE : COLD_HUE)}
        fillOpacity={0.14}
      />
      <Air
        middle={flue}
        wide={wide}
        tall={tall}
        density={densityKgM3(chimney.inside_c)}
        drift={drift}
        tone={hue(warm ? WARM_HUE : COLD_HUE)}
      />
      {/* The flue's two walls, and the hearth under it, open towards the outside air. */}
      <path
        d={`M${flue - wide / 2 - 3},${top} V${foot} M${flue + wide / 2 + 3},${top} V${ground}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={6}
      />
      {shown.pull_pa !== 0 && <Draught from={outside + 6} to={flue - wide / 2 + 6} down={shown.pull_pa < 0} />}
      <text
        x={(outside + flue) / 2}
        y={foot - 8}
        fontSize={14}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`${n(Math.abs(shown.pull_pa), digitsOf(shown.pull_pa))} Pa`}
      </text>
      <text x={(outside + flue) / 2} y={top + 5} fontSize={14} textAnchor="middle" className="fill-current">
        {`${n(chimney.height_m, chimney.height_m < 100 ? 1 : 0)} m`}
      </text>
      <text x={outside - 32} y={foot - 28} fontSize={14} textAnchor="end" className="fill-current">
        {p("outside_label", { c: n(chimney.outside_c, 0) })}
      </text>
      <text x={outside - 32} y={foot - 8} fontSize={14} textAnchor="end" className="fill-current">
        {weight(shown.outside_kg_m2)}
      </text>
      <text x={flue + 38} y={foot - 28} fontSize={14} className="fill-current">
        {p("inside_label", { c: n(chimney.inside_c, 0) })}
      </text>
      <text x={flue + 38} y={foot - 8} fontSize={14} className="fill-current">
        {weight(shown.inside_kg_m2)}
      </text>
      <text x={flue + 38} y={foot + 14} fontSize={14} fontWeight={600} className="fill-current">
        {`${shown.pull_pa < 0 ? "↓ " : shown.pull_pa > 0 ? "↑ " : ""}${n(Math.abs(shown.speed_m_s), digitsOf(shown.speed_m_s))} m/s`}
      </text>
    </svg>
  );
}

/** The charts' frame, in its own units, under two lines of legend. */
const CHART = { width: 320, height: 204, left: 36, right: 308, top: 48, base: 174 };

/** One of a chart's two curves, as shares of its own greatest value. */
interface Curve {
  key: string;
  words: string;
  dash?: string;
  tone: string;
  at: (x: number) => number;
}

/** Two curves over one quantity, in per cent of each one's own greatest value, a dot on each where the reader is. */
function Curves({
  label,
  curves,
  ends: [low, high],
  ticks,
  least = 0,
  here,
  mark,
  axisX,
  axisY,
}: {
  label: string;
  curves: Curve[];
  ends: readonly [number, number];
  ticks: number[];
  /** The lowest share drawn: naught, or below it where the air comes down. */
  least?: number;
  here: number;
  /** Where a dotted line stands, if one does. */
  mark?: number;
  axisX: string;
  axisY: string;
}) {
  const locale = useLocale();
  const { width, height, left, right, top, base } = CHART;
  const x = (v: number) => left + ((v - low) / (high - low)) * (right - left);
  const y = (v: number) => base - ((v - least) / (1 - least)) * (base - top);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <path d={`M${left},${top} V${base} M${left},${y(0)} H${right}`} fill="none" stroke="currentColor" />
      {mark !== undefined && (
        <line x1={x(mark)} y1={top} x2={x(mark)} y2={base} stroke="currentColor" strokeDasharray="1 3" />
      )}
      {curves.map(({ key, words, dash, tone, at }, i) => (
        <g key={key}>
          <line
            x1={36}
            y1={11 + 13 * i}
            x2={60}
            y2={11 + 13 * i}
            stroke={tone}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={66} y={14 + 13 * i} fontSize={9.5} className="fill-current">
            {words}
          </text>
          <polyline
            points={Array.from({ length: 161 }, (_, k) => low + (k / 160) * (high - low))
              .map((v) => `${x(v).toFixed(1)},${y(at(v)).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={tone}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <circle cx={x(here)} cy={y(at(here))} r={4.5} fill={tone} />
        </g>
      ))}
      {[0, 0.5, 1].map((v) => (
        <text key={v} x={left - 5} y={y(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * v, 0, locale)} %`}
        </text>
      ))}
      {ticks.map((v) => (
        <text key={v} x={x(v)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={4} y={top - 9} fontSize={9} className="fill-current">
        {axisY}
      </text>
      <text x={right} y={height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {axisX}
      </text>
    </svg>
  );
}

/** A value's share of `most`; naught where nothing pulls at any height. */
const partOf = (value: number, most: number) => (most === 0 ? 0 : value / most);

/** The reader's chimney at every height: the pull climbs in a straight line, the air through it ever less. */
export function HeightChart({ chimney }: { chimney: Chimney }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chimneydraft.chart.${key}`);
  const tallest = figures({ ...chimney, height_m: HEIGHTS_M[1] });
  const of = (key: "pull_pa" | "flow_kg_min") => (height_m: number) =>
    partOf(figures({ ...chimney, height_m })[key], tallest[key]);
  return (
    <Curves
      label={t("experiments.chimneydraft.view_chart")}
      curves={[
        { key: "pull", words: c("pull"), dash: "6 4", tone: hue(COLD_HUE), at: of("pull_pa") },
        { key: "flow", words: c("flow"), tone: hue(WARM_HUE), at: of("flow_kg_min") },
      ]}
      ends={HEIGHTS_M}
      ticks={[HEIGHTS_M[0], 50, 100, 150, 200]}
      here={chimney.height_m}
      axisX={c("axis_height")}
      axisY={c("axis_share")}
    />
  );
}

/** The reader's chimney at every heat: the pull climbs on, the air through it is most at the dotted line. */
export function HeatChart({ chimney }: { chimney: Chimney }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chimneydraft.heat.${key}`);
  const at = (inside_c: number) => figures({ ...chimney, inside_c });
  const hottest = at(INSIDE_C[1]).pull_pa;
  const flow = (inside_c: number) => {
    const { best_share, pull_pa } = at(inside_c);
    return Math.sign(pull_pa) * best_share;
  };
  return (
    <Curves
      label={t("experiments.chimneydraft.view_heat")}
      curves={[
        { key: "pull", words: c("pull"), dash: "6 4", tone: hue(COLD_HUE), at: (v) => at(v).pull_pa / hottest },
        { key: "flow", words: c("flow"), tone: hue(WARM_HUE), at: flow },
      ]}
      ends={INSIDE_C}
      ticks={[0, 200, 400, 600, 800]}
      least={Math.min(0, flow(INSIDE_C[0]))}
      here={chimney.inside_c}
      mark={at(chimney.inside_c).best_c}
      axisX={c("axis_heat")}
      axisY={c("axis_share")}
    />
  );
}
