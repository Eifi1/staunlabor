/**
 * The drawings of the page on the treasure in the sand: `SandView` (the coil over the sand and the find under it), `AnswerView` (how
 * the finds' voltage dies away) and `TrickView` (how long each of the five finds answers, beside a limit). Every number drawn is the
 * port's (`simulate/metaldetector.ts`). The page (`metaldetector-page.tsx`) holds the state and the play,
 * `metaldetector-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EARLY_US,
  FIND_NAMES,
  LATE_US,
  LEAST_UV,
  figures,
  voltageUv,
  type DetectorFigures,
  type Find,
  type Setup,
} from "./simulate/metaldetector";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the find that is asked, of the coil and of the limits. */
const HUES = { find: 0, coil: 1, limit: 2 } as const;
/** The limit that keeps ring-pulls silent, µs: the button's and the trick's chart's. */
export const MUTE_US = 25;

/** The sand in its own units: where the find lies, the coil's height, the sand's edge, and how much a metre is. */
const SAND = { width: 360, height: 214, x: 180, coil: 74, edge: 79, scale: 220 } as const;

/** How loud the device sounds, 0 to 1: naught for a find it does not hear or keeps silent. */
export function loudness(shown: DetectorFigures): number {
  if (!shown.heard || !shown.passes) return 0;
  return Math.min(1, 0.3 + Math.log10(shown.early_uv / LEAST_UV) / 3);
}

/** The find in the sand, drawn twice as wide as it is. */
function FindShape({ find, y, colour }: { find: Find; y: number; colour: string }) {
  const { x } = SAND;
  if (find === "pull" || find === "gold") {
    return <ellipse cx={x} cy={y} rx={6} ry={2.6} fill="none" stroke={colour} strokeWidth={2.4} />;
  }
  if (find === "foil") {
    return <path d={`M${x - 9},${y} l5,-2 l5,3 l4,-2 l4,1`} fill="none" stroke={colour} strokeWidth={1.8} />;
  }
  return <rect x={x - 6} y={y - 1.8} width={12} height={3.6} rx={1} fill={colour} />;
}

