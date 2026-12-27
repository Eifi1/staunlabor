/**
 * The drawings of the cooling tower's page: `FlowView` and `LimitChart`.
 *
 * Apart from `coolingtower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `coolingtower-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/coolingtower.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PLANTS, limit, type CoolingtowerFigures, type Plant, type Setup } from "./simulate/coolingtower";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** Degrees of warming with two digits, or one from ten up. */
export const warmingText = (kelvin: number, locale: string) =>
  `${formatNumber(kelvin, kelvin < 10 ? 2 : 1, locale)}${NBSP}°C`;

/** The flows in their own units: the heat's band, 150 high for all of the heat, comes from the left, parts at `split` and runs on
 *  to `end`, the electricity `rise` higher, the rest `fall` lower; the tower or the river stands right of it. */
const FLOW = { width: 520, height: 326, left: 20, split: 230, bend: 330, end: 398, top: 90, band: 150 } as const;
const SHIFT = { rise: 40, fall: 30 } as const;
const GROUND = 270;
const RIGHT = 500;

/** A band that comes from the left between two heights and runs on `shift` lower. */
function band(upper: number, lower: number, shift: number): string {
  const { left, split, bend, end } = FLOW;
  const middle = (split + bend) / 2;
  const over = `M${left},${upper} H${split} C${middle},${upper} ${middle},${upper + shift} ${bend},${upper + shift} H${end}`;
  return `${over} V${lower + shift} H${bend} C${middle},${lower + shift} ${middle},${lower} ${split},${lower} H${left} Z`;
}

/** The tower on its ground, wide at the foot and narrow above, its cloud over it. */
function Tower() {
  return (
    <g>
      <g fill="currentColor" fillOpacity={0.25}>
        <circle cx={446} cy={134} r={13} />
        <circle cx={464} cy={124} r={16} />
        <circle cx={484} cy={132} r={12} />
      </g>
      <path
        d={`M414,${GROUND} C438,220 440,190 436,150 H484 C480,190 482,220 506,${GROUND} Z`}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/** The river the warm water runs into: three waves. */
function River() {
  const hue = useChartHue();
  const wave = (y: number) => `M408,${y} q12,-10 24,0 t24,0 t24,0 t24,0`;
  return (
    <path
      d={`${wave(200)} ${wave(225)} ${wave(250)}`}
      fill="none"
      stroke={hue(2)}
      strokeWidth={5}
      strokeLinecap="round"
    />
  );
}

/** Where the heat goes: a band parts into electricity and the rest, with a dashed line at what a perfect machine would reach. */
export function FlowView({ setup, shown }: { setup: Setup; shown: CoolingtowerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.coolingtower.scene.${key}`, values);
  const mw = (value: number) => `${formatNumber(value, 0, locale)}${NBSP}MW`;
  const percent = (part: number) => `${formatNumber(100 * part, 0, locale)}${NBSP}%`;
  const parting = FLOW.top + FLOW.band * shown.efficiency;
  const most = FLOW.top + FLOW.band * shown.limit;
  const water =
    setup.cooling === "tower"
      ? s("evaporates", { litres: formatNumber(shown.evaporated_kg_s, 0, locale) })
      : s("warms", { warmer: warmingText(shown.warming_k, locale) });
  return (
    <svg
      viewBox={`0 0 ${FLOW.width} ${FLOW.height}`}
      role="img"
      aria-label={t(`experiments.coolingtower.view_flow.${setup.cooling}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {setup.cooling === "tower" ? <Tower /> : <River />}
      <path data-testid="waste" d={band(parting, FLOW.top + FLOW.band, SHIFT.fall)} fill={hue(3)} fillOpacity={0.75} />
      <path data-testid="electricity" d={band(FLOW.top, parting, -SHIFT.rise)} fill={hue(0)} />
      <path
        d={`M${FLOW.left},${most} H${FLOW.split} M${FLOW.left},${GROUND - 10} h28`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <g fontSize={15} className="fill-current">
        <text x={RIGHT} y={38} textAnchor="end">
          {s("electricity", { power: mw(shown.electric_mw), percent: percent(shown.efficiency) })}
        </text>
        <text x={FLOW.left} y={76}>
          {s("heat", { power: mw(setup.heat_mw), hot: `${formatNumber(setup.hot_c, 0, locale)}${NBSP}°C` })}
        </text>
        <text x={FLOW.left + 36} y={GROUND - 5}>
          {s("limit", { percent: percent(shown.limit) })}
        </text>
        <text x={RIGHT} y={294} textAnchor="end">
          {s("waste", { power: mw(shown.waste_mw), percent: percent(1 - shown.efficiency) })}
        </text>
        <text x={RIGHT} y={315} textAnchor="end">
          {water}
        </text>
      </g>
    </svg>
  );
}

/** The chart in its own units: the steam's temperature along, up to 900 °C, the electricity's share of the heat up, to 100 %. */
const CHART = { width: 340, height: 236, left: 46, right: 326, top: 32, base: 186, hot: 900 } as const;
const CURVE = { from: 150, samples: 50 } as const;

/** Carnot's limit over the steam's temperature, three real plants as dots and the visitor's own as a ring. */
export function LimitChart({ setup, shown }: { setup: Setup; shown: CoolingtowerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (hot: number) => CHART.left + (hot / CHART.hot) * (CHART.right - CHART.left);
  const y = (part: number) => CHART.base - part * (CHART.base - CHART.top);
  const curve = Array.from({ length: CURVE.samples + 1 }, (_, k) => {
    const hot = CURVE.from + ((CHART.hot - CURVE.from) * k) / CURVE.samples;
    return `${x(hot).toFixed(2)},${y(limit(hot, setup.cold_c)).toFixed(2)}`;
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.coolingtower.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {t("experiments.coolingtower.chart.up")}
      </text>
      <path
        d={`M${x(CURVE.from)},${CHART.top} L${curve.join(" L")} V${CHART.top} Z`}
        fill={hue(3)}
        fillOpacity={0.25}
      />
      <path d={`M${curve.join(" L")}`} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {(Object.keys(PLANTS) as Plant[]).map((name) => {
        const [hot, , part] = PLANTS[name];
        return (
          <g key={name}>
            <circle cx={x(hot)} cy={y(part)} r={4} fill={hue(2)} stroke="currentColor" />
            <text x={x(hot) + 12} y={y(part) + 4} fontSize={12} className="fill-current">
              {t(`experiments.coolingtower.chart.${name}`)}
            </text>
          </g>
        );
      })}
      <circle
        cx={x(Math.min(setup.hot_c, CHART.hot))}
        cy={y(shown.efficiency)}
        r={8}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2}
      />
      {[0, 0.25, 0.5, 0.75, 1].map((part) => (
        <text key={part} x={CHART.left - 6} y={y(part) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(100 * part, 0, locale)}
        </text>
      ))}
      {[0, 200, 400, 600, 800].map((hot) => (
        <text key={hot} x={x(hot)} y={CHART.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(hot, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 38} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.coolingtower.chart.along")}
      </text>
    </svg>
  );
}
