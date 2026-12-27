/**
 * The drawings of the page of the fifty weathers for tomorrow: `SkiesView`, `PlumeChart`, `GrowthChart`, `ToldChart`.
 *
 * Apart from `forecast-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `forecast-sections.tsx` the text below it. Every number drawn is the port's (`simulate/forecast.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DAYS,
  HALF,
  RAIN,
  STEPS_A_DAY,
  stepOf,
  type Ensemble,
  type ForecastFigures,
  type Growth,
  type Told,
} from "./simulate/forecast";
import { STAGE, VIEW_FRAME } from "./stage";

const RAIN_HUE = 0;
const SUN_HUE = 1;

/** The fifty skies in their own units: ten in a row, and what came, large, beside them. */
const SKIES = { width: 560, height: 260, left: 14, top: 38, tile: 40, pitch: 42, row: 10 };
const CAME = { middle: 500, top: 98, tile: 90 };

/** One sky in a square of 40: a cloud with rain, or the sun. */
function Sky({ wet, x, y, size }: { wet: boolean; x: number; y: number; size: number }) {
  const hue = useChartHue();
  const own = hue(wet ? RAIN_HUE : SUN_HUE);
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 40})`}>
      <rect width={40} height={40} rx={5} fill={own} fillOpacity={wet ? 0.38 : 0.16} />
      {wet ? (
        <g stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
          <path
            d="M 12 24 a 5.5 5.5 0 0 1 1.5 -10.5 a 8 8 0 0 1 15 -1.5 a 6.5 6.5 0 0 1 1.5 12 Z"
            style={{ fill: "var(--bg-surface)" }}
          />
          {[15, 21, 27].map((dx) => (
            <line key={dx} x1={dx} y1={28.5} x2={dx - 2} y2={34} />
          ))}
        </g>
      ) : (
        <g stroke={own} strokeWidth={2} strokeLinecap="round">
          <circle cx={20} cy={20} r={6.5} fill={own} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => (
            <line key={turn} x1={20} y1={9.5} x2={20} y2={6.5} transform={`rotate(${turn} 20 20)`} />
          ))}
        </g>
      )}
    </g>
  );
}

/** What each of the fifty runs says of the day, each always in its own place, and beside them what came. */
export function SkiesView({ seen, shown, day }: { seen: Ensemble; shown: ForecastFigures; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.forecast.view.${key}`, values);
  const at = stepOf(day);
  return (
    <svg
      viewBox={`0 0 ${SKIES.width} ${SKIES.height}`}
      role="img"
      aria-label={t("experiments.forecast.view_skies")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SKIES.left} y={25} fontSize={17} fontWeight={600} className="fill-current">
        {w("heading", { day: formatNumber(at / STEPS_A_DAY, 2, locale), n: String(shown.wet_runs) })}
      </text>
      {seen.runs[at].map((value, k) => (
        <Sky
          key={k}
          wet={value > RAIN}
          x={SKIES.left + (k % SKIES.row) * SKIES.pitch}
          y={SKIES.top + Math.floor(k / SKIES.row) * SKIES.pitch}
          size={SKIES.tile}
        />
      ))}
      <text x={CAME.middle} y={CAME.top - 10} fontSize={15} textAnchor="middle" className="fill-current">
        {w("came")}
      </text>
      <Sky wet={shown.rained} x={CAME.middle - CAME.tile / 2} y={CAME.top} size={CAME.tile} />
      <text
        x={CAME.middle}
        y={CAME.top + CAME.tile + 20}
        fontSize={16}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {w(shown.rained ? "wet" : "dry")}
      </text>
    </svg>
  );
}

const PLUME = { width: 320, height: 180, left: 26, right: 310, top: 26, base: 156, lowest: -9, highest: 14 };

const plumeX = (step: number) => PLUME.left + (step / (DAYS * STEPS_A_DAY)) * (PLUME.right - PLUME.left);
const plumeY = (value: number) => {
  const kept = Math.min(PLUME.highest, Math.max(PLUME.lowest, value));
  return PLUME.top + ((PLUME.highest - kept) / (PLUME.highest - PLUME.lowest)) * (PLUME.base - PLUME.top);
};
const plumeLine = (values: readonly number[]) =>
  values.map((value, i) => `${plumeX(i).toFixed(1)},${plumeY(value).toFixed(1)}`).join(" ");

