/**
 * The drawings of the alloy that melts sooner: `SceneView` (the crucible's hundred grams and the phase diagram),
 * `CurveView` (the cooling with its halt), `IdealView` (the simplest estimate beside the diagram) and `MeltingView`
 * (four melting points).
 *
 * Apart from `solder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `solder-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/solder.ts`); which square freezes first is this file's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  END_C,
  EUTECTIC,
  LEAD_FREE_C,
  LEAD_K,
  START_C,
  TIN_K,
  ZERO_K,
  curveOf,
  idealLineC,
  idealMeeting,
  sideBySide,
  type Metal,
  type SolderFigures,
} from "./simulate/solder";
import { STAGE, VIEW_FRAME } from "./stage";

const MELT_HUE = 0;
const LEAD_HUE = 1;
const TIN_HUE = 2;

type Point = readonly [number, number];
const MELTS_C: Record<Metal, number> = { lead: LEAD_K - ZERO_K, tin: TIN_K - ZERO_K };

/** The diagram's lines, tin in % and °C: the melt's and the crystals', from each pure metal down to the eutectic point. */
const LINES = (["lead", "tin"] as const).map((metal) => {
  const top = MELTS_C[metal];
  const pure = metal === "lead" ? 0 : 100;
  const rows = Array.from({ length: 40 }, (_, i) => {
    const celsius = top + ((EUTECTIC.celsius - top) * (i + 1)) / 40;
    const [melt, crystals] = sideBySide(metal, celsius + ZERO_K);
    return { melt: [melt, celsius] as const, crystals: [crystals, celsius] as const };
  });
  const start: Point = [pure, top];
  return {
    metal,
    melt: [start, ...rows.map((row) => row.melt)],
    crystals: [start, ...rows.map((row) => row.crystals)],
  };
});

/** Words over a drawing's lines keep a rim of the ground's colour. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The scene in its own units: the crucible's square of ten by ten and the diagram beside it. */
const SCENE = { width: 450, height: 286 };
const POT = { left: 22, top: 34, cell: 12.4 };
const POT_SIDE = 10 * POT.cell;
const CHART = { left: 212, right: 438, top: 24, foot: 238 };
const xOf = (tin: number) => CHART.left + (tin / 100) * (CHART.right - CHART.left);
const yOf = (celsius: number) => CHART.top + ((START_C - celsius) / (START_C - END_C)) * (CHART.foot - CHART.top);
const pathOf = (rows: readonly Point[]) =>
  rows.map(([tin, celsius]) => `${xOf(tin).toFixed(1)},${yOf(celsius).toFixed(1)}`).join(" L");

/** The squares in the order they freeze: strewn over the crucible. */
const ORDER = Array.from({ length: 100 }, (_, i) => (i * 37 + 11) % 100);

/** One gram: melt, a crystal of one metal, or the fine mixture of both that freezes in the halt. */
function Gram({ place, kind }: { place: number; kind: "melt" | "fine" | Metal }) {
  const hue = useChartHue();
  const x = POT.left + (place % 10) * POT.cell;
  const y = POT.top + Math.floor(place / 10) * POT.cell;
  if (kind === "melt") {
    return <rect x={x} y={y} width={POT.cell} height={POT.cell} fill={hue(MELT_HUE)} fillOpacity={0.35} />;
  }
  if (kind === "fine") {
    const stripe = POT.cell / 4;
    return (
      <g>
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={x}
            y={y + i * stripe}
            width={POT.cell}
            height={stripe}
            fill={hue(i % 2 === 0 ? LEAD_HUE : TIN_HUE)}
          />
        ))}
      </g>
    );
  }
  return (
    <rect
      x={x + 0.6}
      y={y + 0.6}
      width={POT.cell - 1.2}
      height={POT.cell - 1.2}
      rx={3}
      fill={hue(kind === "lead" ? LEAD_HUE : TIN_HUE)}
    />
  );
}

/** Which metal's crystals the squares show; a pure metal freezes, all of it, in its halt. */
const crystalsOf = (tin: number, shown: SolderFigures): Metal => shown.first ?? (tin === 0 ? "lead" : "tin");