/** The coil on its stick over the sand, the find below it, what the device reads, and waves while it sounds. */
export function SandView({ setup, shown }: { setup: Setup; shown: DetectorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = SAND.x + setup.side_m * SAND.scale;
  const y = SAND.coil + setup.depth_m * SAND.scale;
  const loud = loudness(shown);
  const number = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${SAND.width} ${SAND.height}`}
      role="img"
      aria-label={t("experiments.metaldetector.view_sand")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={0}
        y={SAND.edge}
        width={SAND.width}
        height={SAND.height - SAND.edge}
        className="fill-current"
        fillOpacity={0.12}
      />
      <line x1={0} x2={SAND.width} y1={SAND.edge} y2={SAND.edge} stroke="currentColor" strokeOpacity={0.6} />
      {loud > 0 &&
        [11, 18, 25].map((r) => (
          <path
            key={r}
            d={`M${SAND.x - r},${y} A${r},${r} 0 0 1 ${SAND.x + r},${y}`}
            fill="none"
            stroke={hue(HUES.find)}
            strokeWidth={1.8}
            strokeOpacity={loud}
          />
        ))}
      <line
        x1={x}
        y1={SAND.coil}
        x2={SAND.x + (x - SAND.x) * 0.6}
        y2={0}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <ellipse
        cx={x}
        cy={SAND.coil}
        rx={(setup.coil_m / 2) * SAND.scale}
        ry={4}
        fill="none"
        stroke={hue(HUES.coil)}
        strokeWidth={3}
      />
      <FindShape find={setup.find} y={y} colour={hue(HUES.find)} />
      <g fontSize={13} className="fill-current">
        <text x={SAND.x + 32} y={y + 5}>
          {`${number(100 * setup.depth_m, 0)}${NBSP}cm`}
        </text>
        <text x={10} y={22}>
          {`${number(shown.early_uv, shown.early_uv < 10 ? 1 : 0)}${NBSP}µV`}
        </text>
        <text x={SAND.width - 10} y={22} textAnchor="end">
          {shown.heard ? `${number(shown.measured_us, 1)}${NBSP}µs` : "–"}
        </text>
      </g>
    </svg>
  );
}

/** The answers' chart in its own units: time along, the voltage up in tenfold steps. */
const CHART = { width: 360, height: 226, left: 48, right: 346, top: 28, base: 186, most_us: 150 } as const;
const POWERS = [-1, 0, 1, 2, 3, 4] as const;
const POINTS = 150;
const chartX = (us: number) => CHART.left + (us / CHART.most_us) * (CHART.right - CHART.left);
const chartY = (uv: number) => {
  // Beside the find the voltage can be naught, which has no logarithm; the frame cuts off what lies below.
  const power = Math.log10(Math.max(uv, 1e-6));
  return CHART.base - ((power - POWERS[0]) / (POWERS.length - 1)) * (CHART.base - CHART.top);
};

/** How the voltage of the chosen find dies away under this coil, pale behind it the other four's, and when the device listens. */
export function AnswerView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const name = (key: string) => t(`experiments.metaldetector.chart.${key}`);
  const curve = (find: Find) =>
    Array.from({ length: POINTS }, (_, k) => ((k + 1) / POINTS) * CHART.most_us)
      .map((us) => `${chartX(us).toFixed(1)},${chartY(voltageUv({ ...setup, find }, us)).toFixed(1)}`)
      .join(" ");
  const least = chartY(LEAST_UV);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.metaldetector.view_answer")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="metaldetector-chart">
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
        </clipPath>
      </defs>
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {name("voltage")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {name("time")}
        </text>
        {POWERS.map((power) => (
          <text key={power} x={CHART.left - 6} y={chartY(10 ** power) + 4} textAnchor="end">
            {formatNumber(10 ** power, power < 0 ? 1 : 0, locale)}
          </text>
        ))}
        {[0, 50, 100, 150].map((us) => (
          <text key={us} x={chartX(us)} y={CHART.base + 15} textAnchor="middle">
            {us}
          </text>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3">
        {[EARLY_US, LATE_US].map((us) => (
          <line key={us} x1={chartX(us)} x2={chartX(us)} y1={CHART.top} y2={CHART.base} />
        ))}
      </g>
      <line x1={CHART.left} x2={CHART.right} y1={least} y2={least} stroke={hue(HUES.limit)} strokeDasharray="6 4" />
      <g clipPath="url(#metaldetector-chart)" fill="none" strokeLinejoin="round">
        {FIND_NAMES.filter((find) => find !== setup.find).map((find) => (
          <polyline key={find} points={curve(find)} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
        ))}
        <polyline points={curve(setup.find)} stroke={hue(HUES.find)} strokeWidth={2.8} />
        {[EARLY_US, LATE_US].map((us) => (
          <circle key={us} cx={chartX(us)} cy={chartY(voltageUv(setup, us))} r={4.5} fill={hue(HUES.find)} />
        ))}
      </g>
      <text
        x={CHART.right - 2}
        y={least + 14}
        fontSize={11}
        textAnchor="end"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {name("least")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: a bar for each find, its length the logarithm of the time. */
const TRICK = { width: 360, height: 196, left: 128, right: 300, top: 32, row: 26, most_us: 300 } as const;
const trickX = (us: number) => TRICK.left + (Math.log10(us) / Math.log10(TRICK.most_us)) * (TRICK.right - TRICK.left);
/** The page's start, which the text beside the chart speaks of. The time is the find's own, wherever it lies. */
const START: Omit<Setup, "find"> = { depth_m: 0.15, side_m: 0, coil_m: 0.25, reject_us: 0 };

/** How long the five finds answer, longest first, and the limit that keeps the ring-pull silent. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () => FIND_NAMES.map((find) => ({ find, us: figures({ ...START, find }).measured_us })).sort((a, b) => b.us - a.us),
    [],
  );
  const base = TRICK.top + rows.length * TRICK.row;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.metaldetector.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ find, us }, k) => (
        <g key={find}>
          <rect
            x={TRICK.left}
            y={TRICK.top + k * TRICK.row + 5}
            width={trickX(us) - TRICK.left}
            height={TRICK.row - 10}
            fill={hue(HUES.find)}
            fillOpacity={us >= MUTE_US ? 1 : 0.4}
          />
          <g fontSize={12} className="fill-current">
            <text x={TRICK.left - 6} y={TRICK.top + (k + 0.5) * TRICK.row + 4} textAnchor="end">
              {t(`experiments.metaldetector.finds.${find}`)}
            </text>
            <text x={TRICK.width - 8} y={TRICK.top + (k + 0.5) * TRICK.row + 4} textAnchor="end">
              {`${formatNumber(us, 1, locale)}${NBSP}µs`}
            </text>
          </g>
        </g>
      ))}
      <path d={`M${TRICK.left},${TRICK.top} V${base} H${TRICK.right}`} fill="none" stroke="currentColor" />
      <line
        x1={trickX(MUTE_US)}
        x2={trickX(MUTE_US)}
        y1={TRICK.top - 8}
        y2={base}
        stroke={hue(HUES.limit)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <g fontSize={11} className="fill-current">
        <text x={trickX(MUTE_US)} y={17} textAnchor="middle">
          {t("experiments.metaldetector.chart.limit", { us: MUTE_US })}
        </text>
        {[1, 10, 100].map((us) => (
          <text key={us} x={trickX(us)} y={base + 15} textAnchor="middle">
            {us}
          </text>
        ))}
        <text x={TRICK.width - 8} y={TRICK.height - 4} textAnchor="end">
          {t("experiments.metaldetector.chart.measured")}
        </text>
      </g>
    </svg>
  );
}
