/**
 * The drawings of the glue's page: `JointView` (the cube under its block, and the gap magnified), `PullChart` (what 1 cm²
 * holds over the gap, for glass alone, water and superglue) and `StepsView` (dry, wet, hard).
 *
 * Apart from `superglue-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `superglue-sections.tsx` the text below it. Every force and length written is the port's (`simulate/superglue.ts`); the
 * hills and valleys, their size on the drawing and the fall are the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GAP_NM, heldN, widestNm, type Filler, type Joint, type JointFigures } from "./simulate/superglue";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's place of each filler, and of the weight. */
const HUES: Record<Filler, number> = { none: 3, water: 0, glue: 2 };
const WEIGHT_HUE = 1;

/** A length in the unit a reader would take: "6.58 nm", "1 µm", "0.2 mm". */
export function writeLength(nm: number, locale: string): string {
  if (nm < 1000) return `${formatSig(nm, locale, 3)} nm`;
  return nm < 100_000 ? `${formatSig(nm / 1000, locale, 3)} µm` : `${formatSig(nm / 1e6, locale, 3)} mm`;
}

/** A force: "339 N", "10.2 nN"; below a nanonewton only that. */
export function writeForce(newtons: number, locale: string): string {
  if (newtons < 1e-9) return `< ${formatNumber(1, 0, locale)} nN`;
  const [per, unit] =
    newtons >= 0.1 ? [1, "N"] : newtons >= 1e-4 ? [1e3, "mN"] : newtons >= 1e-7 ? [1e6, "µN"] : [1e9, "nN"];
  return `${formatSig(newtons * Number(per), locale, 3)} ${unit}`;
}

/** A mass in the unit a reader would take, for a tile and the load. */
export function massUnit(kg: number): { value: number; unit: string } {
  if (kg >= 1) return { value: kg, unit: "kg" };
  if (kg >= 1e-3) return { value: kg * 1e3, unit: "g" };
  return kg >= 1e-6 ? { value: kg * 1e6, unit: "mg" } : { value: kg * 1e9, unit: "µg" };
}

// ── two rough faces ──────────────────────────────────────────────────────────

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** How far a face stands out at a share of its width, from −1, a valley, to 1, a hill. */
type Relief = (along: number) => number;

const POINTS = 80;
const upperRelief: Relief = (u) => 0.6 * Math.sin(9 * u + 0.4) + 0.4 * Math.sin(23 * u + 1.1);
const lowerRelief: Relief = (u) => 0.6 * Math.sin(8 * u + 3.9) + 0.4 * Math.sin(27 * u + 0.2);
/** Three hills in a row, for the trick's pictures: two such faces touch at their tops. */
const evenHills: Relief = (u) => {
  const wave = Math.cos(2 * Math.PI * (3 * u - 0.5));
  return wave > 0 ? wave : wave * (0.7 + 0.3 * Math.sin(5 * u + 1));
};

const path = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L");

/**
 * The upper and the lower glass in `box`, `gap` apart on average, their hills `depth` high; the lower one pushed aside by
 * `aside`. `filled` colours the gap from the upper face down, to a `share` of the way.
 */
function Faces({
  box,
  gap,
  depth,
  reliefs = [upperRelief, lowerRelief],
  aside = 0,
  filled,
}: {
  box: Box;
  gap: number;
  depth: number;
  reliefs?: readonly [Relief, Relief];
  aside?: number;
  filled?: { colour: string; share: number };
}) {
  const middle = box.y + box.height / 2;
  const along = Array.from({ length: POINTS + 1 }, (_, i) => i / POINTS);
  const upper = along.map((u) => [box.x + u * box.width, middle - gap / 2 + depth * reliefs[0](u)] as const);
  const lower = along.map((u) => [box.x + u * box.width + aside, middle + gap / 2 - depth * reliefs[1](u)] as const);
  const down = filled ? upper.map(([x, y], i) => [x, y + filled.share * (lower[i][1] - y)] as const).reverse() : [];
  const glass = { className: "fill-current", fillOpacity: 0.18, stroke: "currentColor", strokeWidth: 1.2 };
  return (
    <g strokeLinejoin="round">
      {filled && filled.share > 0 && (
        <path d={`M${path(upper)} L${path(down)} Z`} fill={filled.colour} fillOpacity={0.7} />
      )}
      <path d={`M${box.x},${box.y} L${path(upper)} L${box.x + box.width},${box.y} Z`} {...glass} />
      <path
        d={`M${box.x + aside},${box.y + box.height} L${path(lower)} L${box.x + box.width + aside},${box.y + box.height} Z`}
        {...glass}
      />
    </g>
  );
}

