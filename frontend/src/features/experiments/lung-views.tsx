/**
 * The drawings of half a tennis court in the chest: `SceneView` (the tube
 * dividing and dividing, the air at its ends, and beside it a tennis court with
 * as much of it covered as the ends have walls), `SpeedChart` (how the air slows
 * from generation to generation, beside Weibel's table) and `TrickView` (the
 * tubes' walls against the air they hold).
 *
 * Apart from `lung-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lung-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/lung.ts`); the angle at which the tubes part is the drawing's own.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COURT_M,
  MEASURED_M2,
  MOST_DEPTH,
  SACS_L,
  tableTube,
  tube,
  type Lung,
  type LungFigures,
} from "./simulate/lung";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units, and the room the tree has in it. */
const SCENE = { width: 560, height: 300 };
const TREE = { left: 12, right: 338, top: 0, foot: 276 };
/** The court, its length upright: its left edge, its foot and the scene's units a metre. */
const COURT = { x: 422, foot: 264, perM: 10 };
/** The court's own lines, m: the singles' alley, the service line from the net. */
const ALLEY_M = 1.37;
const SERVICE_M = 6.4;
/** How many divisions are drawn; the angle at which two tubes part, either side; how much of the windpipe. */
const DRAWN = 9;
const PART = (34 * Math.PI) / 180;
const WINDPIPE_DRAWN = 0.5;
/** Colours: the tubes, the air at their ends with its walls, Weibel's table. */
const TUBE_HUE = 1;
const SAC_HUE = 2;
const TABLE_HUE = 4;

interface Twig {
  x: number;
  y: number;
  heading: number;
}

interface Generation {
  /** The generation's tubes as one path, cm, and how wide they are. */
  path: string;
  across: number;
  ends: Twig[];
  /** One end's air as a ball, cm. */
  ball: number;
}

/** The tree in cm, the windpipe's top at nought, every generation from the last one's ends. */
function grown(shrink: number): Generation[] {
  const lung: Lung = { shrink, depth: DRAWN, alveoli: false, flow_ml_s: 250 };
  let from: Twig[] = [{ x: 0, y: 0, heading: Math.PI / 2 }];
  return Array.from({ length: DRAWN + 1 }, (_, z) => {
    const { long_cm, across_cm, count } = tube(lung, z);
    const long = z === 0 ? long_cm * WINDPIPE_DRAWN : long_cm;
    const starts = z === 0 ? from : from.flatMap((t) => [-PART, PART].map((a) => ({ ...t, heading: t.heading + a })));
    const ends = starts.map(({ x, y, heading }) => ({
      x: x + long * Math.cos(heading),
      y: y + long * Math.sin(heading),
      heading,
    }));
    const path = starts
      .map((s, i) => `M${s.x.toFixed(3)},${s.y.toFixed(3)}L${ends[i].x.toFixed(3)},${ends[i].y.toFixed(3)}`)
      .join("");
    from = ends;
    return { path, across: across_cm, ends, ball: Math.cbrt((3 * SACS_L * 1000) / (4 * Math.PI * count)) };
  });
}

/** The middle of an end's ball: straight on from the tube. */
const middle = (end: Twig, ball: number) => [
  end.x + ball * Math.cos(end.heading),
  end.y + ball * Math.sin(end.heading),
];

/** How the tree is laid into its room: one scale for all its divisions, so it does not jump as it grows. */
function fitted(tree: Generation[]): { scale: number; x: number; y: number } {
  const balls = tree.slice(1).flatMap((g) => g.ends.map((end) => [...middle(end, g.ball), g.ball]));
  const half = Math.max(...balls.map(([x, , r]) => Math.abs(x) + r));
  const foot = Math.max(...balls.map(([, y, r]) => y + r));
  const scale = Math.min((TREE.right - TREE.left) / (2 * half), (TREE.foot - TREE.top) / foot);
  return { scale, x: (TREE.left + TREE.right) / 2, y: TREE.top };
}

