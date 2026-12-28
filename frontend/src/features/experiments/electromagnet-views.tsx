/**
 * The drawings of the electromagnet's page: `CraneView` and `PullChart`.
 *
 * Apart from `electromagnet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `electromagnet-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/electromagnet.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type ElectromagnetFigures, type Setup } from "./simulate/electromagnet";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const FLUX_HUE = 0;
const COIL_HUE = 2;
const CAR_HUE = 4;

/** Where the magnet and the car are: 0 is on the ground (the magnet on the car's roof), 1 is lifted. */
export interface Heights {
  magnet: number;
  car: number;
}

/** The scene in its own units, 36 to a metre on the left: a car 4.2 m long, a magnet 0.9 m across, lifted by 3 m. */
const SCENE = { width: 360, height: 276, ground: 262, split: 204 } as const;
const CAR = { cx: 101, half: 76, high: 52, lift: 108 } as const;
const MAGNET = { half: 16, high: 12, gap: 1.5 } as const;
/** The magnet cut open on the right, 140 to a metre: its core, its winding, its wall, and the roof below, drawn thick. */
const CUT = { cx: 283, top: 74, back: 18, coil: 28, core: 28, winding: 56, wall: 62.6, roof: 70, thick: 18 } as const;
const PER_MM = 0.14;
/** The iron's fullest field is drawn as this many lines a side. */
const LINES = 4;

function Car({ y, label }: { y: number; label: string }) {
  const hue = useChartHue();
  const { cx, half, high } = CAR;
  const foot = y + high;
  const body = `M${cx - half},${foot - 10} V${y + 26} L${cx - 48},${y + 20} L${cx - 30},${y} H${cx + 32} L${cx + 52},${y + 20} L${cx + half},${y + 25} V${foot - 10} Z`;
  const panes = `M${cx - 40},${y + 19} L${cx - 26},${y + 4} H${cx - 2} V${y + 19} Z M${cx + 3},${y + 4} H${cx + 29} L${cx + 43},${y + 19} H${cx + 3} Z`;
  return (
    <g data-testid="car" stroke="currentColor">
      <path d={body} fill="var(--bg-surface-2)" />
      <path d={body} fill={hue(CAR_HUE)} fillOpacity={0.25} />
      <path d={panes} fill="var(--bg-surface-2)" />
      {[cx - 47, cx + 47].map((x) => (
        <circle key={x} cx={x} cy={foot - 10} r={10} fill="var(--bg-surface-2)" strokeWidth={4} />
      ))}
      <text
        x={cx}
        y={foot - 15}
        fontSize={13}
        fontWeight={600}
        textAnchor="middle"
        stroke="none"
        fill="var(--text-primary)"
      >
        {label}
      </text>
    </g>
  );
}

/** The two windows of the winding, their wires as dots: coloured while the current flows. */
function Winding({ on }: { on: boolean }) {
  const hue = useChartHue();
  const top = CUT.top + CUT.back;
  return (
    <>
      {([-1, 1] as const).map((side) => (
        <g key={side} data-testid="winding" data-on={on}>
          <rect
            x={CUT.cx + (side < 0 ? -CUT.winding : CUT.core)}
            y={top}
            width={CUT.winding - CUT.core}
            height={CUT.coil}
            fill="var(--bg-surface-2)"
          />
          {[0, 1, 2].flatMap((row) =>
            [0, 1, 2].map((column) => (
              <circle
                key={`${row}-${column}`}
                cx={CUT.cx + side * (CUT.core + 5 + 9 * column)}
                cy={top + 5 + 9 * row}
                r={3.5}
                fill={on ? hue(COIL_HUE) : "none"}
                stroke="currentColor"
              />
            )),
          )}
        </g>
      ))}
    </>
  );
}

/** The magnet cut open, with the piece of roof under it while it touches, and the field as lines closed through both. */
function CutOpen({ shown, setup, touching }: { shown: ElectromagnetFigures; setup: Setup; touching: boolean }) {
  const hue = useChartHue();
  const { cx, top } = CUT;
  const foot = top + CUT.back + CUT.coil;
  const roof = foot + PER_MM * setup.gap_mm;
  // The pull goes as the field's square: its root is the share of the iron's fullest field.
  const share = Math.sqrt(shown.pull_kg / shown.limit_kg);
  const lines = touching && shown.mmf_a > 0 ? Math.max(1, Math.round(LINES * share)) : 0;
  return (
    <g>
      <path
        d={`M${cx - CUT.wall},${top} H${cx + CUT.wall} V${foot} H${cx - CUT.wall} Z`}
        fill="currentColor"
        fillOpacity={0.2}
        stroke="currentColor"
      />
      <Winding on={shown.mmf_a > 0} />
      {touching && (
        <rect
          data-testid="roof"
          x={cx - CUT.roof}
          y={roof}
          width={2 * CUT.roof}
          height={CUT.thick}
          fill={hue(CAR_HUE)}
          fillOpacity={0.25}
          stroke="currentColor"
        />
      )}
      <g fill="none" stroke={hue(FLUX_HUE)} strokeWidth={1.3} strokeLinejoin="round">
        {([-1, 1] as const).flatMap((side) =>
          Array.from({ length: lines }, (_, k) => (
            <path
              key={`${side}-${k}`}
              data-testid="line"
              d={`M${cx + side * (CUT.core - 4 - 5 * k)},${roof + 3 + 3.6 * k} V${top + 15 - 3.6 * k} H${cx + side * (CUT.winding + 1 + 1.6 * k)} V${roof + 3 + 3.6 * k} Z`}
            />
          )),
        )}
      </g>
    </g>
  );
}

