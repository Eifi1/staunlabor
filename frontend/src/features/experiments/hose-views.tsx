/**
 * The drawings of the dancing hose's page: `HoseView`, the hose hanging from
 * its arm over the pond with the water spouting from its end, and
 * `ArgandView`, Païdoussis's Argand diagram, each mode's frequency against its
 * damping as the flow rises.
 *
 * Apart from `hose-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hose-sections.tsx` the
 * text and the chart, and this file the drawings.
 *
 * The hose is drawn from the time loop's state, its slope along it as the
 * angle and its length kept (each piece turned by the slope, not stretched),
 * scaled to its own length so every length fills the frame. The jet leaves
 * the end along its direction at the water's speed and falls under gravity
 * into the pond; without gravity, as in a horizontal plane, it runs straight.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { deflection, omegas, type Pair } from "./simulate/hose";
import { STAGE, VIEW_FRAME } from "./stage";

const HOSE_HUE = 0;
const WATER_HUE = 2;
/** The modes the diagram shows: the first four, as Gregory and Païdoussis did. */
const SHOWN_MODES = 4;
const MODE_HUES = [0, 2, 4, 1];

/** The frame round a hose of length one, its clamp at the origin, y down. */
const FRAME = { x: -0.85, y: -0.2, w: 1.7, h: 1.62 };
/** The pond's surface and the hose's pieces. */
const POND_Y = 1.24;
const POND_HALF = 5;
const PIECES = 40;
/** The jet's longest flight, s, and its points. */
const JET_S = 0.6;
const JET_POINTS = 24;

const path = (points: readonly Pair[]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(4)} ${y.toFixed(4)}`).join(" ");

/** The hose's centre line, its length one: each piece turned by the slope `η'`
 *  at its middle. */
function hoseLine(state: readonly number[]): Pair[] {
  const points: Pair[] = [[0, 0]];
  for (let k = 0; k < PIECES; k++) {
    const angle = deflection(state, (k + 0.5) / PIECES)[1];
    const [x, y] = points[k];
    points.push([x + Math.sin(angle) / PIECES, y + Math.cos(angle) / PIECES]);
  }
  return points;
}

/** The jet from the end along its direction: at `U/L` per second, falling at
 *  `g/L`, until the pond or the frame. */
function jetLine(end: Pair, angle: number, speedPerLength: number, gravityPerLength: number): Pair[] {
  if (speedPerLength <= 0) return [];
  const [vx, vy] = [speedPerLength * Math.sin(angle), speedPerLength * Math.cos(angle)];
  const out: Pair[] = [];
  for (let k = 0; k <= JET_POINTS; k++) {
    const t = (JET_S * k) / JET_POINTS;
    const p: Pair = [end[0] + vx * t, end[1] + vy * t + (gravityPerLength * t * t) / 2];
    out.push(p);
    const outside = p[0] < FRAME.x || p[0] > FRAME.x + FRAME.w || p[1] < FRAME.y;
    if ((gravityPerLength > 0 && p[1] >= POND_Y) || outside) break;
  }
  return out;
}

