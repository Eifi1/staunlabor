/**
 * The drawings of the page of the bay that swings with the tide: `BayView`, `LengthChart`, `ThreeBaysView`.
 *
 * Apart from `fundy-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `fundy-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/fundy.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DEEPEST_M,
  LONGEST_KM,
  OUTSIDE_M,
  SHORTEST_KM,
  figures,
  levelM,
  profile,
  type Setup,
  type TideFigures,
} from "./simulate/fundy";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const TIDE_HUE = 4;
/** The places along the bay the water's line is drawn through. */
const PLACES = 48;
const SHARES = Array.from({ length: PLACES + 1 }, (_, k) => k / PLACES);

/** The section in its own units: the mouth, the longest bay, the mean level, the highest swing, the floor and its foot. */
const SCENE = {
  width: 560,
  height: 262,
  mouth: 90,
  longest: 400,
  mean: 104,
  swing: 44,
  shallow: 154,
  fall: 62,
  foot: 230,
  cliff: 50,
} as const;

/** A double arrow as high as the water goes up and down. */
function RangeArrow({ x, half, colour }: { x: number; half: number; colour: string }) {
  const [top, low] = [SCENE.mean - half, SCENE.mean + half];
  return (
    <path
      d={`M${x - 4},${top} H${x + 4} M${x},${top} V${low} M${x - 4},${low} H${x + 4}`}
      stroke={colour}
      strokeWidth={2}
      fill="none"
    />
  );
}

/**
 * The bay cut along its length, `hours` after high water at the mouth: the open sea on the left, the bay to its head on
 * the right, the water now, dashed how high and how low it comes at each place, and the range at both ends. The heights
 * are drawn to a scale of their own that keeps the highest swing in the picture; the depth to another.
 */
