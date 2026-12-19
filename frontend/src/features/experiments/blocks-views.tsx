/**
 * The drawings of two blocks counting π: `SceneView` (the wall, the two blocks
 * on the floor, the counter), `CircleView` (the two speeds scaled by the
 * masses' roots, on the energy's circle, with every hit's step) and
 * `TrickView` (the hits over the mass ratio, the digits of π at its powers of a
 * hundred).
 *
 * Apart from `blocks-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `blocks-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/blocks.ts`); where the blocks are between two hits is the
 * last hit's place moved on at its speeds.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { formulaHits, GAP_M, LIGHT_AT_M, type Blocks, type BlocksRun } from "./simulate/blocks";
import { STAGE, VIEW_FRAME } from "./stage";

/** Where the blocks are at a moment, their speeds then (m/s, away from the wall) and the hits so far. */
export interface Now {
  hits: number;
  light_m: number;
  heavy_m: number;
  light_m_s: number;
  heavy_m_s: number;
}

/** The hits whose moment is at most `clock`, by halving. */
function hitsBy(times: readonly number[], clock: number): number {
  let [low, high] = [0, times.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (times[middle] <= clock) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The blocks at `clock`: before the first hit the heavy one coming; after a hit both moved on at
 *  its speeds; after the pinch both at rest against the wall. */
export function nowOf(b: Blocks, course: BlocksRun, clock: number): Now {
  const hits = hitsBy(course.times_s, clock);
  if (hits === 0)
    return {
      hits,
      light_m: LIGHT_AT_M,
      heavy_m: LIGHT_AT_M + GAP_M - b.speed_m_s * clock,
      light_m_s: 0,
      heavy_m_s: -b.speed_m_s,
    };
  const i = hits - 1;
  const still = course.outcome === "pinched" && i === course.times_s.length - 1;
  const [u, v] = still ? [0, 0] : [course.light_m_s[i], course.heavy_m_s[i]];
  const dt = clock - course.times_s[i];
  const light = Math.max(0, course.light_m[i] + u * dt);
  return { hits, light_m: light, heavy_m: Math.max(light, course.heavy_m[i] + v * dt), light_m_s: u, heavy_m_s: v };
}

/** The ratio as a label: a power of ten from 10⁴ up as one, else its digits. */
function ratioLabel(ratio: number, locale: string): string {
  const power = Math.log10(ratio);
  if (ratio >= 1e4 && Math.abs(power - Math.round(power)) < 1e-9) return `10${superscript(Math.round(power))}`;
  return formatSig(ratio, locale, 4);
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const superscript = (n: number) => [...String(n)].map((d) => SUPERSCRIPTS[Number(d)]).join("");

/** The scene in its own units: the floor, the world it shows (m), the blocks' sides (m). */
const SCENE = { width: 400, height: 170, pad: 12, floor: 150, wall: 0.05, right: 1.75 };
const LIGHT_SIDE_M = 0.06;
/** The heavy block grows with the ratio's decades, from the light one's size to five times it. */
const heavySideM = (ratio: number) => LIGHT_SIDE_M * (1 + 0.4 * Math.log10(ratio));
const BLOCK_HUE = 1;
const HEAVY_HUE = 2;

/** The wall, the floor, the two blocks where they are now, their masses and the counter. */
export function SceneView({ blocks, now }: { blocks: Blocks; now: Now }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = (SCENE.width - 2 * SCENE.pad) / (SCENE.right + SCENE.wall);
  const xOf = (m: number) => SCENE.pad + (m + SCENE.wall) * scale;
  const light = LIGHT_SIDE_M * scale;
  const heavy = heavySideM(blocks.ratio) * scale;
  const lightX = xOf(now.light_m);
  // The heavy block's place is taken less the light one's width: it stands that much further out.
  const heavyX = xOf(now.heavy_m + LIGHT_SIDE_M);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.blocks.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.pad}
        y={20}
        width={SCENE.wall * scale}
        height={SCENE.floor - 20}
        fill="currentColor"
        opacity={0.35}
      />
      <line x1={SCENE.pad} y1={SCENE.floor} x2={SCENE.width - SCENE.pad} y2={SCENE.floor} stroke="currentColor" />
      <rect x={lightX} y={SCENE.floor - light} width={light} height={light} fill={hue(BLOCK_HUE)} />
      <text
        x={lightX + light / 2}
        y={SCENE.floor - light - 4}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        m
      </text>
      <rect x={heavyX} y={SCENE.floor - heavy} width={heavy} height={heavy} fill={hue(HEAVY_HUE)} />
      <text
        x={heavyX + heavy / 2}
        y={SCENE.floor - heavy - 4}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.blocks.scene.heavy", { ratio: ratioLabel(blocks.ratio, locale) })}
      </text>
      <text x={SCENE.width - SCENE.pad} y={44} fontSize={30} textAnchor="end" className="fill-current font-semibold">
        {formatNumber(now.hits, 0, locale)}
      </text>
      <text x={SCENE.width - SCENE.pad} y={58} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.blocks.scene.counter")}
      </text>
    </svg>
  );
}

/** The circle's frame in its own units, and the most hits whose steps are drawn. */
const CIRCLE = { size: 240, radius: 96, pad: 10 };
const MOST_DRAWN = 600;
const PATH_HUE = 3;

/**
 * The speeds after every hit so far as a point `(√M·V, √m·u)`, scaled so the
 * start is `(−1, 0)`: on the energy's circle while no energy is lost, each hit
 * a step, the light block's reflected at the wall, along a line of equal
 * momentum between the blocks; the wedge where no hit follows shaded, `θ`
 * wide. At most `MOST_DRAWN` steps, spread over those so far.
 */
export function CircleView({ blocks, course, now }: { blocks: Blocks; course: BlocksRun; now: Now }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = CIRCLE.size / 2;
  const root = Math.sqrt(blocks.ratio);
  const xOf = (v: number) => c + (CIRCLE.radius * v) / blocks.speed_m_s;
  const yOf = (u: number) => c - (CIRCLE.radius * u) / (blocks.speed_m_s * root);
  const theta = Math.atan(1 / root);
  const stride = Math.max(1, Math.ceil(now.hits / MOST_DRAWN));
  const steps: string[] = [];
  for (let i = now.hits - 1; i >= 0; i -= stride) {
    const [v0, u0] = i === 0 ? [-blocks.speed_m_s, 0] : [course.heavy_m_s[i - 1], course.light_m_s[i - 1]];
    steps.push(
      `M${xOf(v0).toFixed(1)},${yOf(u0).toFixed(1)}L${xOf(course.heavy_m_s[i]).toFixed(1)},${yOf(course.light_m_s[i]).toFixed(1)}`,
    );
  }
  const end = `M${c},${c}L${c + CIRCLE.radius},${c}A${CIRCLE.radius},${CIRCLE.radius} 0 0 0 ${(c + CIRCLE.radius * Math.cos(theta)).toFixed(1)},${(c - CIRCLE.radius * Math.sin(theta)).toFixed(1)}Z`;
  return (
    <svg
      viewBox={`0 0 ${CIRCLE.size} ${CIRCLE.size}`}
      role="img"
      aria-label={t("experiments.blocks.view_circle")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <line x1={CIRCLE.pad} y1={c} x2={CIRCLE.size - CIRCLE.pad} y2={c} stroke="currentColor" opacity={0.5} />
      <line x1={c} y1={CIRCLE.pad} x2={c} y2={CIRCLE.size - CIRCLE.pad} stroke="currentColor" opacity={0.5} />
      <text x={CIRCLE.size - CIRCLE.pad} y={c - 4} fontSize={10} textAnchor="end" className="fill-current">
        √M·V
      </text>
      <text x={c + 4} y={CIRCLE.pad + 8} fontSize={10} className="fill-current">
        √m·u
      </text>
      <path d={end} fill={hue(BLOCK_HUE)} opacity={0.25} />
      <circle cx={c} cy={c} r={CIRCLE.radius} fill="none" stroke="currentColor" strokeDasharray="4 4" />
      <path d={steps.join("")} fill="none" stroke={hue(PATH_HUE)} strokeWidth={1.2} />
      <circle cx={xOf(now.heavy_m_s)} cy={yOf(now.light_m_s)} r={4} fill={hue(HEAVY_HUE)} />
    </svg>
  );
}

/** The trick's frame in its own units: decades of the ratio across (0 to 10), of the hits up (0 to 6). */
const TRICK = { width: 320, height: 214, left: 40, right: 306, top: 26, base: 182 };
const RATIO_POWERS = Array.from({ length: 201 }, (_, i) => i / 20);

/**
 * The trick: the hits over the mass ratio, both on a scale of decades, as
 * `⌈π/θ⌉ − 1` counts them, beside `π·√(M/m)` dashed; at every power of a
 * hundred the count labelled, the digits of π; the page's setting as a dot.
 */
export function TrickView({ blocks }: { blocks: Blocks }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (power: number) => TRICK.left + (power / 10) * (TRICK.right - TRICK.left);
  const yOf = (hits: number) => TRICK.base - (Math.log10(hits) / 6) * (TRICK.base - TRICK.top);
  const counts = RATIO_POWERS.map((p) => `${xOf(p).toFixed(1)},${yOf(formulaHits(10 ** p)).toFixed(1)}`).join(" ");
  const here = formulaHits(blocks.ratio);
  const herePower = Math.log10(blocks.ratio);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.blocks.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, 2, 4, 6, 8, 10].map((p) => (
        <text key={p} x={xOf(p)} y={TRICK.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {p === 0 ? "1" : `10${superscript(p)}`}
        </text>
      ))}
      {[0, 2, 4, 6].map((p) => (
        <text key={p} x={TRICK.left - 4} y={yOf(10 ** p) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {p === 0 ? "1" : `10${superscript(p)}`}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.blocks.trick.axis_ratio")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.blocks.trick.axis_hits")}
      </text>
      <line
        x1={xOf(0)}
        y1={yOf(Math.PI)}
        x2={xOf(10)}
        y2={yOf(Math.PI * 1e5)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={counts} fill="none" stroke={hue(PATH_HUE)} strokeWidth={2} />
      {[0, 2, 4, 6, 8, 10].map((p) => (
        // Above and to the left of the rising curve, where it is lower; the first below it, right of the axis.
        <text
          key={p}
          x={xOf(p) + (p === 0 ? 5 : -5)}
          y={yOf(formulaHits(10 ** p)) + (p === 0 ? 11 : -4)}
          fontSize={9}
          textAnchor={p === 0 ? "start" : "end"}
          className="fill-current"
        >
          {String(formulaHits(10 ** p))}
        </text>
      ))}
      <circle cx={xOf(herePower)} cy={yOf(here)} r={4.5} fill={hue(HEAVY_HUE)} />
      <text
        x={xOf(herePower) + (herePower > 8 ? -6 : 6)}
        y={yOf(here) + 13}
        fontSize={10}
        textAnchor={herePower > 8 ? "end" : "start"}
        className="fill-current"
      >
        {t("experiments.blocks.trick.dot", { hits: formatNumber(here, 0, locale) })}
      </text>
    </svg>
  );
}
