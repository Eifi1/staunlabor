/**
 * The drawings of the sounding bars' page: `BarView`, `RunView`, `SpectrumView`, `TrickView`.
 *
 * Apart from `xylophone-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `xylophone-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/xylophone.ts`); each view's own
 * comment says what it shows.
 */

import { useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BARS,
  DEEPEST,
  LEAD_M,
  MODES,
  SPACING_M,
  START_WIDTH,
  nodes,
  ratio,
  shape,
  thicknessShare,
  type Bar,
} from "./simulate/xylophone";
import { STAGE, VIEW_FRAME } from "./stage";

/** Each mode's colour, the fundamental first. */
export const HUES = [0, 1, 4] as const;
/** The longest bar the page draws, m: the length slider's end. */
export const LONGEST_M = 0.6;

/** The bar from the side, in its own units: `scale` units a metre along it,
 *  its thickness drawn `thick` times as large; the modes' band above it. */
const SIDEV = { width: 320, height: 150, left: 20, scale: 280 / LONGEST_M, thick: 2.5, top: 92, band: 44, swing: 18 };
const POINTS = 60;

/** The bar's outline: flat on top, its underside following the cut. */
function outline(bar: Bar): string {
  const length = bar.length_m * SIDEV.scale;
  const thick = bar.thickness_m * SIDEV.scale * SIDEV.thick;
  const under = Array.from({ length: POINTS + 1 }, (_, i) => {
    const xi = 1 - i / POINTS;
    const y = SIDEV.top + thick * thicknessShare(bar.depth, bar.width, xi);
    return `L${(SIDEV.left + xi * length).toFixed(1)},${y.toFixed(1)}`;
  });
  return `M${SIDEV.left},${SIDEV.top}H${(SIDEV.left + length).toFixed(1)}${under.join("")}Z`;
}

