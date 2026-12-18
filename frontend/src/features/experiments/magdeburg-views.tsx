/**
 * The drawings of the Magdeburg hemispheres' page: `SceneView`, `ForceChart`, `TrickView`.
 *
 * Apart from `magdeburg-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `magdeburg-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/magdeburg.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { forceN, pressurePa, SEA_PA, type Hemispheres, type MagdeburgFigures } from "./simulate/magdeburg";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the ball's middle, its radius for 0 and 1 m across, the horses' spacing. */
const SCENE = { width: 560, height: 260, cx: 280, cy: 158, r0: 26, rPerM: 56, rank: 32, file: 20 };
/** A horse's length and the room a team keeps clear of the drawing's edge and for leaning. */
const HORSE_LONG = 28;
const EDGE = 12;
/** Dots of air inside a full ball, scattered once. */
const DOTS = 90;
const AIR_HUE = 2;
const PULL_HUE = 4;
const LIMIT_HUE = 1;

/** The dots' places in a disc of radius 1, by the golden angle, shown in a scattered order. */
const DOT_PLACES = Array.from({ length: DOTS }, (_, k) => {
  const r = Math.sqrt((k + 0.5) / DOTS);
  const a = k * 2.399963229728653;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
});
const DOT_ORDER = DOT_PLACES.map((_, k) => (k * 37) % DOTS);

/** How far each half has moved out as the horses pull, and how far they lean. */
export interface Motion {
  /** Each half's shift outwards, in the scene's units. */
  apart: number;
  /** The horses' lean outwards, in the scene's units. */
  lean: number;
  /** The pump's piston, 0 at the bottom of its stroke, 1 at the top. */
  piston: number;
  /** A bang drawn at the seal. */
  bang: boolean;
}

export const STILL: Motion = { apart: 0, lean: 0, piston: 0, bang: false };

const radiusOf = (diameter: number) => SCENE.r0 + SCENE.rPerM * diameter;