export function HoseView({
  state,
  lengthM,
  speedMS,
  gravity,
  boreM,
}: {
  state: readonly number[];
  lengthM: number;
  speedMS: number;
  gravity: number;
  boreM: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const line = hoseLine(state);
  const end = line[line.length - 1];
  const endAngle = deflection(state, 1.0)[1];
  const jet = jetLine(end, endAngle, speedMS / lengthM, gravity / lengthM);
  const thick = Math.max(0.015, (boreM * 1.25) / lengthM);
  return (
    <svg
      viewBox={`${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}`}
      role="img"
      aria-label={t("experiments.hose.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {gravity > 0 && (
        <g>
          {/* Wider than the frame: a wide drawing shows more than its box, centred. */}
          <rect x={-POND_HALF} y={POND_Y} width={2 * POND_HALF} height={1} fill={hue(WATER_HUE)} opacity={0.25} />
          <line x1={-POND_HALF} y1={POND_Y} x2={POND_HALF} y2={POND_Y} stroke={hue(WATER_HUE)} strokeWidth={0.008} />
        </g>
      )}
      {/* The arm the hose hangs from, and its clamp. */}
      <path d="M-0.7 -0.3 L-0.7 -0.07 L0.06 -0.07" stroke="currentColor" strokeWidth={0.03} fill="none" />
      <rect x={-0.035} y={-0.075} width={0.07} height={0.08} rx={0.01} fill="currentColor" />
      <line
        x1={0}
        y1={0}
        x2={0}
        y2={1}
        stroke="currentColor"
        strokeDasharray="0.02 0.02"
        strokeWidth={0.004}
        opacity={0.6}
      />
      {jet.length > 1 && (
        <path
          d={path(jet)}
          stroke={hue(WATER_HUE)}
          strokeWidth={thick * 0.7}
          strokeLinecap="round"
          fill="none"
          opacity={0.8}
        />
      )}
      <path
        d={path(line)}
        stroke={hue(HOSE_HUE)}
        strokeWidth={thick}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** A round span (1, 2 or 5 times a power of ten) at least as wide as `need`. */
function niceStep(need: number): number {
  const p = 10 ** Math.floor(Math.log10(need));
  for (const m of [1, 2, 5, 10]) if (m * p >= need) return m * p;
  return 10 * p;
}

const W = 360;
const H = 260;
const PAD = { left: 40, right: 12, top: 12, bottom: 34 };

/** The window over every shown root's `ω` with `Re ω ≥ 0`: naught to the
 *  largest frequency, and the damping from a little below naught up. */
function scope(rows: readonly Pair[][]): { x: number; yLo: number; yHi: number; step: number; yStep: number } {
  let x = 1;
  let yLo = 0;
  let yHi = 1;
  for (const row of rows)
    for (const [re, im] of omegas(row.slice(0, 2 * SHOWN_MODES))) {
      if (re < 0) continue;
      x = Math.max(x, re);
      yLo = Math.min(yLo, im);
      yHi = Math.max(yHi, im);
    }
  const step = niceStep(x / 4);
  const yStep = niceStep((yHi - Math.min(yLo, -0.15 * yHi)) / 4);
  return {
    x: Math.ceil((1.05 * x) / step) * step,
    yLo: Math.floor(Math.min(yLo, -0.15 * yHi) / yStep) * yStep,
    yHi: Math.ceil(yHi / yStep) * yStep,
    step,
    yStep,
  };
}

/** One root's path through `rows` as an SVG path, broken where `Re ω < 0`
 *  (there its conjugate, the other root of the pair, is the one drawn). */
function locus(rows: readonly Pair[][], i: number, point: (re: number, im: number) => string): string {
  return rows
    .map((row) => omegas([row[i]])[0])
    .map(([re, im], k, all) => (re < 0 ? "" : `${k > 0 && all[k - 1][0] >= 0 ? "L" : "M"}${point(re, im)}`))
    .join(" ");
}

/** Païdoussis's Argand diagram: every shown root's path as the flow rises,
 *  where `Re ω ≥ 0`, faint over all `rows` and strong up to the reader's
 *  flow; the reader's flow on each; the crossing ringed. */
export function ArgandView({
  rows,
  at,
  crossing,
}: {
  rows: readonly Pair[][];
  /** The reader's flow's row. */
  at: number;
  /** `Re ω` where a mode crosses into growth, or `null`. */
  crossing: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const win = scope(rows);
  const sx = (re: number) => PAD.left + (re / win.x) * (W - PAD.left - PAD.right);
  const sy = (im: number) => PAD.top + ((win.yHi - im) / (win.yHi - win.yLo)) * (H - PAD.top - PAD.bottom);
  const point = (re: number, im: number) =>
    `${sx(re).toFixed(1)} ${sy(Math.max(win.yLo, Math.min(win.yHi, im))).toFixed(1)}`;
  const ticks = (lo: number, hi: number, step: number) =>
    Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, k) => lo + k * step);
  const roots = Array.from({ length: 2 * SHOWN_MODES }, (_, i) => i);
  const walked = rows.slice(0, at + 1);
  const here = omegas(rows[at].slice(0, 2 * SHOWN_MODES));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("experiments.hose.argand.label")} className={VIEW_FRAME}>
      <rect
        x={sx(0)}
        y={sy(0)}
        width={sx(win.x) - sx(0)}
        height={sy(win.yLo) - sy(0)}
        fill="currentColor"
        opacity={0.08}
      />
      {ticks(0, win.x, win.step).map((v) => (
        <g key={`x${v}`}>
          <line x1={sx(v)} y1={sy(win.yHi)} x2={sx(v)} y2={sy(win.yLo)} stroke="currentColor" opacity={0.15} />
          <text x={sx(v)} y={H - PAD.bottom + 13} textAnchor="middle" fontSize={10} fill="currentColor">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {ticks(win.yLo, win.yHi, win.yStep).map((v) => (
        <g key={`y${v}`}>
          <line x1={sx(0)} y1={sy(v)} x2={sx(win.x)} y2={sy(v)} stroke="currentColor" opacity={v === 0 ? 0.6 : 0.15} />
          <text x={PAD.left - 4} y={sy(v) + 3} textAnchor="end" fontSize={10} fill="currentColor">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <text x={(sx(0) + sx(win.x)) / 2} y={H - 4} textAnchor="middle" fontSize={10} fill="currentColor">
        {t("experiments.hose.argand.re")}
      </text>
      <text x={sx(0) + 4} y={sy(win.yHi) + 10} fontSize={10} fill="currentColor">
        {t("experiments.hose.argand.im")}
      </text>
      <text x={sx(win.x) - 4} y={sy(win.yLo) - 5} textAnchor="end" fontSize={10} fill="currentColor">
        {t("experiments.hose.argand.grows")}
      </text>
      {roots.map((i) => (
        <path
          key={`all${i}`}
          d={locus(rows, i, point)}
          stroke={hue(MODE_HUES[Math.floor(i / 2)])}
          strokeWidth={1.2}
          opacity={0.3}
          fill="none"
        />
      ))}
      {roots.map((i) => (
        <path
          key={`to${i}`}
          d={locus(walked, i, point)}
          stroke={hue(MODE_HUES[Math.floor(i / 2)])}
          strokeWidth={2}
          fill="none"
        />
      ))}

      {here.map(([re, im], i) =>
        re >= 0 && im >= win.yLo && im <= win.yHi ? (
          <circle key={i} cx={sx(re)} cy={sy(im)} r={4} fill={hue(MODE_HUES[Math.floor(i / 2)])} />
        ) : null,
      )}
      {crossing !== null && crossing <= win.x && (
        <g>
          <circle cx={sx(crossing)} cy={sy(0)} r={7} fill="none" stroke="currentColor" strokeWidth={2} />
          <text x={sx(crossing) + 9} y={sy(0) - 6} fontSize={11} fill="currentColor">
            {t("experiments.hose.argand.crossing")}
          </text>
        </g>
      )}
    </svg>
  );
}

/** The diagram's legend: the four modes' colours. */
export function ArgandLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {MODE_HUES.map((h, k) => (
        <li key={k} className="flex items-center gap-1">
          <span className="inline-block h-0.5 w-4" style={{ background: hue(h) }} aria-hidden />
          {t("experiments.hose.argand.mode", { n: k + 1 })}
        </li>
      ))}
    </ul>
  );
}