/** Mode `n`'s bend along the bar at `share` of the widest drawn, as points. */
function bent(bar: Bar, n: number, share: number): string {
  const length = bar.length_m * SIDEV.scale;
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const xi = i / POINTS;
    const y = SIDEV.band - SIDEV.swing * share * (shape(bar.depth, bar.width, n, xi) / 2);
    return `${(SIDEV.left + xi * length).toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

/** The bar from the side, to scale along it and its thickness drawn 2.5 times
 *  as large: its cut underneath; above it each mode's bend as wide as it
 *  swings now (`shares`, over the widest at the blow), the fundamental thick;
 *  under it the cords at the fundamental's nodes; the mallet where it struck.
 *  Given `onStrike`, a tap on the bar strikes it there. */
export function BarView({
  bar,
  at,
  shares,
  onStrike,
}: {
  bar: Bar;
  at: number;
  shares: readonly number[];
  onStrike?: (at: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const length = bar.length_m * SIDEV.scale;
  const bottom = SIDEV.top + bar.thickness_m * SIDEV.scale * SIDEV.thick;
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onStrike) return;
    const [x] = p;
    if (x < SIDEV.left - 4 || x > SIDEV.left + length + 4) return;
    onStrike(Math.min(1, Math.max(0, (x - SIDEV.left) / length)));
  };
  const mallet = SIDEV.left + at * length;
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SIDEV.width} ${SIDEV.height}`}
      role={onStrike ? "group" : "img"}
      aria-label={t("experiments.xylophone.view_bar")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onStrike ? "cursor-crosshair select-none" : ""}`}
      onClick={onStrike ? tap : undefined}
    >
      <line
        x1={SIDEV.left}
        y1={SIDEV.band}
        x2={SIDEV.left + length}
        y2={SIDEV.band}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeDasharray="2 3"
      />
      {Array.from({ length: MODES }, (_, i) => (
        <polyline
          key={i}
          points={bent(bar, i + 1, shares[i] ?? 0)}
          fill="none"
          stroke={hue(HUES[i])}
          strokeWidth={i === 0 ? 2.4 : 1.6}
          strokeLinejoin="round"
        />
      ))}
      <path d={outline(bar)} className="fill-current" fillOpacity={0.35} stroke="currentColor" strokeWidth={1} />
      {nodes(bar.depth, bar.width, 1).map((xi) => (
        <path
          key={xi}
          d={`M${(SIDEV.left + xi * length).toFixed(1)},${(bottom + 2).toFixed(1)}l-5,9h10z`}
          fill={hue(HUES[0])}
        />
      ))}
      <g aria-hidden>
        <line x1={mallet} y1={SIDEV.top - 22} x2={mallet} y2={SIDEV.top - 8} stroke="currentColor" strokeWidth={1.8} />
        <circle cx={mallet} cy={SIDEV.top - 4} r={4} className="fill-current" />
      </g>
    </svg>
  );
}

/** The run from above and from the side, in its own units: `scale` units a
 *  metre, the bars across the track centred on `mid`; the side under it. */
const RUNV = { width: 200, height: 250, left: 14, scale: 320, mid: 100, side: 214, bar: 0.04, ball: 0.012 };
/** Where the run ends: a bar's spacing past the last one. */
export const RUN_END_M = LEAD_M + BARS * SPACING_M;

/** The run from above: the track, its eight bars across it, each as long as
 *  its note asks (to scale with the bar from the side), numbered by its step
 *  of the scale and lit as long as it rings (`lit`, 0 to 1); the ball where it
 *  has rolled to (`rolledM`). Under it, the slope from the side at its true
 *  angle. Given `onNote`, a tap on a bar sets the next step for it. */
export function RunView({
  lengths,
  steps,
  lit,
  rolledM,
  angleDeg,
  onNote,
}: {
  lengths: readonly number[];
  steps: readonly number[];
  lit: readonly number[];
  rolledM: number;
  angleDeg: number;
  onNote?: (k: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const xOf = (s: number) => RUNV.left + Math.min(s, RUN_END_M) * RUNV.scale;
  const placeOf = (k: number) => LEAD_M + k * SPACING_M;
  const half = (RUNV.bar * RUNV.scale) / 2;
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onNote) return;
    const [x, y] = p;
    const k = Math.round(((x - RUNV.left) / RUNV.scale - LEAD_M) / SPACING_M);
    if (k < 0 || k >= BARS || Math.abs(x - xOf(placeOf(k))) > half + 2 || y > RUNV.side - 6) return;
    onNote(k);
  };
  const rad = (angleDeg * Math.PI) / 180;
  const sideX = (s: number) => RUNV.left + Math.min(s, RUN_END_M) * RUNV.scale * Math.cos(rad);
  const sideY = (s: number) => RUNV.side + Math.min(s, RUN_END_M) * RUNV.scale * Math.sin(rad);
  const ball = RUNV.ball * RUNV.scale;
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${RUNV.width} ${RUNV.height}`}
      role={onNote ? "group" : "img"}
      aria-label={t("experiments.xylophone.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onNote ? "cursor-pointer select-none" : ""}`}
      onClick={onNote ? tap : undefined}
    >
      <rect
        x={RUNV.left}
        y={RUNV.mid - 6}
        width={RUN_END_M * RUNV.scale}
        height={12}
        className="fill-current"
        fillOpacity={0.1}
      />
      {lengths.map((length, k) => {
        const h = length * RUNV.scale;
        const x = xOf(placeOf(k));
        return (
          <g key={k}>
            <rect
              x={x - half}
              y={RUNV.mid - h / 2}
              width={2 * half}
              height={h}
              rx={2}
              className="fill-current"
              fillOpacity={0.3}
              stroke="currentColor"
              strokeOpacity={0.5}
            />
            {(lit[k] ?? 0) > 0.01 && (
              <rect
                x={x - half}
                y={RUNV.mid - h / 2}
                width={2 * half}
                height={h}
                rx={2}
                fill={hue(HUES[0])}
                fillOpacity={lit[k]}
              />
            )}
            <text x={x} y={RUNV.mid + h / 2 + 11} fontSize={10} textAnchor="middle" className="fill-current">
              {(steps[k] ?? 0) + 1}
            </text>
          </g>
        );
      })}
      <circle cx={xOf(rolledM)} cy={RUNV.mid} r={ball} fill={hue(HUES[1])} stroke="currentColor" strokeWidth={0.8} />
      <line
        x1={sideX(0)}
        y1={sideY(0)}
        x2={sideX(RUN_END_M)}
        y2={sideY(RUN_END_M)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {lengths.map((_, k) => (
        <circle key={k} cx={sideX(placeOf(k))} cy={sideY(placeOf(k))} r={1.6} className="fill-current" />
      ))}
      <circle
        cx={sideX(rolledM) + ball * Math.sin(rad)}
        cy={sideY(rolledM) - ball * Math.cos(rad)}
        r={ball}
        fill={hue(HUES[1])}
      />
    </svg>
  );
}

/** The spectrum's frame, in its own units: 0 to 11 times the fundamental across, 0 to 1 up. */
const SPEC = { width: 320, height: 140, left: 16, right: 308, top: 14, base: 112, most: 11 };
const specX = (r: number) => SPEC.left + (Math.min(r, SPEC.most) / SPEC.most) * (SPEC.right - SPEC.left);

/** The bar's three tones over its fundamental: a bar each at its ratio, as
 *  high as the mode swings now over the widest at the blow; dashed, the
 *  whole multiples a string's or a pipe's overtones stand on. */
export function SpectrumView({ ratios, swings }: { ratios: readonly number[]; swings: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (share: number) => SPEC.base - Math.min(1, Math.max(0, share)) * (SPEC.base - SPEC.top);
  return (
    <svg
      viewBox={`0 0 ${SPEC.width} ${SPEC.height}`}
      role="img"
      aria-label={t("experiments.xylophone.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: SPEC.most - 1 }, (_, i) => i + 1).map((m) => (
        <g key={m}>
          <line
            x1={specX(m)}
            y1={SPEC.top}
            x2={specX(m)}
            y2={SPEC.base}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeDasharray="2 3"
          />
          <text x={specX(m)} y={SPEC.height - 4} fontSize={8} textAnchor="middle" className="fill-current">
            {m}
          </text>
        </g>
      ))}
      <line x1={SPEC.left} y1={SPEC.base} x2={SPEC.right} y2={SPEC.base} stroke="currentColor" strokeOpacity={0.5} />
      {ratios.map((r, i) =>
        r <= SPEC.most ? (
          <g key={i}>
            <rect
              x={specX(r) - 4}
              y={y(swings[i] ?? 0)}
              width={8}
              height={SPEC.base - y(swings[i] ?? 0)}
              fill={hue(HUES[i])}
            />
            <text x={specX(r)} y={SPEC.top - 3} fontSize={8} textAnchor="middle" fill={hue(HUES[i])}>
              {formatNumber(r, i === 0 ? 0 : 2, locale)}
            </text>
          </g>
        ) : null,
      )}
      <text x={SPEC.right} y={SPEC.base - 4} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.xylophone.spectrum.axis")}
      </text>
    </svg>
  );
}

/** The trick's frame: the cut's depth 0 to 90 % across, 1 to 11 times the fundamental up. */
const TRICK = { width: 320, height: 170, left: 30, right: 308, top: 12, base: 140, lo: 1, hi: 11 };
const trickX = (depth: number) => TRICK.left + (depth / DEEPEST) * (TRICK.right - TRICK.left);
const trickY = (r: number) =>
  TRICK.base - ((Math.min(r, TRICK.hi) - TRICK.lo) / (TRICK.hi - TRICK.lo)) * (TRICK.base - TRICK.top);
/** The depths the trick's curves are worked out at. */
const DEPTHS = Array.from({ length: 19 }, (_, i) => (i * DEEPEST) / 18);
/** The whole multiples marked: the tunings' 3 and 6, 4 and 9, and a marimba's 10. */
const MARKED = [3, 4, 6, 9, 10];

/** A ratio's curve over `DEPTHS` in the trick's frame, cut where it leaves the top. */
function untilTop(ratios: readonly number[]): string {
  const points: string[] = [];
  for (let k = 0; k < ratios.length; k++) {
    if (ratios[k] > TRICK.hi) {
      const share = k === 0 ? 0 : (TRICK.hi - ratios[k - 1]) / (ratios[k] - ratios[k - 1]);
      const d = k === 0 ? DEPTHS[0] : DEPTHS[k - 1] + share * (DEPTHS[k] - DEPTHS[k - 1]);
      points.push(`${trickX(d).toFixed(1)},${trickY(TRICK.hi).toFixed(1)}`);
      break;
    }
    points.push(`${trickX(DEPTHS[k]).toFixed(1)},${trickY(ratios[k]).toFixed(1)}`);
  }
  return points.join(" ");
}

/** The trick: the second and the third mode over the fundamental as the cut
 *  deepens, its width the page's start (60 % of the bar); dashed, the whole
 *  multiples the tunings aim for. A curve past 11 ends at the top. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curve = (n: number) => untilTop(DEPTHS.map((d) => ratio(d, START_WIDTH, n)));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.xylophone.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MARKED.map((m) => (
        <g key={m}>
          <line
            x1={TRICK.left}
            y1={trickY(m)}
            x2={TRICK.right}
            y2={trickY(m)}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeDasharray="3 3"
          />
          <text x={TRICK.left - 4} y={trickY(m) + 3} fontSize={8} textAnchor="end" className="fill-current">
            {m}
          </text>
        </g>
      ))}
      {[0, 0.3, 0.6, 0.9].map((d) => (
        <text key={d} x={trickX(d)} y={TRICK.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {`${Math.round(d * 100)} %`}
        </text>
      ))}
      <line
        x1={TRICK.left}
        y1={TRICK.base}
        x2={TRICK.right}
        y2={TRICK.base}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {[2, 3].map((n) => (
        <polyline key={n} points={curve(n)} fill="none" stroke={hue(HUES[n - 1])} strokeWidth={2} />
      ))}
      <text x={TRICK.right} y={TRICK.base + 24} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.xylophone.trick.axis_depth")}
      </text>
      <text x={TRICK.left} y={TRICK.top - 3} fontSize={8} className="fill-current">
        {t("experiments.xylophone.trick.axis_ratio")}
      </text>
    </svg>
  );
}
