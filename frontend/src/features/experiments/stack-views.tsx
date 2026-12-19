/**
 * The drawings of the floating ring magnets' page: `StackView`, `ForceChart`, `TrickView`.
 *
 * Apart from `stack-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `stack-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/stack.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { repulsionN, type Ring, type StackFigures } from "./simulate/stack";
import { STAGE, VIEW_FRAME } from "./stage";

/** The north halves red (the palette's, as the compass needles' are), the south halves in the ink. */
const NORTH_HUE = 4;
/** The exact force and stack, and the dipoles'. */
const EXACT_HUE = 0;
const DIPOLE_HUE = 2;

/** The scene in its own units: the floor, the rod's axis, the gaps' labels, the widest ring. */
const SCENE = { width: 360, height: 420, floor: 396, axis: 140, label: 238, widest: 150, headroom: 44 };

const mm = (metres: number, locale: string, digits = 1) => formatNumber(metres * 1000, digits, locale);

/** One ring cut along the rod: its two walls (one block without a hole), each
 *  half coloured by the pole it shows, north up on every other ring. */
function RingCut({ ring, y, s, northUp }: { ring: Ring; y: number; s: number; northUp: boolean }) {
  const hue = useChartHue();
  const outer = (ring.outer_m / 2) * s;
  const inner = (ring.inner_m / 2) * s;
  const h = ring.thickness_m * s;
  const walls = inner > 0 ? [-outer, inner] : [-outer];
  const width = inner > 0 ? outer - inner : 2 * outer;
  const halves = northUp ? ["N", "S"] : ["S", "N"];
  return (
    <g>
      {walls.map((x0) =>
        halves.map((pole, k) => (
          <rect
            key={`${x0}-${pole}`}
            x={SCENE.axis + x0}
            y={y + (k * h) / 2}
            width={width}
            height={h / 2}
            fill={pole === "N" ? hue(NORTH_HUE) : "currentColor"}
            fillOpacity={pole === "N" ? 0.85 : 0.45}
          />
        )),
      )}
      {width >= 12 &&
        h >= 18 &&
        halves.map((pole, k) => (
          <text
            key={pole}
            x={SCENE.axis + outer - width / 2}
            y={y + ((k + 0.5) * h) / 2 + 3.5}
            fontSize={9}
            textAnchor="middle"
            className="fill-current"
            fillOpacity={0.9}
          >
            {pole}
          </text>
        ))}
    </g>
  );
}

/** The rod through the holes, or a clear tube round rings without one. */
function Guide({ ring, s, top }: { ring: Ring; s: number; top: number }) {
  if (ring.inner_m > 0) {
    const r = Math.max(1, (ring.inner_m / 2) * s * 0.8);
    return (
      <rect
        x={SCENE.axis - r}
        y={top}
        width={2 * r}
        height={SCENE.floor - top}
        className="fill-current"
        fillOpacity={0.15}
      />
    );
  }
  const r = (ring.outer_m / 2) * s + 3;
  return (
    <g stroke="currentColor" strokeOpacity={0.4}>
      <line x1={SCENE.axis - r} y1={top} x2={SCENE.axis - r} y2={SCENE.floor} />
      <line x1={SCENE.axis + r} y1={top} x2={SCENE.axis + r} y2={SCENE.floor} />
    </g>
  );
}

/** The push on the top ring, an arrow down onto it with its force. */
function PushArrow({ y, push }: { y: number; push: number }) {
  const locale = useLocale();
  return (
    <g stroke="currentColor" strokeWidth={2}>
      <line x1={SCENE.axis} y1={y - 34} x2={SCENE.axis} y2={y - 4} />
      <path d={`M${SCENE.axis - 5},${y - 11} L${SCENE.axis},${y - 3} L${SCENE.axis + 5},${y - 11}`} fill="none" />
      <text x={SCENE.axis + 8} y={y - 22} fontSize={11} stroke="none" className="fill-current">
        {`${formatNumber(push, push < 1 ? 2 : 1, locale)} N`}
      </text>
    </g>
  );
}

/** Where each gap's label stands: beside the middle of the gap, from the
 *  bottom up; a label closer than a line to the one below is left out, but
 *  the largest gap's never. */
function gapLabels(
  shown: StackFigures,
  heights: readonly number[],
  ring: Ring,
  yOf: (z: number) => number,
): { c: number; low: number; high: number; y: number; largest: boolean }[] {
  const out: { c: number; low: number; high: number; y: number; largest: boolean }[] = [];
  for (let c = 0; c < shown.gaps_m.length; c++) {
    const low = yOf((heights[c] ?? 0) + ring.thickness_m);
    const high = yOf(heights[c + 1] ?? 0);
    const y = (low + high) / 2 + 4;
    const largest = c === shown.largest && !shown.closed[c];
    const below = out[out.length - 1];
    if (!largest && below && below.y - y < 12) continue;
    out.push({ c, low, high, y, largest });
  }
  return out;
}

