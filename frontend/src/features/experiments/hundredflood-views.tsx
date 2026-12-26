/**
 * The drawings of the page "The hundred-year flood": `StreetView`, a hundred houses and who has stood in water; `RecordView`, the
 * measured years with the flow read off them, the true one and the band of such readings; `CenturyView`, the chance of a flood against
 * the years, beside what a calendar would say.
 *
 * Apart from `hundredflood-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `hundredflood-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { YEARS, outlook, type FloodRecord } from "./simulate/hundredflood";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: water and what became of a house, and the flow read off a record. */
const HUE = { water: 0, reading: 1 } as const;

/** The street: ten rows of ten houses, a cell for each. */
const STREET = { width: 372, height: 334, left: 6, top: 4, wide: 36, high: 30, row: 10 } as const;

/** A hundred houses after so many years: water stands where this year brought it, a house once flooded is filled, and from the second
 *  flood on their number stands beside it. */
export function StreetView({
  floods,
  year,
  years,
}: {
  floods: readonly (readonly number[])[];
  year: number;
  years: number;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${STREET.width} ${STREET.height}`}
      role="img"
      aria-label={t("experiments.hundredflood.street.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {floods.map((found, i) => (
        <House
          key={i}
          x={STREET.left + STREET.wide * (i % STREET.row)}
          y={STREET.top + STREET.high * Math.floor(i / STREET.row)}
          times={found.filter((one) => one <= year).length}
          now={found.includes(year)}
        />
      ))}
      <text
        x={STREET.width / 2}
        y={STREET.height - 10}
        textAnchor="middle"
        fontSize={14}
        fontWeight={600}
        fill="var(--text-primary)"
        className="tabular-nums"
      >
        {t("experiments.hundredflood.street.year", { year: String(year), years: String(years) })}
      </text>
    </svg>
  );
}

function House({ x, y, times, now }: { x: number; y: number; times: number; now: boolean }) {
  const hue = useChartHue();
  const water = hue(HUE.water);
  return (
    <g>
      <path
        d={`M${x + 5} ${y + 27}V${y + 14}L${x + 14} ${y + 5}L${x + 23} ${y + 14}V${y + 27}Z`}
        fill={times > 0 ? water : "none"}
        stroke={times > 0 ? water : "currentColor"}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      {now && (
        <rect
          x={x + 1}
          y={y + 17}
          width={STREET.wide - 2}
          height={11}
          fill={water}
          fillOpacity={0.55}
          stroke="var(--text-primary)"
          strokeWidth={0.8}
        />
      )}
      {times > 1 && (
        <text x={x + 29} y={y + 14} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--text-primary)">
          {times}
        </text>
      )}
    </g>
  );
}

const PLOT = { width: 360, height: 236, left: 48, right: 346, top: 26, foot: 192 } as const;
const PLOT_CLASS = `select-none ${VIEW_FRAME} ${STAGE.wide}`;

/** The measured yearly maxima as bars, the flow read off them, the true one, and the band of the middle 95 of 100 readings. */
export function RecordView({
  found,
  truth,
  band: [low, high],
}: {
  found: FloodRecord;
  truth: number;
  band: readonly [number, number];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { flows, estimate } = found;
  const top = 2000 * Math.ceil((1.02 * Math.max(...flows, estimate, truth, high)) / 2000);
  const y = (flow: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * flow) / top;
  const pitch = (PLOT.right - PLOT.left) / flows.length;
  const reading = hue(HUE.reading);
  return (
    <>
      <svg
        viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
        role="img"
        aria-label={t("experiments.hundredflood.record.view")}
        className={PLOT_CLASS}
        data-no-dock
      >
        <rect
          x={PLOT.left}
          y={y(high)}
          width={PLOT.right - PLOT.left}
          height={y(low) - y(high)}
          fill={reading}
          fillOpacity={0.2}
        />
        {flows.map((flow, i) => (
          <rect
            key={i}
            x={PLOT.left + pitch * (i + 0.2)}
            y={y(flow)}
            width={pitch * 0.6}
            height={PLOT.foot - y(flow)}
            fill={hue(HUE.water)}
            fillOpacity={0.75}
          />
        ))}
        <line x1={PLOT.left} x2={PLOT.right} y1={y(truth)} y2={y(truth)} stroke="var(--text-primary)" strokeWidth={2} />
        <line
          x1={PLOT.left}
          x2={PLOT.right}
          y1={y(estimate)}
          y2={y(estimate)}
          stroke={reading}
          strokeWidth={2.5}
          strokeDasharray="7 4"
        />
        <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.foot}H${PLOT.right}`} fill="none" stroke="currentColor" />
        <g fontSize={12} className="fill-current">
          <text x={6} y={16}>
            {t("experiments.hundredflood.record.flow")}
          </text>
          {Array.from({ length: top / 2000 + 1 }, (_, i) => 2000 * i).map((flow) => (
            <text key={flow} x={PLOT.left - 5} y={y(flow) + 4} textAnchor="end">
              {formatNumber(flow, 0, locale)}
            </text>
          ))}
          <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.foot + 24} textAnchor="middle">
            {t("experiments.hundredflood.record.years", { measured: String(flows.length) })}
          </text>
        </g>
      </svg>
      <StaticLegend
        entries={seriesLegendEntries([
          { key: "flows", label: t("experiments.hundredflood.record.measured"), color: hue(HUE.water) },
          { key: "estimate", label: t("experiments.hundredflood.record.estimate"), color: reading },
          { key: "truth", label: t("experiments.hundredflood.record.truth"), color: "var(--text-primary)" },
        ])}
      />
    </>
  );
}

