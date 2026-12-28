/**
 * The drawings of the atom as thick as a hair: `GiantView`, `WellView`, `ReachView`.
 *
 * Apart from `giantatom-page.tsx` from the first line (the size limits): the page holds the state and the climb, `giantatom-sections.tsx`
 * the text below it, and this file the drawings. Every size and energy drawn is the port's (`simulate/giantatom.ts`); how fast the
 * electron goes round is the drawing's choice.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { lengthReading } from "./giantatom-units";
import { diameterM, reach, THINGS_M, well, type GiantFigures, type Setup, type Thing } from "./simulate/giantatom";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the atom at the left, the thing at the right, the wider of the two `across` wide. */
const SCENE = { width: 560, height: 290, middle: 145, atom: 140, thing: 410, across: 200, words: 278 };
const ATOM_HUE = 1;
const ELECTRON_HUE = 2;
const THING_HUE = 3;

/** A length as the drawings write it. */
function useLength() {
  const locale = useLocale();
  return (m: number) => {
    const { value, digits, unit } = lengthReading(m);
    return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
  };
}

/** The atom: its orbit as a ring, the core a dot far too large, the electron on the ring or, torn away, off to the left. */
function Atom({ across, turn, torn }: { across: number; turn: number; torn: boolean }) {
  const hue = useChartHue();
  const r = across / 2;
  const { atom: x, middle: y } = SCENE;
  const electron = torn ? { x: 14, y } : { x: x + r * Math.cos(turn), y: y - r * Math.sin(turn) };
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={hue(ATOM_HUE)}
        fillOpacity={torn ? 0 : 0.15}
        stroke={hue(ATOM_HUE)}
        strokeWidth={2}
        strokeDasharray={torn ? "3 7" : undefined}
      />
      <circle cx={x} cy={y} r={2.5} className="fill-current" />
      {torn && <line x1={x - r} y1={y} x2={14} y2={y} stroke={hue(ELECTRON_HUE)} strokeWidth={2} />}
      <circle cx={electron.x} cy={electron.y} r={5} fill={hue(ELECTRON_HUE)} />
    </g>
  );
}

/** The thing beside it, to the atom's scale: all but the bacterium, a rod seen from the side, are drawn round. */
function Beside({ thing, across }: { thing: Thing; across: number }) {
  const hue = useChartHue();
  const { thing: x, middle: y } = SCENE;
  const drawn = { fill: hue(THING_HUE), fillOpacity: 0.25, stroke: hue(THING_HUE), strokeWidth: 2 };
  if (thing === "coli") {
    const high = 0.4 * across;
    return <rect x={x - across / 2} y={y - high / 2} width={across} height={high} rx={high / 2} {...drawn} />;
  }
  return (
    <g>
      <circle cx={x} cy={y} r={across / 2} {...drawn} />
      {thing === "blood" && <circle cx={x} cy={y} r={across / 5} {...drawn} strokeWidth={1} />}
    </g>
  );
}

/** The field's direction: an arrow above the atom, and its name. */
function FieldArrow() {
  const { t } = useTranslation();
  return (
    <g>
      <path d="M14,20 H56 M48,14 L56,20 L48,26" fill="none" stroke="currentColor" strokeWidth={1.8} />
      <text x={66} y={25} fontSize={15} className="fill-current">
        {t("experiments.giantatom.scene.field")}
      </text>
    </g>
  );
}

/** The atom and, to the same scale, the thing nearest to it in size. The wider of the two always fills its half of the picture. */
export function GiantView({ setup, shown, turn }: { setup: Setup; shown: GiantFigures; turn: number }) {
  const { t } = useTranslation();
  const length = useLength();
  const size = THINGS_M[shown.thing];
  const scale = SCENE.across / Math.max(size, shown.diameter_m);
  const label = (x: number, words: ReactNode) => (
    <text x={x} y={SCENE.words} fontSize={15} textAnchor="middle" className="fill-current">
      {words}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.giantatom.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {setup.field_v_m > 0 && <FieldArrow />}
      <Atom across={shown.diameter_m * scale} turn={turn} torn={shown.torn} />
      <Beside thing={shown.thing} across={size * scale} />
      {label(
        SCENE.atom,
        t("experiments.giantatom.scene.atom", { step: String(setup.level), size: length(shown.diameter_m) }),
      )}
      {label(SCENE.thing, `${t(`experiments.giantatom.things.${shown.thing}`)}, ${length(size)}`)}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 200, left: 54, right: 298, top: 24, base: 158 };
const WIDE = CHART.right - CHART.left;
const HIGH = CHART.base - CHART.top;

type Mark = readonly [number, string];

/** A chart's axes with their marks, and what they count. */
function Axes({
  marksX,
  marksY,
  axisX,
  axisY,
}: {
  marksX: readonly Mark[];
  marksY: readonly Mark[];
  axisX: string;
  axisY: string;
}) {
  return (
    <g fontSize={10.5}>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {marksX.map(([x, says]) => (
        <g key={says}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 14} textAnchor="middle" className="fill-current">
            {says}
          </text>
        </g>
      ))}
      {marksY.map(([y, says]) => (
        <g key={says}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 6} y={y + 3.5} textAnchor="end" className="fill-current">
            {says}
          </text>
        </g>
      ))}
      <text x={6} y={13} className="fill-current">
        {axisY}
      </text>
      <text x={CHART.right} y={CHART.height - 9} textAnchor="end" className="fill-current">
        {axisX}
      </text>
    </g>
  );
}

