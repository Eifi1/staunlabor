/**
 * The drawings of the page on condensates: `SceneView`, `ShareChart`, `RoomChart`.
 *
 * Apart from `condensate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `condensate-sections.tsx` the text below it, and this
 * file the drawings. Every height and every curve is the port's (`simulate/condensate.ts`); the
 * colours are the picture's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  curve,
  CURVE_TO,
  onsetNk,
  POINTS,
  profile,
  room,
  stepNk,
  type Gas,
  type GasFigures,
} from "./simulate/condensate";
import { STAGE, VIEW_FRAME } from "./stage";

/** The picture is false-coloured on black, in the light appearance too. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
/** The colours by height, from the ground to the full peak. */
const HEIGHTS = [
  [0, "rgb(70 96 190)"],
  [0.08, "rgb(60 160 220)"],
  [0.25, "rgb(80 210 160)"],
  [0.5, "rgb(255 206 92)"],
  [1, "rgb(255 255 255)"],
] as const;

/** The scene in its own units: the floor's front and back edge with their half widths, and the full peak's height. */
const SCENE = { width: 560, height: 316, x: 280, front: 262, back: 150, wide: 224, narrow: 165, peak: 176 } as const;
/** The lines across the floor, from back to front, and the points in each. */
const ROWS = 37;
const COLUMNS = 81;

const PEAK_HUE = 2;
const ORDINARY_HUE = 4;
const ONSET_HUE = 1;

/** A share in per cent: whole ones, and near all of them to a tenth, cut so that it never says 100. */
export const sharePercent = (share: number, locale: string) =>
  share > 0.99 ? formatNumber(Math.floor(share * 1000) / 10, 1, locale) : formatNumber(share * 100, 0, locale);

/** One line across the floor, `y` from −1 at the back to 1 at the front, as a path about its own middle. */
function rowPath(heights: readonly number[], y: number): string {
  const half = SCENE.narrow + ((y + 1) / 2) * (SCENE.wide - SCENE.narrow);
  const points = Array.from({ length: COLUMNS }, (_, k) => {
    const x = -1 + (2 * k) / (COLUMNS - 1);
    // The profile runs to one and a half half-widths, past the floor's corners.
    const at = (Math.hypot(x, y) / 1.5) * POINTS;
    const i = Math.min(POINTS - 1, Math.floor(at));
    const height = heights[i] + (at - i) * (heights[i + 1] - heights[i]);
    return `${(x * half).toFixed(1)},${(-height * SCENE.peak).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

/**
 * The cloud's speeds as a landscape: the two directions of the picture are the floor, the height
 * says how many atoms had this speed. A broad low hill above the onset, a peak on it below.
 */
export function SceneView({ gas, shown }: { gas: Gas; shown: GasFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.condensate.scene.${key}`, o);
  const heights = profile(gas, shown.ground);
  const edge = formatNumber(shown.edge_mm_s, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.condensate.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id="condensate-height" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={-SCENE.peak}>
          {HEIGHTS.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <rect width={SCENE.width} height={SCENE.height} rx={6} fill={DARK} />
      <g fill={DARK} stroke="url(#condensate-height)" strokeWidth={1.3} strokeLinejoin="round">
        {Array.from({ length: ROWS }, (_, k) => {
          const y = -1 + (2 * k) / (ROWS - 1);
          const down = SCENE.back + ((y + 1) / 2) * (SCENE.front - SCENE.back);
          return <path key={k} transform={`translate(${SCENE.x} ${down.toFixed(1)})`} d={rowPath(heights, y)} />;
        })}
      </g>
      <g fontSize={16} fill={PALE}>
        <text x={16} y={28} fontWeight={600}>
          {`${formatNumber(gas.temperature_nk, 0, locale)} nK`}
        </text>
        <text x={16} y={50} fontWeight={600}>
          {shown.share < 0.01 ? s("none") : s("share", { share: sharePercent(shown.share, locale) })}
        </text>
        <g textAnchor="middle">
          <text x={SCENE.x - SCENE.wide} y={SCENE.front + 20}>
            {`−${edge}`}
          </text>
          <text x={SCENE.x} y={SCENE.front + 20}>
            0
          </text>
          <text x={SCENE.x + SCENE.wide} y={SCENE.front + 20}>
            {edge}
          </text>
          <text x={SCENE.x} y={SCENE.front + 42}>
            {s("speed")}
          </text>
        </g>
      </g>
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 360, height: 212, left: 42, right: 350, top: 24, base: 176 } as const;
const across = (part: number) => CHART.left + part * (CHART.right - CHART.left);
const upwards = (part: number) => CHART.base - part * (CHART.base - CHART.top);
const AXES = `M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`;
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${across(x).toFixed(1)},${upwards(y).toFixed(1)}`).join(" ");

/** The share in the lowest state over the temperature, dashed the one ordinary atoms would have, and the gas as it is. */
export function ShareChart({ gas, shown }: { gas: Gas; shown: GasFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.condensate.chart.${key}`);
  // Sixty gases, for a million atoms some tens of milliseconds: only when their number changes.
  const points = useMemo(() => curve(gas.atoms), [gas.atoms]);
  const now = gas.temperature_nk / shown.onset_nk;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.condensate.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={AXES} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <g fontSize={10} className="fill-current">
        {[0, 0.5, 1, 1.5].map((at) => (
          <text key={at} x={across(at / CURVE_TO)} y={CHART.base + 13} textAnchor={at === CURVE_TO ? "end" : "middle"}>
            {formatNumber(at, 1, locale)}
          </text>
        ))}
        {[0, 25, 50, 75, 100].map((percent) => (
          <text key={percent} x={CHART.left - 5} y={upwards(percent / 100) + 3.5} textAnchor="end">
            {percent}
          </text>
        ))}
        <text x={6} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
        <text x={across(0.8 / CURVE_TO)} y={upwards(0.64)}>
          {c("alike")}
        </text>
        <text x={across(0.3 / CURVE_TO)} y={CHART.base - 8}>
          {c("ordinary")}
        </text>
      </g>
      <line
        x1={across(1 / CURVE_TO)}
        x2={across(1 / CURVE_TO)}
        y1={upwards(0.5)}
        y2={CHART.base}
        stroke={hue(ONSET_HUE)}
        strokeDasharray="4 3"
      />
      <polyline
        points={line(points.map(([at, , ordinary]) => [at / CURVE_TO, ordinary]))}
        fill="none"
        stroke={hue(ORDINARY_HUE)}
        strokeWidth={1.6}
        strokeDasharray="5 3"
      />
      <polyline
        points={line(points.map(([at, share]) => [at / CURVE_TO, share]))}
        fill="none"
        stroke={hue(PEAK_HUE)}
        strokeWidth={2.2}
      />
      {now <= CURVE_TO && <circle cx={across(now / CURVE_TO)} cy={upwards(shown.share)} r={5} fill={hue(PEAK_HUE)} />}
    </svg>
  );
}