/** A horse from the side, facing right, in a box 28 by 18: body, neck, head, legs, tail. */
function Horse({ x, y, left }: { x: number; y: number; left: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${left ? -1 : 1},1)`} aria-hidden>
      <ellipse cx={12} cy={8} rx={9} ry={4.5} className="fill-current" fillOpacity={0.55} />
      <path d="M19,6 L24,1 L28,3 L27,5 L22,6" className="fill-current" fillOpacity={0.55} />
      <g stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
        <line x1={6} y1={11} x2={5} y2={17} />
        <line x1={9} y1={11} x2={9} y2={17} />
        <line x1={16} y1={11} x2={16} y2={17} />
        <line x1={19} y1={11} x2={20} y2={17} />
        <line x1={3} y1={7} x2={0} y2={12} />
      </g>
    </g>
  );
}

/** A team pulling outwards from `start` (the end of its rope): files of horses
 *  side by side, ranks going out; a bar the files' traces hang on. */
function Team({ horses, start, left, lean }: { horses: number; start: number; left: boolean; lean: number }) {
  const file = Math.max(2, Math.ceil(horses / 6));
  const ranks = Math.ceil(horses / file);
  const sign = left ? -1 : 1;
  // Ranks closer and files tighter where the drawing's edge or its height would cut a big team.
  const room = (left ? start : SCENE.width - start) - EDGE - 6 - HORSE_LONG;
  const rank = ranks > 1 ? Math.min(SCENE.rank, room / (ranks - 1)) : SCENE.rank;
  const spacing = Math.min(SCENE.file, 190 / file);
  const top = SCENE.cy - ((Math.min(file, horses) - 1) * spacing) / 2;
  const bar = start + sign * lean;
  const places = Array.from({ length: horses }, (_, k) => {
    const row = k % file;
    const at = Math.floor(k / file);
    return { x: bar + sign * (6 + at * rank), y: top + row * spacing - 9, row };
  });
  const rows = Array.from({ length: Math.min(file, horses) }, (_, row) => top + row * spacing);
  const far = bar + sign * (6 + (ranks - 1) * rank + 20);
  return (
    <g>
      <line x1={bar} y1={rows[0] - 4} x2={bar} y2={rows[rows.length - 1] + 4} stroke="currentColor" strokeWidth={3} />
      {rows.map((y) => (
        <line key={y} x1={bar} y1={y} x2={far} y2={y} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} />
      ))}
      {places.map(({ x, y }, k) => (
        <Horse key={k} x={x} y={y} left={left} />
      ))}
    </g>
  );
}

/** A tree the left half is tied to: a trunk and a crown. */
function Tree({ x }: { x: number }) {
  return (
    <g aria-hidden>
      <rect x={x - 6} y={SCENE.cy - 40} width={12} height={SCENE.height - SCENE.cy + 30} className="fill-current" />
      <circle cx={x} cy={SCENE.cy - 62} r={38} className="fill-current" fillOpacity={0.35} />
    </g>
  );
}

/** One half: its shell, its flange at the seal and the ring at its pole. */
function Half({ r, shift, left }: { r: number; shift: number; left: boolean }) {
  const sign = left ? -1 : 1;
  const x0 = SCENE.cx + sign * shift;
  const { cy } = SCENE;
  const shell = `M${x0},${cy - r} A${r},${r} 0 0 ${left ? 0 : 1} ${x0},${cy + r} Z`;
  const pole = x0 + sign * r;
  return (
    <g>
      <path d={shell} className="fill-current" fillOpacity={0.12} stroke="currentColor" strokeWidth={3} />
      <line x1={x0} y1={cy - r - 7} x2={x0} y2={cy + r + 7} stroke="currentColor" strokeWidth={5} />
      <circle cx={pole + sign * 7} cy={cy} r={6} fill="none" stroke="currentColor" strokeWidth={2.5} />
    </g>
  );
}

/** The pump on the left half: a cylinder over the ball, its piston at `piston` of its stroke. */
function Pump({ x, r, piston }: { x: number; r: number; piston: number }) {
  const { cy } = SCENE;
  const top = 8;
  const bottom = Math.max(top + 46, cy - r - 20);
  const at = bottom - 8 - piston * 30;
  return (
    <g aria-hidden>
      <path d={`M${x - 14},${cy - r * 0.94} L${x - 14},${bottom}`} stroke="currentColor" strokeWidth={3} fill="none" />
      <rect x={x - 24} y={top} width={20} height={bottom - top} rx={2} fill="none" stroke="currentColor" />
      <rect x={x - 23} y={at - 3} width={18} height={6} className="fill-current" />
      <line x1={x - 14} y1={at} x2={x - 14} y2={top - 4} stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** Arrows round the ball for the air's push: outside pointing in, as long as
 *  the air outside is strong; inside pointing out, as long as what is left. */
function Pushes({ r, outside, inside, shift }: { r: number; outside: number; inside: number; shift: number }) {
  const hue = useChartHue();
  const angles = [30, 60, 90, 120, 150, 210, 240, 270, 300, 330].map((d) => (d * Math.PI) / 180);
  const arrow = (from: number, to: number, a: number, key: string, inward: boolean) => {
    const sx = SCENE.cx + Math.sign(Math.cos(a)) * shift;
    const [x1, y1] = [sx + from * Math.cos(a), SCENE.cy - from * Math.sin(a)];
    const [x2, y2] = [sx + to * Math.cos(a), SCENE.cy - to * Math.sin(a)];
    return (
      <line
        key={key}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={hue(AIR_HUE)}
        strokeWidth={inward ? 2.2 : 1.6}
        markerEnd="url(#magdeburg-head)"
      />
    );
  };
  return (
    <g>
      {angles.map((a, k) => arrow(r + 6 + 18 * outside, r + 6, a, `o${k}`, true))}
      {inside > 0.02 && angles.map((a, k) => arrow(r - 6 - 14 * inside, r - 6, a, `i${k}`, false))}
    </g>
  );
}

/**
 * The exhibit from the side: the two halves with their seal, the air left
 * inside as dots, the air's push as arrows outside and in, the pump on top,
 * the rope to each half's ring, a team of horses on the right and on the left
 * another team or a tree; as they pull, the horses lean out and, if they win,
 * the halves fly apart with a bang.
 */
export function SceneView({
  ball,
  shown,
  horses,
  tree,
  motion,
}: {
  ball: Hemispheres;
  shown: MagdeburgFigures;
  horses: number;
  tree: boolean;
  motion: Motion;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r = radiusOf(ball.diameter_m);
  const ring = r + 13 + motion.apart;
  // The teams stand where they stood: flying apart, the halves come towards them.
  const ropeEnd = r + 13 + 26;
  const dots = Math.round(DOTS * shown.left);
  const kpa = (pa: number) => `${formatNumber(pa / 1000, 1, locale)} kPa`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.magdeburg.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="magdeburg-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(AIR_HUE)} />
        </marker>
      </defs>
      {tree ? (
        <>
          <Tree x={SCENE.cx - ropeEnd - 10} />
          <line
            x1={SCENE.cx - ring}
            y1={SCENE.cy}
            x2={SCENE.cx - ropeEnd - 4}
            y2={SCENE.cy}
            stroke="currentColor"
            strokeWidth={2}
          />
        </>
      ) : (
        <>
          <line
            x1={SCENE.cx - ring}
            y1={SCENE.cy}
            x2={SCENE.cx - ropeEnd - motion.lean}
            y2={SCENE.cy}
            stroke="currentColor"
            strokeWidth={2}
          />
          <Team horses={horses} start={SCENE.cx - ropeEnd} left lean={motion.lean} />
        </>
      )}
      <line
        x1={SCENE.cx + ring}
        y1={SCENE.cy}
        x2={SCENE.cx + ropeEnd + motion.lean}
        y2={SCENE.cy}
        stroke="currentColor"
        strokeWidth={2}
      />
      <Team horses={horses} start={SCENE.cx + ropeEnd} left={false} lean={motion.lean} />
      <Pushes r={r} outside={shown.outside_pa / SEA_PA} inside={shown.inside_pa / SEA_PA} shift={motion.apart} />
      <g>
        {DOT_ORDER.slice(0, dots).map((k) => {
          const [x, y] = DOT_PLACES[k];
          const side = x < 0 ? -1 : 1;
          return (
            <circle
              key={k}
              cx={SCENE.cx + side * motion.apart + x * (r - 8)}
              cy={SCENE.cy + y * (r - 8)}
              r={1.8}
              fill={hue(AIR_HUE)}
            />
          );
        })}
      </g>
      <Half r={r} shift={motion.apart} left />
      <Half r={r} shift={motion.apart} left={false} />
      <Pump x={SCENE.cx - motion.apart} r={r} piston={motion.piston} />
      {motion.bang && (
        <text
          x={SCENE.cx}
          y={SCENE.cy - r - 14}
          textAnchor="middle"
          fontSize={16}
          fontWeight={700}
          fill={hue(PULL_HUE)}
        >
          {t("experiments.magdeburg.play.bang")}
        </text>
      )}
      <text x={8} y={20} fontSize={13} className="fill-current">
        {`${t("experiments.magdeburg.play.outside_short")} ${kpa(shown.outside_pa)}`}
      </text>
      <text x={SCENE.cx + motion.apart + 14} y={SCENE.cy + r + 24} fontSize={13} className="fill-current">
        {`${t("experiments.magdeburg.play.inside_short")} ${kpa(shown.inside_pa)}`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 146, top: 26 };

/**
 * The air's force after every stroke, from none to twice the strokes a tenth
 * takes (or on past the strokes pumped): the curve the pump climbs, its limit
 * from the dead space (dashed), the team's steady pull (a line, at the top if
 * it is above the chart), and where the pump is now.
 */
export function ForceChart({ ball, strokes, shown }: { ball: Hemispheres; strokes: number; shown: MagdeburgFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(1, Math.round(2 * (shown.tenth_strokes ?? 100)), Math.ceil(strokes * 1.2));
  const span = Math.min(most, 100_000);
  const top = shown.most_force_n * 1.08;
  const x = (n: number) => CHART.left + (n / span) * (CHART.right - CHART.left);
  const y = (f: number) => CHART.base - (Math.min(f, top) / top) * (CHART.base - CHART.top);
  const points = Array.from({ length: 121 }, (_, i) => Math.round((i * span) / 120))
    .map((n) => `${x(n).toFixed(1)},${y(forceN(ball, pressurePa(ball, n))).toFixed(1)}`)
    .join(" ");
  const kn = (f: number) => formatNumber(f / 1000, 1, locale);
  const pull = y(shown.pull_n);
  // The pull's words under its line in the chart's upper half, where the curve and the limit run.
  const pullLabel = pull < (CHART.top + CHART.base) / 2 ? pull + 11 : pull - 4;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.magdeburg.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(shown.limit_force_n)}
        x2={CHART.right}
        y2={y(shown.limit_force_n)}
        stroke={hue(LIMIT_HUE)}
        strokeDasharray="4 3"
      />
      <polyline points={points} fill="none" stroke={hue(AIR_HUE)} strokeWidth={2} />
      <line x1={CHART.left} y1={pull} x2={CHART.right} y2={pull} stroke={hue(PULL_HUE)} strokeWidth={2} />
      <circle cx={x(Math.min(strokes, span))} cy={y(shown.force_n)} r={4.5} fill={hue(AIR_HUE)} />
      <text x={CHART.right} y={pullLabel} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.magdeburg.chart.pull_line")} ${kn(shown.pull_n)} kN`}
      </text>
      <text x={CHART.left + 4} y={y(shown.limit_force_n) - 4} fontSize={9} className="fill-current">
        {`${t("experiments.magdeburg.chart.limit_line")} ${kn(shown.limit_force_n)} kN`}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {kn(top)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.magdeburg.chart.axis_strokes")} ${formatNumber(span, 0, locale)}`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.magdeburg.chart.axis_force")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the shell's middle and radius, the arrows' length. */
