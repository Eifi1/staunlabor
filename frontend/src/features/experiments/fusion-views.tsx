/**
 * The drawings of the page on why the Sun does not go out: `HillView`, `PeakChart`, `HeatChart`.
 *
 * Apart from `fusion-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `fusion-sections.tsx` the text below it, and this file the drawings.
 * Every energy, distance and share is the port's (`simulate/fusion.ts`). The hill is drawn on two
 * logarithmic scales, so its curve is a straight line, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  fast,
  figures,
  hillKev,
  peakKev,
  PERSON_W_M3,
  TEMP_MK,
  thermalKev,
  through,
  TOUCH_FM,
  turnFm,
  window as fusing,
  type Core,
} from "./simulate/fusion";
import { STAGE, VIEW_FRAME } from "./stage";

const HILL_HUE = 0;
const PROTON_HUE = 2;
const FUSE_HUE = 4;

const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

const round = (v: number) => v.toFixed(1);

/** The hill's drawing in units: distances from 1 to 100 000 fm, energies from 0.01 to 3000 keV, as powers of ten. */
const HILL = { width: 560, height: 330, left: 82, right: 544, top: 34, bottom: 270, far: 5, low: -2, high: 3.5 };
const BALL = 9;

const hillX = (logFm: number) => HILL.left + (logFm / HILL.far) * (HILL.right - HILL.left);
const hillY = (kev: number) =>
  HILL.bottom - ((Math.log10(kev) - HILL.low) / (HILL.high - HILL.low)) * (HILL.bottom - HILL.top);

/** Where the pair is, as a power of ten of its distance, `phase` from 0 to 1: in to its turn at a half and out again. */
function whereabouts(energy: number, phase: number): number {
  const start = HILL.far - 0.2;
  const turn = Math.min(start, Math.log10(turnFm(energy)));
  return start + (turn - start) * Math.sin(Math.PI * phase);
}

function Proton({ x, y, hue }: { x: number; y: number; hue: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={BALL} fill={hue} stroke="var(--bg-surface-2)" strokeWidth={2} />
      <path d={`M${x - 4} ${y}h8M${x} ${y - 4}v8`} stroke="var(--bg-surface-2)" strokeWidth={2} />
    </g>
  );
}

