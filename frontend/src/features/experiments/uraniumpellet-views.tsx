/**
 * The drawings of the page about a fuel pellet and its coal: `HeapView`, the heap of coal that gives as much heat, a person and the
 * pellet at one scale, the pellet again under a lens; `AtomsView`, a thousand uranium atoms with the split ones marked; `TimesView`,
 * how many times as much heat, atom for atom, kilogram for kilogram, and the pellet as it is used.
 *
 * The page (`uraniumpellet-page.tsx`) holds the state and the play, `uraniumpellet-sections.tsx` the text below it. Every number drawn
 * is the port's (`simulate/uraniumpellet.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Setup, UraniumpelletFigures } from "./simulate/uraniumpellet";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** The heap's drawing: px a metre, the ground, the heap's middle, the person, and where the pellet lies between them. */
const HEAP = { scale: 76, ground: 262, middle: 172, person: 368, person_m: 1.75, pellet: 341 } as const;
/** The lens: its middle, its radius, px a millimetre in it. */
const LENS = { x: 298, y: 64, r: 56, scale: 6 } as const;

/** A person at the heap's scale, the feet on the ground. */
function Person() {
  const { person: x, ground } = HEAP;
  const h = HEAP.person_m * HEAP.scale;
  const head = 0.07 * h;
  return (
    <g stroke="currentColor" strokeWidth={0.05 * h} fill="none" strokeLinecap="round">
      <circle cx={x} cy={ground - h + head} r={head} fill="currentColor" stroke="none" />
      <path d={`M${x},${ground - h + 2.4 * head} V${ground - 0.48 * h} L${x - 0.09 * h},${ground - 3}`} />
      <path d={`M${x},${ground - 0.48 * h} L${x + 0.09 * h},${ground - 3}`} />
      <path d={`M${x - 0.12 * h},${ground - 0.7 * h} H${x + 0.12 * h}`} />
    </g>
  );
}

/** The pellet standing in the lens; it takes on colour as its atoms split. */
function LensPellet({ setup, share }: { setup: Setup; share: number }) {
  const hue = useChartHue();
  const [wide, tall] = [setup.diameter_mm * LENS.scale, setup.length_mm * LENS.scale];
  const [left, top, bulge] = [LENS.x - wide / 2, LENS.y - tall / 2, 5];
  const side = `M${left},${top} V${top + tall} a${wide / 2},${bulge} 0 0 0 ${wide},0 V${top} Z`;
  const lid = <ellipse cx={LENS.x} cy={top} rx={wide / 2} ry={bulge} />;
  return (
    <>
      <g fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5}>
        <path d={side} />
        {lid}
      </g>
      <g fill={hue(1)} opacity={0.15 + 0.85 * share} data-testid="pellet-glow">
        <path d={side} />
      </g>
      <g fill={hue(1)} opacity={0.1 + 0.5 * share} stroke="currentColor">
        {lid}
      </g>
    </>
  );
}

/** The coal that gives as much heat as the pellet has given so far, `share` of its way behind it. */
export function HeapView({ setup, now, share }: { setup: Setup; now: UraniumpelletFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.uraniumpellet.${key}`, values);
  const { ground, middle, scale } = HEAP;
  const [half, high] = [now.heap_radius_m * scale, now.heap_height_m * scale];
  const text = LENS.x - LENS.r - 10;
  return (
    <svg viewBox="0 0 400 296" role="img" aria-label={p("view_heap")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <path d={`M8,${ground} H392`} stroke="currentColor" />
      <path
        data-testid="heap"
        d={`M${middle - half},${ground} L${middle},${ground - high} L${middle + half},${ground} Z`}
        fill="currentColor"
        stroke="currentColor"
        strokeLinejoin="round"
      />
      <Person />
      <path
        d={`M${LENS.x + 14},${LENS.y + LENS.r - 2} L${HEAP.pellet},${ground - 4}`}
        stroke="currentColor"
        strokeDasharray="3 3"
        opacity={0.7}
      />
      <rect
        x={HEAP.pellet}
        y={ground - (setup.length_mm / 1000) * scale}
        width={(setup.diameter_mm / 1000) * scale}
        height={(setup.length_mm / 1000) * scale}
        className="fill-current"
      />
      <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      <LensPellet setup={setup} share={share} />
      <text x={text} y={42} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
        {p("view.pellet", { grams: formatNumber(now.pellet_g, 1, locale) })}
      </text>
      <text x={text} y={62} fontSize={12} textAnchor="end" className="fill-current">
        {p("view.lens")}
      </text>
      <text x={text} y={84} fontSize={14} textAnchor="end" className="fill-current">
        {p("view.heat", { heat: formatNumber(now.heat_gj, 1, locale) })}
      </text>
      <text x={middle} y={ground + 22} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {p("view.coal", { coal: formatNumber(now.coal_kg, 0, locale) })}
      </text>
      <text x={HEAP.person} y={ground + 22} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(HEAP.person_m, 2, locale)}${NBSP}m`}
      </text>
    </svg>
  );
}