/** The fifty runs' number at the place over the fifteen days, what came as the strong line, rain's part shaded. */
export function PlumeChart({ seen, day, sees }: { seen: Ensemble; day: number; sees: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useMemo(() => seen.runs[0].map((_, k) => plumeLine(seen.runs.map((said) => said[k]))), [seen]);
  const came = useMemo(() => plumeLine(seen.nature), [seen]);
  const text = { fontSize: 10, className: "fill-current" };
  const now = plumeX(stepOf(day));
  const mark = sees === null ? null : plumeX(sees * STEPS_A_DAY);
  return (
    <svg
      viewBox={`0 0 ${PLUME.width} ${PLUME.height}`}
      role="img"
      aria-label={t("experiments.forecast.view_plume")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={PLUME.left}
        y={PLUME.top}
        width={PLUME.right - PLUME.left}
        height={plumeY(RAIN) - PLUME.top}
        fill={hue(RAIN_HUE)}
        fillOpacity={0.2}
      />
      {lines.map((points, k) => (
        <polyline key={k} points={points} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={0.6} />
      ))}
      <polyline points={came} fill="none" stroke={hue(SUN_HUE)} strokeWidth={2.2} strokeLinejoin="round" />
      <line x1={now} y1={PLUME.top} x2={now} y2={PLUME.base} stroke="currentColor" strokeWidth={1.4} />
      <line x1={PLUME.left} y1={PLUME.base} x2={PLUME.right} y2={PLUME.base} stroke="currentColor" />
      {mark !== null && (
        <path d={`M ${mark} ${PLUME.base - 9} l 5 9 h -10 Z`} style={{ fill: "var(--text-primary)" }} />
      )}
      {[-5, 0, 4, 10].map((value) => (
        <text key={value} x={PLUME.left - 5} y={plumeY(value) + 3.5} textAnchor="end" {...text}>
          {value < 0 ? `−${-value}` : value}
        </text>
      ))}
      {[0, 5, 10, DAYS].map((d) => (
        <text
          key={d}
          x={plumeX(d * STEPS_A_DAY)}
          y={PLUME.base + 15}
          textAnchor={d === DAYS ? "end" : "middle"}
          {...text}
        >
          {d === DAYS ? t("experiments.forecast.view.days", { n: formatNumber(d, 0, locale) }) : d}
        </text>
      ))}
      <line x1={PLUME.left} y1={12} x2={PLUME.left + 16} y2={12} stroke="currentColor" strokeWidth={0.8} />
      <text x={PLUME.left + 20} y={15.5} {...text}>
        {t("experiments.forecast.view.runs")}
      </text>
      <line x1={114} y1={12} x2={128} y2={12} stroke={hue(SUN_HUE)} strokeWidth={2.2} />
      <text x={132} y={15.5} {...text}>
        {t("experiments.forecast.view.came")}
      </text>
      <rect x={220} y={7.5} width={9} height={9} fill={hue(RAIN_HUE)} fillOpacity={0.35} />
      <text x={233} y={15.5} {...text}>
        {t("experiments.forecast.view.wet")}
      </text>
    </svg>
  );
}

const GROWTH = { width: 320, height: 188, left: 40, right: 310, top: 38, base: 164 };

/** How the runs part from four errors of the start, each half the one before, and where each passes the half. */
export function GrowthChart({ lines }: { lines: readonly Growth[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (day: number) => GROWTH.left + (day / DAYS) * (GROWTH.right - GROWTH.left);
  const y = (percent: number) => GROWTH.base - (percent / 100) * (GROWTH.base - GROWTH.top);
  const text = { fontSize: 10, className: "fill-current" };
  const digits = (value: number) => (Number.isInteger(value) ? 0 : Number.isInteger(value * 10) ? 1 : 2);
  return (
    <svg
      viewBox={`0 0 ${GROWTH.width} ${GROWTH.height}`}
      role="img"
      aria-label={t("experiments.forecast.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={14} {...text}>
        {t("experiments.forecast.view.errors")}
      </text>
      <line
        x1={GROWTH.left}
        y1={y(100 * HALF)}
        x2={GROWTH.right}
        y2={y(100 * HALF)}
        stroke="currentColor"
        strokeDasharray="4 3"
        strokeWidth={0.8}
      />
      {lines.map((line, k) => (
        <g key={line.error}>
          <polyline
            points={line.spread_percent
              .map((value, i) => `${x(i / STEPS_A_DAY).toFixed(1)},${y(value).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={hue(k)}
            strokeWidth={2}
          />
          <line x1={40 + k * 68} y1={26} x2={54 + k * 68} y2={26} stroke={hue(k)} strokeWidth={2.5} />
          <text x={58 + k * 68} y={29.5} {...text}>
            {`${formatNumber(line.error, digits(line.error), locale)} %`}
          </text>
          {line.sees_days !== null && (
            <>
              <line
                x1={x(line.sees_days)}
                y1={y(100 * HALF)}
                x2={x(line.sees_days)}
                y2={GROWTH.base}
                stroke={hue(k)}
                strokeDasharray="2 2"
              />
              <circle cx={x(line.sees_days)} cy={y(100 * HALF)} r={3.5} fill={hue(k)} />
              <text x={x(line.sees_days)} y={GROWTH.base + 15} textAnchor="middle" {...text}>
                {formatNumber(line.sees_days, digits(line.sees_days), locale)}
              </text>
            </>
          )}
        </g>
      ))}
      <line x1={GROWTH.left} y1={GROWTH.base} x2={GROWTH.right} y2={GROWTH.base} stroke="currentColor" />
      {[0, 50, 100].map((percent) => (
        <text key={percent} x={GROWTH.left - 5} y={y(percent) + 3.5} textAnchor="end" {...text}>
          {`${percent} %`}
        </text>
      ))}
      <text x={GROWTH.right} y={GROWTH.base + 15} textAnchor="end" {...text}>
        {t("experiments.forecast.view.days", { n: formatNumber(DAYS, 0, locale) })}
      </text>
    </svg>
  );
}

const TOLD = { width: 320, height: 206, left: 84, right: 236, top: 24, base: 176 };

/** What the forecasts said of rain against how often it then rained: on the slanted line they kept their word. */
export function ToldChart({ groups }: { groups: readonly Told[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (percent: number) => TOLD.left + (percent / 100) * (TOLD.right - TOLD.left);
  const y = (percent: number) => TOLD.base - (percent / 100) * (TOLD.base - TOLD.top);
  const text = { fontSize: 10, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${TOLD.width} ${TOLD.height}`}
      role="img"
      aria-label={t("experiments.forecast.view_told")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M ${TOLD.left} ${TOLD.top} V ${TOLD.base} H ${TOLD.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <line x1={x(0)} y1={y(0)} x2={x(100)} y2={y(100)} stroke="currentColor" strokeDasharray="4 3" />
      {groups.map((group) => (
        <circle
          key={group.said_percent}
          cx={x(group.said_percent)}
          cy={y(group.came_percent)}
          r={4}
          fill={hue(RAIN_HUE)}
        />
      ))}
      <text x={8} y={14} {...text}>
        {t("experiments.forecast.view.rained")}
      </text>
      {[0, 50, 100].map((percent) => (
        <g key={percent}>
          <text x={TOLD.left - 7} y={y(percent) + 3.5} textAnchor="end" {...text}>
            {`${percent} %`}
          </text>
          <text x={x(percent)} y={TOLD.base + 13} textAnchor="middle" {...text}>
            {`${percent} %`}
          </text>
        </g>
      ))}
      <text x={(TOLD.left + TOLD.right) / 2} y={TOLD.base + 26} textAnchor="middle" {...text}>
        {t("experiments.forecast.view.said")}
      </text>
    </svg>
  );
}