/** The years at which the curve's value is written: a house's thirty, the first year above one half, and the whole century. */
const MARKED = [30, 69, 100] as const;

/** The chance of at least one hundred-year flood after so many years, and the straight line of someone who takes the name for a
 *  calendar. */
export function CenturyView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = useMemo(
    () => [
      0,
      ...Array.from({ length: YEARS[1] }, (_, i) => {
        const { never } = outlook({ period: 100, years: i + 1, drift: 0, measured: 21, seed: 0 });
        return 100 * (1 - never);
      }),
    ],
    [],
  );
  const x = (years: number) => PLOT.left + ((PLOT.right - PLOT.left) * years) / YEARS[1];
  const y = (percent: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * percent) / 100;
  const water = hue(HUE.water);
  return (
    <figure className="mx-auto w-full max-w-md space-y-1">
      <svg
        viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
        role="img"
        aria-label={t("experiments.hundredflood.century.view")}
        className={PLOT_CLASS}
        data-no-dock
      >
        <path
          d={MARKED.map((years) => `M${x(years)} ${y(curve[years])}V${PLOT.foot}`).join("")}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="2 3"
        />
        <line
          x1={x(0)}
          y1={y(0)}
          x2={x(100)}
          y2={y(100)}
          stroke={hue(HUE.reading)}
          strokeWidth={2}
          strokeDasharray="7 4"
        />
        <path
          d={`M${curve.map((percent, years) => `${x(years).toFixed(1)} ${y(percent).toFixed(1)}`).join("L")}`}
          fill="none"
          stroke={water}
          strokeWidth={2.5}
        />
        <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.foot}H${PLOT.right}`} fill="none" stroke="currentColor" />
        {MARKED.map((years) => (
          <circle key={years} cx={x(years)} cy={y(curve[years])} r={4} fill={water} />
        ))}
        <g fontSize={12} className="fill-current">
          <text x={6} y={16}>
            {t("experiments.hundredflood.century.chance")}
          </text>
          {[0, 25, 50, 75, 100].map((percent) => (
            <text key={percent} x={PLOT.left - 6} y={y(percent) + 4} textAnchor="end">
              {percent}
            </text>
          ))}
          {[0, ...MARKED].map((years) => (
            <text key={years} x={x(years)} y={PLOT.foot + 16} textAnchor="middle">
              {years}
            </text>
          ))}
          <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.foot + 34} textAnchor="middle">
            {t("experiments.hundredflood.century.years")}
          </text>
          {MARKED.map((years) => (
            <text
              key={years}
              x={years === 100 ? x(years) - 2 : x(years) + 6}
              y={years === 100 ? y(curve[years]) - 9 : y(curve[years]) + 16}
              textAnchor={years === 100 ? "end" : "start"}
              fontWeight={600}
              fill="var(--text-primary)"
            >
              {t("experiments.hundredflood.century.percent", { value: formatNumber(curve[years], 0, locale) })}
            </text>
          ))}
        </g>
      </svg>
      <StaticLegend
        entries={seriesLegendEntries([
          { key: "chance", label: t("experiments.hundredflood.century.truth"), color: water },
          { key: "calendar", label: t("experiments.hundredflood.century.calendar"), color: hue(HUE.reading) },
        ])}
      />
      <figcaption className="text-center text-caption text-muted">
        {t("experiments.hundredflood.century.caption")}
      </figcaption>
    </figure>
  );
}
