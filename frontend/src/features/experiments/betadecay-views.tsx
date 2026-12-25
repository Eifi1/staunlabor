/**
 * The drawings of the page of the energy that was missing: `SceneView`, `SpectrumChart`, `EndChart`, `HeatView`.
 *
 * Apart from `betadecay-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `betadecay-sections.tsx` the text below it, and this file the drawings. Every energy drawn is the
 * port's (`simulate/betadecay.ts`); which way a track flies is spread by the golden angle, for the eye alone.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HEAT_ERROR_KEV, HEAT_KEV, kurie, STEPS, type BetaFigures } from "./simulate/betadecay";
import { STAGE, VIEW_FRAME } from "./stage";

const ELECTRON_HUE = 0;
const MISSING_HUE = 1;
const MEAN_HUE = 2;

/** The scene: the nucleus in the ring that marks the whole energy, and beside it the last decays as bars. */
const SCENE = { width: 560, height: 280, cx: 135, cy: 130, ring: 108 } as const;
const BARS = { left: 288, right: 544, top: 40, row: 20, height: 13, count: 10 } as const;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** An energy in keV as every drawing writes it: two decimals under 100, one above. */
export const digitsOf = (endKev: number) => (endKev < 100 ? 2 : 1);

/** A track's tip: `share` of the ring's radius, in the direction of decay `index`. */
function tip(index: number, share: number) {
  const angle = index * GOLDEN - Math.PI / 3;
  return { x: SCENE.cx + SCENE.ring * share * Math.cos(angle), y: SCENE.cy + SCENE.ring * share * Math.sin(angle) };
}

/** The last decays' electrons, the newest strongest and still growing, and what the newest left missing. */
function Tracks({ kept, first, end, grown }: { kept: readonly number[]; first: number; end: number; grown: number }) {
  const hue = useChartHue();
  const last = kept.length - 1;
  const gone = last >= 0 ? 1 - kept[last] / end : 0;
  // The unseen one's direction: far from the electron's, never on it.
  const unseen = tip(first + last + 0.42, gone * grown);
  return (
    <>
      {kept.map((kev, k) => {
        const to = tip(first + k, (kev / end) * (k === last ? grown : 1));
        return (
          <line
            key={first + k}
            x1={SCENE.cx}
            y1={SCENE.cy}
            x2={to.x}
            y2={to.y}
            stroke={hue(ELECTRON_HUE)}
            strokeWidth={k === last ? 4 : 2}
            strokeOpacity={k === last ? 1 : 0.12 + (0.3 * k) / BARS.count}
            strokeLinecap="round"
          />
        );
      })}
      {gone > 0 && (
        <line
          x1={SCENE.cx}
          y1={SCENE.cy}
          x2={unseen.x}
          y2={unseen.y}
          stroke={hue(MISSING_HUE)}
          strokeWidth={3}
          strokeDasharray="3 6"
          strokeLinecap="round"
        />
      )}
    </>
  );
}

