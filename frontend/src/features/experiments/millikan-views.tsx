/**
 * The drawings of the oil drop's page: `ChamberView`, `ChargesChart`, `ForcesView`.
 *
 * Apart from `millikan-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `millikan-sections.tsx` the text below it, and this file the drawings.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GAP_M, WAY_M, type DropFigures } from "./simulate/millikan";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the field's pull, the air's drag, the oil. */
const FIELD_HUE = 0;
const AIR_HUE = 2;
const OIL_HUE = 3;

/** The chamber to scale, 11 units a millimetre: the plates' inner faces, where they begin and end, the drop's place. */
const SCENE = { width: 560, height: 250, upper: 42, lower: 218, left: 20, right: 330, drop: 215 } as const;
const PER_M = (SCENE.lower - SCENE.upper) / GAP_M;
const MIDDLE = (SCENE.upper + SCENE.lower) / 2;
/** The forces' own picture beside it: where it stands, the weight's length, the longest pull drawn. */
const FORCES = { x: 385, words: 402, weight: 50, most: 76, r: 9 } as const;
/** A drop's radius on the drawing, units per µm: some 550 times too big beside the plates. */
const SWELL = 6;

/** How far from the middle a drop of this radius can go before it lies on a plate, m. */
export const reachM = (radiusUm: number) => GAP_M / 2 - (radiusUm * SWELL) / PER_M;

/** An arrow straight up or down from (x, y), `by` units long, down where `by` is above naught. */
function Arrow({ x, y, by, colour }: { x: number; y: number; by: number; colour: string }) {
  if (Math.abs(by) < 1) return null;
  const tip = y + by;
  const back = tip - Math.sign(by) * Math.min(9, Math.abs(by));
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={back} stroke={colour} strokeWidth={4} />
      <polygon points={`${x},${tip} ${x - 6},${back} ${x + 6},${back}`} fill={colour} />
    </g>
  );
}

/** The chamber itself: both plates, the two marks and the drop, `height_m` above the middle. */
function Chamber({ radiusUm, heightM, volts, clock }: Omit<ChamberProps, "shown" | "falling">) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.millikan.scene.${key}`, o);
  const middle = (SCENE.left + SCENE.right) / 2;
  const marks = [MIDDLE - (WAY_M / 2) * PER_M, MIDDLE + (WAY_M / 2) * PER_M];
  return (
    <g>
      {[SCENE.upper - 7, SCENE.lower].map((y) => (
        <rect
          key={y}
          x={SCENE.left}
          y={y}
          width={SCENE.right - SCENE.left}
          height={7}
          className="fill-current"
          fillOpacity={0.6}
        />
      ))}
      {marks.map((y) => (
        <line key={y} x1={40} y1={y} x2={310} y2={y} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="5 4" />
      ))}
      <line x1={50} y1={marks[0]} x2={50} y2={marks[1]} stroke="currentColor" strokeOpacity={0.6} />
      <text x={58} y={MIDDLE + 4} fontSize={13} className="fill-current">
        {w("way", { mm: formatNumber(WAY_M * 1000, 1, locale) })}
      </text>
      <circle cx={SCENE.drop} cy={MIDDLE - heightM * PER_M} r={radiusUm * SWELL} fill={hue(OIL_HUE)} />
      <text x={middle} y={24} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {volts > 0 ? w("volts", { u: formatNumber(volts, 0, locale) }) : w("off")}
      </text>
      {clock !== null && (
        <text x={middle} y={243} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
          {w("clock", { s: formatNumber(clock, 1, locale) })}
        </text>
      )}
    </g>
  );
}

interface ChamberProps {
  radiusUm: number;
  /** The drop's place above the middle, m. */
  heightM: number;
  /** The voltage between the plates now, 0 during a fall. */
  volts: number;
  /** The fall's time so far or in full, s; null while the drop is held. */
  clock: number | null;
  shown: DropFigures;
  /** The field is off and the air's drag bears the drop's weight. */
  falling: boolean;
}

/** The drop between the plates, to scale but for the drop itself, and beside it the two forces on it. */
export function ChamberView(props: ChamberProps) {
  const { shown, falling } = props;
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.millikan.scene.${key}`);
  const up = falling ? FORCES.weight : Math.min(FORCES.most, (FORCES.weight * shown.pull_n) / shown.weight_n);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.millikan.view_chamber")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Chamber {...props} />
      <text x={450} y={24} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {w("forces")}
      </text>
      <Arrow x={FORCES.x} y={MIDDLE - FORCES.r - 2} by={-up} colour={hue(falling ? AIR_HUE : FIELD_HUE)} />
      <Arrow x={FORCES.x} y={MIDDLE + FORCES.r + 2} by={FORCES.weight} colour="currentColor" />
      <circle cx={FORCES.x} cy={MIDDLE} r={FORCES.r} fill={hue(OIL_HUE)} />
      {up >= 1 && (
        <text x={FORCES.words} y={96} fontSize={13} className="fill-current">
          {w(falling ? "drag" : "pull")}
        </text>
      )}
      <text x={FORCES.words} y={172} fontSize={13} className="fill-current">
        {w("weight")}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units; ten rows, one a drop. */
