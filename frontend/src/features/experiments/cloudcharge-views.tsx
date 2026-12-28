/**
 * The drawings of the charging cloud's page: `CloudView`, `FieldChart` and `HeightChart`.
 *
 * Apart from `cloudcharge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `cloudcharge-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/cloudcharge.ts`); how many
 * grains are drawn, and where, is free, their colour is as strong as the charge at their height.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  FLASH_V_M,
  moment,
  TOP_M,
  WATCH_S,
  ZONE_M,
  type Band,
  type ChargeFigures,
  type Moment,
  type Setup,
} from "./simulate/cloudcharge";
import { STAGE, VIEW_FRAME } from "./stage";

const MINUS_HUE = 2;
const PLUS_HUE = 4;
const BOLT_HUE = 3;
const FLASH_KV_M = FLASH_V_M / 1000;
/** How long after a flash its bolt is drawn, s of the cloud's time: a third of a second at the page's pace, so that it never flickers. */
const BOLT_S = 20;

const VIEW = { width: 360, height: 392 } as const;
/** The column: 2 km wide and 5 km high, to one scale, its axis at `middle`, the layer's foot at `foot`. */
const COLUMN = { middle: 116, half: 52, foot: 322, perM: 0.052 } as const;
const BAR = { left: 318, width: 18 } as const;
const OUTLINE =
  "M40,332 Q20,322 30,296 Q14,272 34,250 Q18,222 40,196 Q28,160 46,132 Q20,112 14,84 Q18,44 70,46 Q116,28 162,46 " +
  "Q214,44 218,84 Q212,112 186,132 Q204,160 192,196 Q214,222 198,250 Q218,272 202,296 Q212,322 192,332 Z";
const BOLT = "118,142 104,186 124,192 106,234 126,240 112,292";
const GOLDEN = 0.618034;
const CRYSTALS = 48;
/** The charge at which a grain has its full colour, nC/m³. */
const FULL = { graupel: 4, crystals: 1 } as const;

const yOf = (metres: number) => COLUMN.foot - COLUMN.perM * metres;
const share = (value: number, full: number) => Math.min(1, Math.abs(value) / full);

/** Sixteen grains of soft hail in the layer, set out of line by hand's measure. */
const HAIL = Array.from({ length: 16 }, (_, i) => ({
  x: COLUMN.middle - 40 + 26 * (i % 4) + 7 * ((i * 3) % 4) - 10,
  y: yOf(ZONE_M) + 11 + 18.5 * Math.floor(i / 4) + 3 * (i % 2),
}));

/** A grain with its sign: a circle, coloured as strongly as it is charged. */
function Grain({ x, y, r, charge, full }: { x: number; y: number; r: number; charge: number; full: number }) {
  const hue = useChartHue();
  const arm = 0.55 * r;
  const sign =
    charge < 0 ? `M${x - arm},${y} h${2 * arm}` : `M${x - arm},${y} h${2 * arm} M${x},${y - arm} v${2 * arm}`;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={r > 5 ? 1.2 : 0.8} />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={hue(charge < 0 ? MINUS_HUE : PLUS_HUE)}
        fillOpacity={0.75 * share(charge, full)}
      />
      {charge !== 0 && (
        <path d={sign} stroke="currentColor" strokeWidth={r > 5 ? 2 : 1.4} strokeOpacity={share(charge, full)} />
      )}
    </g>
  );
}

/** The crystals on their way up, those that have left the layer and those that met no soft hail. */
function Crystals({ bands, risen_m }: { bands: readonly Band[]; risen_m: number }) {
  const step = TOP_M / bands.length;
  return Array.from({ length: CRYSTALS }, (_, i) => {
    const height = (((i + 0.5) / CRYSTALS) * TOP_M + risen_m) % TOP_M;
    const x = COLUMN.middle + COLUMN.half * (2 * ((i * GOLDEN) % 1) - 1);
    const band = Math.min(bands.length - 2, Math.floor(height / step));
    return <Grain key={i} x={x} y={yOf(height)} r={4.4} charge={bands[band].crystals} full={FULL.crystals} />;
  });
}

const signOf = (charge: number) => (charge === 0 ? "none" : charge < 0 ? "minus" : "plus");

