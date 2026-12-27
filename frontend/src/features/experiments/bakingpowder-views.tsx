/**
 * The drawings of the page on what makes a cake rise: `CakeView` (the tin in section and one bubble with what fills it),
 * `CourseView` (the cake's volume on the way up and down again) and `GasView` (a teaspoon's gas with and without steam).
 *
 * Apart from `bakingpowder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `bakingpowder-sections.tsx` the text below it. Every number drawn is the port's (`simulate/bakingpowder.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, HOTTEST_C, ROOM_C, type BakingpowderFigures, type Cake } from "./simulate/bakingpowder";
import { STAGE, VIEW_FRAME } from "./stage";

/** The cake's own looks, the same by day and night: batter, crumb, crust, and the bubbles in them. */
const BATTER = "#ecd9a4";
const CRUMB = "#dcb068";
const CRUST = "#8f5a2b";
const HOLES = "#fff7e2";
/** The chart hues of what fills a bubble. */
const CO2_HUE = 1;
const STEAM_HUE = 2;
const AIR_HUE = 3;

/** The scene in its own units: the tin in section, px a litre, and the bubble drawn large. */
const SCENE = { width: 420, height: 304 };
const TIN = { left: 28, right: 238, base: 250, rim: 158, perL: 46 };
const LENS = { x: 330, y: 130, most: 62, mostMl: 3710 };
const LEGEND = { x: 276, y: 222, step: 21 };
const DOME = 8;
const DOTS = 48;

/** The bubbles' places in the cake, shares of its width and height, scattered once by two irrational steps. */
const PLACES = Array.from({ length: DOTS }, (_, k) => [(k * 0.7548776662 + 0.37) % 1, (k * 0.5698402909 + 0.21) % 1]);

/** A slice of the bubble from share `from` to share `to`, clockwise from the top. */
function slice(r: number, from: number, to: number): string {
  const at = (share: number) => {
    const a = 2 * Math.PI * share;
    return `${(LENS.x + r * Math.sin(a)).toFixed(2)},${(LENS.y - r * Math.cos(a)).toFixed(2)}`;
  };
  return `M${LENS.x},${LENS.y} L${at(from)} A${r},${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(to)} Z`;
}

/** One bubble, drawn large: carbon dioxide, steam and air as slices, and the three in words. */
function Lens({ shown }: { shown: BakingpowderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.bakingpowder.cake.${key}`);
  const r = LENS.most * Math.cbrt(shown.gas_ml / LENS.mostMl);
  const parts = [
    { key: "co2", share: shown.co2_share, fill: hue(CO2_HUE) },
    { key: "steam", share: shown.steam_share, fill: hue(STEAM_HUE) },
    { key: "air", share: Math.max(0, 1 - shown.co2_share - shown.steam_share), fill: hue(AIR_HUE) },
  ];
  const starts = [0, shown.co2_share, shown.co2_share + shown.steam_share];
  const none = shown.gas_ml === 0;
  return (
    <g>
      <text x={LENS.x} y={48} fontSize={13} textAnchor="middle" className="fill-current">
        {words(none ? "no_bubble" : "bubble")}
      </text>
      {!none &&
        parts.map(({ key, share, fill }, i) => (
          <g key={key}>
            {share > 1e-6 && (
              <path
                d={slice(r, starts[i], Math.min(1, starts[i] + share))}
                fill={fill}
                stroke="var(--bg-surface-2)"
                strokeWidth={1}
              />
            )}
            <rect x={LEGEND.x} y={LEGEND.y + i * LEGEND.step - 11} width={12} height={12} rx={2} fill={fill} />
            <text x={LEGEND.x + 19} y={LEGEND.y + i * LEGEND.step} fontSize={13} className="fill-current">
              {`${words(key)} ${formatNumber(100 * share, 0, locale)} %`}
            </text>
          </g>
        ))}
    </g>
  );
}

/** The oven's heat under the tin, or the table it stands on once it is out. */
function Below({ out }: { out: boolean }) {
  const { left, right, base } = TIN;
  if (out) {
    return <line x1={left - 14} x2={right + 14} y1={base + 6} y2={base + 6} stroke="currentColor" strokeWidth={4} />;
  }
  return (
    <g stroke="#d9572b" strokeWidth={2.5} fill="none" strokeLinecap="round">
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${left + 14 + i * 50},${base + 14} q8,-9 16,0 t16,0`} />
      ))}
    </g>
  );
}

