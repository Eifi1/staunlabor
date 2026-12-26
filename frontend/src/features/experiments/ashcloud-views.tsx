/**
 * The drawings of the page on the column that stays up: `SceneView` (the column over its volcano, or the fountain that falls back),
 * `DensityView` (how heavy the column is beside the air, over the height) and `HeightView` (how high columns get over how much comes
 * out). Every number drawn is the port's (`simulate/ashcloud.ts`). The page (`ashcloud-page.tsx`) holds the state and the play,
 * `ashcloud-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RATE_KG_S, climb, usualHeightM, type AshcloudFigures, type Moment } from "./simulate/ashcloud";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of what is heavier than the air, of what is lighter, and of the measured average. */
const HUES = { heavy: 0, light: 2, average: 1 } as const;

/** The scene in its own units: as wide as high to scale, the ground at the vent, the slopes below it. */
const SCENE = { width: 360, height: 276, middle: 200, ground: 240, tall: 214, axis: 38, slope: 80 } as const;
/** The heights the scene can show, km: the smallest that holds the column. */
const SCALES_KM = [0.5, 1, 2, 5, 10, 20, 40, 80] as const;
const STRATOSPHERE_KM = 11;
/** The umbrella's half width, only hinted at, and the thinnest column, in the scene's units. */
const UMBRELLA = 75;
const THINNEST = 2;

/** Up to here the column is drawn by its computed width; above, the umbrella or the fountain's head. */
function bodyTop(shown: AshcloudFigures): number {
  return shown.level_m ?? 0.6 * shown.top_m;
}

/** The front's place on the climb `t_s` after the start. */
function frontAt(moments: readonly Moment[], t_s: number): number {
  const next = moments.findIndex((moment) => moment.t_s >= t_s);
  if (next === 0) return 0;
  if (next < 0) return moments[moments.length - 1].height_m;
  const [a, b] = [moments[next - 1], moments[next]];
  return a.height_m + ((t_s - a.t_s) / (b.t_s - a.t_s)) * (b.height_m - a.height_m);
}

/** The column's radius at a height, m. */
function radiusAt(moments: readonly Moment[], height_m: number): number {
  return (moments.find((moment) => moment.height_m >= height_m) ?? moments[moments.length - 1]).radius_m;
}

/** Both edges of the column between two heights, and the billows along them. */
function columnShape(moments: readonly Moment[], from_m: number, to_m: number, unit: number) {
  const wide = (m: number) => Math.max(THINNEST, m * unit);
  const y = (m: number) => SCENE.ground - m * unit;
  const inside = moments.filter(({ height_m }) => height_m > from_m && height_m < to_m);
  const edge = [
    [from_m, radiusAt(moments, from_m)],
    ...inside.map((moment) => [moment.height_m, moment.radius_m]),
    [to_m, radiusAt(moments, to_m)],
  ];
  const side = (sign: number) =>
    edge.map(([h, r]) => `${(SCENE.middle + sign * wide(r)).toFixed(1)},${y(h).toFixed(1)}`);
  const billows: { x: number; y: number; r: number }[] = [];
  let at = from_m;
  while (at < to_m) {
    const r = wide(radiusAt(moments, at));
    const sign = billows.length % 2 === 0 ? 1 : -1;
    billows.push({ x: SCENE.middle + sign * 0.85 * r, y: y(at), r: 0.4 * r });
    at += (0.5 * r) / unit;
  }
  return { points: [...side(-1), ...side(1).reverse()].join(" "), billows };
}

function ColumnPart({
  moments,
  from_m,
  to_m,
  unit,
  colour,
}: {
  moments: readonly Moment[];
  from_m: number;
  to_m: number;
  unit: number;
  colour: string;
}) {
  const { points, billows } = useMemo(() => columnShape(moments, from_m, to_m, unit), [moments, from_m, to_m, unit]);
  return (
    <g fill={colour}>
      <polygon points={points} />
      {billows.map((billow, k) => (
        <circle key={k} cx={billow.x.toFixed(1)} cy={billow.y.toFixed(1)} r={billow.r.toFixed(1)} />
      ))}
    </g>
  );
}

