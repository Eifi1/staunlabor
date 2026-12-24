/**
 * The drawings of why the earth does not freeze: `SceneView` (the radiation
 * through a square metre of the earth beside the ground's temperature over the
 * years since the last change) and `TrickView` (the ground in balance over the
 * share the air absorbs), with the moment they show (`nowOf`).
 *
 * Apart from `greenhouse-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `greenhouse-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/greenhouse.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ABSORBED,
  KELVIN,
  START_RANGE,
  airK,
  emissivity,
  flows,
  surfaceK,
  type Course,
  type Planet,
} from "./simulate/greenhouse";
import { STAGE, VIEW_FRAME } from "./stage";

/** The course at `year`, between its samples on a straight line, kelvins. */
export function nowOf(course: Course, year: number): number {
  const last = course.year.length - 1;
  const span = course.year[last];
  const at = Math.min(last, Math.max(0, (year / span) * last));
  const i = Math.min(last - 1, Math.floor(at));
  const w = at - i;
  return course.surface_k[i] + w * (course.surface_k[i + 1] - course.surface_k[i]);
}

/** The physical colours: sunlight, the ground's infrared, the air's. */
const SUN = "#f59e0b";
const GROUND_IR = "#dc2626";
const AIR_IR = "#ea580c";
/** The scene in its own units: the column of arrows on the left, the chart on the right. */
const SCENE = { width: 440, height: 270, top: 14, layer: 104, layerFoot: 136, ground: 226, chartLeft: 290 };
const CHART = { left: 290, right: 428, top: 26, foot: 214 };
/** Pixels for a W/m², the widest arrow the page's sliders make (800 W/m²) 30 px. */
const PX_W = 30 / 800;
const MOST_PX = 32;

const kelvinsToC = (k: number) => k - KELVIN;

