/**
 * The drawings of the page of the atoms that wander through solid metal: `LatticeView`, `RodsView` and `SlicesView`.
 *
 * Apart from `atomhop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `atomhop-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/atomhop.ts`); the lattice is a
 * flat sketch, and the colours are drawn freely.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { depthReading } from "./atomhop-units";
import { COLUMNS, figures, ROWS, share, type HopFigures, type Picture, type Way } from "./simulate/atomhop";
import { STAGE, VIEW_FRAME } from "./stage";

const GOLD = "rgb(212,160,23)";
const MARKED_HUE = 0;

const VIEW = { width: 360, height: 252 } as const;
const STEP = 24;
const EDGE = 24;
const ATOM_R = 10.5;
const GOLD_R = 5;

/** Where a place of the lattice is drawn, or a gap, which lies half a step further right and down. */
function spot(place: number, way: Way): { x: number; y: number } {
  const columns = way === "gold" ? COLUMNS - 1 : COLUMNS;
  const off = way === "gold" ? EDGE + STEP / 2 : EDGE;
  return { x: off + STEP * (place % columns), y: off + STEP * Math.floor(place / columns) };
}

/** One line of the legend. */
function Key({ x, y, text, children }: { x: number; y: number; text: string; children: ReactNode }) {
  return (
    <g>
      {children}
      <text x={x + 14} y={y + 4} fontSize={13} className="fill-current">
        {text}
      </text>
    </g>
  );
}

const KEYS = { left: 20, middle: 196, first: 216, second: 238 } as const;