/** What runs down both slopes once the fountain has reached its top: `share` of the way. */
function Flows({ crater, share, colour }: { crater: number; share: number; colour: string }) {
  const depth = SCENE.height - SCENE.ground - 8;
  return [-1, 1].map((sign) => (
    <line
      key={sign}
      x1={SCENE.middle + sign * crater}
      y1={SCENE.ground - 2}
      x2={(SCENE.middle + sign * (crater + share * SCENE.slope * 0.9)).toFixed(1)}
      y2={(SCENE.ground - 2 + share * depth * 0.9).toFixed(1)}
      stroke={colour}
      strokeWidth={11}
      strokeLinecap="round"
    />
  ));
}

/** How long the picture runs, s: the climb, and for a fountain as long again and half for what runs down. */
export function spanOf(shown: AshcloudFigures): number {
  return shown.rises ? shown.top_s : 2.5 * shown.top_s;
}

function Scale({ most_km }: { most_km: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const y = (km: number) => SCENE.ground - (km / most_km) * SCENE.tall;
  return (
    <g fontSize={12} className="fill-current">
      <path d={`M${SCENE.axis},${y(most_km)} V${SCENE.ground}`} fill="none" stroke="currentColor" />
      {[0, most_km / 2, most_km].map((km) => (
        <g key={km}>
          <line x1={SCENE.axis - 4} x2={SCENE.axis} y1={y(km)} y2={y(km)} stroke="currentColor" />
          <text x={SCENE.axis - 7} y={y(km) + 4} textAnchor="end">
            {formatNumber(km, Number.isInteger(km) ? 0 : km < 0.5 ? 2 : 1, locale)}
          </text>
        </g>
      ))}
      <text x={8} y={14}>
        km
      </text>
      {most_km > STRATOSPHERE_KM && (
        <g>
          <line
            x1={SCENE.axis}
            x2={SCENE.width - 8}
            y1={y(STRATOSPHERE_KM)}
            y2={y(STRATOSPHERE_KM)}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
          <text x={SCENE.axis + 5} y={y(STRATOSPHERE_KM) + 14} fontSize={11}>
            {`↑ ${t("experiments.ashcloud.chart.stratosphere")}`}
          </text>
        </g>
      )}
    </g>
  );
}

/** The column `t_s` after the start, to scale but for the umbrella; or the fountain and what runs down from it. */
export function SceneView({
  moments,
  shown,
  t_s,
}: {
  moments: readonly Moment[];
  shown: AshcloudFigures;
  t_s: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const cap = bodyTop(shown);
  const needed = Math.max(1.12 * shown.top_m, 2.5 * radiusAt(moments, cap)) / 1000;
  const most = SCALES_KM.find((km) => km >= needed) ?? SCALES_KM[SCALES_KM.length - 1];
  const unit = SCENE.tall / (1000 * most);
  const front = frontAt(moments, t_s);
  const crater = Math.max(3, (shown.vent_m / 2) * unit);
  // The head: as wide as the column under it, flattening into the umbrella above the height where it weighs as much as the air.
  const above = Math.max(0, front - cap) / Math.max(1, shown.top_m - cap);
  const under = Math.max(THINNEST, radiusAt(moments, Math.min(front, cap)) * unit);
  const widest = shown.rises ? Math.max(UMBRELLA, 1.5 * under) : 1.3 * under;
  const head = {
    rx: 1.2 * under + above * (widest - 1.2 * under),
    ry: Math.max(1.5, front > cap ? ((front - cap) * unit) / 2 + 2 : Math.min(0.5 * under, (front * unit) / 2)),
  };
  const body = front > cap ? cap : Math.max(0, front - head.ry / unit);
  const lift = Math.min(body, shown.lift_m ?? Infinity);
  const colour = hue(shown.lift_m !== null && front > shown.lift_m ? HUES.light : HUES.heavy);
  const down = shown.rises ? 0 : Math.max(0, (t_s - shown.top_s) / (1.5 * shown.top_s));
  const km = front / 1000;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ashcloud.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Scale most_km={most} />
      <path
        d={`M${SCENE.middle - crater},${SCENE.ground} H${SCENE.middle + crater} l${SCENE.slope},${SCENE.height - SCENE.ground} H${SCENE.middle - crater - SCENE.slope} Z`}
        className="fill-current"
        fillOpacity={0.55}
      />
      {front > 0 && (
        <g>
          <ellipse
            cx={SCENE.middle}
            cy={(SCENE.ground - front * unit + head.ry).toFixed(1)}
            rx={head.rx.toFixed(1)}
            ry={head.ry.toFixed(1)}
            fill={colour}
          />
          <ColumnPart moments={moments} from_m={0} to_m={lift} unit={unit} colour={hue(HUES.heavy)} />
          {body > lift && (
            <ColumnPart moments={moments} from_m={lift} to_m={body} unit={unit} colour={hue(HUES.light)} />
          )}
        </g>
      )}
      {down > 0 && <Flows crater={crater} share={Math.min(1, down)} colour={hue(HUES.heavy)} />}
      <g fontSize={13} textAnchor="end" className="fill-current">
        <text x={350} y={18}>
          {km < 1
            ? `${formatNumber(Math.round(front / 10) * 10, 0, locale)}${NBSP}m`
            : `${formatNumber(km, 1, locale)}${NBSP}km`}
        </text>
        <text x={350} y={35}>
          {`${formatNumber(Math.min(t_s, shown.top_s), 0, locale)}${NBSP}s`}
        </text>
      </g>
    </svg>
  );
}

/** The density's chart: both axes by powers, the height from 1 m to 100 km. */
const CHART = { width: 360, height: 214, left: 40, right: 346, top: 28, base: 172 } as const;
const HEIGHTS_M = [1, 1e5] as const;
const RATIOS = [0.4, 20] as const;
const share = (v: number, [low, high]: readonly [number, number]) => Math.log(v / low) / Math.log(high / low);
const chartX = (m: number) => CHART.left + share(Math.max(m, HEIGHTS_M[0]), HEIGHTS_M) * (CHART.right - CHART.left);
const chartY = (ratio: number) => CHART.base - share(ratio, RATIOS) * (CHART.base - CHART.top);

/** How heavy the column is beside the air next to it, over the height; the dot goes up with the front. */
export function DensityView({ moments, t_s }: { moments: readonly Moment[]; t_s: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const line = useMemo(
    () => moments.map(({ height_m, ratio }) => `${chartX(height_m).toFixed(1)},${chartY(ratio).toFixed(1)}`).join(" "),
    [moments],
  );
  const front = frontAt(moments, t_s);
  const ratio = (moments.find(({ height_m }) => height_m >= front) ?? moments[moments.length - 1]).ratio;
  const heightLabel = (m: number) =>
    m < 1000 ? `${formatNumber(m, 0, locale)}${NBSP}m` : `${formatNumber(m / 1000, 0, locale)}${NBSP}km`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ashcloud.view_density")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={chartY(1)}
        width={CHART.right - CHART.left}
        height={CHART.base - chartY(1)}
        fill={hue(HUES.light)}
        fillOpacity={0.18}
      />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.ashcloud.chart.density")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.ashcloud.chart.height")}
        </text>
        {[0.5, 1, 2, 5, 10, 20].map((value) => (
          <text key={value} x={CHART.left - 6} y={chartY(value) + 4} textAnchor="end">
            {formatNumber(value, value < 1 ? 1 : 0, locale)}
          </text>
        ))}
        {[1, 10, 100, 1000, 10_000].map((m) => (
          <text key={m} x={chartX(m)} y={CHART.base + 16} textAnchor="middle">
            {heightLabel(m)}
          </text>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={chartY(1)}
        y2={chartY(1)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={line} fill="none" stroke={hue(HUES.heavy)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={chartX(front)} cy={chartY(ratio)} r={5} fill={hue(HUES.heavy)} stroke="var(--bg-surface-2)" />
    </svg>
  );
}

/** The trick's chart: tonnes a second by powers, the height evenly. */
const TRICK = { width: 360, height: 252, left: 34, right: 344, top: 28, base: 208, most_km: 50 } as const;
/** Points of a curve to one power of ten. */
const POINTS = 12;
const trickX = (rate: number) => TRICK.left + share(rate, RATE_KG_S) * (TRICK.right - TRICK.left);
const trickY = (m: number) => TRICK.base - (m / 1000 / TRICK.most_km) * (TRICK.base - TRICK.top);
const trickPoint = (rate: number, m: number) => `${trickX(rate).toFixed(1)},${trickY(m).toFixed(1)}`;

/** The heights over the rate for jets as at the page's start, by their speed: those that rise, and those that fall back. */
function reach(speed: number) {
  const rates = Array.from({ length: 5 * POINTS + 1 }, (_, k) =>
    Math.min(RATE_KG_S[1], RATE_KG_S[0] * 10 ** (k / POINTS)),
  );
  const columns = rates.map((rate) => {
    const moments = climb({ rate_kg_s: rate, speed_m_s: speed, gas_pct: 4, heat_c: 850 });
    const point = trickPoint(rate, moments[moments.length - 1].height_m);
    return { rises: moments.some((moment) => moment.ratio < 1), point };
  });
  const line = (rises: boolean) => columns.filter((column) => column.rises === rises).map((column) => column.point);
  return { up: line(true), down: line(false) };
}

const usual = (rate: number) => trickPoint(rate, usualHeightM(rate));

/** How high a column gets over how much comes out: a fast jet, a slow one that falls back at some point, and the average measured. */
export function HeightView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => ({ fast: reach(350), slow: reach(100) }), []);
  const average = Array.from({ length: 41 }, (_, k) => usual(RATE_KG_S[0] * 10 ** (k / 8))).join(" ");
  /** The slow jet's line lies broad and pale under the fast one's: up to its fall they nearly coincide. */
  const slow = { stroke: hue(HUES.heavy), strokeWidth: 6, strokeOpacity: 0.5 };
  const legend = [
    { key: "fast", stroke: hue(HUES.light), strokeWidth: 2.5, at: 46 },
    { key: "slow", ...slow, at: 63 },
    { key: "average", stroke: hue(HUES.average), strokeWidth: 2, strokeDasharray: "6 4", at: 80 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ashcloud.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.ashcloud.chart.reach")}
        </text>
        <text x={TRICK.right} y={TRICK.height - 8} textAnchor="end">
          {t("experiments.ashcloud.chart.rate")}
        </text>
        {[0, 10, 20, 30, 40, 50].map((km) => (
          <text key={km} x={TRICK.left - 6} y={trickY(1000 * km) + 4} textAnchor="end">
            {km}
          </text>
        ))}
        {[1e4, 1e5, 1e6, 1e7, 1e8].map((rate, k) => (
          <text key={rate} x={trickX(rate)} y={TRICK.base + 16} textAnchor={k === 0 ? "start" : "middle"}>
            {formatNumber(rate / 1000, 0, locale)}
          </text>
        ))}
        {legend.map(({ key, at, ...line }) => (
          <g key={key}>
            <line x1={46} x2={70} y1={at - 4} y2={at - 4} {...line} />
            <text x={76} y={at}>
              {t(`experiments.ashcloud.chart.${key}`)}
            </text>
          </g>
        ))}
      </g>
      <path d={`M${TRICK.left},${TRICK.top} V${TRICK.base} H${TRICK.right}`} fill="none" stroke="currentColor" />
      <g fill="none" strokeLinejoin="round">
        <polyline points={average} stroke={hue(HUES.average)} strokeWidth={2} strokeDasharray="6 4" />
        <polyline points={curves.slow.up.join(" ")} {...slow} />
        <polyline points={curves.slow.down.join(" ")} {...slow} />
        {/* The fall from the last column that rises to the first that does not. */}
        <polyline
          points={`${curves.slow.up[curves.slow.up.length - 1]} ${curves.slow.down[0]}`}
          stroke={hue(HUES.heavy)}
          strokeWidth={2}
          strokeDasharray="2 4"
        />
        <polyline points={curves.fast.up.join(" ")} stroke={hue(HUES.light)} strokeWidth={2.5} />
      </g>
    </svg>
  );
}