/** The nucleus with its tracks, and the last ten decays' energy: the electron's part full, the missing part empty. */
export function SceneView({
  energies,
  end,
  grown,
}: {
  /** The electrons so far, keV. */
  energies: readonly number[];
  end: number;
  /** How far the newest tracks have grown, 0 to 1. */
  grown: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.betadecay.scene.${key}`, values);
  const first = Math.max(0, energies.length - BARS.count);
  const kept = energies.slice(first);
  const wide = BARS.right - BARS.left;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.betadecay.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle
        cx={SCENE.cx}
        cy={SCENE.cy}
        r={SCENE.ring}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="2 5"
      />
      <Tracks kept={kept} first={first} end={end} grown={grown} />
      <circle cx={SCENE.cx} cy={SCENE.cy} r={9} fill="currentColor" />
      <text x={SCENE.cx} y={SCENE.height - 14} fontSize={13} textAnchor="middle" className="fill-current">
        {s("ring", { end: formatNumber(end, digitsOf(end), locale) })}
      </text>
      <text x={BARS.left} y={24} fontSize={13} className="fill-current">
        {s("last")}
      </text>
      {kept
        .map((kev, k) => ({ share: kev / end, key: first + k }))
        .reverse()
        .map(({ share, key }, row) => {
          const y = BARS.top + row * BARS.row;
          const part = wide * share * (row === 0 ? grown : 1);
          return (
            <g key={key} opacity={row === 0 ? 1 : 0.7}>
              <rect
                x={BARS.left}
                y={y}
                width={wide}
                height={BARS.height}
                fill="none"
                stroke={hue(MISSING_HUE)}
                strokeDasharray="3 3"
              />
              <rect x={BARS.left} y={y} width={part} height={BARS.height} fill={hue(ELECTRON_HUE)} />
            </g>
          );
        })}
      <rect x={BARS.left} y={SCENE.height - 25} width={14} height={12} fill={hue(ELECTRON_HUE)} />
      <text x={BARS.left + 20} y={SCENE.height - 14} fontSize={13} className="fill-current">
        {s("electron")}
      </text>
      <rect
        x={BARS.left + 128}
        y={SCENE.height - 25}
        width={14}
        height={12}
        fill="none"
        stroke={hue(MISSING_HUE)}
        strokeDasharray="3 3"
      />
      <text x={BARS.left + 148} y={SCENE.height - 14} fontSize={13} className="fill-current">
        {s("missing")}
      </text>
    </svg>
  );
}

/** The spectrum's frame, in its own units; the bars, and the steps of the port's spectrum in each. */
const CHART = { width: 400, height: 230, left: 34, right: 388, top: 56, base: 196 } as const;
const BINS = 25;
const PER_BIN = STEPS / BINS;

/**
 * How many electrons came with how much energy (bars), what the theory lets one expect (curve, only where the energy is
 * shared), their mean so far, and the end at which all of them would stand if each flew alone. `heat` shades what
 * the calorimeter of 1927 found.
 */
export function SpectrumChart({
  energies,
  spectrum,
  end,
  heat,
}: {
  energies: readonly number[];
  spectrum: readonly number[] | null;
  end: number;
  heat: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.betadecay.chart.${key}`, values);
  const bins = Array.from({ length: BINS }, () => 0);
  for (const kev of energies) bins[Math.min(BINS - 1, Math.floor((kev / end) * BINS))] += 1;
  const due = (spectrum ?? []).map((share) => share * PER_BIN * energies.length);
  const most = Math.max(1, ...bins, ...due);
  const x = (kev: number) => CHART.left + (kev / end) * (CHART.right - CHART.left);
  const y = (count: number) => CHART.base - (count / most) * (CHART.base - CHART.top);
  const mean = energies.length ? energies.reduce((all, kev) => all + kev, 0) / energies.length : null;
  const curve = due.map((count, k) => `${x(((k + 0.5) * end) / STEPS).toFixed(1)},${y(count).toFixed(1)}`).join(" ");
  const wide = (CHART.right - CHART.left) / BINS;
  const write = (kev: number) => formatNumber(kev, digitsOf(end), locale);
  // The mean's words turn to the left of its line where the right half is too short for them.
  const turned = mean !== null && mean > end / 2;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.betadecay.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {heat && (
        <rect
          x={x(HEAT_KEV - HEAT_ERROR_KEV)}
          y={CHART.top}
          width={x(HEAT_KEV + HEAT_ERROR_KEV) - x(HEAT_KEV - HEAT_ERROR_KEV)}
          height={CHART.base - CHART.top}
          fill={hue(MEAN_HUE)}
          fillOpacity={0.22}
        />
      )}
      {bins.map((count, k) => (
        <rect
          key={k}
          x={CHART.left + k * wide + 1}
          y={y(count)}
          width={wide - 2}
          height={CHART.base - y(count)}
          fill={hue(ELECTRON_HUE)}
          fillOpacity={0.75}
        />
      ))}
      {curve && energies.length > 0 && <polyline points={curve} fill="none" stroke="currentColor" strokeWidth={2} />}
      <line
        x1={CHART.right}
        y1={CHART.top - 20}
        x2={CHART.right}
        y2={CHART.base}
        stroke={hue(MISSING_HUE)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {mean !== null && (
        <>
          <line
            x1={x(mean)}
            y1={CHART.top - 14}
            x2={x(mean)}
            y2={CHART.base}
            stroke={hue(MEAN_HUE)}
            strokeWidth={2.5}
          />
          <text
            x={x(mean) + (turned ? -6 : 6)}
            y={CHART.top - 6}
            fontSize={11}
            textAnchor={turned ? "end" : "start"}
            className="fill-current"
          >
            {c("mean", { mean: write(mean) })}
          </text>
        </>
      )}
      <text x={CHART.right} y={CHART.top - 26} fontSize={11} textAnchor="end" className="fill-current">
        {c("alone")}
      </text>
      <text x={8} y={14} fontSize={11} className="fill-current">
        {c("axis_count")}
      </text>
      <text x={CHART.left - 5} y={CHART.top + 4} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(most, 0, locale)}
      </text>
      <text x={CHART.left} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.base + 14} fontSize={11} textAnchor="end" className="fill-current">
        {write(end)}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 6}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {c("axis_energy")}
      </text>
    </svg>
  );
}