/** What the circles are. */
function Legend({ way, hue }: { way: Way; hue: string }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.atomhop.scene.${key}`);
  const plain = (x: number, y: number) => (
    <circle cx={x} cy={y} r={7} fill="currentColor" fillOpacity={0.25} stroke="currentColor" />
  );
  if (way === "gold") {
    return (
      <>
        <Key x={KEYS.left} y={KEYS.first} text={w("gold_atom")}>
          <circle cx={KEYS.left} cy={KEYS.first} r={GOLD_R} fill={GOLD} stroke="currentColor" />
        </Key>
        <Key x={KEYS.middle} y={KEYS.first} text={w("lead_atom")}>
          {plain(KEYS.middle, KEYS.first)}
        </Key>
      </>
    );
  }
  return (
    <>
      <Key x={KEYS.left} y={KEYS.first} text={w("marked_atom")}>
        <circle cx={KEYS.left} cy={KEYS.first} r={7} fill={hue} stroke="currentColor" />
      </Key>
      <Key x={KEYS.middle} y={KEYS.first} text={w("lead_atom")}>
        {plain(KEYS.middle, KEYS.first)}
      </Key>
      <Key x={KEYS.left} y={KEYS.second} text={w("hole")}>
        <circle
          cx={KEYS.left}
          cy={KEYS.second}
          r={7}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="3 2.5"
        />
      </Key>
    </>
  );
}

/** The atoms after so many hops; `along` says how far the last one to hop has come, from 0 to 1. */
export function LatticeView({ way, shown, along }: { way: Way; shown: Picture; along: number }) {
  const { t } = useTranslation();
  const hue = useChartHue()(MARKED_HUE);
  const gold = way === "gold";
  const marked = new Set(shown.marked);
  /** An atom that has just hopped is drawn between its two places. */
  const at = (place: number) => {
    const here = spot(place, way);
    if (shown.last === null || shown.last[1] !== place) return here;
    const from = spot(shown.last[0], way);
    return { x: from.x + (here.x - from.x) * along, y: from.y + (here.y - from.y) * along };
  };
  const places = Array.from({ length: COLUMNS * ROWS }, (_, place) => place);
  const hole = shown.hole === null ? null : spot(shown.hole, "lead");
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.atomhop.view_${way}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {hole && (
        <circle
          cx={hole.x}
          cy={hole.y}
          r={ATOM_R}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}
      {places
        .filter((place) => place !== shown.hole)
        .map((place) => {
          const { x, y } = gold ? spot(place, "lead") : at(place);
          const special = !gold && marked.has(place);
          return (
            <circle
              key={place}
              cx={x}
              cy={y}
              r={ATOM_R}
              fill={special ? hue : "currentColor"}
              fillOpacity={special ? 1 : 0.25}
              stroke="currentColor"
            />
          );
        })}
      {gold &&
        shown.marked.map((gap) => {
          const { x, y } = at(gap);
          return <circle key={gap} cx={x} cy={y} r={GOLD_R} fill={GOLD} stroke="currentColor" />;
        })}
      <Legend way={way} hue={hue} />
    </svg>
  );
}

const RODS = { width: 360, height: 196, left: 40, right: 340, plate: 16, tall: 34, most: 20 } as const;
const ROD_STRIPS = 60;
const rodX = (mm: number) => RODS.left + ((RODS.right - RODS.left) * mm) / RODS.most;

/** A rod of lead with a plate at its left end: the deeper the colour, the more of the plate's metal is there. */
function Rod({ top, depth, colour, label }: { top: number; depth: number; colour: string; label: string }) {
  const wide = RODS.most / ROD_STRIPS;
  const strips = Array.from({ length: ROD_STRIPS }, (_, i) => ({ mm: i * wide, part: share((i + 0.5) * wide, depth) }));
  return (
    <g>
      <text x={RODS.left - RODS.plate} y={top - 8} fontSize={13} className="fill-current">
        {label}
      </text>
      <rect x={RODS.left - RODS.plate} y={top} width={RODS.plate} height={RODS.tall} fill={colour} />
      <g shapeRendering="crispEdges">
        {strips
          .filter(({ part }) => part > 0.002)
          .map(({ mm, part }) => (
            <rect
              key={mm}
              x={rodX(mm)}
              y={top}
              width={rodX(wide) - rodX(0)}
              height={RODS.tall}
              fill={colour}
              fillOpacity={part}
            />
          ))}
      </g>
      <rect
        x={RODS.left}
        y={top}
        width={RODS.right - RODS.left}
        height={RODS.tall}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
      />
      {depth <= RODS.most && (
        <line
          x1={rodX(depth)}
          y1={top - 4}
          x2={rodX(depth)}
          y2={top + RODS.tall + 4}
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
      )}
    </g>
  );
}

/** Two rods of lead after the chosen time: gold pressed on one, marked lead on the other. */
export function RodsView({ shown }: { shown: HopFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(MARKED_HUE);
  const label = (key: string, mm: number) => {
    const { value, digits, unit } = depthReading(mm);
    const words: Record<string, string> = { depth: `${formatNumber(value, digits, locale)}\u00a0${unit}` };
    return t(`experiments.atomhop.rods.${key}`, words);
  };
  return (
    <svg
      viewBox={`0 0 ${RODS.width} ${RODS.height}`}
      role="img"
      aria-label={t("experiments.atomhop.view_rods")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Rod top={28} depth={shown.gold_mm} colour={GOLD} label={label("gold", shown.gold_mm)} />
      <Rod top={100} depth={shown.lead_mm} colour={hue} label={label("lead", shown.lead_mm)} />
      {[0, 5, 10, 15, 20].map((mm) => (
        <g key={mm}>
          <line x1={rodX(mm)} y1={142} x2={rodX(mm)} y2={148} stroke="currentColor" />
          <text x={rodX(mm)} y={163} fontSize={13} textAnchor="middle" className="fill-current">
            {mm}
          </text>
        </g>
      ))}
      <text x={rodX(RODS.most / 2)} y={184} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.atomhop.rods.axis")}
      </text>
    </svg>
  );
}

const SLICES = { width: 360, height: 250, foot: 192, tall: 118, first: 58, step: 82, wide: 28 } as const;
/** Roberts-Austen's rod: four years at 18 °C; the gold he found in the first and the fourth slice, pennyweights a ton. */
const ROD_1900 = { way: "gold", celsius: 18, years: 4, seed: 0 } as const;
const ASSAY_DWT = [26, null, null, 1.5] as const;

/** The gold in the four slices of his rod against the first: the model's and what he found. */
export function SlicesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.atomhop.slices.${key}`);
  const model = figures(ROD_1900).layers;
  const bar = (key: string, x: number, part: number, fill: string) => {
    const height = SLICES.tall * part;
    return (
      <g key={key}>
        <rect
          x={x}
          y={SLICES.foot - height}
          width={SLICES.wide}
          height={height}
          fill={fill}
          fillOpacity={fill === GOLD ? 1 : 0.45}
          stroke="currentColor"
        />
        <text
          x={x + SLICES.wide / 2}
          y={SLICES.foot - height - 6}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(100 * part, 0, locale)}
        </text>
      </g>
    );
  };
  return (
    <svg
      viewBox={`0 0 ${SLICES.width} ${SLICES.height}`}
      role="img"
      aria-label={t("experiments.atomhop.view_slices")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={14} y={9} width={14} height={12} fill={GOLD} stroke="currentColor" />
      <text x={36} y={20} fontSize={13} className="fill-current">
        {w("model")}
      </text>
      <rect x={14} y={29} width={14} height={12} fill="currentColor" fillOpacity={0.45} stroke="currentColor" />
      <text x={36} y={40} fontSize={13} className="fill-current">
        {w("found")}
      </text>
      {model.map((part, i) => {
        const middle = SLICES.first + SLICES.step * i;
        const assay = ASSAY_DWT[i];
        return (
          <g key={middle}>
            {bar("model", middle - SLICES.wide - 1, part, GOLD)}
            {assay !== null && bar("found", middle + 1, assay / ASSAY_DWT[0], "currentColor")}
            <text x={middle} y={SLICES.foot + 18} fontSize={13} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
          </g>
        );
      })}
      <line x1={14} y1={SLICES.foot} x2={346} y2={SLICES.foot} stroke="currentColor" />
      <text x={SLICES.width / 2} y={SLICES.height - 14} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis")}
      </text>
    </svg>
  );
}
