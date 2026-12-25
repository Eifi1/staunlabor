/**
 * The drawings of the page of walking in a boat: `SceneView`, `PlaceView`, `TrickView`.
 *
 * Apart from `boatwalk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `boatwalk-sections.tsx` the text below it. Every number drawn is the port's (`simulate/boatwalk.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOAT_M, GAP_M, STERN_M, run, type Moment, type Setup } from "./simulate/boatwalk";
import { STAGE, VIEW_FRAME } from "./stage";

const BOAT_HUE = 0;
const LINEAR_HUE = 1;
const TOWED_HUE = 4;

/** The scene: where the bow lies at the start, pixels a metre, and the heights of the water, the deck and the marks. */
const SCENE = { width: 560, height: 270, bow: 440, perM: 67, water: 184, deck: 174, keel: 200, shift: 218, foot: 238 };
/** The walker: a step's length, the hip's and the shoulder's height, m, and how far the legs swing, rad. */
const WALKER = { step: 0.7, hip: 0.85, shoulder: 1.4, head: 1.58, swing: 0.42 } as const;

const place = (m: number) => SCENE.bow + SCENE.perM * m;

/** The walker from the side, feet at `x` on the deck, legs swung by how far the steps have come. */
function Walker({ x, along }: { x: number; along: number }) {
  const swing = WALKER.swing * Math.sin((Math.PI * along) / WALKER.step);
  const y = (m: number) => SCENE.deck - m * SCENE.perM;
  const leg = SCENE.perM * WALKER.hip;
  const arm = SCENE.perM * 0.55;
  return (
    <g stroke="currentColor" strokeWidth={6} strokeLinecap="round" fill="none">
      {[swing, -swing].map((a, i) => (
        <g key={i}>
          <line
            x1={x}
            y1={y(WALKER.hip)}
            x2={x + leg * Math.sin(a)}
            y2={y(WALKER.hip) + leg * Math.cos(a)}
            strokeOpacity={i === 0 ? 1 : 0.6}
          />
          <line
            x1={x}
            y1={y(WALKER.shoulder)}
            x2={x - arm * Math.sin(a)}
            y2={y(WALKER.shoulder) + arm * Math.cos(a)}
            strokeWidth={4}
            strokeOpacity={i === 0 ? 1 : 0.6}
          />
        </g>
      ))}
      <line x1={x} y1={y(WALKER.hip)} x2={x} y2={y(WALKER.shoulder)} strokeWidth={9} />
      <circle cx={x} cy={y(WALKER.head)} r={9} fill="currentColor" stroke="none" />
    </g>
  );
}

/** The boat from the side, its bow at `bow` (pixels), and its outline alone where it lay at the start. */
function Hull({ bow, ghost = false }: { bow: number; ghost?: boolean }) {
  const hue = useChartHue();
  const stern = bow - BOAT_M * SCENE.perM;
  const { deck, keel } = SCENE;
  const outline = `M${stern},${deck - 6} L${bow},${deck - 6} Q${bow - 14},${keel} ${bow - 44},${keel} L${stern + 16},${keel} Z`;
  return ghost ? (
    <path d={outline} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeDasharray="5 4" />
  ) : (
    <>
      <path d={outline} fill="var(--bg-surface-2)" />
      <path d={outline} fill={hue(BOAT_HUE)} fillOpacity={0.45} stroke="currentColor" strokeWidth={2} />
    </>
  );
}

/** The jetty on its posts, at the right edge. */
function Jetty() {
  const { t } = useTranslation();
  const x = place(GAP_M);
  return (
    <g>
      {[x + 14, SCENE.width - 14].map((post) => (
        <line key={post} x1={post} y1={160} x2={post} y2={SCENE.height} stroke="currentColor" strokeWidth={6} />
      ))}
      <rect x={x} y={154} width={SCENE.width - x} height={12} fill="currentColor" />
      <text x={(x + SCENE.width) / 2} y={144} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.boatwalk.scene.jetty")}
      </text>
    </g>
  );
}

/** The boat from the side with its walker, the outline of where it lay, how far its bow is from there, and under the
 *  water the common centre of mass. */
