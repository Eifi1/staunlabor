/**
 * The drawings of the plank's page: `SceneView`, `SectionView`, `TrickChart`.
 *
 * Apart from `girder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `girder-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/girder.ts`); only
 * how much the bend is enlarged is the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { momentNm, sagM, shape, type GirderFigures, type Plank, type Section } from "./simulate/girder";
import { STAGE, VIEW_FRAME } from "./stage";

/**
 * The scene in its own units: the middle, the most the span may take, the
 * supports' tips, the gap's floor, and the most a plank's height may take, so a
 * deep plank across a short gap keeps its proportions by a shorter span.
 */
const SCENE = { width: 560, height: 320, cx: 280, span: 420, rest: 112, floor: 308, tallest: 60 };
const SQUEEZE_HUE = 0;
const STRETCH_HUE = 3;
const LOAD_HUE = 4;
const BREAK_HUE = 3;
/** The enlargements of the bend the scene chooses from, and the most of the span it may draw. */
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000] as const;
const MOST_DRAWN = 0.45;
/** The load the enlargement is chosen for: 100 kg in the middle of the same plank laid flat. */
const REFERENCE_KG = 100;
const SLICES = 48;

/** The largest step that draws `sag` within the most of `span`; 1 where none does. */
const stepFor = (sag: number, span: number) => STEPS.filter((s) => s * sag <= MOST_DRAWN * span).at(-1) ?? 1;

/**
 * How much the scene enlarges the bend: chosen for the same plank laid flat
 * under 100 kg in its middle, so turning it on edge or making it an I keeps the
 * enlargement and shows how much less it bends; smaller where the plank as it
 * is would sag past the drawing.
 */
function enlargement(plank: Plank, shown: GirderFigures): number {
  const reference: Plank = { ...plank, section: "flat", load_kg: REFERENCE_KG, at: 0.5 };
  const flatSag = sagM(reference, plank.span_m / 2);
  return Math.min(stepFor(flatSag, plank.span_m), stepFor(shown.sag_most_m, plank.span_m));
}

/** Where the plank stands on screen: its scale, its supports, half its height, its middle line at rest. */
interface Frame {
  perM: number;
  left: number;
  right: number;
  half: number;
  rest: number;
  times: number;
}

function frameOf(plank: Plank, shown: GirderFigures): Frame {
  const perM = Math.min(SCENE.span / plank.span_m, SCENE.tallest / shown.height_m);
  const half = Math.max(1.5, (shown.height_m * perM) / 2);
  const reach = (plank.span_m * perM) / 2;
  // The plank's bottom edge lies on the supports' tips.
  return {
    perM,
    left: SCENE.cx - reach,
    right: SCENE.cx + reach,
    half,
    rest: SCENE.rest - half,
    times: enlargement(plank, shown),
  };
}

/** The plank's middle line on screen, `x` m from the left support: bent, or broken into a V. */
function lineAt(plank: Plank, shown: GirderFigures, f: Frame, x: number): number {
  if (shown.breaks) {
    const kink = Math.min(Math.max(shown.moment_most_at_m, 0.05 * plank.span_m), 0.95 * plank.span_m);
    const depth = 0.3 * (f.right - f.left);
    const share = x <= kink ? x / kink : (plank.span_m - x) / (plank.span_m - kink);
    return f.rest + depth * share;
  }
  return f.rest + Math.min(f.times * sagM(plank, x), MOST_DRAWN * plank.span_m) * f.perM;
}

/** The ground either side of the gap, the supports' wedges and the gap's floor. */
function Banks({ f }: { f: Frame }) {
  const top = SCENE.rest + 12;
  return (
    <g className="fill-current">
      <rect x={0} y={top} width={f.left} height={SCENE.height - top} fillOpacity={0.2} />
      <rect x={f.right} y={top} width={SCENE.width - f.right} height={SCENE.height - top} fillOpacity={0.2} />
      <line x1={f.left} y1={SCENE.floor} x2={f.right} y2={SCENE.floor} stroke="currentColor" opacity={0.3} />
      {[f.left, f.right].map((x) => (
        <path key={x} d={`M${x},${SCENE.rest + 2} l-9,10 h18 Z`} fillOpacity={0.7} />
      ))}
    </g>
  );
}

