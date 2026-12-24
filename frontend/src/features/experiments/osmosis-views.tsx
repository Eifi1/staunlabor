/**
 * The drawings of the egg that grows in water: `SceneView` (the cell in its glass,
 * beside it its skin much enlarged), `CourseView` (its volume over the time) and
 * `TrickView` (the pressure over the grams, for three dissolved things).
 *
 * Apart from `osmosis-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `osmosis-sections.tsx` the
 * text below it, `osmosis-cells.tsx` the three cells, and this file the drawings.
 * Every number drawn is the port's (`simulate/osmosis.ts`); how many dots stand for
 * how much, and how fast they drift, is this file's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EggDrawing, LeafCell, RedCell, Sprig } from "./osmosis-cells";
import {
  CELLS,
  GRAMS_L,
  POINTS,
  insideMolL,
  osmoticBar,
  particlesMolL,
  type Bath,
  type CellKind,
  type OsmosisFigures,
  type Run,
  type Solute,
} from "./simulate/osmosis";
import { STAGE, VIEW_FRAME } from "./stage";

const SCENE = { width: 400, height: 262 };
const GLASS = { left: 14, right: 200, top: 30, base: 214, x: 107, y: 128 };
const SKIN = { left: 226, right: 388, top: 30, base: 214, x: 307, half: 6, pores: 8 };
const WATER_HUE = 0;
const SOLUTE_HUE = 1;
const LINE_HUE = 0;
/** Dots for a mole of particles in a litre, and the most a side is given. */
const DOTS = { per_mol: 70, most: 110 };
/** A dot's size: ions small, sugars large; not to scale. */
const DOT_R: Readonly<Record<Solute, number>> = { salt: 2.4, glucose: 3.4, sugar: 4.2 };
/** The push at which every molecule drawn goes one way, bar. */
const ONE_WAY_BAR = 6;

/** A cell's time as the page says it: hours for the egg, seconds for the others. */
export function timeOf(cell: CellKind, seconds: number): { value: number; unit: "h" | "s"; digits: number } {
  return cell === "egg"
    ? { value: seconds / 3600, unit: "h", digits: 0 }
    : { value: seconds, unit: "s", digits: cell === "red" ? 1 : 0 };
}

/** A dot's place in a box, evenly scattered, trembling with the clock. */
function place(k: number, clock: number, box: { x: number; y: number; w: number; h: number }) {
  const x = (0.5 + (k + 1) * 0.7548776662466927) % 1;
  const y = (0.5 + (k + 1) * 0.5698402909980532) % 1;
  return {
    cx: box.x + x * box.w + 2 * Math.sin(1.7 * clock + 2.1 * k),
    cy: box.y + y * box.h + 2 * Math.cos(1.3 * clock + 3.7 * k),
  };
}

const dotsFor = (molL: number) => Math.min(DOTS.most, Math.round(molL * DOTS.per_mol));

/** The skin much enlarged: dissolved particles held on either side, water crossing at its pores. */
function Skin({ bath, shown, clock }: { bath: Bath; shown: OsmosisFigures; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base, x, half, pores } = SKIN;
  const cell = CELLS[bath.cell];
  const burst = shown.burst_s !== null && bath.time_s >= shown.burst_s;
  const inside = insideMolL(cell, shown.now);
  const push = osmoticBar(inside - shown.outside_mol_l, bath.celsius) - shown.turgor_bar;
  // Of the molecules drawn, as many go in as the push says; at rest one half.
  const inward = Math.round((pores / 2) * (1 + Math.max(-1, Math.min(1, push / ONE_WAY_BAR))));
  const step = (base - top) / pores;
  const boxes = [
    { n: dotsFor(inside), r: 3, box: { x: left + 7, y: top + 8, w: x - half - left - 15, h: base - top - 16 } },
    {
      n: dotsFor(shown.outside_mol_l),
      r: DOT_R[bath.solute],
      box: { x: x + half + 8, y: top + 8, w: right - x - half - 16, h: base - top - 16 },
    },
  ];
  return (
    <g>
      <text x={(left + x) / 2} y={top - 10} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.osmosis.scene.inside")}
      </text>
      <text x={(x + right) / 2} y={top - 10} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.osmosis.scene.outside")}
      </text>
      <rect x={left} y={top} width={right - left} height={base - top} rx={6} fill={hue(WATER_HUE)} fillOpacity={0.08} />
      {!burst &&
        boxes.map(({ n, r, box }, side) =>
          Array.from({ length: n }, (_, k) => (
            <circle key={`${side}-${k}`} {...place(k, clock, box)} r={r} fill={hue(SOLUTE_HUE)} fillOpacity={0.8} />
          )),
        )}
      {Array.from({ length: pores }, (_, k) => (
        <rect
          key={k}
          x={x - half}
          y={top + k * step + (k === 0 ? 0 : 5)}
          width={2 * half}
          height={step - (k === 0 ? 0 : 5)}
          className="fill-current"
          fillOpacity={burst ? 0.12 : 0.45}
        />
      ))}
      {!burst &&
        Array.from({ length: pores - 1 }, (_, k) => {
          const way = (k * 3) % pores < inward ? -1 : 1;
          const at = (0.45 * clock + k * 0.37) % 1;
          return (
            <circle
              key={k}
              cx={x + way * (at - 0.5) * 74}
              cy={top + (k + 1) * step + 2.5}
              r={3}
              fill={hue(WATER_HUE)}
              data-way={way < 0 ? "in" : "out"}
            />
          );
        })}
      <rect
        x={left}
        y={top}
        width={right - left}
        height={base - top}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <text x={(left + right) / 2} y={base + 20} fontSize={12} fontWeight={600} textAnchor="middle" fill="currentColor">
        {t(`experiments.osmosis.scene.${burst ? "open" : Math.abs(push) < 0.1 ? "even" : push > 0 ? "in" : "out"}`)}
      </text>
    </g>
  );
}

