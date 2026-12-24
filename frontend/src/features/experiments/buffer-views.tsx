/**
 * The drawings of the blood that does not turn sour so easily: `SceneView` (the
 * three glasses, under them the pH over the drops) and `TrickView` (the acid a
 * step of pH takes, under a lid and with a lung).
 *
 * Apart from `buffer-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `buffer-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/buffer.ts`); the colours alone are this file's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST_DROPS, PK, capacity, figures, type BufferFigures, type Drip } from "./simulate/buffer";
import { STAGE, VIEW_FRAME } from "./stage";

const VESSELS = ["water", "lid", "lungs"] as const;
type Vessel = (typeof VESSELS)[number];
const HUES: Readonly<Record<Vessel, number>> = { water: 0, lid: 1, lungs: 2 };

/** The liquid's colour over the pH, as a dye of many colours would give it: red sour, green neutral, blue above. */
const DYE: ReadonlyArray<readonly [number, readonly [number, number, number]]> = [
  [2, [216, 62, 52]],
  [4.5, [240, 150, 50]],
  [6, [244, 214, 70]],
  [6.81, [140, 200, 110]],
  [7.4, [88, 184, 190]],
  [7.8, [84, 140, 214]],
];

function colourOf(ph: number): string {
  const at = Math.min(Math.max(ph, DYE[0][0]), DYE[DYE.length - 1][0]);
  const next = Math.max(
    1,
    DYE.findIndex(([p]) => p >= at),
  );
  const [low, from] = DYE[next - 1];
  const [high, to] = DYE[next];
  const part = (at - low) / (high - low);
  return `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * part)).join(" ")})`;
}

/** The scene in its own units: three glasses on top, the chart below. */
const SCENE = { width: 400, height: 336 };
const GLASS = { width: 116, gap: 16, left: 10, top: 48, surface: 66, base: 142 };
const CHART = { left: 34, right: 388, top: 188, foot: 304, low: 1, high: 8 };
/** The marks in a glass, one for every millimole in a litre. */
const MARKS = { columns: 8, step: 14, row: 17 };

const leftOf = (index: number) => GLASS.left + index * (GLASS.width + GLASS.gap);

type Kind = "dioxide" | "bicarbonate" | "acid";
/** On the coloured liquid in both appearances, so not the text's colour. */
const INK = "rgb(24 32 40)";

/** One millimole in a litre: bicarbonate a white ring, carbon dioxide a dark ball, free acid a plus. */
function Mark({ kind, x, y }: { kind: Kind; x: number; y: number }) {
  if (kind === "acid") {
    return <path d={`M${x - 4},${y} h8 M${x},${y - 4} v8`} stroke={INK} strokeWidth={2} />;
  }
  return (
    <circle
      cx={x}
      cy={y}
      r={4.4}
      fill={kind === "dioxide" ? INK : "white"}
      stroke={INK}
      strokeWidth={1}
      data-kind={kind}
    />
  );
}