// ── the cube and the gap ─────────────────────────────────────────────────────

const SCENE = { width: 480, height: 310, floor: 300 } as const;
const CUBE = { x: 75, y: 70, side: 70 } as const;
const LENS: Box = { x: 250, y: 40, width: 218, height: 156 };
/** The gap on the drawing, from the narrowest to the widest: it grows with the logarithm. */
const DRAWN_GAP = { least: 8, more: 72 } as const;

/** What hangs from the cube: its string and a block that grows with the kilograms. */
function Load({ kg, side }: { kg: number; side: number }) {
  const locale = useLocale();
  const x = CUBE.x + CUBE.side / 2;
  const y = CUBE.y + CUBE.side;
  const { value, unit } = massUnit(kg);
  return (
    <g>
      <line x1={x} x2={x} y1={y} y2={y + 14} stroke="currentColor" strokeWidth={1.6} />
      <rect x={x - side / 2} y={y + 14} width={side} height={side} rx={2} className="fill-current" fillOpacity={0.75} />
      <text x={x + side / 2 + 6} y={y + 18 + side / 2} fontSize={12} className="fill-current">
        {`${formatSig(value, locale, 3)} ${unit}`}
      </text>
    </g>
  );
}

/** The words under the magnifier: the gap, what holds, what pulls, and with bare glass how far the attraction carries. */
function Words({ joint, shown }: { joint: Joint; shown: JointFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.superglue.scene.${key}`, o);
  const rows = [
    { key: "holds", colour: hue(HUES[joint.filler]), text: w("holds", { force: writeForce(shown.held_n, locale) }) },
    { key: "pulls", colour: hue(WEIGHT_HUE), text: w("pulls", { force: writeForce(shown.weight_n, locale) }) },
  ];
  const reach =
    shown.bare_nm === null
      ? w("reach_never")
      : w("reach", { gap: writeLength(Math.floor(shown.bare_nm * 100) / 100, locale) });
  return (
    <g fontSize={12} className="fill-current">
      <text x={30} y={22}>
        {w("block")}
      </text>
      <text x={LENS.x} y={26}>
        {w("gap", { gap: writeLength(joint.gap_nm, locale) })}
      </text>
      {rows.map(({ key, colour, text }, i) => (
        <g key={key}>
          <rect x={LENS.x} y={209 + 21 * i} width={11} height={11} fill={colour} />
          <text x={LENS.x + 17} y={219 + 21 * i}>
            {text}
          </text>
        </g>
      ))}
      {joint.filler === "none" && (
        <text x={LENS.x} y={261}>
          {reach}
        </text>
      )}
    </g>
  );
}

/**
 * The cube under its block, and the gap between them magnified. `drop` is how far it has fallen, from 0 at the block to 1
 * on the floor; `sway` turns it about the joint's middle, in degrees.
 */
export function JointView({
  joint,
  shown,
  drop,
  sway = 0,
}: {
  joint: Joint;
  shown: JointFigures;
  drop: number;
  sway?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const side = 16 + 7.5 * Math.cbrt(joint.load_kg);
  const bottom = CUBE.y + CUBE.side + 14 + side;
  const wide = Math.log(joint.gap_nm / GAP_NM[0]) / Math.log(GAP_NM[1] / GAP_NM[0]);
  const gap = DRAWN_GAP.least + DRAWN_GAP.more * wide;
  // Bare glass: the colour goes as far down as the attraction still carries this load.
  const share = joint.filler === "none" ? Math.min(1, (shown.bare_nm ?? 0) / joint.gap_nm) : 1;
  const middle = CUBE.x + CUBE.side / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.superglue.view_scene.${shown.holds ? "hangs" : "lies"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={12} x2={236} y1={SCENE.floor} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      <rect
        x={30}
        y={30}
        width={160}
        height={CUBE.y - 32}
        className="fill-current"
        fillOpacity={0.18}
        stroke="currentColor"
      />
      {joint.filler !== "none" && (
        <line
          x1={CUBE.x}
          x2={CUBE.x + CUBE.side}
          y1={CUBE.y - 1}
          y2={CUBE.y - 1}
          stroke={hue(HUES[joint.filler])}
          strokeWidth={3}
        />
      )}
      {/* Falling is slow at first: the square of the time, as everything falls. */}
      <g transform={`translate(0 ${(SCENE.floor - bottom) * drop * drop})`}>
        <rect
          x={CUBE.x}
          y={CUBE.y}
          width={CUBE.side}
          height={CUBE.side}
          className="fill-current"
          fillOpacity={0.18}
          stroke="currentColor"
        />
        <text x={middle} y={CUBE.y + CUBE.side / 2 + 4} fontSize={12} textAnchor="middle" className="fill-current">
          {`${formatNumber(1, 0, locale)} cm`}
        </text>
        <g transform={`rotate(${sway} ${middle} ${CUBE.y + CUBE.side})`}>
          <Load kg={joint.load_kg} side={side} />
        </g>
      </g>
      <g stroke="currentColor" strokeOpacity={0.4}>
        <line x1={CUBE.x + CUBE.side + 2} y1={CUBE.y - 4} x2={LENS.x} y2={LENS.y} />
        <line x1={CUBE.x + CUBE.side + 2} y1={CUBE.y + 2} x2={LENS.x} y2={LENS.y + LENS.height} />
      </g>
      <Faces box={LENS} gap={gap} depth={0.42 * gap} filled={{ colour: hue(HUES[joint.filler]), share }} />
      <Words joint={joint} shown={shown} />
    </svg>
  );
}

/** Keeps a word legible where a line runs behind it. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

// ── the pull over the gap ────────────────────────────────────────────────────

const CHART = { width: 440, height: 250, left: 56, right: 424, top: 26, foot: 208 } as const;
/** The force axis in powers of ten, N. */
const FORCE = { least: -6, most: 4 } as const;
const FORCE_TICKS = [
  [-6, "µN"],
  [-3, "mN"],
  [0, "N"],
  [3, "kN"],
] as const;
const GAP_TICKS = [
  [1, 1, "nm"],
  [10, 10, "nm"],
  [100, 100, "nm"],
  [1e3, 1, "µm"],
  [1e4, 10, "µm"],
  [1e5, 100, "µm"],
] as const;
const chartX = (nm: number) =>
  CHART.left + (Math.log(nm / GAP_NM[0]) / Math.log(GAP_NM[1] / GAP_NM[0])) * (CHART.right - CHART.left);
const chartY = (n: number) =>
  CHART.foot - ((Math.log10(n) - FORCE.least) / (FORCE.most - FORCE.least)) * (CHART.foot - CHART.top);
const BEND_POINTS = 60;

/** One filler's line, as far as it stays on the chart. */
function linePoints(filler: Filler): string {
  const end = widestNm(filler, 10 ** FORCE.least) ?? GAP_NM[0];
  const gaps = Array.from({ length: BEND_POINTS + 1 }, (_, i) => GAP_NM[0] * (end / GAP_NM[0]) ** (i / BEND_POINTS));
  return path(gaps.map((nm) => [chartX(nm), chartY(heldN(filler, nm))] as const));
}

/** What 1 cm² holds over the gap, both axes in powers of ten: glass alone, water, superglue; dashed what pulls. */
export function PullChart({ joint, shown }: { joint: Joint; shown: JointFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.superglue.chart.${key}`);
  const { left, right, top, foot } = CHART;
  const pull = chartY(shown.weight_n);
  const watery = chartY(heldN("water", GAP_NM[0]));
  const wateryEnd = chartY(heldN("water", GAP_NM[1]));
  const glued = chartY(heldN("glue", 1));
  // Names step aside where another line would run through them: the weight's from water's end, the glue's from the weight.
  const weightBelow = wateryEnd < pull + 3 && wateryEnd > pull - 32;
  const glueBelow = pull < glued + 2 && pull > glued - 20;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.superglue.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {FORCE_TICKS.map(([power, unit]) => (
          <g key={power}>
            <line
              x1={left}
              x2={right}
              y1={chartY(10 ** power)}
              y2={chartY(10 ** power)}
              stroke="currentColor"
              strokeOpacity={0.2}
            />
            <text x={left - 8} y={chartY(10 ** power) + 4} textAnchor="end">
              {`${formatNumber(1, 0, locale)} ${unit}`}
            </text>
          </g>
        ))}
        {GAP_TICKS.map(([nm, value, unit]) => (
          <text key={nm} x={chartX(nm)} y={foot + 15} textAnchor="middle">
            {`${formatNumber(value, 0, locale)} ${unit}`}
          </text>
        ))}
      </g>
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      <line x1={left} x2={right} y1={pull} y2={pull} stroke={hue(WEIGHT_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      {(["none", "water", "glue"] as const).map((filler) => (
        <path
          key={filler}
          d={`M${linePoints(filler)}`}
          fill="none"
          stroke={hue(HUES[filler])}
          strokeWidth={filler === joint.filler ? 4 : 2}
        />
      ))}
      <circle
        cx={chartX(joint.gap_nm)}
        cy={chartY(Math.max(shown.held_n, 10 ** FORCE.least))}
        r={5.5}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={11} className="fill-current">
        <text x={4} y={13}>
          {c("up")}
        </text>
        <text x={glueBelow ? chartX(1e3) : left + 8} y={glueBelow ? glued + 14 : glued - 6}>
          {c("glue")}
        </text>
        {/* On the side of the water's line that the dashed line is not on. */}
        <text x={chartX(100)} y={pull > watery ? watery - 6 : watery + 14}>
          {c("water")}
        </text>
        <text x={chartX(75)} y={158} {...HALO}>
          {c("none")}
        </text>
        <text x={right} y={weightBelow ? pull + 14 : pull - 6} textAnchor="end">
          {c("weight")}
        </text>
        <text x={right} y={foot + 33} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

const STEPS = { width: 440, height: 168 } as const;
const PANEL = { y: 32, width: 118, height: 96, gap: 24, depth: 11.9 } as const;
const PANELS = [
  { key: "dry", x: 10, aside: 0, filler: null },
  { key: "wet", x: 156, aside: 14, filler: "water" },
  { key: "hard", x: 312, aside: 0, filler: "glue" },
] as const;

/** Two rough faces three times: dry they touch at their hilltops, wet they touch all over but slide, hard they stay. */
export function StepsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.superglue.steps.${key}`);
  const arrowY = PANEL.y + PANEL.height - 14;
  return (
    <svg
      viewBox={`0 0 ${STEPS.width} ${STEPS.height}`}
      role="img"
      aria-label={t("experiments.superglue.view_steps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PANELS.map(({ key, x, aside, filler }) => (
        <g key={key}>
          <Faces
            box={{ x, y: PANEL.y, width: PANEL.width, height: PANEL.height }}
            gap={PANEL.gap}
            depth={PANEL.depth}
            reliefs={[evenHills, evenHills]}
            aside={aside}
            filled={filler ? { colour: hue(HUES[filler]), share: 1 } : undefined}
          />
          <g fontSize={12} className="fill-current">
            <text x={x} y={20}>
              {w(key)}
            </text>
            <text x={x} y={150}>
              {w(`${key}_says`)}
            </text>
          </g>
        </g>
      ))}
      <path
        d={`M196,${arrowY} h36 m-8,-5 l8,5 l-8,5`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  );
}