/** The two scales: powers of ten of the distance along the foot, of the energy up the side. */
function HillScales() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((power) => (
        <g key={power}>
          <line
            x1={hillX(power)}
            y1={HILL.top}
            x2={hillX(power)}
            y2={HILL.bottom}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text
            x={hillX(power)}
            y={HILL.bottom + 19}
            fontSize={14}
            textAnchor={power === HILL.far ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(10 ** power, 0, locale)}
          </text>
        </g>
      ))}
      {[-2, -1, 0, 1, 2, 3].map((power) => (
        <g key={power}>
          <line
            x1={HILL.left}
            y1={hillY(10 ** power)}
            x2={HILL.right}
            y2={hillY(10 ** power)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={HILL.left - 7} y={hillY(10 ** power) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${formatNumber(10 ** power, Math.max(0, -power), locale)} keV`}
          </text>
        </g>
      ))}
      <text
        x={(HILL.left + HILL.right) / 2}
        y={HILL.height - 10}
        fontSize={16}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.fusion.scene.axis")}
      </text>
    </>
  );
}

/**
 * The hill of the protons' repulsion over their distance, and a pair that runs at it with its own
 * energy, turns where the hill is as high, and goes back; dotted, the way through that is left.
 */
export function HillView({ energy, count, phase }: { energy: number; count: number; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.fusion.scene.${key}`, o);
  const at = whereabouts(energy, phase);
  const y = hillY(energy);
  const turn = hillX(Math.min(HILL.far, Math.log10(turnFm(energy))));
  const top = hillY(hillKev(TOUCH_FM));
  const foot = hillY(hillKev(10 ** HILL.far));
  return (
    <svg
      viewBox={`0 0 ${HILL.width} ${HILL.height}`}
      role="img"
      aria-label={t("experiments.fusion.view_hill")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={HILL.width / 2} y={22} fontSize={17} fontWeight={600} textAnchor="middle" className="fill-current">
        {s("pair", { kev: formatSig(energy, locale, 2), fm: formatSig(turnFm(energy), locale, 2) })}
      </text>
      <polygon
        points={`${HILL.left},${round(top)} ${HILL.right},${round(foot)} ${HILL.right},${HILL.bottom} ${HILL.left},${HILL.bottom}`}
        fill={hue(HILL_HUE)}
        fillOpacity={0.22}
      />
      <HillScales />
      <line x1={HILL.left} y1={top} x2={HILL.right} y2={foot} stroke={hue(HILL_HUE)} strokeWidth={2.75} />
      <line x1={turn} y1={y} x2={HILL.right} y2={y} stroke={hue(PROTON_HUE)} strokeWidth={1.75} />
      <line
        x1={HILL.left}
        y1={y}
        x2={turn}
        y2={y}
        stroke={hue(FUSE_HUE)}
        strokeWidth={2.5}
        strokeDasharray="2 6"
        strokeLinecap="round"
      />
      <circle cx={HILL.left} cy={top} r={5} fill={hue(HILL_HUE)} />
      <text x={HILL.left + 22} y={top + 2} fontSize={16} className="fill-current" {...HALO}>
        {s("top")}
      </text>
      <text x={HILL.right - 8} y={86} fontSize={16} textAnchor="end" className="fill-current" {...HALO}>
        {s("count", { n: formatNumber(count, 0, locale) })}
      </text>
      <text x={HILL.right - 8} y={106} fontSize={16} textAnchor="end" className="fill-current" {...HALO}>
        {s("fused")}
      </text>
      <Proton x={hillX(at) + BALL} y={y} hue={hue(PROTON_HUE)} />
    </svg>
  );
}

/** The energies' chart: from 0 to 20 keV, every curve as high as the plot. */
const PEAK = { width: 560, height: 250, left: 24, right: 540, top: 36, bottom: 200, most: 20 };
const ENERGIES = Array.from({ length: 101 }, (_, i) => (i * PEAK.most) / 100);

/** How many pairs have an energy, how well it gets them through, and how many of them fuse: each to its own height. */
export function PeakChart({ temp }: { temp: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const kt = thermalKev(temp);
  const top = peakKev(kt);
  const x = (kev: number) => PEAK.left + (kev / PEAK.most) * (PEAK.right - PEAK.left);
  const y = (share: number) => PEAK.bottom - share * (PEAK.bottom - PEAK.top);
  const curve = (of: (kev: number) => number) => ENERGIES.map((e) => `${round(x(e))},${round(y(of(e)))}`).join(" ");
  // The Maxwell distribution is highest at half of kT.
  const most = fast(kt / 2, kt);
  return (
    <svg
      viewBox={`0 0 ${PEAK.width} ${PEAK.height}`}
      role="img"
      aria-label={t("experiments.fusion.view_peak")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon
        points={`${x(0)},${PEAK.bottom} ${curve((e) => fusing(e, kt))} ${x(PEAK.most)},${PEAK.bottom}`}
        fill={hue(FUSE_HUE)}
        fillOpacity={0.25}
      />
      <line x1={PEAK.left} y1={PEAK.bottom} x2={PEAK.right} y2={PEAK.bottom} stroke="currentColor" />
      <line x1={x(top)} y1={PEAK.top} x2={x(top)} y2={PEAK.bottom} stroke={hue(FUSE_HUE)} strokeDasharray="4 4" />
      <polyline points={curve((e) => fast(e, kt) / most)} fill="none" stroke={hue(PROTON_HUE)} strokeWidth={2.25} />
      <polyline
        points={curve((e) => through(e) / through(PEAK.most))}
        fill="none"
        stroke={hue(HILL_HUE)}
        strokeWidth={2.25}
        strokeDasharray="7 4"
      />
      <polyline points={curve((e) => fusing(e, kt))} fill="none" stroke={hue(FUSE_HUE)} strokeWidth={3} />
      <text x={x(top)} y={23} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {t("experiments.fusion.chart.peak", { kev: formatNumber(top, 1, locale) })}
      </text>
      {[0, 5, 10, 15, 20].map((kev) => (
        <text
          key={kev}
          x={x(kev)}
          y={PEAK.bottom + 18}
          fontSize={14}
          textAnchor={kev === PEAK.most ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(kev, 0, locale)}
        </text>
      ))}
      <text
        x={(PEAK.left + PEAK.right) / 2}
        y={PEAK.height - 8}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.fusion.chart.axis")}
      </text>
    </svg>
  );
}

/** What the three curves are, in the drawing's own colours, under the chart. */
export function PeakLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entries = [
    { key: "many", hue: hue(PROTON_HUE), dash: undefined },
    { key: "through", hue: hue(HILL_HUE), dash: "7 4" },
    { key: "fuse", hue: hue(FUSE_HUE), dash: undefined },
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {entries.map((entry) => (
        <li key={entry.key} className="flex items-center gap-1.5">
          <svg viewBox="0 0 24 8" className="h-2 w-6 shrink-0" aria-hidden="true">
            <line x1={0} y1={4} x2={24} y2={4} stroke={entry.hue} strokeWidth={3} strokeDasharray={entry.dash} />
          </svg>
          {t(`experiments.fusion.chart.${entry.key}`)}
        </li>
      ))}
    </ul>
  );
}

/** The trick's chart: the heat of a cubic metre from 0.1 to 10 000 W, as powers of ten, over 5 to 20 million kelvins. */
const HEAT = { width: 560, height: 280, left: 84, right: 544, top: 16, bottom: 228, low: -1, high: 4 };
const TEMPS = Array.from({ length: 61 }, (_, i) => TEMP_MK[0] + (i * (TEMP_MK[1] - TEMP_MK[0])) / 60);

/** The heat over the temperature with the start's density and hydrogen; dashed, as much of people. */
export function HeatChart({ core }: { core: Core }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const heats = useMemo(() => TEMPS.map((temp_mk) => figures({ ...core, temp_mk }).power_w_m3), [core]);
  const x = (mk: number) => HEAT.left + ((mk - TEMP_MK[0]) / (TEMP_MK[1] - TEMP_MK[0])) * (HEAT.right - HEAT.left);
  const y = (watts: number) =>
    HEAT.bottom - ((Math.log10(watts) - HEAT.low) / (HEAT.high - HEAT.low)) * (HEAT.bottom - HEAT.top);
  const sun = { x: x(core.temp_mk), y: y(figures(core).power_w_m3) };
  return (
    <svg
      viewBox={`0 0 ${HEAT.width} ${HEAT.height}`}
      role="img"
      aria-label={t("experiments.fusion.view_heat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[-1, 0, 1, 2, 3, 4].map((power) => (
        <g key={power}>
          <line
            x1={HEAT.left}
            y1={y(10 ** power)}
            x2={HEAT.right}
            y2={y(10 ** power)}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <text x={HEAT.left - 8} y={y(10 ** power) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${formatNumber(10 ** power, Math.max(0, -power), locale)} W`}
          </text>
        </g>
      ))}
      {[5, 10, 15, 20].map((mk) => (
        <text
          key={mk}
          x={Math.min(x(mk), HEAT.right - 8)}
          y={HEAT.bottom + 18}
          fontSize={14}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(mk, 0, locale)}
        </text>
      ))}
      <text
        x={(HEAT.left + HEAT.right) / 2}
        y={HEAT.height - 9}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.fusion.trick.axis")}
      </text>
      <line
        x1={HEAT.left}
        y1={y(PERSON_W_M3)}
        x2={HEAT.right}
        y2={y(PERSON_W_M3)}
        stroke={hue(PROTON_HUE)}
        strokeWidth={2.25}
        strokeDasharray="6 4"
      />
      <polyline
        points={TEMPS.map((mk, i) => `${round(x(mk))},${round(y(heats[i]))}`).join(" ")}
        fill="none"
        stroke={hue(FUSE_HUE)}
        strokeWidth={2.75}
      />
      <circle cx={sun.x} cy={sun.y} r={6} fill={hue(FUSE_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      <text x={HEAT.left + 10} y={y(PERSON_W_M3) - 9} fontSize={14} className="fill-current" {...HALO}>
        {t("experiments.fusion.trick.person")}
      </text>
      <text x={sun.x + 6} y={sun.y + 28} fontSize={14} textAnchor="middle" className="fill-current" {...HALO}>
        {t("experiments.fusion.trick.sun")}
      </text>
    </svg>
  );
}