/** The cloud cut open: soft hail held in its layer, crystals rising past it, a bar for the field, and the bolt just after a flash. */
export function CloudView({
  setup,
  shown,
  now,
  seconds,
}: {
  setup: Setup;
  shown: ChargeFigures;
  now: Moment;
  seconds: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.cloudcharge.scene.${key}`);
  const gathered = now.bands[now.bands.length - 1].crystals;
  const graupel = now.bands[0].graupel;
  const crystals = now.bands[0].crystals;
  const field = Math.min(1, Math.abs(now.kv_m) / FLASH_KV_M) * COLUMN.perM * TOP_M;
  const rows = [
    { key: "graupel", r: 7, charge: graupel, full: FULL.graupel, y: 356 },
    { key: "crystals", r: 4.4, charge: crystals === 0 ? 0 : Math.sign(crystals), full: FULL.crystals, y: 378 },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.cloudcharge.view_cloud")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={OUTLINE} fill="currentColor" fillOpacity={0.1} stroke="currentColor" strokeOpacity={0.5} />
      <ellipse
        cx={COLUMN.middle}
        cy={yOf(TOP_M) + 2}
        rx={88}
        ry={13}
        fill={hue(gathered < 0 ? MINUS_HUE : PLUS_HUE)}
        fillOpacity={0.6 * share(gathered, 8)}
      />
      {[0, ZONE_M].map((height) => (
        <line
          key={height}
          x1={46}
          x2={226}
          y1={yOf(height)}
          y2={yOf(height)}
          stroke="currentColor"
          strokeDasharray="4 4"
        />
      ))}
      {HAIL.map(({ x, y }, i) => (
        <Grain key={i} x={x} y={y} r={7} charge={graupel} full={FULL.graupel} />
      ))}
      <Crystals bands={now.bands} risen_m={shown.fall_m_s * seconds} />
      {now.since_s !== null && now.since_s < BOLT_S && (
        <g fill="none" strokeLinejoin="round" data-testid="bolt">
          <polyline points={BOLT} stroke="var(--bg-surface)" strokeWidth={9} />
          <polyline points={BOLT} stroke={hue(BOLT_HUE)} strokeWidth={5} />
        </g>
      )}
      <text x={232} y={yOf(ZONE_M / 2) - 2} fontSize={14} className="fill-current">
        {`${formatNumber(setup.temp_c, 1, locale)}\u00a0°C`}
      </text>
      <text x={232} y={yOf(ZONE_M / 2) + 16} fontSize={13} className="fill-current">
        {`${formatNumber(ZONE_M / 1000, 1, locale)}\u00a0km`}
      </text>
      <text x={352} y={30} fontSize={13} textAnchor="end" className="fill-current">
        {s("field")}
      </text>
      <text x={352} y={50} fontSize={13} textAnchor="end" className="fill-current">
        {`${formatNumber(FLASH_KV_M, 0, locale)}\u00a0kV/m`}
      </text>
      <rect
        x={BAR.left}
        y={COLUMN.foot - field}
        width={BAR.width}
        height={field}
        fill={hue(BOLT_HUE)}
        data-testid="field-bar"
      />
      <rect
        x={BAR.left}
        y={yOf(TOP_M)}
        width={BAR.width}
        height={COLUMN.perM * TOP_M}
        fill="none"
        stroke="currentColor"
      />
      <text
        x={BAR.left + BAR.width / 2}
        y={COLUMN.foot + 16}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        0
      </text>
      {rows.map(({ key, r, charge, full, y }) => (
        <g key={key}>
          <Grain x={20} y={y - 4} r={r} charge={charge} full={full} />
          <text x={36} y={y} fontSize={13} className="fill-current">
            {s(`${key}_${signOf(charge)}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 226, left: 40, right: 344, top: 36, foot: 176 } as const;
const chartX = (seconds: number) => CHART.left + ((CHART.right - CHART.left) * seconds) / WATCH_S;
const chartY = (kv: number) => CHART.foot - ((CHART.foot - CHART.top) * Math.abs(kv)) / 200;

/** The field over the hour, the line at which a flash goes, and where the clock stands. */
export function FieldChart({ shown, now, seconds }: { shown: ChargeFigures; now: Moment; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = shown.course.map((p) => `${chartX(Math.min(p.t_s, WATCH_S)).toFixed(1)},${chartY(p.kv_m).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cloudcharge.view_field")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.cloudcharge.chart.axis_y")}
      </text>
      {[0, 100, 200].map((kv) => (
        <g key={kv}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={chartY(kv)}
            y2={chartY(kv)}
            stroke="currentColor"
            strokeOpacity={kv === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(kv) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(kv, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={chartY(FLASH_KV_M)}
        y2={chartY(FLASH_KV_M)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="6 4"
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(BOLT_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <line x1={chartX(seconds)} x2={chartX(seconds)} y1={CHART.top} y2={CHART.foot} stroke="currentColor" />
      <circle cx={chartX(seconds)} cy={chartY(now.kv_m)} r={4.5} fill={hue(BOLT_HUE)} stroke="currentColor" />
      {[0, 15, 30, 45, 60].map((minutes) => (
        <text
          key={minutes}
          x={chartX(60 * minutes)}
          y={CHART.foot + 17}
          fontSize={13}
          textAnchor={minutes === 60 ? "end" : "middle"}
          className="fill-current"
        >
          {minutes}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.cloudcharge.chart.axis_x")}
      </text>
    </svg>
  );
}

const HEIGHTS = { width: 360, height: 330, left: 40, right: 344, top: 58, foot: 278, most: 8, least: -5 } as const;
const heightX = (charge: number) =>
  HEIGHTS.left + ((HEIGHTS.right - HEIGHTS.left) * (charge - HEIGHTS.least)) / (HEIGHTS.most - HEIGHTS.least);
const heightY = (metres: number) => HEIGHTS.foot - ((HEIGHTS.foot - HEIGHTS.top) * metres) / TOP_M;

/** The page's cloud at its first flash: by height, the charge on soft hail to the left, that on the crystals to the right. */
export function HeightChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.cloudcharge.heights.${key}`);
  const shown = figures(setup);
  const { bands } = moment(setup, shown, shown.flashes[0].t_s);
  const tall = heightY(0) - heightY(TOP_M / bands.length) - 1.5;
  return (
    <svg
      viewBox={`0 0 ${HEIGHTS.width} ${HEIGHTS.height}`}
      role="img"
      aria-label={t("experiments.cloudcharge.view_heights")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["graupel", "crystals"] as const).map((key, i) => (
        <g key={key}>
          <rect x={12} y={10 + 20 * i} width={14} height={12} fill={hue(i === 0 ? MINUS_HUE : PLUS_HUE)} />
          <text x={34} y={21 + 20 * i} fontSize={13} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      {bands.map(({ height_m, graupel, crystals }) => (
        <g key={height_m}>
          <rect
            x={heightX(graupel)}
            y={heightY(height_m) - tall / 2}
            width={heightX(0) - heightX(graupel)}
            height={tall}
            fill={hue(MINUS_HUE)}
          />
          <rect
            x={heightX(0)}
            y={heightY(height_m) - tall / 2}
            width={heightX(crystals) - heightX(0)}
            height={tall}
            fill={hue(PLUS_HUE)}
          />
        </g>
      ))}
      <line x1={heightX(0)} x2={heightX(0)} y1={HEIGHTS.top} y2={HEIGHTS.foot} stroke="currentColor" />
      <line x1={HEIGHTS.left} x2={HEIGHTS.right} y1={HEIGHTS.foot} y2={HEIGHTS.foot} stroke="currentColor" />
      <line
        x1={HEIGHTS.left}
        x2={HEIGHTS.right}
        y1={heightY(ZONE_M)}
        y2={heightY(ZONE_M)}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      {[0, 1, 2, 3, 4].map((km) => (
        <text
          key={km}
          x={HEIGHTS.left - 8}
          y={heightY(1000 * km) + 4}
          fontSize={13}
          textAnchor="end"
          className="fill-current"
        >
          {km}
        </text>
      ))}
      <text x={HEIGHTS.left - 8} y={heightY(TOP_M) + 8} fontSize={13} textAnchor="end" className="fill-current">
        km
      </text>
      {[-4, 0, 4, 8].map((charge) => (
        <text
          key={charge}
          x={heightX(charge)}
          y={HEIGHTS.foot + 17}
          fontSize={13}
          textAnchor={charge === 8 ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(charge, 0, locale)}
        </text>
      ))}
      <text
        x={(HEIGHTS.left + HEIGHTS.right) / 2}
        y={HEIGHTS.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}