/**
 * The stack from the side, cut along the rod and to scale: the rod (a tube
 * round rings without a hole), each ring's two walls with their poles, north
 * up on every other one, and each gap's height beside it, the largest in the
 * page's colour. The scale is the one eight of these rings would need, so it
 * stays as rings come and go. `heights` are the rings' lower faces as drawn,
 * which settle towards the port's.
 */
export function StackView({
  ring,
  shown,
  heights,
  reach,
  push,
}: {
  ring: Ring;
  shown: StackFigures;
  heights: readonly number[];
  reach: number;
  push: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = Math.min(SCENE.widest / ring.outer_m, (SCENE.floor - SCENE.headroom) / Math.max(reach, 0.01));
  const yOf = (z: number) => SCENE.floor - z * s;
  const top = yOf((heights[heights.length - 1] ?? 0) + ring.thickness_m);
  const labels = gapLabels(shown, heights, ring, yOf);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.stack.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Guide ring={ring} s={s} top={Math.min(top - 24, SCENE.floor - 40)} />
      <line x1={20} y1={SCENE.floor} x2={SCENE.width - 20} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      {heights.map((z, k) => (
        <RingCut key={k} ring={ring} y={yOf(z + ring.thickness_m)} s={s} northUp={k % 2 === 0} />
      ))}
      {labels.map(({ c, low, high, y, largest }) => (
        <g key={c}>
          <line
            x1={SCENE.label - 8}
            y1={low}
            x2={SCENE.label - 8}
            y2={high}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
          <text
            x={SCENE.label}
            y={y}
            fontSize={11}
            className={largest ? "font-semibold" : "fill-current"}
            fill={largest ? hue(EXACT_HUE) : undefined}
          >
            {`${mm(shown.gaps_m[c], locale)} mm`}
          </text>
        </g>
      ))}
      {push > 0 && <PushArrow y={top} push={push} />}
    </svg>
  );
}

/** The chart in its own units: the plot's edges. */
const CHART = { width: 560, height: 300, left: 58, right: 470, top: 18, base: 262 };

/** A round step for the gap's axis, mm, about five of them across. */
function stepMm(most: number): number {
  const rough = most / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((f) => f * power).find((step) => step >= rough) ?? 10 * power;
}

/** An SVG path through `points`, lifted where a point lies above `top` (the
 *  dipoles' force grows without end as the gap closes). */
function pathOf(points: readonly (readonly [number, number])[], top: number): string {
  const parts: string[] = [];
  let drawing = false;
  for (const [px, py] of points) {
    if (py < top) {
      drawing = false;
      continue;
    }
    parts.push(`${drawing ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`);
    drawing = true;
  }
  return parts.join(" ");
}

/**
 * The push between two rings over the gap between them, the force on a log
 * scale: the exact force (from its value at contact) and the dipoles' (which
 * grows without end as the gap closes, drawn up to the chart's top); each gap
 * of the stack as a dot at the load it carries, the rings above it and the
 * push, filled for the computed stack and open for the dipoles'.
 */