/** The drop above the glass, and what closes or opens it: a lid, or the carbon dioxide on its way out. */
function Above({ vessel, left, part, leaving }: { vessel: Vessel; left: number; part: number; leaving: boolean }) {
  const { top, width, surface } = GLASS;
  const x = left + 24;
  const from = top - 14;
  return (
    <g>
      {vessel === "lid" && (
        <rect x={left - 4} y={top - 6} width={width + 8} height={7} rx={2} className="fill-current" />
      )}
      <path
        d={`M${x - 4},${top - 24} V${top - 16} L${x - 1.5},${from + 4} H${x + 1.5} L${x + 4},${top - 16} V${top - 24}`}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.4}
      />
      {part > 0 && (
        <circle cx={x} cy={from + 8 + (surface - from - 10) * part * part} r={2.8} className="fill-current" />
      )}
      {vessel === "lungs" && leaving && (
        <g data-testid="leaving">
          {[60, 78, 96].map((dx, i) => (
            <g key={dx}>
              <circle cx={left + dx} cy={top + 9 - 5 * (i % 2)} r={3.6} className="fill-current" />
              <path
                d={`M${left + dx},${top + 1 - 5 * (i % 2)} v-14 m-3.5,4.5 l3.5,-4.5 l3.5,4.5`}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
              />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

/** One glass: its name, its liquid in the colour of its pH, a mark for every millimole in a litre, its pH. */
function Glass({ vessel, shown, part }: { vessel: Vessel; shown: BufferFigures; part: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, top, surface, base } = GLASS;
  const left = leftOf(VESSELS.indexOf(vessel));
  const holds = shown[vessel];
  const dioxide = Math.round(holds.dioxide_mmol_l);
  const buffered = Math.round(holds.dioxide_mmol_l + holds.bicarbonate_mmol_l);
  const all = buffered + Math.round(holds.hydrogen_mmol_l);
  const kindOf = (i: number): Kind => (i < dioxide ? "dioxide" : i < buffered ? "bicarbonate" : "acid");
  return (
    <g>
      <rect x={left} y={7} width={10} height={4} fill={hue(HUES[vessel])} />
      <text x={left + 14} y={13} fontSize={12} fontWeight={600} className="fill-current">
        {t(`experiments.buffer.scene.${vessel}`)}
      </text>
      <Above vessel={vessel} left={left} part={part} leaving={shown.acid_mmol_l > 0} />
      <rect
        x={left}
        y={surface}
        width={width}
        height={base - surface}
        fill={colourOf(holds.ph)}
        data-testid={`liquid-${vessel}`}
      />
      {Array.from({ length: all }, (_, i) => (
        <Mark
          key={i}
          kind={kindOf(i)}
          x={left + 9 + (i % MARKS.columns) * MARKS.step}
          y={base - 11 - Math.floor(i / MARKS.columns) * MARKS.row}
        />
      ))}
      <path d={`M${left},${top} V${base} H${left + width} V${top}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <text
        x={left + width / 2}
        y={base + 20}
        fontSize={16}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`pH ${formatNumber(holds.ph, 2, locale)}`}
      </text>
    </g>
  );
}

/** Where the curves are computed: every drop at first, where water falls, and round the 480 that use up the
 *  bicarbonate, where the buffers do; else every fifth. */
const STOPS = Array.from({ length: MOST_DROPS + 1 }, (_, drops) => drops).filter(
  (drops) => drops < 5 || drops % 5 === 0 || Math.abs(drops - 480) < 20,
);

/** The pH of the three over the drops, water's neutral point dashed, the drops so far as three dots. */
function Chart({ drip, shown }: { drip: Drip; shown: BufferFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, foot, low, high } = CHART;
  const xOf = (drops: number) => left + (drops / MOST_DROPS) * (right - left);
  const yOf = (ph: number) => foot - ((ph - low) / (high - low)) * (foot - top);
  const courses = useMemo(
    () => STOPS.map((drops) => ({ drops, at: figures({ drops, pco2_mmhg: drip.pco2_mmhg }) })),
    [drip.pco2_mmhg],
  );
  return (
    <g>
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[2, 4, 6, 8].map((ph) => (
        <g key={ph}>
          <line x1={left} y1={yOf(ph)} x2={right} y2={yOf(ph)} stroke="currentColor" strokeOpacity={0.14} />
          <text x={left - 6} y={yOf(ph) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {ph}
          </text>
        </g>
      ))}
      <text x={left - 6} y={top - 8} fontSize={10} textAnchor="end" className="fill-current">
        pH
      </text>
      <line
        x1={left}
        y1={yOf(shown.neutral_ph)}
        x2={right}
        y2={yOf(shown.neutral_ph)}
        stroke="currentColor"
        strokeDasharray="2 4"
      />
      <text x={right} y={yOf(shown.neutral_ph) - 4} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.buffer.chart.neutral")}
      </text>
      {[0, 100, 200, 300, 400, 500, 600].map((n) => (
        <text key={n} x={xOf(n)} y={foot + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
      <text x={right} y={foot + 27} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.buffer.chart.axis")}
      </text>
      {VESSELS.map((vessel) => (
        <polyline
          key={vessel}
          points={courses.map(({ drops, at }) => `${xOf(drops).toFixed(1)},${yOf(at[vessel].ph).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(HUES[vessel])}
          strokeWidth={2.2}
        />
      ))}
      {VESSELS.map((vessel) => (
        <circle
          key={vessel}
          cx={xOf(drip.drops)}
          cy={yOf(shown[vessel].ph)}
          r={4.6}
          fill={colourOf(shown[vessel].ph)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
    </g>
  );
}

/**
 * Three glasses after the same drops, each in the colour of its pH and with a
 * mark for every millimole a litre holds of what matters; `part` is how far the
 * next drop has fallen. Below, the pH of the three over the drops.
 */
export function SceneView({ drip, shown, part = 0 }: { drip: Drip; shown: BufferFigures; part?: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.buffer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {VESSELS.map((vessel) => (
        <Glass key={vessel} vessel={vessel} shown={shown} part={part} />
      ))}
      <Chart drip={drip} shown={shown} />
    </svg>
  );
}

const PANEL = { width: 360, height: 244, left: 34, right: 350, top: 34, foot: 206 };
const SPAN = { from: 5.2, to: 7.5, most: 70 };

/**
 * The trick: how much acid a litre takes until its pH falls by a step, over the
 * pH. Under the lid a hill at 6.1, and blood stands far down its slope; with the
 * lung the curve goes on rising.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tr = (key: string) => t(`experiments.buffer.trick.${key}`);
  const { left, right, top, foot } = PANEL;
  const xOf = (ph: number) => left + ((ph - SPAN.from) / (SPAN.to - SPAN.from)) * (right - left);
  const yOf = (acid: number) => foot - (acid / SPAN.most) * (foot - top);
  const blood = figures({ drops: 0, pco2_mmhg: 40 });
  const course = (vessel: "lid" | "lungs") =>
    Array.from({ length: 93 }, (_, i) => SPAN.from + (i * (SPAN.to - SPAN.from)) / 92)
      .map((ph) => `${xOf(ph).toFixed(1)},${yOf(capacity(vessel, ph)).toFixed(1)}`)
      .join(" ");
  const upright = (ph: number, words: string) => (
    <>
      <line x1={xOf(ph)} y1={top} x2={xOf(ph)} y2={foot} stroke="currentColor" strokeDasharray="2 4" />
      <text x={xOf(ph)} y={top - 5} fontSize={11} textAnchor="middle" className="fill-current">
        {words}
      </text>
    </>
  );
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.buffer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0, 20, 40, 60].map((acid) => (
        <text key={acid} x={left - 6} y={yOf(acid) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {acid}
        </text>
      ))}
      {[5.5, 6, 6.5, 7, 7.5].map((ph) => (
        <text key={ph} x={xOf(ph)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(ph, 1, locale)}
        </text>
      ))}
      <text x={left + 2} y={12} fontSize={10} className="fill-current">
        {tr("axis_acid")}
      </text>
      <text x={right} y={foot + 29} fontSize={10} textAnchor="end" className="fill-current">
        pH
      </text>
      {upright(PK, formatNumber(PK, 1, locale))}
      {upright(blood.lungs.ph, tr("blood"))}
      <polyline points={course("lid")} fill="none" stroke={hue(HUES.lid)} strokeWidth={2.4} />
      <polyline points={course("lungs")} fill="none" stroke={hue(HUES.lungs)} strokeWidth={2.4} />
      {(["lid", "lungs"] as const).map((vessel) => (
        <circle
          key={vessel}
          cx={xOf(blood[vessel].ph)}
          cy={yOf(blood[vessel].capacity_mmol_l)}
          r={4.6}
          fill={hue(HUES[vessel])}
          stroke="currentColor"
        />
      ))}
      <text x={xOf(5.95)} y={yOf(capacity("lid", 5.95)) - 9} fontSize={11} textAnchor="end" className="fill-current">
        {tr("lid")}
      </text>
      <text x={xOf(7.08)} y={yOf(capacity("lungs", 7.12)) - 9} fontSize={11} textAnchor="end" className="fill-current">
        {tr("lungs")}
      </text>
    </svg>
  );
}
