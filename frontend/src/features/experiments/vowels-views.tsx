/**
 * The drawings of the talking tubes' page: `TubeView`, the tube cut along its
 * axis; `SpectrumView`, the buzz's harmonics after the tube; `ChartView`, the
 * vowel chart with the measured vowels and the tube's own place; and
 * `NomogramView`, the trick's narrowing moved along the tube.
 *
 * Apart from `vowels-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `vowels-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/vowels.ts`).
 */

import { useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CHART,
  GROUPS,
  NARROW_CENTRES_CM,
  STRAIGHT_LENGTH_M,
  TOP_HZ,
  VOWELS,
  level,
  type Tube,
  type Vowel,
} from "./simulate/vowels";
import { STAGE, VIEW_FRAME } from "./stage";

/** The tube's drawing: the reed at `left`, 20 cm across `scale` px, the axis at
 *  `axis`; a radius of `RADIUS_CM` reaches `half` px, so the width is drawn
 *  `half/RADIUS_CM/scale` times its length's scale. */
const TUBE = { width: 340, height: 132, left: 34, axis: 66, scale: 14, half: 54 } as const;
const RADIUS_CM = Math.sqrt(12 / Math.PI);
/** What a drag may make of a section, cm². */
export const DRAG_CM2 = [0.1, 12] as const;
const TUBE_HUE = 2;
const FORMANT_HUE = 4;
const VOWEL_HUES: Record<Vowel, number> = { a: 4, e: 1, i: 2, o: 3, u: 0 };
const GROUP_DASH: Record<(typeof GROUPS)[number], string | undefined> = {
  men: undefined,
  women: "4 3",
  children: "1.5 2.5",
};

const radiusPx = (areaCm2: number) => (Math.sqrt(areaCm2 / Math.PI) / RADIUS_CM) * TUBE.half;

/** The tube cut along its axis, its sections as the reader shaped them, the
 *  reed on the left, the open end on the right with the air it carries along
 *  (the end correction, dashed); given `onShape`, a drag sets the section
 *  under the finger to the width at the finger. */
export function TubeView({
  tube,
  endM,
  onShape,
}: {
  tube: Tube;
  endM: number;
  onShape?: (index: number, areaCm2: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const n = tube.areas_cm2.length;
  const piece = (tube.length_m * 100 * TUBE.scale) / n;
  const shape = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onShape) return;
    const index = Math.min(n - 1, Math.max(0, Math.floor((p[0] - TUBE.left) / piece)));
    const r = (Math.abs(p[1] - TUBE.axis) / TUBE.half) * RADIUS_CM;
    onShape(index, Math.min(DRAG_CM2[1], Math.max(DRAG_CM2[0], Math.PI * r * r)));
  };
  const lips = TUBE.left + n * piece;
  const lastR = radiusPx(tube.areas_cm2[n - 1]);
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${TUBE.width} ${TUBE.height}`}
      role={onShape ? "group" : "img"}
      aria-label={t("experiments.vowels.view_tube")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={(e) => held.current && shape(e)}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
    >
      <line x1={8} y1={TUBE.axis} x2={TUBE.width - 8} y2={TUBE.axis} stroke="currentColor" strokeDasharray="2 4" />
      <Reed />
      <g
        ref={onShape ? holdTouch : undefined}
        className={onShape ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onShape) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
          shape(e);
        }}
      >
        {tube.areas_cm2.map((area, i) => {
          const r = radiusPx(area);
          return (
            <g key={i}>
              <rect
                x={TUBE.left + i * piece}
                y={TUBE.axis - r - 8}
                width={piece}
                height={2 * r + 16}
                fill="transparent"
              />
              <rect
                x={TUBE.left + i * piece}
                y={TUBE.axis - r}
                width={piece + 0.3}
                height={2 * r}
                fill={hue(TUBE_HUE)}
                fillOpacity={0.35}
              />
            </g>
          );
        })}
        <path d={wallPath(tube, piece, 1)} fill="none" stroke="currentColor" strokeWidth={2} />
        <path d={wallPath(tube, piece, -1)} fill="none" stroke="currentColor" strokeWidth={2} />
      </g>
      {endM > 0 && (
        <rect
          x={lips}
          y={TUBE.axis - lastR}
          width={endM * 100 * TUBE.scale}
          height={2 * lastR}
          fill="none"
          stroke={hue(FORMANT_HUE)}
          strokeDasharray="3 2"
        />
      )}
      <text x={TUBE.left} y={TUBE.height - 6} fontSize={10} className="fill-current">
        {t("experiments.vowels.tube.reed")}
      </text>
      <text
        x={Math.min(lips, TUBE.width - 6)}
        y={TUBE.height - 6}
        fontSize={10}
        textAnchor="end"
        className="fill-current"
      >
        {t("experiments.vowels.tube.open")}
      </text>
    </svg>
  );
}

/** The wall along the sections, above (`side` 1) or below (−1) the axis. */
function wallPath(tube: Tube, piece: number, side: 1 | -1): string {
  return tube.areas_cm2
    .map((area, i) => {
      const y = TUBE.axis - side * radiusPx(area);
      const x = TUBE.left + i * piece;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}L${(x + piece).toFixed(1)},${y.toFixed(1)}`;
    })
    .join("");
}