/** A thousand atoms, forty in a row. */
const ATOMS = { count: 1000, row: 40, step: 9.5, left: 14.75, top: 14 } as const;
/** The order in which they split, spread over the field: 617 shares no factor with 1000. */
const turnOf = (atom: number) => (atom * 617) % ATOMS.count;

/** A thousand of the pellet's uranium atoms; those that have split stand out, larger and coloured. */
export function AtomsView({ split }: { split: number }) {
  const { t } = useTranslation();
  const colour = useChartHue()(1);
  const many = Math.round(ATOMS.count * split);
  // Drawn anew only when one more has split, not at every frame of the run.
  const atoms = useMemo(
    () =>
      Array.from({ length: ATOMS.count }, (_, atom) => {
        const gone = turnOf(atom) < many;
        return (
          <circle
            key={atom}
            data-split={gone || undefined}
            cx={ATOMS.left + ATOMS.step * (atom % ATOMS.row)}
            cy={ATOMS.top + ATOMS.step * Math.floor(atom / ATOMS.row)}
            r={gone ? 4.6 : 2.6}
            fill={gone ? colour : "currentColor"}
            opacity={gone ? 1 : 0.45}
          />
        );
      }),
    [many, colour],
  );
  return (
    <svg
      viewBox="0 0 400 256"
      role="img"
      aria-label={t("experiments.uraniumpellet.view_atoms")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {atoms}
    </svg>
  );
}

/** The comparison's bars: each mark is ten times the one before, eight of them. */
const TIMES = { left: 14, wide: 372, decades: 8 } as const;
const ROWS = ["atom", "kilogram", "pellet"] as const;

/** Two figures of a number, the rest noughts. */
const rough = (value: number) => Number(value.toPrecision(2));

/** How many times as much heat uranium gives: an atom, a kilogram split whole, and the pellet as it is used. */
export function TimesView({ shown }: { shown: UraniumpelletFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.uraniumpellet.${key}`);
  const values = { atom: shown.atom_times, kilogram: shown.kilogram_times, pellet: shown.pellet_times };
  const along = (value: number) => (Math.log10(value) / TIMES.decades) * TIMES.wide;
  return (
    <svg
      viewBox="0 0 400 190"
      role="img"
      aria-label={p("view_times")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS.map((key, row) => {
        const y = 20 + 58 * row;
        return (
          <g key={key}>
            <text x={TIMES.left} y={y} fontSize={13} className="fill-current">
              {p(`times.${key}`)}
            </text>
            <text x={386} y={y} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
              {`${formatNumber(rough(values[key]), 0, locale)}${NBSP}×`}
            </text>
            <rect x={TIMES.left} y={y + 8} width={TIMES.wide} height={16} fill="var(--bg-surface-2)" />
            <rect x={TIMES.left} y={y + 8} width={along(values[key])} height={16} fill={hue(row === 2 ? 1 : 0)} />
            {Array.from({ length: TIMES.decades + 1 }, (_, k) => (
              <path
                key={k}
                d={`M${TIMES.left + (k * TIMES.wide) / TIMES.decades},${y + 24} v6`}
                stroke="currentColor"
                opacity={0.7}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