/**
 * The cell in its glass, drawn to its volume now over its dashed outline at the start;
 * beside it a piece of its skin much enlarged, where water passes both ways and the
 * dissolved particles stay on their side.
 */
export function SceneView({ bath, shown, clock }: { bath: Bath; shown: OsmosisFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, x, y } = GLASS;
  const burst = shown.burst_s !== null && bath.time_s >= shown.burst_s;
  const time = timeOf(bath.cell, bath.time_s);
  const drawing = { x, y, now: shown.now, start: shown.start };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.osmosis.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={left}
        y={top + 14}
        width={right - left}
        height={base - top - 14}
        fill={hue(WATER_HUE)}
        fillOpacity={0.12}
      />
      <path
        d={`M${left},${top} V${base - 8} Q${left},${base} ${left + 8},${base} H${right - 8} Q${right},${base} ${right},${base - 8} V${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {bath.cell === "egg" && <EggDrawing {...drawing} />}
      {bath.cell === "red" && <RedCell {...drawing} burst={burst} full={CELLS.red.burst ?? 1} />}
      {bath.cell === "leaf" && (
        <>
          <LeafCell {...drawing} />
          <Sprig x={left + 26} y={base - 10} firm={shown.turgor_bar / (30 * (shown.start - 1))} />
        </>
      )}
      <text x={x} y={base + 20} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {burst ? t("experiments.osmosis.scene.burst") : `${formatNumber(100 * shown.now, 0, locale)} %`}
      </text>
      <text x={x} y={base + 37} fontSize={11} textAnchor="middle" className="fill-current">
        {t(`experiments.osmosis.scene.after_${time.unit}`, { t: formatNumber(time.value, time.digits, locale) })}
      </text>
      <Skin bath={bath} shown={shown} clock={clock} />
    </svg>
  );
}

const CHART = { width: 400, height: 190, left: 44, right: 386, top: 16, foot: 152 };

/** The volume over the time: the whole run dashed, so far drawn through; dashed across, where it comes to rest or bursts. */
export function CourseView({ bath, shown, course }: { bath: Bath; shown: OsmosisFigures; course: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const cell = CELLS[bath.cell];
  const { left, right, top, foot } = CHART;
  const limit = cell.burst !== null && shown.outcome === "bursts" ? cell.burst : null;
  const level = limit ?? shown.balance;
  const high = Math.max(1.2, ...course.points) + 0.1;
  const low = Math.max(0, Math.min(0.8, ...course.points) - 0.1);
  const span = timeOf(bath.cell, cell.span_s);
  const xOf = (s: number) => left + (Math.min(s, cell.span_s) / cell.span_s) * (right - left);
  const yOf = (v: number) => foot - ((v - low) / (high - low)) * (foot - top);
  const at = (v: number, i: number) => `${xOf((i / POINTS) * cell.span_s).toFixed(1)},${yOf(v).toFixed(1)}`;
  // A burst cell has no volume any more: its line ends there.
  const last = course.burst_s ?? cell.span_s;
  const time = Math.min(bath.time_s, last);
  const upTo = (s: number) => course.points.map(at).slice(0, Math.floor((s / cell.span_s) * POINTS) + 1);
  const end = `${xOf(last).toFixed(1)},${yOf(limit ?? course.points[POINTS]).toFixed(1)}`;
  const dot = `${xOf(time).toFixed(1)},${yOf(shown.now).toFixed(1)}`;
  const gap = high - low > 0.9 ? 0.5 : high - low > 0.45 ? 0.2 : 0.1;
  const ticks = Array.from({ length: 40 }, (_, i) => i * gap).filter((v) => v >= low && v <= high);
  // A level far off the chart (a cell that would swell on for days) is told, not drawn.
  const drawn = level !== null && level <= high && level >= low;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.osmosis.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {ticks.map((v) => (
        <g key={v.toFixed(2)}>
          <line x1={left} y1={yOf(v)} x2={right} y2={yOf(v)} stroke="currentColor" strokeOpacity={0.13} />
          <text x={left - 5} y={yOf(v) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * v, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((k) => (
        <text key={k} x={left + k * (right - left)} y={foot + 14} fontSize={10} textAnchor="middle" fill="currentColor">
          {formatNumber(k * span.value, span.value % 4 === 0 || bath.cell === "leaf" ? 0 : 1, locale)}
        </text>
      ))}
      <text x={right} y={foot + 30} fontSize={10} textAnchor="end" className="fill-current">
        {t(`experiments.osmosis.chart.axis_${span.unit}`)}
      </text>
      {drawn && (
        <>
          <line x1={left} y1={yOf(level)} x2={right} y2={yOf(level)} stroke={hue(SOLUTE_HUE)} strokeDasharray="5 4" />
          <text
            x={right - 4}
            y={yOf(level) + (level > shown.start || yOf(level) > foot - 18 ? -5 : 13)}
            fontSize={10}
            textAnchor="end"
            fill={hue(SOLUTE_HUE)}
          >
            {t(`experiments.osmosis.chart.${limit === null ? "rest" : "burst"}`)}
          </text>
        </>
      )}
      <polyline
        points={[...upTo(last), end].join(" ")}
        fill="none"
        stroke={hue(LINE_HUE)}
        strokeOpacity={0.55}
        strokeDasharray="3 3"
      />
      <polyline points={[...upTo(time), dot].join(" ")} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.4} />
      <circle cx={xOf(time)} cy={yOf(shown.now)} r={4.5} fill={hue(LINE_HUE)} />
    </svg>
  );
}

const TRICK = { width: 400, height: 250, left: 40, right: 384, top: 20, foot: 208, bar: 12 };
const TRICK_HUES: Readonly<Record<Solute, number>> = { salt: 0, glucose: 2, sugar: 1 };

/**
 * The trick: the pressure over the grams in a litre, for table salt, glucose and sugar at
 * 20 °C; across, the pressure in the egg white, and at each line the grams that reach it.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, bar } = TRICK;
  const inside = CELLS.egg.inside_mol_l;
  const level = osmoticBar(inside, 20);
  const xOf = (g: number) => left + (g / GRAMS_L[1]) * (right - left);
  const yOf = (p: number) => foot - (p / bar) * (foot - top);
  const lines = (["salt", "glucose", "sugar"] as const).map((solute) => {
    const one = osmoticBar(particlesMolL(solute, 1), 20);
    const end = Math.min(GRAMS_L[1], bar / one);
    return { solute, end, p: end * one, same: inside / particlesMolL(solute, 1) };
  });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.osmosis.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0, 4, 8, 12].map((p) => (
        <g key={p}>
          <line x1={left} y1={yOf(p)} x2={right} y2={yOf(p)} stroke="currentColor" strokeOpacity={0.13} />
          <text x={left - 5} y={yOf(p) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {p}
          </text>
        </g>
      ))}
      <text x={left - 5} y={top - 9} fontSize={10} textAnchor="end" className="fill-current">
        bar
      </text>
      {[0, 30, 60, 90, 120].map((g) => (
        <text key={g} x={xOf(g)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {g}
        </text>
      ))}
      <text x={right} y={foot + 31} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.osmosis.trick.axis")}
      </text>
      <line x1={left} y1={yOf(level)} x2={right} y2={yOf(level)} stroke="currentColor" strokeDasharray="5 4" />
      <text x={right} y={yOf(level) + 13} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.osmosis.trick.egg")}
      </text>
      {lines.map(({ solute, end, p, same }) => (
        <g key={solute}>
          <line
            x1={left}
            y1={foot}
            x2={xOf(end)}
            y2={yOf(p)}
            stroke={hue(TRICK_HUES[solute])}
            strokeWidth={2.4}
            data-testid={`line-${solute}`}
          />
          <text
            x={xOf(end) + (solute === "sugar" ? -4 : 6)}
            y={yOf(p) + (solute === "sugar" ? -9 : 9)}
            fontSize={11}
            textAnchor={solute === "sugar" ? "end" : "start"}
            fill={hue(TRICK_HUES[solute])}
          >
            {t(`experiments.osmosis.play.solutes.${solute}`)}
          </text>
          <line
            x1={xOf(same)}
            y1={yOf(level)}
            x2={xOf(same)}
            y2={foot}
            stroke={hue(TRICK_HUES[solute])}
            strokeDasharray="2 3"
          />
          <circle cx={xOf(same)} cy={yOf(level)} r={4} fill={hue(TRICK_HUES[solute])} />
          <text
            x={xOf(same) + 4}
            y={solute === "salt" ? yOf(3.2) : foot - 5}
            fontSize={10}
            fill={hue(TRICK_HUES[solute])}
          >
            {`${formatNumber(same, 0, locale)} g`}
          </text>
        </g>
      ))}
    </svg>
  );
}