/** The crane's magnet over a car or carrying it, and beside it the magnet cut open. */
export function CraneView({ setup, heights }: { setup: Setup; heights: Heights }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.electromagnet.scene.${key}`, values);
  const touching = heights.magnet === heights.car;
  const roofAt = (height: number) => SCENE.ground - CAR.high - height * CAR.lift;
  const face = roofAt(heights.magnet) - MAGNET.gap;
  const said = [
    s("gap", { gap: formatNumber(setup.gap_mm, 1, locale) }),
    s("field", { field: formatNumber(touching ? shown.field_t : 0, 2, locale) }),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.electromagnet.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CAR.cx},0 V${face - MAGNET.high - 8}`} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${CAR.cx},${face - MAGNET.high - 9} L${CAR.cx - 13},${face - MAGNET.high} M${CAR.cx},${face - MAGNET.high - 9} L${CAR.cx + 13},${face - MAGNET.high}`}
        stroke="currentColor"
      />
      <rect
        x={CAR.cx - MAGNET.half}
        y={face - MAGNET.high}
        width={2 * MAGNET.half}
        height={MAGNET.high}
        rx={2}
        fill="currentColor"
        fillOpacity={0.6}
        stroke="currentColor"
      />
      <Car y={roofAt(heights.car)} label={`${formatNumber(setup.car_kg, 0, locale)}${NBSP}kg`} />
      <path d={`M8,${SCENE.ground} H${SCENE.split - 8}`} stroke="currentColor" strokeWidth={2} />
      <path d={`M${SCENE.split},12 V${SCENE.height - 12}`} stroke="currentColor" strokeOpacity={0.3} />
      <g fontSize={13} textAnchor="middle" fill="var(--text-primary)">
        <text x={CUT.cx} y={48}>
          {s("cut")}
        </text>
        {said.map((line, k) => (
          <text key={k} x={CUT.cx} y={176 + 22 * k}>
            {line}
          </text>
        ))}
      </g>
      <CutOpen shown={shown} setup={setup} touching={touching} />
    </svg>
  );
}

/** The pull over the current, in tonnes: its legend stands in three lines above the frame. */
const CHART = { width: 360, height: 280, left: 44, right: 344, top: 74, base: 230 } as const;
const AMPERES = [0, 15, 30, 45, 60] as const;
const TONNES = [0, 10, 20, 30] as const;
/** The curves are drawn through this many points, closer together where the current is small and the flat one steep. */
const STEPS = 90;

const along = (current: number) => CHART.left + (current / 60) * (CHART.right - CHART.left);
const up = (tonnes: number) => CHART.base - (tonnes / 30) * (CHART.base - CHART.top);

/** The pull over the current: at the reader's gap, with no gap at all, and where the iron's curve ends. */
export function PullChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.electromagnet.chart.${key}`);
  const at = (current_a: number, gap_mm: number) => figures({ ...setup, current_a, gap_mm }).pull_kg / 1000;
  const limit = figures(setup).limit_kg / 1000;
  const curve = (gap_mm: number) =>
    Array.from({ length: STEPS + 1 }, (_, k) => {
      const current = 60 * (k / STEPS) ** 2;
      return `${k ? "L" : "M"}${along(current).toFixed(1)},${up(at(current, gap_mm)).toFixed(1)}`;
    }).join("");
  const curves = [
    { key: "limit", colour: "currentColor", dash: "2 4", d: `M${CHART.left},${up(limit)} H${CHART.right}` },
    { key: "flat", colour: hue(COIL_HUE), dash: "7 4", d: curve(0) },
    { key: "yours", colour: hue(FLUX_HUE), dash: undefined, d: curve(setup.gap_mm) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.electromagnet.view_pull")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        {curves.map(({ key, colour, dash }, k) => (
          <g key={key}>
            <path d={`M14,${16 + 19 * k} h26`} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
            <text x={48} y={20 + 19 * k}>
              {w(key)}
            </text>
          </g>
        ))}
        {TONNES.map((tonnes) => (
          <g key={tonnes}>
            <path d={`M${CHART.left},${up(tonnes)} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.2} />
            <text x={CHART.left - 6} y={up(tonnes) + 4} fontSize={12} textAnchor="end">
              {tonnes}
            </text>
          </g>
        ))}
        {AMPERES.map((current) => (
          <text key={current} x={along(current)} y={CHART.base + 18} fontSize={12} textAnchor="middle">
            {current}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 39} textAnchor="middle">
          {w("along")}
        </text>
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {curves.map(({ key, colour, dash, d }) => (
        <path key={key} d={d} fill="none" stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      ))}
      <circle
        cx={along(setup.current_a)}
        cy={up(at(setup.current_a, setup.gap_mm))}
        r={5}
        fill={hue(FLUX_HUE)}
        stroke="var(--text-primary)"
      />
    </svg>
  );
}