/** The tubes down to the ninth division, and the air at their ends. */
function TreePicture({ lung }: { lung: Lung }) {
  const hue = useChartHue();
  const { shrink, depth } = lung;
  const tree = useMemo(() => grown(shrink), [shrink]);
  const { scale, x, y } = useMemo(() => fitted(tree), [tree]);
  const shown = tree.slice(0, Math.min(depth, DRAWN) + 1);
  const last = shown[shown.length - 1];
  return (
    <g transform={`translate(${x},${y}) scale(${scale.toFixed(4)})`} aria-hidden>
      <g fill={hue(SAC_HUE)} fillOpacity={last.ends.length > 64 ? 0.16 : 0.3}>
        {last.ends.map((end, i) => {
          const [cx, cy] = middle(end, last.ball);
          return <circle key={i} cx={cx.toFixed(3)} cy={cy.toFixed(3)} r={last.ball.toFixed(3)} />;
        })}
      </g>
      <g stroke={hue(TUBE_HUE)} strokeLinecap="round" fill="none">
        {shown.map((g, z) => (
          <path key={z} d={g.path} strokeWidth={Math.max(g.across, 0.6 / scale)} />
        ))}
      </g>
    </g>
  );
}

/** A tennis court from above, as much of it covered as there is wall: a square from its corner
 *  while that is narrower than the court, then a strip across it. */
function CourtPicture({ surface }: { surface: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [long, wide] = COURT_M;
  const at = (across: number, up: number) => [COURT.x + across * COURT.perM, COURT.foot - up * COURT.perM];
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const [a, b] = at(x1, y1);
    const [c, d] = at(x2, y2);
    return <line x1={a} y1={b} x2={c} y2={d} />;
  };
  const covered = Math.min(Math.sqrt(surface), wide);
  const up = Math.min(surface / covered, long);
  const [left, top] = at(0, up);
  const middleX = COURT.x + (wide * COURT.perM) / 2;
  const net = COURT.foot - (long / 2) * COURT.perM;
  return (
    <g>
      <rect x={left} y={top} width={covered * COURT.perM} height={up * COURT.perM} fill={hue(SAC_HUE)} />
      <g stroke="currentColor" strokeOpacity={0.7} aria-hidden>
        <rect
          x={COURT.x}
          y={COURT.foot - long * COURT.perM}
          width={wide * COURT.perM}
          height={long * COURT.perM}
          fill="none"
        />
        {line(ALLEY_M, 0, ALLEY_M, long)}
        {line(wide - ALLEY_M, 0, wide - ALLEY_M, long)}
        {line(ALLEY_M, long / 2 - SERVICE_M, wide - ALLEY_M, long / 2 - SERVICE_M)}
        {line(ALLEY_M, long / 2 + SERVICE_M, wide - ALLEY_M, long / 2 + SERVICE_M)}
        {line(wide / 2, long / 2 - SERVICE_M, wide / 2, long / 2 + SERVICE_M)}
      </g>
      <line
        x1={COURT.x - 8}
        y1={net}
        x2={COURT.x + wide * COURT.perM + 8}
        y2={net}
        stroke="currentColor"
        strokeWidth={3}
      />
      <g fontSize={13} className="fill-current">
        <text x={COURT.x - 12} y={net - 3} textAnchor="end">
          {t("experiments.lung.scene.measured")}
        </text>
        <text x={COURT.x - 12} y={net + 13} textAnchor="end">
          {`${formatNumber(MEASURED_M2, 0, locale)} m²`}
        </text>
        <text x={middleX} y={COURT.foot + 22} textAnchor="middle" fontSize={17} fontWeight={600}>
          {`${formatNumber(surface, surface < 1 ? 2 : 1, locale)} m²`}
        </text>
      </g>
    </g>
  );
}

/**
 * The tube dividing, wide as the port has it and drawn down to the ninth
 * division, with the alveoli's two litres of air in balls at its ends; beside
 * it the walls of all these balls laid out on a tennis court, whose net stands
 * where the measured surface ends.
 */