/** The trick's chart: how far it reaches, in shares of the onset's temperature and of the gas's atoms. */
const ROOM = { hot: 1.2, atoms: 1.5, steps: 48 } as const;

/**
 * The room in the higher states over the temperature, for the page's start: above the onset it is
 * enough for every atom, below it the shaded rest has only the lowest state.
 */
export function RoomChart({ gas }: { gas: Gas }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.condensate.room.${key}`, o);
  const step = stepNk(gas.trap_hz);
  const hot = ROOM.hot * onsetNk(gas.atoms, gas.trap_hz);
  const held = Array.from({ length: ROOM.steps + 1 }, (_, k): [number, number] => {
    const at = k / ROOM.steps;
    return [at, k === 0 ? 0 : room((at * hot) / step) / gas.atoms];
  });
  const curved = held
    .filter(([, atoms]) => atoms <= ROOM.atoms)
    .map(([at, atoms]) => [at, atoms / ROOM.atoms] as const);
  const full = 1 / ROOM.atoms;
  const rest = held.map(([at, atoms]) => [at, Math.min(full, atoms / ROOM.atoms)] as const);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.condensate.view_room")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={`${line([[0, full]])} ${line(rest)}`} fill={hue(PEAK_HUE)} fillOpacity={0.18} />
      <path d={AXES} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <g fontSize={10} className="fill-current">
        {[0, 100, 200, 300].map((nk) => (
          <text key={nk} x={across(nk / hot)} y={CHART.base + 13} textAnchor="middle">
            {nk}
          </text>
        ))}
        {[0, 20_000, 40_000, 60_000].map((atoms) => (
          <text key={atoms} x={CHART.left - 5} y={upwards(atoms / gas.atoms / ROOM.atoms) + 3.5} textAnchor="end">
            {formatNumber(atoms, 0, locale)}
          </text>
        ))}
        <text x={6} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
        <text x={CHART.left + 5} y={upwards(full) - 5}>
          {c("all", { atoms: formatNumber(gas.atoms, 0, locale) })}
        </text>
        <text x={CHART.left + 8} y={upwards(full * 0.6)}>
          {c("lowest")}
        </text>
        <text x={CHART.right - 4} y={CHART.base - 10} textAnchor="end">
          {c("higher")}
        </text>
        <text x={across(250 / hot)} y={upwards(0.9)} textAnchor="end">
          {c("curve")}
        </text>
      </g>
      <line x1={CHART.left} x2={CHART.right} y1={upwards(full)} y2={upwards(full)} stroke="currentColor" />
      <polyline points={line(curved)} fill="none" stroke={hue(PEAK_HUE)} strokeWidth={2.2} />
    </svg>
  );
}