function Crucible({ tin, shown }: { tin: number; shown: SolderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (grams: number) => formatNumber(grams, 0, locale);
  const crystals = Math.round(shown.crystals_g);
  const solid = Math.round(shown.crystals_g + shown.halted_g);
  const metal = crystalsOf(tin, shown);
  const pure = shown.first === null;
  const middle = POT.left + POT_SIDE / 2;
  const foot = POT.top + POT_SIDE;
  const inCrystals = pure ? solid : crystals;
  const rows = [
    { key: "melt", grams: 100 - solid, fill: hue(MELT_HUE), opacity: 0.35 },
    { key: metal, grams: inCrystals, fill: hue(metal === "lead" ? LEAD_HUE : TIN_HUE), opacity: 1 },
  ];
  return (
    <g>
      <g data-testid="grams" data-melt={100 - solid} data-crystals={inCrystals}>
        {ORDER.map((place, i) => {
          const kind = i >= solid ? "melt" : i < crystals || pure ? metal : "fine";
          return <Gram key={place} place={place} kind={kind} />;
        })}
      </g>
      <path
        d={`M${POT.left - 2},${POT.top - 12} V${foot + 2} H${POT.left + POT_SIDE + 2} V${POT.top - 12}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <text x={middle} y={foot + 25} fontSize={17} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.celsius, 0, locale)} °C`}
      </text>
      {rows.map(({ key, grams, fill, opacity }, i) => (
        <g key={key}>
          <rect x={14} y={foot + 38 + 18 * i} width={10} height={10} rx={2} fill={fill} fillOpacity={opacity} />
          <text x={29} y={foot + 47 + 18 * i} fontSize={11} className="fill-current">
            {`${t(`experiments.solder.scene.${key}`)}: ${n(grams)} g`}
          </text>
        </g>
      ))}
      {!pure && (
        <g>
          <rect x={14} y={foot + 74} width={10} height={5} fill={hue(LEAD_HUE)} />
          <rect x={14} y={foot + 79} width={10} height={5} fill={hue(TIN_HUE)} />
          <text x={29} y={foot + 83} fontSize={11} className="fill-current">
            {`${t("experiments.solder.scene.fine")}: ${n(solid - crystals)} g`}
          </text>
        </g>
      )}
    </g>
  );
}

/** The diagram's ground: where all is melt, where it is a paste and where all is solid. */
function Fields() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.solder.chart.${key}`);
  const { left, right, top, foot } = CHART;
  const solid = [...LINES[0].crystals, ...[...LINES[1].crystals].reverse(), [100, END_C] as const, [0, END_C] as const];
  return (
    <g>
      {LINES.map(({ metal, melt, crystals }) => (
        <path
          key={metal}
          d={`M${pathOf([...melt, ...[...crystals].reverse()])} Z`}
          fill={hue(metal === "lead" ? LEAD_HUE : TIN_HUE)}
          fillOpacity={0.2}
        />
      ))}
      <path d={`M${pathOf(solid)} Z`} fill="currentColor" fillOpacity={0.14} />
      {LINES.map(({ metal, melt }) => (
        <path key={metal} d={`M${pathOf(melt)}`} fill="none" stroke={hue(MELT_HUE)} strokeWidth={2.4} />
      ))}
      {LINES.map(({ metal, crystals }) => (
        <path key={metal} d={`M${pathOf(crystals)}`} fill="none" stroke="currentColor" strokeOpacity={0.7} />
      ))}
      <line
        x1={xOf(EUTECTIC.lead_tin)}
        y1={yOf(EUTECTIC.celsius)}
        x2={xOf(EUTECTIC.tin_tin)}
        y2={yOf(EUTECTIC.celsius)}
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      <path d={`M${left},${top} V${foot} H${right} V${top}`} fill="none" stroke="currentColor" />
      {[100, 150, 200, 250, 300, 350].map((celsius) => (
        <text key={celsius} x={left - 5} y={yOf(celsius) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {celsius}
        </text>
      ))}
      <text x={left - 5} y={top - 10} fontSize={10} textAnchor="end" className="fill-current">
        °C
      </text>
      {[0, 25, 50, 75, 100].map((tin) => (
        <text
          key={tin}
          x={xOf(tin)}
          y={foot + 14}
          fontSize={10}
          textAnchor={tin === 100 ? "end" : "middle"}
          className="fill-current"
        >
          {tin === 100 ? "100 %" : tin}
        </text>
      ))}
      <text x={left - 4} y={foot + 31} fontSize={11} className="fill-current">
        {c("lead")}
      </text>
      <text x={right} y={foot + 31} fontSize={11} textAnchor="end" className="fill-current">
        {c("tin")}
      </text>
    </g>
  );
}

/** The fields' names, over the lines. */
function FieldNames() {
  const { t } = useTranslation();
  const names = [
    { key: "melt", tin: 82, celsius: 290 },
    { key: "paste", tin: 27, celsius: 214 },
    { key: "paste", tin: 86, celsius: 193 },
    { key: "solid", tin: 50, celsius: 135 },
  ];
  return (
    <g style={HALO}>
      {names.map(({ key, tin, celsius }) => (
        <text
          key={`${key}${tin}`}
          x={xOf(tin)}
          y={yOf(celsius) + 4}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {t(`experiments.solder.chart.${key}`)}
        </text>
      ))}
    </g>
  );
}

/**
 * The crucible, a square to a gram, and the phase diagram with the alloy in it: the dashed line is how much tin the alloy
 * holds, the dot its temperature; while it is a paste, the bar through the dot, the lever, reaches from the crystals'
 * mixture to the melt's.
 */
export function SceneView({ tin, shown }: { tin: number; shown: SolderFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = yOf(shown.celsius);
  const { melt_tin, crystal_tin } = shown;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.solder.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Crucible tin={tin} shown={shown} />
      <Fields />
      <line
        x1={xOf(tin)}
        y1={CHART.top}
        x2={xOf(tin)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeDasharray="3 4"
        data-testid="alloy"
      />
      <FieldNames />
      {melt_tin !== null && crystal_tin !== null && (
        <g data-testid="lever">
          <line x1={xOf(crystal_tin)} y1={y} x2={xOf(melt_tin)} y2={y} stroke="currentColor" strokeWidth={3} />
          <circle
            cx={xOf(crystal_tin)}
            cy={y}
            r={4}
            fill={hue(shown.first === "tin" ? TIN_HUE : LEAD_HUE)}
            stroke="currentColor"
          />
          <circle cx={xOf(melt_tin)} cy={y} r={4} fill={hue(MELT_HUE)} stroke="currentColor" />
        </g>
      )}
      <circle cx={xOf(tin)} cy={y} r={5.5} className="fill-current" />
    </svg>
  );
}

/** The charts below: their frame, the cooling's longest time in minutes. */
const PANEL = { width: 360, height: 226, left: 40, right: 346, top: 26, foot: 186 };
const MOST_MIN = 11;

/** The cooling from 350 °C on, the halt drawn thick, and the moment shown as a dot. */
export function CurveView({ tin, seconds, shown }: { tin: number; seconds: number; shown: SolderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = PANEL;
  const c = curveOf(tin);
  const x = (s: number) => left + (s / 60 / MOST_MIN) * (right - left);
  const y = (celsius: number) => top + ((START_C - celsius) / (START_C - END_C)) * (foot - top);
  const points = c.seconds.map((s, i) => `${x(s).toFixed(1)},${y(c.celsius[i]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.solder.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[100, 150, 200, 250, 300, 350].map((celsius) => (
        <text key={celsius} x={left - 6} y={y(celsius) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {celsius}
        </text>
      ))}
      <text x={left - 6} y={top - 12} fontSize={10} textAnchor="end" className="fill-current">
        °C
      </text>
      {[0, 2, 4, 6, 8, 10].map((minutes) => (
        <text
          key={minutes}
          x={x(minutes * 60)}
          y={foot + 14}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {minutes}
        </text>
      ))}
      <text x={right} y={foot + 31} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.solder.curve.axis")}
      </text>
      <polyline points={points} fill="none" stroke={hue(MELT_HUE)} strokeWidth={2.2} />
      {shown.halt_s > 0 && (
        <g>
          <line
            x1={x(c.halt_from_s)}
            y1={y(shown.ends_c)}
            x2={x(c.halt_to_s)}
            y2={y(shown.ends_c)}
            stroke={hue(MELT_HUE)}
            strokeWidth={6}
            strokeLinecap="round"
          />
          {shown.halt_s >= 3 && (
            <text x={x(c.halt_from_s) + 6} y={y(shown.ends_c) - 9} fontSize={10} className="fill-current">
              {t("experiments.solder.curve.halt", { n: formatNumber(shown.halt_s / 60, 1, locale) })}
            </text>
          )}
        </g>
      )}
      <circle
        cx={x(Math.min(seconds, shown.end_s))}
        cy={y(shown.celsius)}
        r={5}
        className="fill-current"
        data-testid="now"
      />
    </svg>
  );
}

/** Where the melt begins to freeze: as the page computes it, and dashed the simplest estimate from the pure metals. */
export function IdealView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, foot } = PANEL;
  const lowest = 50;
  const x = (tin: number) => left + (tin / 100) * (right - left);
  const y = (celsius: number) => top + ((START_C - celsius) / (START_C - lowest)) * (foot - top);
  const points = (rows: readonly Point[]) =>
    rows.map(([tin, celsius]) => `${x(tin).toFixed(1)},${y(celsius).toFixed(1)}`).join(" ");
  const [meeting] = idealMeeting();
  const ideal = (metal: Metal, from: number, to: number) =>
    Array.from({ length: 50 }, (_, i): Point => {
      const tin = from + ((to - from) * i) / 49;
      return [tin, idealLineC(metal, tin)];
    });
  const c = (key: string) => t(`experiments.solder.ideal_view.${key}`);
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.solder.view_ideal")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[50, 100, 150, 200, 250, 300, 350].map((celsius) => (
        <text key={celsius} x={left - 6} y={y(celsius) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {celsius}
        </text>
      ))}
      <text x={left - 6} y={top - 12} fontSize={10} textAnchor="end" className="fill-current">
        °C
      </text>
      {[0, 25, 50, 75, 100].map((tin) => (
        <text key={tin} x={x(tin)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {tin}
        </text>
      ))}
      <text x={right} y={foot + 31} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
      {[ideal("lead", 0, meeting), ideal("tin", meeting, 100)].map((rows, i) => (
        <polyline
          key={i}
          points={points(rows)}
          fill="none"
          stroke={hue(TIN_HUE)}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      ))}
      {LINES.map(({ metal, melt }) => (
        <polyline key={metal} points={points(melt)} fill="none" stroke={hue(MELT_HUE)} strokeWidth={2.4} />
      ))}
      <line x1={172} y1={36} x2={196} y2={36} stroke={hue(MELT_HUE)} strokeWidth={2.4} />
      <text x={202} y={39.5} fontSize={10} className="fill-current">
        {c("computed")}
      </text>
      <line x1={172} y1={54} x2={196} y2={54} stroke={hue(TIN_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <text x={202} y={57.5} fontSize={10} className="fill-current">
        {c("estimate")}
      </text>
    </svg>
  );
}

/** Four melting points as bars from 0 °C: the two metals, the solder without lead, and the two metals together. */
export function MeltingView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "lead", celsius: MELTS_C.lead, fill: LEAD_HUE },
    { key: "tin", celsius: MELTS_C.tin, fill: TIN_HUE },
    { key: "lead_free", celsius: LEAD_FREE_C, fill: TIN_HUE },
    { key: "both", celsius: EUTECTIC.celsius, fill: MELT_HUE },
  ];
  return (
    <svg
      viewBox="0 0 360 188"
      role="img"
      aria-label={t("experiments.solder.view_melting")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, celsius, fill }, i) => {
        const y = 22 + i * 42;
        const width = (celsius / START_C) * 290;
        return (
          <g key={key}>
            <text x={12} y={y} fontSize={11} className="fill-current">
              {t(`experiments.solder.melting_view.${key}`)}
            </text>
            <rect x={12} y={y + 6} width={width} height={11} rx={2} fill={hue(fill)} />
            <text x={18 + width} y={y + 15.5} fontSize={11} className="fill-current">
              {`${formatNumber(celsius, 0, locale)} °C`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