export function SceneView({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const bow = place(now.boat_m);
  const walker = now.boat_m - BOAT_M + STERN_M + now.along_m;
  const total = setup.walker_kg + setup.boat_kg;
  const centre = place((setup.walker_kg * walker + setup.boat_kg * (now.boat_m - BOAT_M / 2)) / total);
  const cm = formatNumber(100 * Math.abs(now.boat_m), 0, locale);
  const away = Math.abs(now.boat_m) >= 0.005;
  const side = now.boat_m < 0 ? "behind" : "ahead";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.boatwalk.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Hull bow={SCENE.bow} ghost />
      <Hull bow={bow} />
      <Walker x={place(walker)} along={now.along_m} />
      <rect
        x={0}
        y={SCENE.water}
        width={SCENE.width}
        height={SCENE.height - SCENE.water}
        fill={hue(BOAT_HUE)}
        fillOpacity={0.15}
      />
      <Jetty />
      <line x1={SCENE.bow} y1={SCENE.keel - 8} x2={SCENE.bow} y2={SCENE.shift + 8} stroke="currentColor" />
      {away && (
        <line x1={bow} y1={SCENE.shift} x2={SCENE.bow} y2={SCENE.shift} stroke={hue(TOWED_HUE)} strokeWidth={5} />
      )}
      <path d={`M${centre},${SCENE.foot} l8,12 h-16 Z`} fill="currentColor" />
      <text x={centre} y={SCENE.foot + 26} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.boatwalk.scene.centre")}
      </text>
      <text x={12} y={24} fontSize={15} fontWeight={600} fill={hue(TOWED_HUE)}>
        {t(`experiments.boatwalk.scene.${away ? side : "start"}`, { cm })}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 190, left: 36, right: 322, top: 28, base: 166 } as const;

/** A line of the chart: a boat's places over time, and its colour's number. */
interface Curve {
  key: string;
  moments: readonly Moment[];
  hue: number;
}

/** The chart's marks for the time, s: about five of them, on round numbers. */
function timeTicks(until: number): number[] {
  const step = until > 90 ? 30 : 10;
  return Array.from({ length: Math.floor(until / step) + 1 }, (_, k) => k * step);
}

/** The bow's place over the time: the jetty at the top, the start dashed. `children` are the chart's own words. */
function PlaceChart({
  curves,
  until,
  low,
  now,
  name,
  children,
}: {
  curves: readonly Curve[];
  until: number;
  low: number;
  now?: Moment;
  name: string;
  children?: (x: (t: number) => number, y: (m: number) => number) => ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (s: number) => CHART.left + (s / until) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - ((m - low) / (GAP_M - low)) * (CHART.base - CHART.top);
  const line = (moments: readonly Moment[]) =>
    moments
      .filter((m, i) => m.t_s <= until && (i % 5 === 0 || i === moments.length - 1))
      .map((m) => `${x(m.t_s).toFixed(1)},${y(m.boat_m).toFixed(1)}`)
      .join(" ");
  const marks = Array.from({ length: Math.round(-low / 0.5) + 2 }, (_, k) => GAP_M - 0.5 * k);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={y(GAP_M)} x2={CHART.right} y2={y(GAP_M)} stroke="currentColor" strokeWidth={3} />
      <line
        x1={CHART.left}
        y1={y(0)}
        x2={CHART.right}
        y2={y(0)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {curves.map((c) => (
        <polyline key={c.key} points={line(c.moments)} fill="none" stroke={hue(c.hue)} strokeWidth={2.5} />
      ))}
      {now && <circle cx={x(now.t_s)} cy={y(now.boat_m)} r={5} fill={hue(BOAT_HUE)} stroke="currentColor" />}
      <text x={4} y={11} fontSize={10} className="fill-current">
        {t("experiments.boatwalk.chart.axis")}
      </text>
      <text x={CHART.right} y={y(GAP_M) - 5} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.boatwalk.scene.jetty")}
      </text>
      {marks.map((m) => (
        <text key={m} x={CHART.left - 5} y={y(m) + 3} fontSize={9.5} textAnchor="end" className="fill-current">
          {formatNumber(m, 1, locale)}
        </text>
      ))}
      {timeTicks(until).map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 14} fontSize={9.5} textAnchor="middle" className="fill-current">
          {`${formatNumber(s, 0, locale)} s`}
        </text>
      ))}
      {children?.(x, y)}
    </svg>
  );
}

/** The chosen boat's place over the time, and where it is now. */
export function PlaceView({ moments, now }: { moments: readonly Moment[]; now: Moment }) {
  const { t } = useTranslation();
  const deepest = moments.reduce((least, m) => Math.min(least, m.boat_m), 0);
  return (
    <PlaceChart
      curves={[{ key: "boat", moments, hue: BOAT_HUE }]}
      until={moments[moments.length - 1].t_s}
      low={Math.min(-0.5, Math.floor(2 * deepest) / 2)}
      now={now}
      name={t("experiments.boatwalk.view_place")}
    />
  );
}

/** How long the trick's chart lasts, s: a little longer than the towed hull needs to the jetty; and its lowest place. */
const TRICK = { until: 70, low: -1.5 } as const;
const LAWS = [
  { water: "none", hue: BOAT_HUE },
  { water: "linear", hue: LINEAR_HUE },
  { water: "towed", hue: TOWED_HUE },
] as const;

/** The page's first walk under the three waters. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = LAWS.map(({ water, hue: n }) => ({ key: water, moments: run({ ...start, water }), hue: n }));
  return (
    <PlaceChart curves={curves} until={TRICK.until} low={TRICK.low} name={t("experiments.boatwalk.view_trick")}>
      {(x, y) => (
        <g fontSize={10} fontWeight={600}>
          <text x={CHART.right - 4} y={y(-1.18)} textAnchor="end" fill={hue(BOAT_HUE)}>
            {t("experiments.boatwalk.chart.none")}
          </text>
          <text x={CHART.right - 4} y={y(-0.6)} textAnchor="end" fill={hue(LINEAR_HUE)}>
            {t("experiments.boatwalk.chart.linear")}
          </text>
          <text x={x(41)} y={y(0.15)} textAnchor="end" fill={hue(TOWED_HUE)}>
            {t("experiments.boatwalk.chart.towed")}
          </text>
        </g>
      )}
    </PlaceChart>
  );
}