export function BayView({ setup, shown, hours }: { setup: Setup; shown: TideFigures; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fundy.scene.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { mouth, mean, foot, cliff } = SCENE;
  const head = mouth + (SCENE.longest * setup.length_km) / LONGEST_KM;
  const floor = SCENE.shallow + (SCENE.fall * setup.depth_m) / DEEPEST_M;
  const places = SHARES.map((share) => ({ x: mouth + share * (head - mouth), place: profile(setup, share) }));
  // The swing of a calm bay is not blown up to the whole picture: 4 m and more fill it.
  const perMetre = SCENE.swing / Math.max(4, ...places.map(({ place }) => (OUTSIDE_M * place.times) / 2));
  const line = (level: (k: number) => number) =>
    places.map(({ x }, k) => `${x.toFixed(1)},${(mean - perMetre * level(k)).toFixed(1)}`).join(" ");
  const now = line((k) => levelM(setup, places[k].place, hours));
  const outside = mean - perMetre * levelM(setup, places[0].place, hours);
  const crest = (k: number) => (OUTSIDE_M * places[k].place.times) / 2;
  const ground = `M0,${foot} V${foot - 4} H${mouth - 14} L${mouth},${floor} H${head} V${cliff} H${SCENE.width} V${foot} Z`;
  const far = head > mouth + SCENE.longest * 0.75;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fundy.view_bay")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`0,${foot - 4} 0,${outside.toFixed(1)} ${now} ${head},${floor} ${mouth},${floor} ${mouth - 14},${foot - 4}`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.3}
      />
      <polyline
        points={`0,${outside.toFixed(1)} ${now}`}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d={ground} className="fill-current" fillOpacity={0.18} stroke="currentColor" strokeWidth={1.5} />
      {[1, -1].map((side) => (
        <polyline
          key={side}
          points={line((k) => side * crest(k))}
          fill="none"
          stroke={hue(TIDE_HUE)}
          strokeWidth={1.2}
          strokeDasharray="4 3"
        />
      ))}
      <RangeArrow x={head + 8} half={(perMetre * shown.head_m) / 2} colour={hue(TIDE_HUE)} />
      <RangeArrow x={mouth} half={(perMetre * OUTSIDE_M) / 2} colour={hue(TIDE_HUE)} />
      <g fontSize={13} className="fill-current">
        <text x={8} y={15}>
          {p("clock", { hours: n(hours, 1) })}
        </text>
        <text x={mouth} y={40} textAnchor="end">
          {p("mouth")}
        </text>
        <text x={far ? head : head + 4} y={40} textAnchor={far ? "end" : "start"}>
          {p("head")}
        </text>
        <text x={mouth - 6} y={mean + 26} textAnchor="end">
          {`${n(OUTSIDE_M, 1)} m`}
        </text>
        <text x={head + 16} y={mean + 5} fontWeight={700}>
          {`${n(shown.head_m, 1)} m`}
        </text>
        <text x={(mouth + head) / 2} y={foot + 25} textAnchor="middle">
          {`${n(setup.length_km, 0)} km`}
        </text>
      </g>
      <path
        d={`M${mouth},${foot + 5} V${foot + 13} M${mouth},${foot + 9} H${head} M${head},${foot + 5} V${foot + 13}`}
        stroke="currentColor"
        fill="none"
      />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 196, left: 36, right: 346, top: 42, base: 158 } as const;
const LENGTHS = Array.from({ length: 151 }, (_, k) => SHORTEST_KM + (k * (LONGEST_KM - SHORTEST_KM)) / 150);

/**
 * The range at the head over the bay's length, with the depth, the friction and the tide as they are set: the hill where
 * a quarter of the wave fits (dashed upright), the range at the mouth (dashed level) and the bay as it stands (the dot).
 */
export function LengthChart({ setup, shown }: { setup: Setup; shown: TideFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fundy.chart.${key}`);
  const quarter = shown.quarter_km;
  const inside = quarter <= LONGEST_KM;
  const heads = LENGTHS.map((km) => figures({ ...setup, length_km: km }).head_m);
  const top = Math.max(3, Math.ceil(Math.max(shown.head_m, ...heads)));
  const x = (km: number) => CHART.left + ((km - SHORTEST_KM) / (LONGEST_KM - SHORTEST_KM)) * (CHART.right - CHART.left);
  const y = (metres: number) => CHART.base - (metres / top) * (CHART.base - CHART.top);
  const right = x(quarter) > (CHART.left + CHART.right) / 2;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fundy.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <line
        x1={CHART.left}
        y1={y(OUTSIDE_M)}
        x2={CHART.right}
        y2={y(OUTSIDE_M)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      {inside && (
        <g>
          <line
            x1={x(quarter)}
            y1={CHART.top - 6}
            x2={x(quarter)}
            y2={CHART.base}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="3 3"
          />
          <text
            x={x(quarter)}
            y={CHART.top - 11}
            fontSize={10}
            textAnchor={right ? "end" : "start"}
            className="fill-current"
          >
            {`${c("quarter")}: ${formatNumber(quarter, 0, locale)} km`}
          </text>
        </g>
      )}
      <polyline
        points={heads.map((metres, k) => `${x(LENGTHS[k]).toFixed(1)},${y(metres).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(TIDE_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={x(setup.length_km)} cy={y(shown.head_m)} r={5} fill={hue(TIDE_HUE)} stroke="var(--bg-surface-2)" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("axis_range")}
        </text>
        {/* The mouth's 1 m only where it does not stand on the naught. */}
        {(top <= 10 ? [0, OUTSIDE_M, top] : [0, top]).map((metres) => (
          <text key={metres} x={CHART.left - 5} y={y(metres) + 3} textAnchor="end">
            {formatNumber(metres, 0, locale)}
          </text>
        ))}
        {[SHORTEST_KM, 200, 400, 600, LONGEST_KM].map((km) => (
          <text key={km} x={x(km)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(km, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 28} textAnchor="end">
          {c("axis_length")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units, and its three bays: too short, a quarter of the wave, too long. */
const THREE = { width: 360, height: 204, mouth: 14, perKm: 0.4, first: 38, step: 64, perMetre: 6.5 } as const;
const BAYS = [
  { key: "short", km: 150 },
  { key: "fits", km: 350 },
  { key: "long", km: 550 },
] as const;

/**
 * Three bays of the page's depth and friction in the same tide, one under the other, each from its mouth on the left to
 * its head on the right: the band between low and high water at each place, and the range at the head.
 */
export function ThreeBaysView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { mouth, perKm, perMetre } = THREE;
  return (
    <svg
      viewBox={`0 0 ${THREE.width} ${THREE.height}`}
      role="img"
      aria-label={t("experiments.fundy.view_three")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {BAYS.map(({ key, km }, row) => {
        const bay = { ...setup, length_km: km };
        const mean = THREE.first + row * THREE.step;
        const head = mouth + perKm * km;
        const band = SHARES.map((share) => ({
          x: mouth + share * (head - mouth),
          half: (perMetre * OUTSIDE_M * profile(bay, share).times) / 2,
        }));
        const points = [
          ...band.map(({ x, half }) => `${x.toFixed(1)},${(mean - half).toFixed(1)}`),
          ...[...band].reverse().map(({ x, half }) => `${x.toFixed(1)},${(mean + half).toFixed(1)}`),
        ].join(" ");
        return (
          <g key={key}>
            <polygon points={points} fill={hue(TIDE_HUE)} fillOpacity={0.35} stroke={hue(TIDE_HUE)} strokeWidth={1.5} />
            <line x1={mouth} y1={mean} x2={head} y2={mean} stroke="currentColor" strokeOpacity={0.5} />
            <line x1={head} y1={mean - 25} x2={head} y2={mean + 25} stroke="currentColor" strokeWidth={3} />
            <g fontSize={11} className="fill-current">
              <text x={head + 8} y={mean - 10}>
                {t(`experiments.fundy.trick.${key}`)}
              </text>
              <text x={head + 8} y={mean + 4}>{`${formatNumber(km, 0, locale)} km`}</text>
              <text x={head + 8} y={mean + 18} fontWeight={700}>
                {`${formatNumber(figures(bay).head_m, 1, locale)} m`}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