export function SceneView({ lung, shown }: { lung: Lung; shown: LungFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.lung.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <TreePicture lung={lung} />
      <CourtPicture surface={shown.surface_m2} />
      <text x={TREE.left} y={SCENE.height - 8} fontSize={13} className="fill-current">
        {lung.depth > DRAWN
          ? t("experiments.lung.scene.drawn", { drawn: String(DRAWN), depth: String(lung.depth) })
          : t("experiments.lung.scene.divisions", { depth: String(lung.depth) })}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units: 24 generations across, a logarithm upwards. */
const CHART = { width: 340, height: 200, left: 52, right: 328, top: 30, foot: 166 };
const xOf = (z: number) => CHART.left + (z / MOST_DEPTH) * (CHART.right - CHART.left);

/** A logarithmic scale over whole decades that holds all of `values`. */
function decades(values: number[]) {
  const low = Math.floor(Math.log10(Math.min(...values)));
  const high = Math.max(low + 1, Math.ceil(Math.log10(Math.max(...values))));
  const y = (v: number) => CHART.foot - ((Math.log10(v) - low) / (high - low)) * (CHART.foot - CHART.top);
  const step = high - low > 5 ? 2 : 1;
  const ticks = Array.from({ length: Math.floor((high - low) / step) + 1 }, (_, k) => 10 ** (low + k * step));
  return { y, ticks };
}

/** The charts' axes: the generations under them, the powers of ten beside them, what is measured above. */
function Axes({ ticks, y, title }: { ticks: number[]; y: (v: number) => number; title: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g>
      <g stroke="currentColor" strokeOpacity={0.2}>
        {ticks.map((v) => (
          <line key={v} x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} />
        ))}
      </g>
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      <g fontSize={9} className="fill-current">
        {ticks.map((v) => (
          <text key={v} x={CHART.left - 5} y={y(v) + 3} textAnchor="end">
            {formatNumber(v, Math.max(0, -Math.round(Math.log10(v))), locale)}
          </text>
        ))}
        {[0, 5, 10, 15, 20, 23].map((z) => (
          <text key={z} x={xOf(z)} y={CHART.foot + 12} textAnchor="middle">
            {z}
          </text>
        ))}
        <text x={6} y={12}>
          {title}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {t("experiments.lung.chart.axis_z")}
        </text>
      </g>
    </g>
  );
}

const pointsOf = (values: number[], y: (v: number) => number) =>
  values.map((v, z) => `${xOf(z).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

/**
 * The air's speed in every generation, as far as the tree has divided (line)
 * and in Weibel's table (dots); shaded, the generations in which oxygen gets on
 * faster by itself than the air of this tree carries it.
 */
export function SpeedChart({ lung, shown }: { lung: Lung; shown: LungFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const all = Array.from({ length: MOST_DEPTH + 1 }, (_, z) => z);
  const model = all.slice(0, lung.depth + 1).map((z) => 10 * tube(lung, z).speed_cm_s);
  const table = all.map((z) => 10 * tableTube(z, lung.flow_ml_s).speed_cm_s);
  const { y, ticks } = decades([...model, ...table]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lung.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.turn !== null && (
        <rect
          x={xOf(shown.turn - 0.5)}
          y={CHART.top}
          width={CHART.right - xOf(shown.turn - 0.5)}
          height={CHART.foot - CHART.top}
          fill={hue(SAC_HUE)}
          fillOpacity={0.2}
        />
      )}
      <Axes ticks={ticks} y={y} title={t("experiments.lung.chart.axis_speed")} />
      {table.map((v, z) => (
        <circle key={z} cx={xOf(z)} cy={y(v)} r={2.6} fill={hue(TABLE_HUE)} />
      ))}
      <polyline points={pointsOf(model, y)} fill="none" stroke={hue(TUBE_HUE)} strokeWidth={2} />
      <circle cx={xOf(lung.depth)} cy={y(model[model.length - 1])} r={4.5} fill={hue(TUBE_HUE)} />
    </svg>
  );
}

/**
 * Why surface fits where volume does not: all the tubes' walls and all the air
 * in them, after every division and against the windpipe's own, at the reader's
 * shrink factor and as far as 23 divisions.
 */
export function TrickView({ lung }: { lung: Lung }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const tubes = Array.from({ length: MOST_DEPTH + 1 }, (_, z) => tube(lung, z));
  const summed = (value: (g: (typeof tubes)[number]) => number) => {
    let sum = 0;
    return tubes.map((g) => (sum += value(g)) / value(tubes[0]));
  };
  const walls = summed((g) => g.wall_cm2);
  const held = summed((g) => g.holds_ml);
  const { y, ticks } = decades([...walls, ...held]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lung.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes ticks={ticks} y={y} title={t("experiments.lung.trick.axis")} />
      <polyline points={pointsOf(walls, y)} fill="none" stroke={hue(SAC_HUE)} strokeWidth={2.5} />
      <polyline points={pointsOf(held, y)} fill="none" stroke={hue(TUBE_HUE)} strokeWidth={2.5} strokeDasharray="5 3" />
    </svg>
  );
}
