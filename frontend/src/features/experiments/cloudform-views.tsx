/**
 * The drawings of the flat clouds' page: `SkyView` and `CrossingChart`.
 *
 * Apart from `cloudform-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `cloudform-sections.tsx` the text below it, and this file the drawings. Heights are to scale and the port's (`simulate/cloudform.ts`);
 * widths, the clouds' shape and the bubbles' size are not the model's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { course, HEIGHT_M, type Bubble, type CloudformFigures, type Level, type Setup } from "./simulate/cloudform";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const KM = [0, 1, 2, 3, 4, 5] as const;

/** The landscape's colours, the same in the light and the dark appearance. */
const PAINT = {
  sky: "rgb(38,84,140)",
  field: "rgb(62,104,54)",
  lake: "rgb(18,48,84)",
  air: "rgb(255,196,128)",
  white: "rgb(255,255,255)",
} as const;
const SKY = { width: 360, height: 300, left: 44, shore: 232, top: 42, ground: 262 } as const;
const skyY = (metres: number) => SKY.ground - (metres / HEIGHT_M[1]) * (SKY.ground - SKY.top);
/** Where the bubbles rise: three from the fields, two from the lake; half a cloud is 24 wide. */
const FIELDS = [76, 136, 196] as const;
const LAKE = [266, 326] as const;

/** The balls a cloud is heaped from: at most this large, and how far each lies off its regular place. */
const PUFF = { most: 11, off: 2.5 } as const;

/** A cloud with a flat base at `base` and its top at `top`, in the drawing's units: a slab, and on it balls that heap up ever narrower. */
function cloudPath(x: number, base: number, top: number): string {
  const high = base - top;
  const r = Math.max(0.1, Math.min(PUFF.most, high / 2));
  const rows = Math.max(1, Math.round((high - 2 * r) / r) + 1);
  const n = (value: number) => value.toFixed(2);
  const ball = (cx: number, cy: number) =>
    `M${n(cx - r)},${n(cy)} a${n(r)},${n(r)} 0 1 0 ${n(2 * r)},0 a${n(r)},${n(r)} 0 1 0 ${n(-2 * r)},0 Z`;
  const slab = `M${x - 24},${n(base)} h48 a${n(r)},${n(r)} 0 0 0 ${n(-r)},${n(-r)} h${n(2 * r - 48)} a${n(r)},${n(r)} 0 0 0 ${n(-r)},${n(r)} Z`;
  const balls = Array.from({ length: rows }, (_, i) => {
    const share = rows === 1 ? 0 : i / (rows - 1);
    const y = base - r - share * (high - 2 * r);
    if (rows > 1 && i === rows - 1) return ball(x, y);
    const [far, off] = [(24 - r) * (1 - 0.65 * share), PUFF.off * Math.sin(x + 2.4 * i)];
    return [-far, 0, far].map((dx) => ball(x + dx + off * (1 - share), y)).join(" ");
  });
  return [slab, ...balls].join(" ");
}

/** One ground's bubbles, all at the same height: clear, or a cloud from its base up. */
function Bubbles({ at, bubble, height }: { at: readonly number[]; bubble: Bubble; height: number }) {
  const [base, now] = [skyY(bubble.base_m), skyY(height)];
  return (
    <g>
      {at.map((x) => (
        <g key={x}>
          <path d={`M${x},${SKY.ground} V${now}`} stroke={PAINT.air} strokeOpacity={0.6} strokeDasharray="2 5" />
          {bubble.cloudy ? (
            <path data-testid="cloud" d={cloudPath(x, base, now)} fill={PAINT.white} />
          ) : (
            <circle data-testid="bubble" cx={x} cy={now} r={10} fill={PAINT.air} fillOpacity={0.55} />
          )}
        </g>
      ))}
    </g>
  );
}