const CHART = { width: 340, height: 196, left: 26, right: 330, top: 26, base: 158, row: 13 } as const;

/** The charges noted, a dot each, over lines at the whole multiples of the helping found. */
export function ChargesChart({ charges, helping }: { charges: readonly number[]; helping: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // 16 holds nine helpings; a check case's drop with sixteen needs twice that.
  const most = Math.max(0, ...charges) * 1e19 > 15.5 ? 32 : 16;
  const x = (charge: number) => CHART.left + ((charge * 1e19) / most) * (CHART.right - CHART.left);
  const lines = helping === null ? 0 : Math.floor((most * 1e-19) / helping);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.millikan.view_charges")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={14} fontSize={10} className="fill-current">
        {t("experiments.millikan.chart.drops")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {Array.from({ length: lines }, (_, i) => (
        <line
          key={i}
          x1={x((i + 1) * helping!)}
          y1={CHART.top - 6}
          x2={x((i + 1) * helping!)}
          y2={CHART.base}
          stroke={hue(FIELD_HUE)}
          strokeOpacity={0.7}
          strokeDasharray="4 3"
        />
      ))}
      {charges.map((charge, i) => (
        <g key={i}>
          <text
            x={CHART.left - 8}
            y={CHART.top + i * CHART.row + 3.5}
            fontSize={9}
            textAnchor="end"
            className="fill-current"
          >
            {i + 1}
          </text>
          <circle cx={x(charge)} cy={CHART.top + i * CHART.row} r={4} fill={hue(OIL_HUE)} stroke="currentColor" />
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((quarter) => (
        <text
          key={quarter}
          x={x((quarter * most * 1e-19) / 4)}
          y={CHART.base + 13}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber((quarter * most) / 4, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.millikan.chart.axis")}
      </text>
    </svg>
  );
}

/** The two steps side by side: how wide one is, the plates' faces, the drop's height, an arrow's length. */
const STEP = { width: 380, height: 172, wide: 175, upper: 36, lower: 134, drop: 85, r: 8, arrow: 28 } as const;

/** Weighing in two steps: with the field on the pull bears the weight, with it off the air's drag does. */
export function ForcesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.millikan.forces.${key}`);
  const steps = [
    { key: "on", left: 8, up: t("experiments.millikan.scene.pull"), colour: hue(FIELD_HUE), plate: hue(FIELD_HUE) },
    { key: "off", left: 197, up: t("experiments.millikan.scene.drag"), colour: hue(AIR_HUE), plate: "currentColor" },
  ];
  return (
    <svg
      viewBox={`0 0 ${STEP.width} ${STEP.height}`}
      role="img"
      aria-label={t("experiments.millikan.view_forces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {steps.map(({ key, left, up, colour, plate }) => {
        const x = left + 60;
        const middle = left + STEP.wide / 2;
        return (
          <g key={key}>
            <text x={middle} y={18} fontSize={11} fontWeight={600} textAnchor="middle" className="fill-current">
              {w(key)}
            </text>
            {[STEP.upper - 5, STEP.lower].map((y) => (
              <rect key={y} x={left} y={y} width={STEP.wide} height={5} fill={plate} fillOpacity={0.7} />
            ))}
            <Arrow x={x} y={STEP.drop - STEP.r - 1} by={-STEP.arrow} colour={colour} />
            <Arrow x={x} y={STEP.drop + STEP.r + 1} by={STEP.arrow} colour="currentColor" />
            <circle cx={x} cy={STEP.drop} r={STEP.r} fill={hue(OIL_HUE)} />
            <text x={x + 12} y={64} fontSize={10.5} className="fill-current">
              {up}
            </text>
            <text x={x + 12} y={114} fontSize={10.5} className="fill-current">
              {t("experiments.millikan.scene.weight")}
            </text>
            <text x={middle} y={158} fontSize={11} textAnchor="middle" className="fill-current">
              {w(`${key}_tells`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