/**
 * The tin in section. The cake is as high as its volume makes it in this tin, over the rim too; its bubbles are always as many, and
 * larger the more gas there is. Set crumb is darker and has a crust. Beside it one bubble and what fills it.
 */
export function CakeView({ shown, tC, out }: { shown: BakingpowderFigures; tC: number; out: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, base, rim, perL } = TIN;
  const top = base - (shown.cake_ml / 1000) * perL;
  const r = 1.35 * Math.cbrt(shown.gas_ml / 20);
  const inset = r + 3;
  const body = `M${left},${base} V${top.toFixed(2)} Q${(left + right) / 2},${(top - 2 * DOME).toFixed(2)} ${right},${top.toFixed(2)} V${base} Z`;
  const crust = `M${left},${top.toFixed(2)} Q${(left + right) / 2},${(top - 2 * DOME).toFixed(2)} ${right},${top.toFixed(2)}`;
  const where = t(`experiments.bakingpowder.cake.${out ? "out" : "oven"}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bakingpowder.view_cake")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={body} fill={shown.is_set ? CRUMB : BATTER} />
      {shown.is_set && <path d={crust} fill="none" stroke={CRUST} strokeWidth={5} />}
      {shown.gas_ml > 0 &&
        PLACES.map(([u, v], k) => (
          <circle
            key={k}
            cx={left + inset + u * (right - left - 2 * inset)}
            cy={base - inset - v * Math.max(0, base - top - 2 * inset)}
            r={r}
            fill={HOLES}
            stroke={CRUST}
            strokeOpacity={0.35}
          />
        ))}
      <path d={`M${left},${rim} V${base} H${right} V${rim}`} fill="none" stroke="currentColor" strokeWidth={4} />
      <Below out={out} />
      <g fontSize={15} textAnchor="middle" className="fill-current">
        <text x={(left + right) / 2} y={24}>
          {`${where}, ${formatNumber(tC, 0, locale)} °C`}
        </text>
        <text x={(left + right) / 2} y={291} fontWeight={600}>
          {`${formatNumber(shown.cake_ml / 1000, 2, locale)} L`}
        </text>
      </g>
      <Lens shown={shown} />
    </svg>
  );
}

/** The charts' frame in its own units. */
const CHART = { width: 360, height: 204, left: 42, right: 340, top: 26, base: 170 };

type Point = readonly [number, number];

/** The frame of a chart over the temperature: its axes, its ticks, litres up and degrees to the right. */
function Frame({
  x,
  y,
  degrees,
  litres,
}: {
  x: Scale;
  y: Scale;
  degrees: readonly number[];
  litres: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const digits = litres[1] < 0.5 ? 2 : 1;
  return (
    <g fontSize={12} className="fill-current">
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {degrees.map((degree, i) => (
        <g key={degree}>
          <line x1={x(degree)} x2={x(degree)} y1={base} y2={base + 5} stroke="currentColor" />
          <text x={x(degree)} y={base + 19} textAnchor="middle">
            {i === degrees.length - 1 ? `${degree} °C` : degree}
          </text>
        </g>
      ))}
      {litres.map((litre) => (
        <g key={litre}>
          <line x1={left - 4} x2={left} y1={y(litre)} y2={y(litre)} stroke="currentColor" />
          <text x={left - 7} y={y(litre) + 4} textAnchor="end">
            {formatNumber(litre, digits, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={13}>
        {t("experiments.bakingpowder.course.litres")}
      </text>
    </g>
  );
}

type Scale = (value: number) => number;

/** A scale from `from`…`to` onto the chart's `start`…`end`. */
const scale =
  (from: number, to: number, start: number, end: number): Scale =>
  (value) =>
    start + ((value - from) / (to - from)) * (end - start);

const line = (points: readonly Point[], x: Scale, y: Scale) =>
  points.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join(" ");

/** The degrees from `from` to `to`, a point each, the ends themselves among them. */
function degreesBetween(from: number, to: number): number[] {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from)));
  return Array.from({ length: steps + 1 }, (_, i) => (i === steps ? to : from + ((to - from) * i) / steps));
}

/** The cake's volume over its temperature: thin what the oven would make of it, thick the way it went, up and down again. */
export function CourseView({ cake, peakC, tC }: { cake: Cake; peakC: number; tC: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const litresAt = (peak: number, at: number) => figures(cake, peak, at).cake_ml / 1000;
  const heating = (to: number): Point[] => degreesBetween(ROOM_C, to).map((c) => [c, litresAt(c, c)]);
  const most = litresAt(HOTTEST_C, HOTTEST_C);
  const step = most > 2.4 ? 1 : most > 1.1 ? 0.5 : 0.25;
  const x = scale(ROOM_C, 100, left, right - 16);
  const y = scale(0, most * 1.06, base, top);
  const litres = Array.from({ length: Math.floor((most * 1.06) / step) + 1 }, (_, i) => i * step);
  const cooling: Point[] = degreesBetween(peakC, tC).map((c) => [c, litresAt(peakC, Math.min(c, peakC))]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bakingpowder.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame x={x} y={y} degrees={[20, 40, 60, 80, 100]} litres={litres} />
      <line
        x1={x(cake.set_c)}
        x2={x(cake.set_c)}
        y1={top}
        y2={base}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <text x={x(cake.set_c) - 5} y={base - 8} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.bakingpowder.course.sets")}
      </text>
      <polyline points={line(heating(HOTTEST_C), x, y)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <polyline points={line(heating(peakC), x, y)} fill="none" stroke={hue(STEAM_HUE)} strokeWidth={3} />
      {tC < peakC && <polyline points={line(cooling, x, y)} fill="none" stroke={hue(CO2_HUE)} strokeWidth={3} />}
      <circle cx={x(tC)} cy={y(litresAt(peakC, tC))} r={6} className="fill-current" />
    </svg>
  );
}

/** A teaspoon's gas, all of it made cold and no air beaten in, in a batter that would set at 90 °C; read off at 85. */
const SPOON: Cake = { powder_g: 4.6, kind: "tartar", air_ml: 0, escaped: 0, set_c: 90 };
const READ_C = 85;

/** The gas of a teaspoon of powder over the temperature: dry, and with the steam that joins it. */
export function GasView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.bakingpowder.gas.${key}`);
  const x = scale(ROOM_C, 90, CHART.left, CHART.right - 20);
  const y = scale(0, 1.7, CHART.base, CHART.top);
  const gas = degreesBetween(ROOM_C, 90).map((c) => ({ c, ...figures(SPOON, c, c) }));
  const read = figures(SPOON, READ_C, READ_C);
  const litre = (ml: number) => `${formatNumber(ml / 1000, 2, locale)} L`;
  const curves = [
    { key: "moist", hue: STEAM_HUE, points: gas.map(({ c, gas_ml }): Point => [c, gas_ml / 1000]), ml: read.gas_ml },
    { key: "dry", hue: CO2_HUE, points: gas.map(({ c, dry_ml }): Point => [c, dry_ml / 1000]), ml: read.dry_ml },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bakingpowder.view_gas")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame x={x} y={y} degrees={[20, 40, 60, 80]} litres={[0, 0.5, 1, 1.5]} />
      {curves.map((curve) => (
        <g key={curve.key}>
          <polyline points={line(curve.points, x, y)} fill="none" stroke={hue(curve.hue)} strokeWidth={3} />
          <circle cx={x(READ_C)} cy={y(curve.ml / 1000)} r={5} fill={hue(curve.hue)} />
        </g>
      ))}
      <g fontSize={13} textAnchor="end" className="fill-current">
        <text x={x(READ_C) - 11} y={y(read.gas_ml / 1000) + 1}>
          {`${words("moist")} ${litre(read.gas_ml)}`}
        </text>
        <text x={x(READ_C) + 4} y={y(read.dry_ml / 1000) + 20}>
          {`${words("dry")} ${litre(read.dry_ml)}`}
        </text>
      </g>
    </svg>
  );
}