/** Fields and a lake, their bubbles on the way up, and the height where each ground's clouds begin. */
export function SkyView({ setup, shown }: { setup: Setup; shown: CloudformFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.cloudform.scene.${key}`, values);
  const metres = (value: number) => `${formatNumber(value, 0, locale)}${NBSP}m`;
  const middle = { land: (SKY.left + SKY.shore) / 2, lake: (SKY.shore + SKY.width) / 2 };
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.cloudform.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SKY.width} height={SKY.height} fill={PAINT.sky} />
      {KM.map((km) => (
        <g key={km}>
          <path d={`M${SKY.left},${skyY(1000 * km)} H${SKY.width}`} stroke={PAINT.white} strokeOpacity={0.15} />
          <text
            x={SKY.left - 6}
            y={skyY(1000 * km) + (km === 0 ? -3 : 4)}
            fontSize={13}
            textAnchor="end"
            fill={PAINT.white}
          >
            {km === 5 ? `5${NBSP}km` : km}
          </text>
        </g>
      ))}
      <Bubbles at={FIELDS} bubble={shown.land} height={setup.height_m} />
      <Bubbles at={LAKE} bubble={shown.lake} height={setup.height_m} />
      <rect y={SKY.ground} width={SKY.shore} height={SKY.height - SKY.ground} fill={PAINT.field} />
      <rect
        x={SKY.shore}
        y={SKY.ground}
        width={SKY.width - SKY.shore}
        height={SKY.height - SKY.ground}
        fill={PAINT.lake}
      />
      <g stroke={PAINT.air} strokeWidth={2} strokeDasharray="7 4">
        <path data-testid="base-land" d={`M${SKY.left},${skyY(shown.land.base_m)} H${SKY.shore}`} />
        <path data-testid="base-lake" d={`M${SKY.shore},${skyY(shown.lake.base_m)} H${SKY.width}`} />
      </g>
      <g fontSize={13} textAnchor="middle" fill={PAINT.white}>
        <text x={middle.land} y={286}>
          {s("fields")}
        </text>
        <text x={middle.lake} y={286}>
          {s("lake")}
        </text>
        <g fontWeight={600}>
          <text x={middle.land} y={22}>
            {s("base", { height: metres(shown.land.base_m) })}
          </text>
          <text x={middle.lake} y={22}>
            {s("base", { height: metres(shown.lake.base_m) })}
          </text>
        </g>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 288, left: 48, right: 344, top: 42, foot: 236 } as const;
const chartY = (metres: number) => CHART.foot - (metres / HEIGHT_M[1]) * (CHART.foot - CHART.top);
const DEW_DASH = "7 4";
/** Where the legend's entries stand. */
const LEGEND_X = [12, 134, 284] as const;

/** Temperature and dew point of the bubbles against height: they close in on each other, and where they meet the cloud begins. */
export function CrossingChart({ setup, shown }: { setup: Setup; shown: CloudformFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.cloudform.chart.${key}`);
  const land = course(setup, "land");
  const lake = setup.lake_k > 0 ? course(setup, "lake") : null;
  const coldest = 10 * Math.floor(Math.min(...land.map((l) => l.dew_c)) / 10);
  const warmest = 10 * Math.ceil(setup.temp_c / 10);
  const x = (c: number) => CHART.left + ((c - coldest) / (warmest - coldest)) * (CHART.right - CHART.left);
  const line = (levels: readonly Level[], what: "temp_c" | "dew_c") =>
    levels.map((l) => `${x(l[what]).toFixed(1)},${chartY(l.height_m).toFixed(1)}`).join(" ");
  const below = (levels: readonly Level[], base: number) => levels.filter((l) => l.height_m <= base);
  const above = (levels: readonly Level[], base: number) => levels.filter((l) => l.height_m >= base);
  const degrees = Array.from({ length: (warmest - coldest) / 10 + 1 }, (_, i) => coldest + 10 * i);
  const legend = [
    { text: w("temp"), stroke: hue(1), dash: undefined },
    { text: w("dew"), stroke: hue(0), dash: DEW_DASH },
    ...(lake ? [{ text: w("lake"), stroke: hue(2), dash: undefined }] : []),
  ];
  const now = chartY(setup.height_m);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cloudform.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        {KM.map((km) => (
          <g key={km}>
            <path
              d={`M${CHART.left},${chartY(1000 * km)} H${CHART.right}`}
              stroke="currentColor"
              strokeOpacity={km === 0 ? 1 : 0.2}
            />
            <text x={CHART.left - 6} y={chartY(1000 * km) + 4} textAnchor="end">
              {km === 5 ? `5${NBSP}km` : km}
            </text>
          </g>
        ))}
        {degrees.map((c) => (
          <g key={c}>
            <path d={`M${x(c)},${CHART.foot} v5`} stroke="currentColor" />
            <text x={x(c)} y={CHART.foot + 19} textAnchor="middle">
              {formatNumber(c, 0, locale)}
            </text>
          </g>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle">
          {w("axis")}
        </text>
        {legend.map(({ text, stroke, dash }, i) => (
          <g key={LEGEND_X[i]}>
            <path d={`M${LEGEND_X[i]},16 h24`} stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
            <text x={LEGEND_X[i] + 31} y={20}>
              {text}
            </text>
          </g>
        ))}
      </g>
      <path
        data-testid="crossing"
        d={`M${CHART.left},${chartY(shown.land.base_m)} H${CHART.right}`}
        stroke="var(--text-primary)"
        strokeDasharray="2 4"
      />
      <g fill="none" strokeWidth={3}>
        {lake && (
          <g data-testid="lake-lines" stroke={hue(2)} strokeWidth={2}>
            <polyline points={line(below(lake, shown.lake.base_m), "dew_c")} strokeDasharray={DEW_DASH} />
            <polyline points={line(above(lake, shown.lake.base_m), "temp_c")} />
          </g>
        )}
        <polyline points={line(land, "temp_c")} stroke={hue(1)} />
        <polyline points={line(below(land, shown.land.base_m), "dew_c")} stroke={hue(0)} strokeDasharray={DEW_DASH} />
      </g>
      <circle cx={x(shown.land.temp_c)} cy={now} r={5} fill={hue(1)} stroke="var(--bg-surface-2)" />
      {!shown.land.cloudy && (
        <circle cx={x(shown.land.dew_c)} cy={now} r={5} fill={hue(0)} stroke="var(--bg-surface-2)" />
      )}
    </svg>
  );
}