const points = (row: readonly (readonly [number, number])[]) =>
  row.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The well's window: orbit radii to either side of the core, and binding energies. */
const WELL = { from: -9, to: 5, low: -3.2, high: 0.6 };
/** Beyond this the curve is far outside the window: enough for its line to leave it. */
const FAR = 12;
/** So near the core the curves begin, and grow from there by equal shares: a field that outweighs the core crosses the window right beside it. */
const NEAREST = 0.002;

/**
 * The electron's energy on a line through the core, along the field, in units of its own: distances in orbit radii, energies in binding
 * energies. The electron lies at −1; without a field the well's edge is at 0, a field sinks it on the left.
 */
export function WellView({ setup, shown }: { setup: Setup; shown: GiantFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.giantatom.well.${key}`);
  const x = (radii: number) => ((radii - WELL.from) / (WELL.to - WELL.from)) * WIDE;
  const y = (energy: number) => ((WELL.high - energy) / (WELL.high - WELL.low)) * HIGH;
  const branch = (to: number) =>
    points(
      Array.from({ length: 161 }, (_, i) => {
        const radii = Math.sign(to) * NEAREST * (Math.abs(to) / NEAREST) ** (i / 160);
        return [x(radii), y(Math.max(-FAR, Math.min(FAR, well(setup, radii))))] as const;
      }),
    );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.giantatom.view_well")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        marksX={[-8, -4, 0, 4].map((r) => [CHART.left + x(r), formatNumber(r, 0, locale)] as const)}
        marksY={[0, -1, -2, -3].map((e) => [CHART.top + y(e), formatNumber(e, 0, locale)] as const)}
        axisX={w("axis_radii")}
        axisY={w("axis_energy")}
      />
      {/* An SVG of its own cuts the curves off at the chart's frame. */}
      <svg x={CHART.left} y={CHART.top} width={WIDE} height={HIGH} aria-hidden="true">
        <line x1={0} y1={y(0)} x2={WIDE} y2={y(0)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 4" />
        <polyline points={branch(WELL.from)} fill="none" stroke={hue(ATOM_HUE)} strokeWidth={2} />
        <polyline points={branch(WELL.to)} fill="none" stroke={hue(ATOM_HUE)} strokeWidth={2} />
        <line x1={0} y1={y(-1)} x2={WIDE} y2={y(-1)} stroke={hue(ELECTRON_HUE)} strokeDasharray="5 4" />
        <circle cx={x(shown.torn ? -8 : -1)} cy={y(-1)} r={4} fill={hue(ELECTRON_HUE)} />
      </svg>
      <text x={CHART.right - 2} y={CHART.top + y(-1) + 13} fontSize={11} textAnchor="end" className="fill-current">
        {w("electron")}
      </text>
    </svg>
  );
}

/** The trick's chart: fields of a millivolt to a megavolt a metre, atoms of ten nanometres to a millimetre, as powers of ten. */
const REACH = { weakest: -3, strongest: 6, small: -8, large: -3 };
/** The fields marked on the line, V/m, by their words, and the widest atom found in space, by its level. */
const MARKED = { lab: 0.005, fair: 100 } as const;
const FOUND_LEVEL = 1009;

/** The widest atom that holds, by the field outside: a hundred times the field, a tenth of the width. */
export function ReachView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const length = useLength();
  const w = (key: string) => t(`experiments.giantatom.reach.${key}`);
  const x = (field: number) =>
    CHART.left + ((Math.log10(field) - REACH.weakest) / (REACH.strongest - REACH.weakest)) * WIDE;
  const y = (m: number) => CHART.top + ((REACH.large - Math.log10(m)) / (REACH.large - REACH.small)) * HIGH;
  const widest = (field: number) => diameterM(reach(field));
  const ends = [10 ** REACH.weakest, 10 ** REACH.strongest].map((field) => [x(field), y(widest(field))] as const);
  const found = diameterM(FOUND_LEVEL);
  const fields: readonly Mark[] = [
    [x(1e-3), "1\u00a0mV/m"],
    [x(1), "1\u00a0V/m"],
    [x(1e3), "1\u00a0kV/m"],
    [x(1e6), "1\u00a0MV/m"],
  ];
  const widths: readonly Mark[] = [
    [y(1e-8), "10\u00a0nm"],
    [y(1e-6), "1\u00a0µm"],
    [y(1e-3), "1\u00a0mm"],
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.giantatom.view_reach")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes marksX={fields} marksY={widths} axisX={w("axis_field")} axisY={w("axis_width")} />
      <line x1={CHART.left} y1={y(found)} x2={CHART.right} y2={y(found)} stroke="currentColor" strokeDasharray="4 4" />
      <text x={CHART.right} y={y(found) + 13} fontSize={11} textAnchor="end" className="fill-current">
        {`${w("found")}: ${length(found)}`}
      </text>
      <polyline points={points(ends)} fill="none" stroke={hue(ATOM_HUE)} strokeWidth={2} />
      {(["lab", "fair"] as const).map((key) => (
        <g key={key}>
          <circle cx={x(MARKED[key])} cy={y(widest(MARKED[key]))} r={4} fill={hue(ELECTRON_HUE)} />
          <text x={x(MARKED[key]) + 7} y={y(widest(MARKED[key])) - 4} fontSize={11} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}