export function ForceChart({ ring, shown, push }: { ring: Ring; shown: StackFigures; push: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stack.chart.${key}`);
  const loads = shown.gaps_m.map((_, k) => (shown.gaps_m.length - k) * shown.weight_n + push);
  const most = Math.max(...shown.gaps_m, ...shown.dipole_gaps_m, 0.005) * 1.25;
  const step = stepMm(most * 1000);
  const span = Math.ceil((most * 1000) / step) * step;
  const low = Math.min(...loads) / 4;
  const high = Math.max(shown.contact_n * 1.5, Math.max(...loads) * 4);
  const x = (gap: number) => CHART.left + ((gap * 1000) / span) * (CHART.right - CHART.left);
  const y = (f: number) =>
    CHART.base - (Math.log(Math.max(f, low) / low) / Math.log(high / low)) * (CHART.base - CHART.top);
  const gaps = Array.from({ length: 81 }, (_, k) => (span / 1000) * (k / 80));
  const line = (force: (g: number) => number) =>
    pathOf(
      gaps.map((g) => [x(g), y(force(g))] as const),
      CHART.top,
    );
  const decades = Array.from({ length: 12 }, (_, k) => 10 ** (k - 4)).filter((f) => f >= low && f <= high);
  const ticks = Array.from({ length: Math.round(span / step) + 1 }, (_, k) => k * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stack.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={line((g) => repulsionN(ring, g, "dipole"))}
        fill="none"
        stroke={hue(DIPOLE_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <path d={line((g) => repulsionN(ring, g))} fill="none" stroke={hue(EXACT_HUE)} strokeWidth={2.5} />
      {loads.map((load, k) => (
        <g key={k}>
          <circle
            cx={x(shown.dipole_gaps_m[k])}
            cy={y(load)}
            r={4}
            fill="none"
            stroke={hue(DIPOLE_HUE)}
            strokeWidth={2}
          />
          <circle cx={x(shown.gaps_m[k])} cy={y(load)} r={4.5} fill={hue(EXACT_HUE)} />
        </g>
      ))}
      <text x={CHART.right + 6} y={y(repulsionN(ring, span / 1000)) + 4} fontSize={10} className="fill-current">
        {c("exact")}
      </text>
      <text
        x={CHART.right + 6}
        y={y(repulsionN(ring, span / 1000, "dipole")) - 6}
        fontSize={10}
        className="fill-current"
      >
        {c("dipole")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map((g) => (
        <text key={g} x={x(g / 1000)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(g, 0, locale)}
        </text>
      ))}
      {decades.map((f) => (
        <text key={f} x={CHART.left - 4} y={y(f) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(f, f < 1 ? Math.round(-Math.log10(f)) : 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_gap")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_force")}
      </text>
    </svg>
  );
}

/** The trick's picture in its own units: the two stacks' axes and the floor. */
const TRICK = { width: 520, height: 300, floor: 280, left: 130, right: 390, widest: 90, headroom: 30 };

/** One stack of plain rings at `axis`, its gaps' heights at `labelX`. */
function PlainStack({
  ring,
  gaps,
  axis,
  labelX,
  anchor,
  s,
}: {
  ring: Ring;
  gaps: readonly number[];
  axis: number;
  labelX: number;
  anchor: "start" | "end";
  s: number;
}) {
  const locale = useLocale();
  const t = ring.thickness_m;
  const z = gaps.reduce<number[]>((at, g) => [...at, at[at.length - 1] + t + g], [0]);
  const w = (ring.outer_m / 2) * s;
  const y = (h: number) => TRICK.floor - h * s;
  return (
    <g>
      {z.map((h, k) => (
        <rect
          key={k}
          x={axis - w}
          y={y(h + t)}
          width={2 * w}
          height={t * s}
          className="fill-current"
          fillOpacity={0.55}
        />
      ))}
      {gaps.map((g, k) => (
        <text
          key={k}
          x={labelX}
          y={(y(z[k] + t) + y(z[k + 1])) / 2 + 4}
          fontSize={11}
          textAnchor={anchor}
          className="fill-current"
        >
          {`${mm(g, locale)} mm`}
        </text>
      ))}
    </g>
  );
}

/**
 * The page's stack as computed beside the same rings as point dipoles, to one
 * scale: each gap's height on its outer side, and between the two stacks how
 * many rings each gap carries.
 */
export function TrickView({ ring, shown }: { ring: Ring; shown: StackFigures }) {
  const { t } = useTranslation();
  const tops = [shown.gaps_m, shown.dipole_gaps_m].map(
    (gaps) => gaps.reduce((sum, g) => sum + g, 0) + (gaps.length + 1) * ring.thickness_m,
  );
  const s = Math.min(TRICK.widest / ring.outer_m, (TRICK.floor - TRICK.headroom) / Math.max(...tops));
  const z = shown.gaps_m.reduce<number[]>((at, g) => [...at, at[at.length - 1] + ring.thickness_m + g], [0]);
  const half = (ring.outer_m / 2) * s;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.stack.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={20} y1={TRICK.floor} x2={TRICK.width - 20} y2={TRICK.floor} stroke="currentColor" strokeWidth={2} />
      <PlainStack ring={ring} gaps={shown.gaps_m} axis={TRICK.left} labelX={TRICK.left - half - 8} anchor="end" s={s} />
      <PlainStack
        ring={ring}
        gaps={shown.dipole_gaps_m}
        axis={TRICK.right}
        labelX={TRICK.right + half + 8}
        anchor="start"
        s={s}
      />
      {shown.gaps_m.map((g, k) => (
        <text
          key={k}
          x={(TRICK.left + TRICK.right) / 2}
          y={TRICK.floor - (z[k] + ring.thickness_m + g / 2) * s + 4}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {`${shown.gaps_m.length - k}·m·g`}
        </text>
      ))}
      <text x={TRICK.left} y={16} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.stack.trick.exact")}
      </text>
      <text x={TRICK.right} y={16} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.stack.trick.dipole")}
      </text>
    </svg>
  );
}