/** The reed in its holder at the closed end, the pump's air coming in from the left. */
function Reed() {
  return (
    <g stroke="currentColor" fill="none" strokeWidth={1.5} aria-hidden>
      <rect x={14} y={TUBE.axis - 9} width={20} height={18} rx={2} />
      <line x1={18} y1={TUBE.axis - 4} x2={31} y2={TUBE.axis + 1} strokeWidth={2.5} />
      <line x1={2} y1={TUBE.axis} x2={12} y2={TUBE.axis} />
      <path d={`M9,${TUBE.axis - 3}L12,${TUBE.axis}L9,${TUBE.axis + 3}`} />
    </g>
  );
}

/** The spectrum's frame, in its own units: 0 to `TOP_HZ` across, 0 to −`FLOOR` dB down. */
const SPEC = { width: 340, height: 170, left: 30, right: 332, top: 12, base: 146 } as const;
const FLOOR_DB = 60;
const ENVELOPE_POINTS = 250;

const xHz = (f: number) => SPEC.left + (f / TOP_HZ) * (SPEC.right - SPEC.left);
const yDb = (db: number) => SPEC.top + (Math.min(0, Math.max(-FLOOR_DB, db)) / -FLOOR_DB) * (SPEC.base - SPEC.top);

/** The buzz after the tube: a line for each harmonic as strong as it comes
 *  out, the envelope it follows (source, tube and radiation), the formants
 *  marked; all in dB under the envelope's peak. */
export function SpectrumView({ pitchHz, formants }: { pitchHz: number; formants: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { envelope, peak } = useMemo(() => {
    const at = Array.from({ length: ENVELOPE_POINTS }, (_, i) => ((i + 1) / ENVELOPE_POINTS) * TOP_HZ);
    const levels = at.map((f) => level(f, formants));
    return { envelope: at.map((f, i) => [f, levels[i]] as const), peak: Math.max(...levels) };
  }, [formants]);
  const db = (v: number) => 20 * Math.log10(v / peak);
  const lines = Array.from({ length: Math.floor(TOP_HZ / pitchHz) }, (_, i) => (i + 1) * pitchHz);
  const path = envelope.map(([f, v]) => `${xHz(f).toFixed(1)},${yDb(db(v)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${SPEC.width} ${SPEC.height}`}
      role="img"
      aria-label={t("experiments.vowels.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, -20, -40, -60].map((d) => (
        <text key={d} x={SPEC.left - 4} y={yDb(d) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {d}
        </text>
      ))}
      {[1000, 2000, 3000, 4000, 5000].map((f) => (
        <text key={f} x={xHz(f)} y={SPEC.base + 11} fontSize={8} textAnchor="middle" className="fill-current">
          {f / 1000}
        </text>
      ))}
      <line x1={SPEC.left} y1={SPEC.base} x2={SPEC.right} y2={SPEC.base} stroke="currentColor" />
      {lines.map((f) => (
        <line key={f} x1={xHz(f)} y1={SPEC.base} x2={xHz(f)} y2={yDb(db(level(f, formants)))} stroke={hue(TUBE_HUE)} />
      ))}
      <polyline points={path} fill="none" stroke="currentColor" strokeWidth={1.2} />
      {formants.map((f, i) => (
        <g key={f}>
          <line x1={xHz(f)} y1={SPEC.top} x2={xHz(f)} y2={SPEC.base} stroke={hue(FORMANT_HUE)} strokeDasharray="3 3" />
          <text x={xHz(f) + 2} y={SPEC.top + 8} fontSize={9} className="fill-current">{`F${i + 1}`}</text>
        </g>
      ))}
      <text x={SPEC.right} y={SPEC.height - 2} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.vowels.spectrum.axis")}
      </text>
    </svg>
  );
}

/** The vowel chart's frame: F2 falling to the right, F1 rising downwards, both logarithmic. */
const VC = { width: 340, height: 250, left: 30, right: 330, top: 14, base: 222 } as const;
const F2_RANGE = [600, 3400] as const;
const F1_RANGE = [200, 1150] as const;
const xF2 = (f: number) =>
  VC.left + (Math.log(F2_RANGE[1] / f) / Math.log(F2_RANGE[1] / F2_RANGE[0])) * (VC.right - VC.left);
const yF1 = (f: number) =>
  VC.top + (Math.log(f / F1_RANGE[0]) / Math.log(F1_RANGE[1] / F1_RANGE[0])) * (VC.base - VC.top);

/** The vowels as Hillenbrand et al. measured them, an ellipse a mean ± a
 *  standard deviation for men (solid), women (dashed) and children (dotted);
 *  the page's tubes for the five vowels faint, the tube now as a ringed dot. */
