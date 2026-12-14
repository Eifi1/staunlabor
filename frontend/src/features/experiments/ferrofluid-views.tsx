/**
 * The drawings of the ferrofluid's page: `SideView`, a cut through the dish
 * along a row of spikes over its coil, and `TopView`, the dish from above
 * with the spikes' hexagons.
 *
 * Apart from `ferrofluid-page.tsx`, as every page since the size limits
 * (Marcel, 2026-12-11): the page holds the state and the play,
 * `ferrofluid-sections.tsx` the text below it, and this file the drawings.
 *
 * Both are to scale in the plane; how tall the spikes stand is drawn, not
 * computed (the model is linear and says only whether a ripple grows and how
 * fast): `DRAWN` shares of the onset's wavelength, about 1.5 mm at the onset
 * and up to five past it, times the rise the page steps.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { FIELD_MAX_MT, type FerrofluidFigures } from "./simulate/ferrofluid";
import { VIEW_FRAME } from "./stage";

/** The cut: 60 mm of the dish across `left` to `right`, the fluid's level at
 *  `level` and its floor at `floor`, the coil under it. */
const SIDE = { width: 400, height: 230, left: 20, right: 380, level: 118, floor: 172, coil: 186 } as const;
const SIDE_MM = 60;
/** The dish from above: 60 mm across, its middle at `middle`. */
const TOP = { size: 200, middle: 100, radius: 90 } as const;
const TOP_MM = 60;
/** The drawn height of the spikes, as shares of the onset's wavelength: at
 *  the onset, and the most added once the field is twice the onset's. */
const DRAWN = { onset: 0.15, more: 0.35 } as const;
const FLUID = "#121212";
const GLOSS = "#ffffff";

/** How tall the spikes stand when fully risen, mm: drawn. */
export function drawnHeightMm(f: FerrofluidFigures, fieldMt: number): number {
  const past = Math.min(1, Math.max(0, fieldMt / f.onset_mt - 1));
  return f.wavelength_mm * (DRAWN.onset + DRAWN.more * past);
}

/** The surface along a row of spikes, mm above the flat level: the three
 *  ripples' fundamental mode, a crest every `spikeMm`, the troughs a third as
 *  deep as the crests are high. */
function surfaceMm(s: number, spikeMm: number, heightMm: number): number {
  return (heightMm * (1 + 2 * Math.cos((2 * Math.PI * (s - SIDE_MM / 2)) / spikeMm))) / 3;
}

/** Arrows of the field, up through the air, stronger the more field. */
function FieldArrows({ fieldMt }: { fieldMt: number }) {
  const strength = fieldMt / FIELD_MAX_MT;
  if (strength <= 0) return null;
  return (
    <g stroke="currentColor" strokeOpacity={0.25 + 0.6 * strength} strokeWidth={1.4} fill="none">
      {[60, 130, 200, 270, 340].map((x) => (
        <g key={x}>
          <line x1={x} y1={88} x2={x} y2={36} />
          <path d={`M ${x - 4} ${42} L ${x} ${34} L ${x + 4} ${42}`} />
        </g>
      ))}
    </g>
  );
}

/** The coil under the dish: its windings in a flat box. */
function Coil() {
  const { t } = useTranslation();
  return (
    <g className="text-muted">
      <rect x={40} y={SIDE.coil} width={320} height={22} rx={3} fill="none" stroke="currentColor" />
      {Array.from({ length: 39 }, (_, k) => (
        <line
          key={k}
          x1={48 + 8 * k}
          y1={SIDE.coil + 3}
          x2={44 + 8 * k}
          y2={SIDE.coil + 19}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ))}
      <text x={200} y={SIDE.coil + 36} fontSize={11} textAnchor="middle" fill="currentColor">
        {t("experiments.ferrofluid.play.coil")}
      </text>
    </g>
  );
}

/**
 * The dish in a cut along a row of spikes, to scale, 60 mm across: the coil
 * under it and the field's arrows above, the fluid black with its surface,
 * flat or standing in spikes `spikeMm` apart, the field and a centimetre's
 * bar written beside it.
 */