/** The squeezed top and the stretched bottom of each slice, as strong as the edge's stress over the strength. */
function StressSlices({ plank, shown, f }: { plank: Plank; shown: GirderFigures; f: Frame }) {
  const hue = useChartHue();
  const resist = (shown.strength_pa * shown.i_m4) / (shown.height_m / 2);
  const xs = Array.from({ length: SLICES + 1 }, (_, i) => (plank.span_m * i) / SLICES);
  const ys = xs.map((x) => lineAt(plank, shown, f, x));
  return (
    <g>
      <defs>
        <linearGradient id="girder-squeeze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hue(SQUEEZE_HUE)} stopOpacity={1} />
          <stop offset="1" stopColor={hue(SQUEEZE_HUE)} stopOpacity={0} />
        </linearGradient>
        <linearGradient id="girder-stretch" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hue(STRETCH_HUE)} stopOpacity={0} />
          <stop offset="1" stopColor={hue(STRETCH_HUE)} stopOpacity={1} />
        </linearGradient>
      </defs>
      {xs.slice(0, -1).map((x, i) => {
        const strength = shown.breaks ? 1 : Math.min(1, momentNm(plank, x + plank.span_m / SLICES / 2) / resist);
        const [x0, x1] = [f.left + x * f.perM, f.left + xs[i + 1] * f.perM];
        const [y0, y1] = [ys[i], ys[i + 1]];
        const opacity = 0.15 + 0.85 * Math.sqrt(strength);
        return (
          <g key={i} opacity={opacity}>
            <path
              d={`M${x0},${y0 - f.half} L${x1},${y1 - f.half} L${x1},${y1} L${x0},${y0} Z`}
              fill="url(#girder-squeeze)"
            />
            <path
              d={`M${x0},${y0} L${x1},${y1} L${x1},${y1 + f.half} L${x0},${y0 + f.half} Z`}
              fill="url(#girder-stretch)"
            />
          </g>
        );
      })}
    </g>
  );
}

/** The plank's outline, its middle line dashed, and the I's flanges or the tube's wall as thin lines. */
function Outline({ plank, shown, f }: { plank: Plank; shown: GirderFigures; f: Frame }) {
  const wall = shown.wall_m * f.perM;
  const xs = Array.from({ length: SLICES + 1 }, (_, i) => (plank.span_m * i) / SLICES);
  const at = (dy: number) => xs.map((x) => `${f.left + x * f.perM},${lineAt(plank, shown, f, x) + dy}`).join(" ");
  const inner = shown.wall_m > 0 && f.half - wall > 1;
  return (
    <g fill="none" stroke="currentColor">
      <polyline points={at(-f.half)} strokeWidth={1.3} />
      <polyline points={at(f.half)} strokeWidth={1.3} />
      <polyline points={at(0)} strokeDasharray="5 4" opacity={0.7} />
      {inner && <polyline points={at(-f.half + wall)} strokeWidth={0.6} opacity={0.6} />}
      {inner && <polyline points={at(f.half - wall)} strokeWidth={0.6} opacity={0.6} />}
    </g>
  );
}

/** The deepest sag, measured down from the plank's middle line at rest. */
function SagMark({ shown, f, deep }: { shown: GirderFigures; f: Frame; deep: [number, number] }) {
  const locale = useLocale();
  const [x, y] = deep;
  if (shown.breaks || shown.sag_most_m <= 0 || y - f.rest <= 6) return null;
  return (
    <g stroke="currentColor" opacity={0.8}>
      <line x1={x} y1={f.rest} x2={x} y2={y} strokeDasharray="2 2" />
      <text x={x} y={y + f.half + 16} fontSize={12} textAnchor="middle" className="fill-current" stroke="none">
        {`${formatNumber(1000 * shown.sag_most_m, shown.sag_most_m < 0.01 ? 2 : 1, locale)} mm`}
      </text>
    </g>
  );
}

/**
 * The exhibit from the side: the gap between two banks, the plank on its two
 * supports, as thick as it is high against its span (a deep plank across a
 * short gap drawn with a shorter span), bent by the port's sag enlarged as the
 * corner says, its top squeezed and its bottom stretched in two colours as
 * strongly as the stress at that place nears the strength, its middle line
 * dashed; the load as a weight where it stands; the deepest sag measured.
 * Broken, the plank folds at its most stressed place.
 */
