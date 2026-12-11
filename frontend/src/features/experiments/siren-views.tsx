/**
 * The drawings of the siren exhibit's page: `DiscView`, `SpectrumView`.
 *
 * Apart from `siren-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `siren-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CHORD, HARMONICS, lines, openShare, puff, repeatHz, type Disc } from "./simulate/siren";
import { STAGE, VIEW_FRAME } from "./stage";

/** Where the air blows: on one ring (by its holes), or on the chord's four. */
export type Blown = number | "chord";
/** The disc from the front, in its own units: the rim, and the outermost ring
 *  this far from the axle; every ring at a radius in the ratio of its holes. */
const RIM = 95;
const OUTER = 86;
/** The spectrum's drawing, in its own units: the puffs over time above, the
 *  lines under them. */
const SPEC = { width: 320, height: 196, left: 12, right: 308, stripTop: 10, stripBottom: 52, top: 74, base: 162 };
const STRIP_POINTS = 240;
const ENVELOPE_POINTS = 160;
const SEEBECK_HUE = 4;

/** The hue of a ring: the chord's in its order, Seebeck's its own. */
function ringHue(disc: Disc, holes: number): number {
  const ring = disc.rings.find((r) => r.holes === holes);
  if (ring && ring.shift > 0) return SEEBECK_HUE;
  return Math.max(0, CHORD.indexOf(holes as (typeof CHORD)[number]));
}

/** The rings the air blows on, fewest holes first. */
export function blownRings(disc: Disc, blown: Blown): number[] {
  if (blown !== "chord") return [blown];
  return chordDisc(disc).rings.map((r) => r.holes);
}

/** The disc's chord rings alone, fewest holes first: Seebeck's ring set to
 *  even gaps is no part of the chord. */
export function chordDisc(disc: Disc): Disc {
  const chordHoles: readonly number[] = CHORD;
  return {
    ...disc,
    rings: disc.rings.filter((r) => chordHoles.includes(r.holes)).sort((a, b) => a.holes - b.holes),
  };
}

/** Where each hole of a ring stands, in turns from the top, clockwise:
 *  every spacing, or Seebeck's pairs, the second `1 − ε` after the first. */
function holeTurns(holes: number, shift: number): number[] {
  return Array.from({ length: holes }, (_, j) => {
    const x = shift > 0 ? 2 * Math.floor(j / 2) + (j % 2 ? 1 - shift : 0) : j;
    return x / holes;
  });
}

/** The disc from the front, turning (slowed down), the nozzles on their rings
 *  at the top, each lit as much as it stands open; given `onRing`, the single
 *  nozzle a grip to drag from ring to ring. */
export function DiscView({
  disc,
  blown,
  turned,
  onRing,
}: {
  disc: Disc;
  blown: Blown;
  turned: number;
  onRing?: (holes: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const most = Math.max(...disc.rings.map((r) => r.holes));
  const radius = (holes: number) => (OUTER * holes) / most;
  const spacing = (2 * Math.PI * OUTER) / most;
  const holeR = Math.max(0.5, (disc.hole * spacing) / 2);
  const nozzleR = Math.max(0.9, (disc.nozzle * spacing) / 2);
  const on = blownRings(disc, blown);
  const grab = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onRing) return;
    const r = Math.hypot(p[0], p[1]);
    const nearest = disc.rings.reduce((best, ring) =>
      Math.abs(radius(ring.holes) - r) < Math.abs(radius(best.holes) - r) ? ring : best,
    );
    onRing(nearest.holes);
  };
  return (
    <svg
      ref={svg}
      viewBox="-100 -100 200 200"
      role={onRing ? "group" : "img"}
      aria-label={t("experiments.siren.view_disc", { holes: on.join(", ") })}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide} ${onRing ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) grab(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      <circle r={RIM} className="fill-current" fillOpacity={0.12} stroke="currentColor" strokeWidth={1} />
      <g transform={`rotate(${(turned % 1) * 360})`}>
        {disc.rings.map((ring) =>
          holeTurns(ring.holes, ring.shift).map((u, j) => (
            <circle
              key={`${ring.holes}-${j}`}
              cx={radius(ring.holes) * Math.sin(2 * Math.PI * u)}
              cy={-radius(ring.holes) * Math.cos(2 * Math.PI * u)}
              r={holeR}
              className="fill-surface"
              stroke="currentColor"
              strokeWidth={0.4}
            />
          )),
        )}
        <circle r={6} className="fill-current" fillOpacity={0.5} />
      </g>
      {on.map((holes) => {
        const r = radius(holes);
        const open = openShare(disc, holes, -turned * holes);
        return (
          <g key={holes}>
            <circle r={r} fill="none" stroke={hue(ringHue(disc, holes))} strokeWidth={0.8} strokeOpacity={0.6} />
            <circle cy={-r} r={nozzleR + 4 * open} fill={hue(ringHue(disc, holes))} fillOpacity={0.25 * open} />
            <circle cy={-r} r={nozzleR} fill={hue(ringHue(disc, holes))} />
          </g>
        );
      })}
      {onRing && (
        <g
          ref={holdTouch}
          className="cursor-ns-resize"
          onPointerDown={(e) => {
            svg.current?.setPointerCapture?.(e.pointerId);
            held.current = true;
            grab(e);
          }}
        >
          {/* The grip: a nozzle's mouth drawn larger, and a strip along the
              top radius as the finger's target. */}
          <circle cy={-radius(on[0])} r={nozzleR + 2.5} fill="none" stroke="currentColor" strokeWidth={1} />
          <rect x={-9} y={-RIM} width={18} height={RIM - 8} fill="transparent" />
        </g>
      )}
    </svg>
  );
}

