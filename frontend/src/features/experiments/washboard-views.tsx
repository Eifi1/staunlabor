/**
 * The drawings of the washboard's page: `SceneView`, `HistoryView`, `GrowthChart`, `TrickView`.
 *
 * Apart from `washboard-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `washboard-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/washboard.ts`); the heights are drawn larger than the lengths, and
 * the drawings say how much.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  creepM,
  FEWEST,
  gain,
  growth,
  heights,
  IMPRINT,
  LAP_M,
  MOST,
  type Blade,
  type Pass,
  type WashboardFigures,
} from "./simulate/washboard";
import { STAGE, VIEW_FRAME } from "./stage";
import { KEPT, type Drive, type KeptRoad } from "./washboard-drive";

const SAND_HUE = 3;
const BLADE_HUE = 1;
const PATH_HUE = 4;

/** The scene in its own units: the road from `left` on, `perM` units a metre, its middle at `base`. */
const SCENE = { width: 560, height: 226, left: 20, perM: 208, base: 140 };
/** The places the scene's road is drawn at. */
const DRAWN = 250;

/** How much larger heights are drawn than lengths: less where the road is rougher. */
function heightened(heightM: number): number {
  if (heightM > 0.05) return 5;
  return heightM > 0.025 ? 10 : 20;
}

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The blade at (`x`, `y`), its lower edge on the road: a slanting plate with its weight, and the sand it pushes. */
function BladeDrawing({ x, y, mass, flying }: { x: number; y: number; mass: number; flying: boolean }) {
  const hue = useChartHue();
  const side = 14 + 18 * Math.sqrt(mass);
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      {!flying && <path d="M1,0 Q10,-15 20,-11 Q30,-8 38,2 Z" fill={hue(SAND_HUE)} />}
      <path d="M-2,0 L2,0 L-28,-36 L-34,-36 Z" fill={hue(BLADE_HUE)} />
      <rect x={-31 - side / 2} y={-36 - side} width={side} height={side} rx={3} fill={hue(BLADE_HUE)} />
    </g>
  );
}

/**
 * The ring of sand cut open and laid flat: behind the blade the road it leaves,
 * before it the road it finds. Where the next pass would lift it off, it hangs
 * over the road at the start.
 */
export function SceneView({ run, next, blade, height }: { run: Drive; next: Pass; blade: Blade; height: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const before = useMemo(() => heights(run.road, DRAWN), [run.road]);
  const after = useMemo(() => heights(next.road, DRAWN), [next.road]);
  const times = heightened(height);
  const { left, perM, base } = SCENE;
  const y = (h: number) => base - h * times * perM;
  const x = (i: number) => left + (i / DRAWN) * LAP_M * perM;
  const at = next.leaves ? 0 : Math.floor(run.sweep * DRAWN);
  // The ring closes: the place after the last is the first.
  const surface = Array.from({ length: DRAWN + 1 }, (_, i) => {
    const h = i <= at && at > 0 ? after[i % DRAWN] : before[i % DRAWN];
    return [x(i), y(h)] as const;
  });
  const end = x(DRAWN);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.washboard.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${left},${SCENE.height - 26} ${line(surface)} ${end},${SCENE.height - 26}`}
        fill={hue(SAND_HUE)}
        fillOpacity={0.35}
      />
      <polyline points={line(surface)} fill="none" stroke={hue(SAND_HUE)} strokeWidth={2.5} />
      <BladeDrawing
        x={Math.max(x(at), left + 34)}
        y={next.leaves ? y(height / 2) - 8 : y(at > 0 ? after[at] : before[0])}
        mass={blade.mass_kg}
        flying={next.leaves}
      />
      <text x={end} y={24} fontSize={17} textAnchor="end" className="fill-current">
        {t("experiments.washboard.play.heightened", { times: String(times) })}
      </text>
      <text x={left} y={SCENE.height - 7} fontSize={17} className="fill-current">
        {t("experiments.washboard.play.pass", { n: formatNumber(run.passes, 0, locale) })}
      </text>
      <text x={end} y={SCENE.height - 7} fontSize={17} textAnchor="end" className="fill-current">
        {`${formatNumber(LAP_M, 1, locale)} m`}
      </text>
    </svg>
  );
}

/** The picture of the passes, in its own units: the rows' distance and the heights' scale. */
const HISTORY = { width: 560, left: 56, right: 540, top: 26, row: 6, foot: 34 };

/**
 * The road after each of the last passes, one line under the other, the newest at the
 * bottom: the ripples come up out of the unevenness, and their crests lean to the
 * right, the way the blade goes.
 */
export function HistoryView({ past }: { past: readonly KeptRoad[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, row } = HISTORY;
  const height = top + (KEPT - 1) * row + HISTORY.foot;
  const most = Math.max(...past.map((road) => Math.max(...road.at.map(Math.abs))));
  // A crest covers at most four rows; a road nearly smooth is not blown up to ripples.
  const scale = (4 * row) / Math.max(most, 0.004);
  const y = (i: number) => top + i * row;
  // Each road hides what lies behind it, down to below its own deepest trough.
  const deep = 5 * row;
  const label = (i: number) => (
    <text x={left - 8} y={y(i) + 6} fontSize={17} textAnchor="end" className="fill-current">
      {formatNumber(past[i].passes, 0, locale)}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${HISTORY.width} ${height}`}
      role="img"
      aria-label={t("experiments.washboard.view_history")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {past.map((road, i) => {
        const points = [...road.at, road.at[0]].map(
          (h, j) => [left + (j / road.at.length) * (right - left), y(i) - h * scale] as const,
        );
        return (
          <g key={road.passes}>
            <polygon
              points={`${left},${y(i) + deep} ${line(points)} ${right},${y(i) + deep}`}
              fill="var(--bg-surface-2)"
            />
            <polyline points={line(points)} fill="none" stroke={hue(SAND_HUE)} strokeWidth={1.3} />
          </g>
        );
      })}
      {label(0)}
      {past.length > 4 && label(past.length - 1)}
    </svg>
  );
}