export function SceneView({ plank, shown }: { plank: Plank; shown: GirderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = frameOf(plank, shown);
  const loadX = f.left + shown.place_m * f.perM;
  const loadY = lineAt(plank, shown, f, shown.place_m) - f.half;
  const deep: [number, number] = [f.left + shown.sag_most_at_m * f.perM, lineAt(plank, shown, f, shown.sag_most_at_m)];
  const p = (key: string, o?: Record<string, string>) => t(`experiments.girder.play.${key}`, o);
  const word = plank.material === "steel" ? p("yields") : p("breaks_word");
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.girder.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Banks f={f} />
      <StressSlices plank={plank} shown={shown} f={f} />
      <Outline plank={plank} shown={shown} f={f} />
      <SagMark shown={shown} f={f} deep={deep} />
      {plank.load_kg > 0 && (
        <g>
          <rect x={loadX - 14} y={loadY - 24} width={28} height={24} rx={3} fill={hue(LOAD_HUE)} fillOpacity={0.85} />
          <text x={loadX} y={loadY - 30} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(plank.load_kg, plank.load_kg < 10 ? 1 : 0, locale)} kg`}
          </text>
        </g>
      )}
      {shown.breaks && (
        <text x={SCENE.width - 10} y={24} fontSize={15} fontWeight={700} textAnchor="end" fill={hue(BREAK_HUE)}>
          {word}
        </text>
      )}
      <text x={10} y={SCENE.height - 10} fontSize={12} className="fill-current">
        {f.times === 1 ? p("true_scale") : p("enlarged", { n: formatNumber(f.times, 0, locale) })}
      </text>
    </svg>
  );
}

/** The section's frame, in its own units: the section's box, and the stress's axis beside it, a fixed height. */
const CUT = { width: 320, height: 190, box: 130, cx: 80, cy: 95, axis: 236, half: 64, tall: 55 };

/** The section's outline at its box's scale: a rectangle, an I or a ring, its middle line at `CUT.cy`. */
function SectionShape({ shown, section, scale }: { shown: GirderFigures; section: Section; scale: number }) {
  const [w, h, t] = [shown.width_m * scale, shown.height_m * scale, shown.wall_m * scale];
  const [x, y] = [CUT.cx - w / 2, CUT.cy - h / 2];
  if (section === "tube") {
    const r = h / 2;
    return (
      <path
        d={`M${CUT.cx - r},${CUT.cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z M${CUT.cx - r + t},${CUT.cy} a${r - t},${r - t} 0 1,1 ${2 * (r - t)},0 a${r - t},${r - t} 0 1,1 ${-2 * (r - t)},0 Z`}
        fillRule="evenodd"
      />
    );
  }
  if (section === "ibeam") {
    const web = `M${CUT.cx - t / 2},${y + t} h${t} v${h - 2 * t} h${-t} Z`;
    return <path d={`M${x},${y} h${w} v${t} h${-w} Z M${x},${y + h - t} h${w} v${t} h${-w} Z ${web}`} />;
  }
  return <rect x={x} y={y} width={w} height={h} />;
}

/** The stress's scale: a quarter more than the edge's stress, at least a fifth of the strength. */
const stressSpan = (shown: GirderFigures) => Math.max(1.25 * shown.stress_most_pa, 0.2 * shown.strength_pa);

/**
 * The plank cut through where it is stressed most: its section at true
 * proportions, the middle line dashed, and beside it the stress across its
 * height (drawn at one height for every section, its top and bottom joined to
 * the section's by dotted lines), squeezed above and stretched below, growing
 * straight from nothing on the middle line to the edges; the material's
 * strength dashed either side where it falls within the scale.
 */
export function SectionView({ plank, shown }: { plank: Plank; shown: GirderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = CUT.box / Math.max(shown.height_m, shown.width_m);
  const [h, w] = [shown.height_m * scale, shown.width_m * scale];
  const span = stressSpan(shown);
  const reach = (shown.stress_most_pa / span) * CUT.half;
  const limit = (shown.strength_pa / span) * CUT.half;
  const [top, bottom] = [CUT.cy - CUT.tall, CUT.cy + CUT.tall];
  const mpa = (pa: number) => `${formatNumber(pa / 1e6, pa < 1e7 ? 2 : 1, locale)} MPa`;
  const c = (key: string) => t(`experiments.girder.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.girder.view_section")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fillOpacity={0.35} stroke="currentColor" strokeWidth={1}>
        <SectionShape shown={shown} section={plank.section} scale={scale} />
      </g>
      <g stroke="currentColor" opacity={0.45} strokeDasharray="1 3">
        <line x1={CUT.cx + w / 2 + 4} y1={CUT.cy - h / 2} x2={CUT.axis - CUT.half} y2={top} />
        <line x1={CUT.cx + w / 2 + 4} y1={CUT.cy + h / 2} x2={CUT.axis - CUT.half} y2={bottom} />
      </g>
      <line
        x1={8}
        y1={CUT.cy}
        x2={CUT.width - 8}
        y2={CUT.cy}
        stroke="currentColor"
        strokeDasharray="4 3"
        opacity={0.6}
      />
      {limit <= CUT.half + 1 &&
        [-1, 1].map((side) => (
          <line
            key={side}
            x1={CUT.axis + side * limit}
            y1={top - 4}
            x2={CUT.axis + side * limit}
            y2={bottom + 4}
            stroke="currentColor"
            strokeDasharray="3 3"
            opacity={0.6}
          />
        ))}
      <line x1={CUT.axis} y1={top - 4} x2={CUT.axis} y2={bottom + 4} stroke="currentColor" />
      <path d={`M${CUT.axis},${CUT.cy} L${CUT.axis - reach},${top} L${CUT.axis},${top} Z`} fill={hue(SQUEEZE_HUE)} />
      <path
        d={`M${CUT.axis},${CUT.cy} L${CUT.axis + reach},${bottom} L${CUT.axis},${bottom} Z`}
        fill={hue(STRETCH_HUE)}
      />
      <text x={CUT.axis} y={top - 10} fontSize={10} textAnchor="middle" className="fill-current">
        {`${c("squeezed")} −${mpa(shown.stress_most_pa)}`}
      </text>
      <text x={CUT.axis} y={bottom + 18} fontSize={10} textAnchor="middle" className="fill-current">
        {`${c("stretched")} +${mpa(shown.stress_most_pa)}`}
      </text>
      <text x={8} y={CUT.height - 6} fontSize={9} className="fill-current">
        {`${c("strength")} ${formatNumber(shown.strength_pa / 1e6, 0, locale)} MPa`}
      </text>
    </svg>
  );
}

/** The trick's chart, in its own units. */
const CHART = { width: 320, height: 190, left: 40, right: 236, base: 158, top: 20 };
const TRICK_SECTIONS: readonly Section[] = ["edge", "ibeam", "tube"];
/** The least room between two labels beside the dots, in the chart's units. */
const LABEL_GAP = 12;

/** The labels' heights: each at its dot, pushed down where it would touch the one above. */
function spread(ys: number[]): number[] {
  const order = ys.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const out = [...ys];
  let last = -Infinity;
  for (const [v, i] of order) {
    out[i] = Math.max(v, last + LABEL_GAP);
    last = out[i];
  }
  return out;
}

/**
 * Why the plank on edge bends so much less: the same wood stood taller. For a
 * rectangle of the plank's area `A`, `I = A·H²/12`, so its stiffness over the
 * flat plank's grows as the height squared, a straight line on these two log
 * scales from the plank's thickness (flat) to its width (on edge). The I and
 * the tube, as tall as the plank on edge, stand above the line: their wood is
 * further from the middle.
 */
export function TrickChart({ plank }: { plank: Plank }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = [plank.thickness_m, plank.width_m];
  const flatI = shape({ ...plank, section: "flat" }).i_m4;
  const ratio = (s: Section) => shape({ ...plank, section: s }).i_m4 / flatI;
  const most = Math.max(...TRICK_SECTIONS.map(ratio)) * 1.6;
  const x = (hM: number) => CHART.left + (Math.log(hM / low) / Math.log(high / low)) * (CHART.right - CHART.left);
  const y = (r: number) => CHART.base - (Math.log(r) / Math.log(most)) * (CHART.base - CHART.top);
  const ticks = [1, 10, 100, 1000, 10_000].filter((r) => r <= most);
  const labels = spread(TRICK_SECTIONS.map((s) => y(ratio(s)) + 3));
  const c = (key: string) => t(`experiments.girder.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.girder.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map((r) => (
        <text key={r} x={CHART.left - 4} y={y(r) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(r, 0, locale)}×`}
        </text>
      ))}
      {[low, high].map((hM) => (
        <text key={hM} x={x(hM)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(1000 * hM, 0, locale)} mm`}
        </text>
      ))}
      <line x1={x(low)} y1={y(1)} x2={x(high)} y2={y(ratio("edge"))} stroke={hue(1)} strokeWidth={2.2} />
      <circle cx={x(low)} cy={y(1)} r={3.5} fill={hue(1)} />
      <text x={x(low) + 6} y={y(1) - 6} fontSize={9} className="fill-current">
        {t("experiments.girder.play.sections.flat")}
      </text>
      {TRICK_SECTIONS.map((s, k) => (
        <g key={s}>
          <circle cx={x(high)} cy={y(ratio(s))} r={s === plank.section ? 5 : 3.5} fill={hue(k + 1)} />
          <text x={x(high) + 8} y={labels[k]} fontSize={9} fill={hue(k + 1)}>
            {`${t(`experiments.girder.play.sections.${s}`)} ${formatNumber(ratio(s), 0, locale)}×`}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_height")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_stiffer")}
      </text>
    </svg>
  );
}