/** The end's frame: the last 4 eV. */
const END = { width: 400, height: 200, left: 24, right: 388, top: 34, base: 160, ev: 4, points: 200 } as const;

/** The Kurie plot of the spectrum's last four electronvolts: straight without a mass, cut short with one. */
export function EndChart({ mass }: { mass: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const e = (key: string, values?: Record<string, string>) => t(`experiments.betadecay.end.${key}`, values);
  const x = (below: number) => END.right - (below / END.ev) * (END.right - END.left);
  const y = (height: number) => END.base - (height / END.ev) * (END.base - END.top);
  const line = (m: number) =>
    Array.from({ length: END.points + 1 }, (_, k) => m + ((END.ev - m) * k ** 2) / END.points ** 2)
      .map((below) => `${x(below).toFixed(1)},${y(kurie(m, below)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${END.width} ${END.height}`}
      role="img"
      aria-label={t("experiments.betadecay.view_end")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={END.left} y1={END.base} x2={END.right} y2={END.base} stroke="currentColor" />
      <polyline points={line(0)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
      <polyline points={line(mass)} fill="none" stroke={hue(MISSING_HUE)} strokeWidth={3} />
      <text x={8} y={15} fontSize={11} className="fill-current">
        {e("axis")}
      </text>
      <line x1={250} y1={42} x2={274} y2={42} stroke={hue(MISSING_HUE)} strokeWidth={3} />
      <text x={280} y={46} fontSize={11} className="fill-current">
        {e("with", { mass: formatNumber(mass, 2, locale) })}
      </text>
      <line x1={250} y1={60} x2={274} y2={60} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
      <text x={280} y={64} fontSize={11} className="fill-current">
        {e("without")}
      </text>
      {[4, 3, 2, 1, 0].map((below) => (
        <g key={below}>
          <line x1={x(below)} y1={END.base} x2={x(below)} y2={END.base + 4} stroke="currentColor" />
          <text
            x={x(below)}
            y={END.base + 17}
            fontSize={11}
            textAnchor={below === 0 ? "end" : "middle"}
            className="fill-current"
          >
            {below === 0 ? "0" : `−${below}`}
          </text>
        </g>
      ))}
      <text
        x={(END.left + END.right) / 2}
        y={END.height - 6}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {e("below")}
      </text>
    </svg>
  );
}

/** The heat's frame: three bars under their words. */
const HEAT = { width: 400, height: 172, left: 12, right: 388, first: 32, row: 50, bar: 16 } as const;

/** What the calorimeter had to show if electrons lost energy on the way out, what it showed, and the model's mean. */
export function HeatView({ shown }: { shown: BetaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (kev: number) => (kev / shown.end_kev) * (HEAT.right - HEAT.left);
  const kev = (value: number, digits = 0) => `${formatNumber(value, digits, locale)} keV`;
  const rows = [
    { key: "lost", value: shown.end_kev, text: kev(shown.end_kev, 1), fill: MISSING_HUE },
    {
      key: "measured",
      value: HEAT_KEV,
      text: `${formatNumber(HEAT_KEV, 0, locale)} ± ${kev(HEAT_ERROR_KEV)}`,
      fill: MEAN_HUE,
    },
    { key: "model", value: shown.mean_kev, text: kev(shown.mean_kev), fill: ELECTRON_HUE },
  ];
  const error = HEAT.first + HEAT.row + HEAT.bar / 2;
  return (
    <svg
      viewBox={`0 0 ${HEAT.width} ${HEAT.height}`}
      role="img"
      aria-label={t("experiments.betadecay.view_heat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, value, text, fill }, k) => (
        <g key={key}>
          <text x={HEAT.left} y={HEAT.first + k * HEAT.row - 8} fontSize={12} className="fill-current">
            {`${t(`experiments.betadecay.heat.${key}`)}: ${text}`}
          </text>
          <rect x={HEAT.left} y={HEAT.first + k * HEAT.row} width={x(value)} height={HEAT.bar} fill={hue(fill)} />
        </g>
      ))}
      <line
        x1={HEAT.left + x(HEAT_KEV - HEAT_ERROR_KEV)}
        y1={error}
        x2={HEAT.left + x(HEAT_KEV + HEAT_ERROR_KEV)}
        y2={error}
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </svg>
  );
}