export function ChartView({
  point,
  others,
}: {
  point: readonly [number, number] | null;
  others: readonly (readonly [number, number])[];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${VC.width} ${VC.height}`}
      role="img"
      aria-label={t("experiments.vowels.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1000, 2000, 3000].map((f) => (
        <text key={f} x={xF2(f)} y={VC.base + 11} fontSize={8} textAnchor="middle" className="fill-current">
          {f}
        </text>
      ))}
      {[300, 500, 800].map((f) => (
        <text key={f} x={VC.left - 3} y={yF1(f) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {f}
        </text>
      ))}
      <rect
        x={VC.left}
        y={VC.top}
        width={VC.right - VC.left}
        height={VC.base - VC.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      {VOWELS.map((v) =>
        GROUPS.map((g) => {
          const [f1, sd1, f2, sd2] = CHART[v][g];
          const rx = (xF2(f2 - sd2) - xF2(f2 + sd2)) / 2;
          const ry = (yF1(f1 + sd1) - yF1(f1 - sd1)) / 2;
          return (
            <ellipse
              key={`${v}${g}`}
              cx={xF2(f2)}
              cy={yF1(f1)}
              rx={rx}
              ry={ry}
              fill="none"
              stroke={hue(VOWEL_HUES[v])}
              strokeDasharray={GROUP_DASH[g]}
            />
          );
        }),
      )}
      {VOWELS.map((v) => (
        <text
          key={v}
          x={xF2(CHART[v].men[2])}
          y={yF1(CHART[v].men[0]) + 4}
          fontSize={12}
          fontWeight={600}
          textAnchor="middle"
          fill={hue(VOWEL_HUES[v])}
        >
          {v}
        </text>
      ))}
      {others.map(([f1, f2], i) => (
        <circle key={i} cx={xF2(f2)} cy={yF1(f1)} r={3} className="fill-current" fillOpacity={0.45} />
      ))}
      {point && <TubeDot f1={point[0]} f2={point[1]} />}
      <text x={VC.right} y={VC.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.vowels.chart.axis_f2")}
      </text>
      <text x={VC.left + 3} y={VC.top + 10} fontSize={9} className="fill-current">
        {t("experiments.vowels.chart.axis_f1")}
      </text>
    </svg>
  );
}

function TubeDot({ f1, f2 }: { f1: number; f2: number }) {
  const inside = f2 >= F2_RANGE[0] && f2 <= F2_RANGE[1] && f1 >= F1_RANGE[0] && f1 <= F1_RANGE[1];
  const x = Math.min(VC.right, Math.max(VC.left, xF2(Math.min(F2_RANGE[1], Math.max(F2_RANGE[0], f2)))));
  const y = Math.min(VC.base, Math.max(VC.top, yF1(Math.min(F1_RANGE[1], Math.max(F1_RANGE[0], f1)))));
  return (
    <g className="text-primary" aria-hidden>
      <circle
        cx={x}
        cy={y}
        r={9}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray={inside ? undefined : "2 2"}
      />
      <circle cx={x} cy={y} r={4} className="fill-current" />
    </g>
  );
}

/** The trick's chart's frame: the narrow part's place from the reed across, Hz up. */
const NOMO = { width: 340, height: 180, left: 34, right: 330, top: 10, base: 150, most: 3000 } as const;

/** The lowest three formants of the straight tube with 3 cm of it narrowed,
 *  against where the narrow part sits; dashed, the straight tube's own. */
export function NomogramView({
  rows,
  straight,
}: {
  rows: readonly (readonly number[])[];
  straight: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (cm: number) => NOMO.left + (cm / (STRAIGHT_LENGTH_M * 100)) * (NOMO.right - NOMO.left);
  const y = (hz: number) => NOMO.base - (Math.min(hz, NOMO.most) / NOMO.most) * (NOMO.base - NOMO.top);
  const first = NARROW_CENTRES_CM[0];
  return (
    <svg
      viewBox={`0 0 ${NOMO.width} ${NOMO.height}`}
      role="img"
      aria-label={t("experiments.vowels.view_nomogram")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={NOMO.left} y1={NOMO.base} x2={NOMO.right} y2={NOMO.base} stroke="currentColor" />
      {[0, 1000, 2000, 3000].map((hz) => (
        <text key={hz} x={NOMO.left - 4} y={y(hz) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      {[0, 5, 10, 15].map((cm) => (
        <text key={cm} x={x(cm)} y={NOMO.base + 11} fontSize={8} textAnchor="middle" className="fill-current">
          {cm}
        </text>
      ))}
      {straight.slice(0, 3).map((f) => (
        <line
          key={f}
          x1={x(first)}
          y1={y(f)}
          x2={NOMO.right}
          y2={y(f)}
          stroke="currentColor"
          strokeDasharray="3 3"
          strokeOpacity={0.6}
        />
      ))}
      {[1, 2, 3].map((k) => (
        <polyline
          key={k}
          points={rows.map((row) => `${x(row[0]).toFixed(1)},${y(row[k]).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(k === 1 ? FORMANT_HUE : k === 2 ? TUBE_HUE : 1)}
          strokeWidth={2}
        />
      ))}
      <text x={NOMO.right} y={NOMO.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.vowels.nomogram.axis_place")}
      </text>
      <text x={NOMO.left + 3} y={NOMO.top + 8} fontSize={9} className="fill-current">
        {t("experiments.vowels.nomogram.axis_hz")}
      </text>
    </svg>
  );
}