/** The chart's frame in its own units: wavelengths to 63 cm, changes a pass between `lowest` and at least 20 %. */
const CHART = { width: 320, height: 176, left: 40, right: 308, base: 146, top: 24, longest: 0.65, lowest: -40 };

/**
 * What a pass makes of every ripple the lap has room for, by its length: a dot above
 * the line grows, one below it shrinks; the curve is the same between them. The
 * fastest wears its length.
 */
export function GrowthChart({ blade, shown }: { blade: Blade; shown: WashboardFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const percent = (ripples: number) => (Math.exp(growth(blade, ripples)) - 1) * 100;
  const most = Math.max(20, (shown.factor - 1) * 125);
  const x = (metres: number) => CHART.left + (metres / CHART.longest) * (CHART.right - CHART.left);
  const y = (p: number) =>
    CHART.base - ((Math.max(p, CHART.lowest) - CHART.lowest) / (most - CHART.lowest)) * (CHART.base - CHART.top);
  const curve = Array.from({ length: 116 }, (_, i) => FEWEST + ((MOST - FEWEST) * i ** 2) / 115 ** 2).map(
    (n) => [x(LAP_M / n), y(percent(n))] as const,
  );
  const dots = Array.from({ length: MOST - FEWEST + 1 }, (_, i) => FEWEST + i);
  const top = [x(shown.wavelength_m), y((shown.factor - 1) * 100)] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.washboard.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={line(curve)} fill="none" stroke={hue(BLADE_HUE)} strokeOpacity={0.5} strokeWidth={1.5} />
      {dots.map((n) => (
        <circle key={n} cx={x(LAP_M / n)} cy={y(percent(n))} r={1.8} fill={hue(BLADE_HUE)} />
      ))}
      <circle cx={top[0]} cy={top[1]} r={4} fill={hue(PATH_HUE)} />
      <text x={top[0]} y={top[1] - 7} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.wavelength_m * 100, 0, locale)} cm`}
      </text>
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.washboard.chart.axis_change")}
      </text>
      {[0, CHART.lowest].map((p) => (
        <text key={p} x={CHART.left - 4} y={y(p) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(p, 0, locale)}
        </text>
      ))}
      {[0.2, 0.4, 0.6].map((metres) => (
        <text key={metres} x={x(metres)} y={CHART.base + 12} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(metres * 100, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.washboard.chart.axis_length")}
      </text>
    </svg>
  );
}

/** The trick's two pictures in their own units: a ripple's height and length, and where each stands. */
const TRICK = { width: 340, height: 190, high: 26, long: 150, base: 92, left: 10, second: 180 };
/** The trick's ripple: twelve to the lap; and its two speeds, m/s. */
const TRICK_RIPPLES = 12;
const TRICK_SPEEDS = [0.6, 1.2] as const;

/** One speed's picture: the ripple found (filled) and the blade's path over it. */
function OverRipple({ mass, speed, left }: { mass: number; speed: number; left: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const blade = { speed_ms: speed, mass_kg: mass };
  const made = gain(blade, TRICK_RIPPLES);
  const leap = Math.hypot(made.re, made.im) / IMPRINT;
  const lag = creepM(blade, TRICK_RIPPLES) / (LAP_M / TRICK_RIPPLES);
  const places = Array.from({ length: 61 }, (_, i) => i / 60);
  const wave = (high: number, late: number) =>
    places.map(
      (s) => [left + s * TRICK.long, TRICK.base + high * TRICK.high * Math.cos(2 * Math.PI * (s - late))] as const,
    );
  const found = wave(1, 0);
  const foot = TRICK.base + TRICK.high + 14;
  const words = (key: string, value: string) => `${t(`experiments.washboard.trick.${key}`)} ${value}`;
  return (
    <g>
      <polygon
        points={`${left},${foot} ${line(found)} ${left + TRICK.long},${foot}`}
        fill={hue(SAND_HUE)}
        fillOpacity={0.4}
      />
      <polyline points={line(wave(leap, lag))} fill="none" stroke={hue(PATH_HUE)} strokeWidth={2.5} />
      <text x={left + TRICK.long / 2} y={20} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(speed, 1, locale)} m/s`}
      </text>
      <text x={left} y={foot + 20} fontSize={11} className="fill-current">
        {words("path", `× ${formatNumber(leap, 2, locale)}`)}
      </text>
      <text x={left} y={foot + 38} fontSize={11} className="fill-current">
        {words("left", `× ${formatNumber(leap * IMPRINT, 2, locale)}`)}
      </text>
    </g>
  );
}

/** Why a ripple shrinks or grows: the blade's path over the same ripple, slow and fast. */
export function TrickView({ mass }: { mass: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.washboard.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <OverRipple mass={mass} speed={TRICK_SPEEDS[0]} left={TRICK.left} />
      <OverRipple mass={mass} speed={TRICK_SPEEDS[1]} left={TRICK.second} />
    </svg>
  );
}