/** Ticks for a frequency axis up to `top` Hz: six or fewer, round. */
function hzTicks(top: number): number[] {
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
  const step = steps.find((s) => top / s <= 6) ?? 50000;
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, j) => j * step);
}

/** The puffs over time above, for each blown ring over two of the lowest's
 *  repeats; under them the lines, each as tall as its share of the strongest,
 *  and for one ring the puff's own spectrum dashed over them. */
export function SpectrumView({ disc, blown, turns }: { disc: Disc; blown: Blown; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const on = blownRings(disc, blown);
  const lowest = disc.rings.find((r) => r.holes === on[0]) ?? disc.rings[0];
  const span = 2 / repeatHz(lowest, turns);
  const top = HARMONICS * on[0] * turns;
  const drawn = on.flatMap((holes) =>
    lines(disc, holes, turns)
      .filter((line) => line.hz <= top)
      .map((line) => ({ holes, line })),
  );
  const strongest = Math.max(...drawn.map((d) => d.line.amplitude));
  const x = (hz: number) => SPEC.left + ((SPEC.right - SPEC.left) * hz) / top;
  const y = (amplitude: number) => SPEC.base - ((SPEC.base - SPEC.top) * amplitude) / strongest;
  const row = (SPEC.stripBottom - SPEC.stripTop) / on.length;
  const strips = on.map((holes, i) => {
    const bottom = SPEC.stripTop + row * (i + 1) - 2;
    const height = row - 4;
    const points = Array.from({ length: STRIP_POINTS + 1 }, (_, j) => {
      const s = (j / STRIP_POINTS) * span;
      const share = openShare(disc, holes, s * holes * turns);
      return `${(SPEC.left + ((SPEC.right - SPEC.left) * j) / STRIP_POINTS).toFixed(2)},${(bottom - height * share).toFixed(2)}`;
    }).join(" ");
    return { holes, points };
  });
  const envelope =
    on.length === 1
      ? Array.from({ length: ENVELOPE_POINTS + 1 }, (_, j) => {
          const hz = (top * j) / ENVELOPE_POINTS;
          const nu = hz / (on[0] * turns);
          return `${x(hz).toFixed(2)},${y(2 * Math.abs(puff(disc, nu))).toFixed(2)}`;
        }).join(" ")
      : null;
  return (
    <svg
      viewBox={`0 0 ${SPEC.width} ${SPEC.height}`}
      role="img"
      aria-label={t("experiments.siren.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {strips.map((s) => (
        <polyline
          key={s.holes}
          points={s.points}
          fill="none"
          stroke={hue(ringHue(disc, s.holes))}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      ))}
      <text x={SPEC.right} y={SPEC.stripBottom + 9} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.siren.spectrum.time", { ms: formatNumber(span * 1000, 1, locale) })}
      </text>
      <line x1={SPEC.left} y1={SPEC.base} x2={SPEC.right} y2={SPEC.base} stroke="currentColor" strokeWidth={1} />
      {hzTicks(top).map((hz) => (
        <g key={hz}>
          <line x1={x(hz)} y1={SPEC.base} x2={x(hz)} y2={SPEC.base + 4} stroke="currentColor" />
          <text x={x(hz)} y={SPEC.base + 13} fontSize={8} textAnchor="middle" className="fill-current">
            {formatNumber(hz, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SPEC.right} y={SPEC.base + 24} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.siren.spectrum.axis")}
      </text>
      {envelope && (
        <polyline points={envelope} fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="4 3" />
      )}
      {drawn.map(({ holes, line }) => (
        <line
          key={`${holes}-${line.order}`}
          x1={x(line.hz)}
          y1={SPEC.base}
          x2={x(line.hz)}
          y2={y(line.amplitude)}
          stroke={hue(ringHue(disc, holes))}
          strokeWidth={3}
        />
      ))}
    </svg>
  );
}