export function SideView({ f, fieldMt, amplitude }: { f: FerrofluidFigures; fieldMt: number; amplitude: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const px = (SIDE.right - SIDE.left) / SIDE_MM;
  const height = drawnHeightMm(f, fieldMt) * amplitude;
  const points = Array.from({ length: 241 }, (_, k) => {
    const s = (k / 240) * SIDE_MM;
    return `${SIDE.left + s * px},${SIDE.level - surfaceMm(s, f.spike_mm, height) * px}`;
  });
  const fluid = `M ${SIDE.left},${SIDE.floor} L ${points.join(" L ")} L ${SIDE.right},${SIDE.floor} Z`;
  const tall = formatNumber(height, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${SIDE.width} ${SIDE.height}`}
      role="img"
      aria-label={t("experiments.ferrofluid.play.side_view", {
        field: formatNumber(fieldMt, 1, locale),
        height: tall,
        spacing: formatNumber(f.spike_mm, 1, locale),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <defs>
        <linearGradient id={`${id}-fluid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#3a3a3a" />
          <stop offset={0.12} stopColor={FLUID} />
          <stop offset={1} stopColor={FLUID} />
        </linearGradient>
      </defs>
      <text x={SIDE.left} y={20} fontSize={13} fill="currentColor">
        {`B = ${formatNumber(fieldMt, 1, locale)} mT`}
      </text>
      <g fill="currentColor" stroke="currentColor">
        <line x1={SIDE.right - 10 * px} y1={16} x2={SIDE.right} y2={16} strokeWidth={2} />
        <text x={SIDE.right - 5 * px} y={30} fontSize={11} textAnchor="middle" stroke="none">
          1 cm
        </text>
      </g>
      <FieldArrows fieldMt={fieldMt} />
      <path d={fluid} fill={`url(#${id}-fluid)`} />
      <polyline points={points.join(" ")} fill="none" stroke={GLOSS} strokeOpacity={0.45} strokeWidth={1.2} />
      {/* The glass dish round the fluid. */}
      <path
        d={`M ${SIDE.left - 4} ${SIDE.level - 40} V ${SIDE.floor + 4} H ${SIDE.right + 4} V ${SIDE.level - 40}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <Coil />
    </svg>
  );
}

/** The spikes' places in the dish from above: a triangular lattice `a` mm
 *  apart, a row of it along the cut, all within the dish. */
function lattice(spikeMm: number): [number, number][] {
  const reach = TOP_MM / 2 - spikeMm / 3;
  const rows = Math.ceil(reach / spikeMm) + 2;
  const out: [number, number][] = [];
  for (let j = -rows; j <= rows; j++) {
    for (let i = -2 * rows; i <= 2 * rows; i++) {
      const x = (i + j / 2) * spikeMm;
      const y = ((j * Math.sqrt(3)) / 2) * spikeMm;
      if (Math.hypot(x, y) <= reach) out.push([x, y]);
    }
  }
  return out;
}

/**
 * The dish from above, 60 mm across: the spikes as dark cones lit from the
 * top left, each with six neighbours `spikeMm` apart, their size the rise;
 * the cut the side view shows, dashed through a row.
 */
export function TopView({ f, amplitude }: { f: FerrofluidFigures; amplitude: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const px = TOP.radius / (TOP_MM / 2);
  const shown = amplitude > 0.02;
  const r = 0.36 * f.spike_mm * px * Math.sqrt(amplitude);
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t(shown ? "experiments.ferrofluid.play.top_spikes" : "experiments.ferrofluid.play.top_flat", {
        spacing: formatNumber(f.spike_mm, 1, locale),
      })}
      className={`${VIEW_FRAME} aspect-square select-none`}
    >
      <defs>
        <radialGradient id={`${id}-spike`} cx="0.35" cy="0.35" r="0.7">
          <stop offset={0} stopColor="#6b6b6b" />
          <stop offset={0.45} stopColor="#262626" />
          <stop offset={1} stopColor={FLUID} />
        </radialGradient>
      </defs>
      <circle cx={TOP.middle} cy={TOP.middle} r={TOP.radius + 3} fill={FLUID} stroke="currentColor" strokeWidth={2} />
      {shown &&
        lattice(f.spike_mm).map(([x, y]) => (
          <g key={`${x.toFixed(3)},${y.toFixed(3)}`}>
            <circle cx={TOP.middle + x * px} cy={TOP.middle + y * px} r={r} fill={`url(#${id}-spike)`} />
            <circle
              cx={TOP.middle + x * px - 0.3 * r}
              cy={TOP.middle + y * px - 0.3 * r}
              r={0.18 * r}
              fill={GLOSS}
              fillOpacity={0.5 * amplitude}
            />
          </g>
        ))}
      <line
        x1={TOP.middle - TOP.radius}
        y1={TOP.middle}
        x2={TOP.middle + TOP.radius}
        y2={TOP.middle}
        stroke={GLOSS}
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
    </svg>
  );
}