/** An arrow from `y0` to `y1` at `x`, its shaft `flux` W/m² wide, its head a little wider. */
function Arrow({ x, y0, y1, flux, color }: { x: number; y0: number; y1: number; flux: number; color: string }) {
  const w = Math.min(MOST_PX, Math.max(0.8, flux * PX_W));
  const dir = Math.sign(y1 - y0);
  const head = Math.min(9, Math.abs(y1 - y0) / 2);
  const neck = y1 - dir * head;
  const half = w / 2;
  const wing = half + 3;
  const points = [
    [x - half, y0],
    [x + half, y0],
    [x + half, neck],
    [x + wing, neck],
    [x, y1],
    [x - wing, neck],
    [x - half, neck],
  ];
  return <polygon points={points.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ")} fill={color} />;
}

/** A flux's number beside its arrow, W/m². */
function Label({
  x,
  y,
  value,
  color,
  anchor = "start",
}: {
  x: number;
  y: number;
  value: number;
  color: string;
  anchor?: "start" | "end";
}) {
  const locale = useLocale();
  return (
    <text x={x} y={y} fontSize={9} textAnchor={anchor} fill={color}>
      {formatNumber(value, 0, locale)}
    </text>
  );
}

/** The radiation through a square metre: sunlight in and back, the ground's infrared, the layer's both ways. */
function BudgetView({ planet, surface }: { planet: Planet; surface: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = flows(planet, Math.min(START_RANGE[1], Math.max(START_RANGE[0], surface)));
  const s = SCENE;
  const layerOpacity = 0.12 + 0.5 * emissivity(planet);
  return (
    <g>
      <text x={6} y={s.top - 2} fontSize={9} className="fill-current">
        {t("experiments.greenhouse.scene.space")}
      </text>
      <rect
        x={4}
        y={s.layer}
        width={262}
        height={s.layerFoot - s.layer}
        fill={AIR_IR}
        fillOpacity={layerOpacity * 0.35}
      />
      <text x={262} y={s.layer + 12} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.greenhouse.scene.air", { t: formatNumber(kelvinsToC(airK(surface)), 1, locale) })}
      </text>
      <rect x={4} y={s.ground} width={262} height={14} fill="#0e7490" fillOpacity={0.45} />
      <text x={262} y={s.ground + 26} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.greenhouse.scene.ground")}
      </text>
      <Arrow x={34} y0={s.top + 6} y1={s.ground} flux={f.sun} color={SUN} />
      <Label x={46} y={s.top + 18} value={f.sun} color={SUN} />
      <Arrow x={72} y0={s.ground} y1={s.top + 6} flux={f.reflected} color={SUN} />
      <Label x={80} y={s.top + 30} value={f.reflected} color={SUN} />
      <Arrow x={124} y0={s.ground} y1={s.layerFoot} flux={f.ground} color={GROUND_IR} />
      <Label x={142} y={s.ground - 30} value={f.ground} color={GROUND_IR} />
      <Arrow x={124} y0={s.layer} y1={s.top + 6} flux={f.window} color={GROUND_IR} />
      <Label x={134} y={s.top + 30} value={f.window} color={GROUND_IR} />
      <Arrow x={196} y0={s.layer} y1={s.top + 6} flux={f.air} color={AIR_IR} />
      <Label x={208} y={s.top + 30} value={f.air} color={AIR_IR} />
      <Arrow x={228} y0={s.layerFoot} y1={s.ground} flux={f.air} color={AIR_IR} />
      <Label x={218} y={s.ground - 30} value={f.air} color={AIR_IR} anchor="end" />
      <text x={6} y={s.ground + 30} fontSize={14} className="fill-current">
        {`${formatNumber(kelvinsToC(surface), 1, locale)} °C`}
      </text>
    </g>
  );
}

/** The ground's temperature over the years since the change, the part still to come faint. */
function Chart({ course, year }: { course: Course; year: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = course.year[course.year.length - 1];
  const temps = course.surface_k.map(kelvinsToC);
  const target = kelvinsToC(course.target_k);
  const lo = Math.floor(Math.min(...temps, target) - 0.5);
  const hi = Math.max(lo + 2, Math.ceil(Math.max(...temps, target) + 0.5));
  const xOf = (y: number) => CHART.left + (y / span) * (CHART.right - CHART.left);
  const yOf = (c: number) => CHART.foot - ((c - lo) / (hi - lo)) * (CHART.foot - CHART.top);
  const line = (to: number) =>
    course.year.flatMap((y, i) => (y <= to ? [`${xOf(y).toFixed(1)},${yOf(temps[i]).toFixed(1)}`] : [])).join(" ");
  const x = xOf(Math.min(year, span));
  const tau = Math.min(span, course.tau_y);
  // Whole years: every five on a course up to 25 years, every ten on a longer one.
  const every = span <= 25 ? 5 : 10;
  const ticks = Array.from({ length: Math.floor(span / every) + 1 }, (_, i) => i * every);
  return (
    <g>
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.foot} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={yOf(target)}
        x2={CHART.right}
        y2={yOf(target)}
        stroke={hue(1)}
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      {[lo, hi].map((c) => (
        <text key={c} x={CHART.left - 4} y={yOf(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      {ticks.map((y) => (
        <text key={y} x={xOf(y)} y={CHART.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(y, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={SCENE.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.greenhouse.chart.axis_years")}
      </text>
      <text x={CHART.left} y={CHART.top - 10} fontSize={9} className="fill-current">
        {t("experiments.greenhouse.chart.axis_temp")}
      </text>
      <line x1={xOf(tau)} y1={CHART.foot} x2={xOf(tau)} y2={CHART.foot - 6} stroke="currentColor" />
      <text x={xOf(tau)} y={CHART.foot - 9} fontSize={9} textAnchor="middle" className="fill-current">
        τ
      </text>
      <polyline points={line(span)} fill="none" stroke={hue(0)} strokeWidth={2} strokeOpacity={0.3} />
      <polyline points={line(year)} fill="none" stroke={hue(0)} strokeWidth={2.2} />
      <line x1={x} y1={CHART.top} x2={x} y2={CHART.foot} stroke="currentColor" strokeDasharray="2 3" />
    </g>
  );
}

/**
 * The radiation through a square metre of the earth, its arrows as wide as
 * their W/m²: the sunlight in and the albedo's share back, the ground's
 * infrared up to the layer of air and what of it passes through, the layer's
 * own both ways; the layer tinted by its share, its temperature and the
 * ground's. Beside it the ground's temperature over the years since the last
 * change, its balance dashed, the time constant marked and the moment now.
 */
export function SceneView({ planet, course, year }: { planet: Planet; course: Course; year: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.greenhouse.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <BudgetView planet={planet} surface={nowOf(course, year)} />
      <Chart course={course} year={year} />
    </svg>
  );
}

/** The trick's frame in its own units. */
const TRICK = { width: 320, height: 220, left: 40, right: 304, top: 16, base: 186 };
/** The shares it marks: no absorbing air, Wikipedia's earth, all of it; and
 *  where each one's temperature stands, under the rising curve. */
const MARKED = [
  { e: 0, dx: 6, dy: 12, anchor: "start" },
  { e: ABSORBED, dx: 8, dy: 14, anchor: "start" },
  { e: 1, dx: -6, dy: 24, anchor: "end" },
] as const;

/**
 * The trick: the ground in balance over the share of its infrared the air
 * absorbs, at the reader's sun and albedo: from the bare ground's `T_e` at
 * naught to `2^(1/4)·T_e` at one, Wikipedia's earth at 0.78, and the share the
 * reader's air has now.
 */
export function TrickView({ planet }: { planet: Planet }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (e: number) => kelvinsToC(surfaceK({ ...planet, absorbed: e, co2_ppm: 278, vapour: false }));
  const shares = Array.from({ length: 51 }, (_, i) => i / 50);
  // Room under the curve's start for its label.
  const low = Math.floor((at(0) - 5) / 10) * 10;
  const high = Math.ceil(at(1) / 10) * 10;
  const xOf = (e: number) => TRICK.left + e * (TRICK.right - TRICK.left);
  const yOf = (c: number) => TRICK.base - ((c - low) / (high - low)) * (TRICK.base - TRICK.top);
  const now = emissivity(planet);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.greenhouse.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, 0.25, 0.5, 0.75, 1].map((e) => (
        <text key={e} x={xOf(e)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(e, 2, locale)}
        </text>
      ))}
      {[low, high].map((c) => (
        <text key={c} x={TRICK.left - 4} y={yOf(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.greenhouse.trick.axis_share")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.greenhouse.trick.axis_temp")}
      </text>
      <polyline
        points={shares.map((e) => `${xOf(e).toFixed(1)},${yOf(at(e)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2}
      />
      {MARKED.map(({ e, dx, dy, anchor }) => (
        <g key={e}>
          <circle cx={xOf(e)} cy={yOf(at(e))} r={3.5} fill={hue(0)} />
          <text x={xOf(e) + dx} y={yOf(at(e)) + dy} fontSize={9} textAnchor={anchor} className="fill-current">
            {`${formatNumber(at(e), 1, locale)} °C`}
          </text>
        </g>
      ))}
      <circle cx={xOf(now)} cy={yOf(kelvinsToC(surfaceK(planet)))} r={5} fill="none" stroke={hue(1)} strokeWidth={2} />
    </svg>
  );
}