const TRICK = { width: 320, height: 180, cx: 130, cy: 84, r: 64, arrow: 24, disc: 250 };

/**
 * Why only the seal's circle counts: the air's push on the shell, at right
 * angles to it (light), and the part of each along the axis (dark), which is
 * all that presses the half against the other; beside it a flat lid of the
 * same circle, pushed as hard. The areas are the port's for the ball shown.
 */
export function TrickView({ shown }: { shown: MagdeburgFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r, arrow } = TRICK;
  const angles = [-60, -40, -20, 0, 20, 40, 60].map((d) => (d * Math.PI) / 180);
  const m2 = (a: number) => `${formatNumber(a, 3, locale)} m²`;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.magdeburg.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="magdeburg-trick" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <path d={`M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r}`} fill="none" stroke="currentColor" strokeWidth={3} />
      <line x1={cx} y1={cy - r - 6} x2={cx} y2={cy + r + 6} stroke="currentColor" strokeWidth={4} />
      {angles.map((a) => {
        const [sx, sy] = [cx - r * Math.cos(a), cy - r * Math.sin(a)];
        const [ex, ey] = [sx - arrow * Math.cos(a), sy - arrow * Math.sin(a)];
        const along = arrow * Math.cos(a);
        return (
          <g key={a}>
            <line x1={ex} y1={ey} x2={sx} y2={sy} stroke={hue(AIR_HUE)} strokeOpacity={0.5} strokeWidth={2} />
            <line
              x1={sx - along}
              y1={sy}
              x2={sx}
              y2={sy}
              stroke="currentColor"
              strokeWidth={2.2}
              markerEnd="url(#magdeburg-trick)"
            />
          </g>
        );
      })}
      <line x1={TRICK.disc} y1={cy - r} x2={TRICK.disc} y2={cy + r} stroke="currentColor" strokeWidth={4} />
      {angles.map((a) => {
        const sy = cy - r * Math.sin(a);
        return (
          <line
            key={a}
            x1={TRICK.disc - arrow}
            y1={sy}
            x2={TRICK.disc - 2}
            y2={sy}
            stroke="currentColor"
            strokeWidth={2.2}
            markerEnd="url(#magdeburg-trick)"
          />
        );
      })}
      <text x={cx - r} y={TRICK.height - 4} fontSize={10} className="fill-current">
        {`${t("experiments.magdeburg.trick.shell")} ${m2(shown.shell_m2)}`}
      </text>
      <text x={TRICK.disc} y={TRICK.height - 4} fontSize={10} textAnchor="middle" className="fill-current">
        {`${t("experiments.magdeburg.trick.circle")} ${m2(shown.area_m2)}`}
      </text>
    </svg>
  );
}
