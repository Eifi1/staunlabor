/**
 * The drawings of the page on why thunder rolls: `SceneView` (the flash from
 * the side, the listener and the ring from which sound arrives now),
 * `RollChart` (the thunder's pressure over the seconds since the flash) and
 * `TrickView` (how long a thunder lasts over the flash's distance).
 *
 * Apart from `thunder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `thunder-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/thunder.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BIN_S,
  lowestM,
  reachM,
  soundMs,
  straightS,
  TOP_M,
  type Channel,
  type Flash,
  type Roll,
  type ThunderFigures,
} from "./simulate/thunder";
import { STAGE, VIEW_FRAME } from "./stage";

const RUMBLE_HUE = 0;
const CLAP_HUE = 1;
const RING_HUE = 3;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The scene in its own units; its scale is the same up and across, or the ring would be no circle. */
const SCENE = { width: 420, height: 304, side: 26, top: 10, ground: 252 };
/** How high the picture reaches, m, and where its cloud begins. */
const SKY_M = 5500;
const CLOUD_BASE_M = 4600;

interface Scale {
  x: (metres: number) => number;
  z: (metres: number) => number;
  perM: number;
}

/** The largest scale at which the listener and the whole flash are in the picture. */
function scaleOf(channel: Channel): Scale {
  const xs = channel.pieces.flatMap((p) => [p.x0, p.x1]);
  const [lo, hi] = [Math.min(0, ...xs), Math.max(0, ...xs)];
  const perM = Math.min((SCENE.width - 2 * SCENE.side) / (hi - lo), (SCENE.ground - SCENE.top) / SKY_M);
  return {
    perM,
    x: (metres) => SCENE.width / 2 + (metres - (lo + hi) / 2) * perM,
    z: (metres) => SCENE.ground - metres * perM,
  };
}

/** Few's lowest height that is heard, as a line over the whole picture. */
function silencePoints(scale: Scale): string {
  const points: string[] = [];
  for (let px = 0; px <= SCENE.width; px += 6) {
    const metres = (px - scale.x(0)) / scale.perM;
    points.push(`${px},${Math.max(-40, scale.z(lowestM(metres))).toFixed(1)}`);
  }
  return points.join(" ");
}

/** The channel: pale as the eye saw it, in its two colours as far as its sound has arrived. */
function ChannelView({ channel, scale, ring, id }: { channel: Channel; scale: Scale; ring: number; id: string }) {
  const hue = useChartHue();
  const line = (coloured: boolean) =>
    channel.pieces.map((p, i) => (
      <line
        key={i}
        x1={scale.x(p.x0)}
        y1={scale.z(p.z0)}
        x2={scale.x(p.x1)}
        y2={scale.z(p.z1)}
        stroke={coloured ? hue(p.across ? CLAP_HUE : RUMBLE_HUE) : "currentColor"}
        strokeOpacity={coloured ? 1 : 0.55}
        strokeWidth={coloured ? 4 : 2}
        strokeLinecap="round"
      />
    ));
  return (
    <>
      <defs>
        <clipPath id={`${id}-ring`}>
          <circle cx={scale.x(0)} cy={SCENE.ground} r={ring} />
        </clipPath>
        <clipPath id={`${id}-heard`}>
          <polygon points={`0,-60 ${silencePoints(scale)} ${SCENE.width},-60`} />
        </clipPath>
      </defs>
      {line(false)}
      <g clipPath={`url(#${id}-ring)`}>
        <g clipPath={`url(#${id}-heard)`}>{line(true)}</g>
      </g>
    </>
  );
}

/** What stands on the ground and under it: the listener, the strike's distance, the clock and a length to measure by. */
function GroundView({ flash, scale, seconds }: { flash: Flash; scale: Scale; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const you = scale.x(0);
  const there = scale.x(flash.distance_m);
  const ruler = scale.perM * 1000 > 30 ? 1 : 5;
  const right = SCENE.width - 14;
  const km = (metres: number, digits: number) => formatNumber(metres / 1000, digits, locale);
  return (
    <g>
      <rect x={0} y={SCENE.ground} width={SCENE.width} height={2} className="fill-current" fillOpacity={0.6} />
      <g stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <circle cx={you} cy={SCENE.ground - 15} r={3} className="fill-current" />
        <line x1={you} y1={SCENE.ground - 12} x2={you} y2={SCENE.ground - 5} />
        <path
          d={`M${you - 3},${SCENE.ground - 1} L${you},${SCENE.ground - 5} L${you + 3},${SCENE.ground - 1}`}
          fill="none"
        />
      </g>
      <text x={Math.max(you, 22)} y={SCENE.ground + 17} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.thunder.scene.you")}
      </text>
      <text
        x={clamp(there, you + 48, SCENE.width - 30)}
        y={SCENE.ground + 17}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {`${km(flash.distance_m, 1)} km`}
      </text>
      <text x={14} y={SCENE.height - 10} fontSize={12} className="fill-current">
        {t("experiments.thunder.scene.clock", {
          s: formatNumber(seconds, 1, locale),
          r: km(seconds * soundMs(), 1),
        })}
      </text>
      <line
        x1={right - ruler * 1000 * scale.perM}
        y1={SCENE.height - 8}
        x2={right}
        y2={SCENE.height - 8}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={right} y={SCENE.height - 14} fontSize={11} textAnchor="end" className="fill-current">
        {`${ruler} km`}
      </text>
    </g>
  );
}

/**
 * The flash from the side, up and across to one scale: the listener, the
 * jagged channel up into the cloud, and the ring from which sound reaches them
 * at this moment. What the ring has passed has been heard, in the colours of
 * the chart. Under the dotted line the air bends the sound away over them.
 */
export function SceneView({ flash, channel, seconds }: { flash: Flash; channel: Channel; seconds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  const scale = scaleOf(channel);
  const ring = seconds * soundMs() * scale.perM;
  // The silent ground's words stand only where the picture has room under the line.
  const room = SCENE.ground - scale.z(lowestM((SCENE.width - 6 - scale.x(0)) / scale.perM));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.thunder.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}-sky`}>
          <rect x={0} y={0} width={SCENE.width} height={SCENE.ground} />
        </clipPath>
      </defs>
      <rect
        x={0}
        y={scale.z(SKY_M + 300)}
        width={SCENE.width}
        height={scale.z(CLOUD_BASE_M) - scale.z(SKY_M + 300)}
        className="fill-current"
        fillOpacity={0.14}
      />
      <g clipPath={`url(#${id}-sky)`}>
        <circle cx={scale.x(0)} cy={SCENE.ground} r={ring} fill={hue(RING_HUE)} fillOpacity={0.08} />
        <polyline
          points={silencePoints(scale)}
          fill="none"
          stroke="currentColor"
          strokeDasharray="1 4"
          strokeLinecap="round"
          strokeWidth={2}
        />
        <ChannelView channel={channel} scale={scale} ring={ring} id={id} />
        <circle cx={scale.x(0)} cy={SCENE.ground} r={ring} fill="none" stroke={hue(RING_HUE)} strokeWidth={2} />
      </g>
      <GroundView flash={flash} scale={scale} seconds={seconds} />
      {room > 34 && (
        <text
          x={SCENE.width - 8}
          y={SCENE.ground - 7}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
          {...HALO}
        >
          {t("experiments.thunder.scene.silent")}
        </text>
      )}
    </svg>
  );
}

/** The chart's frame in its own units. */
const CHART = { width: 420, height: 176, left: 34, right: 410, top: 34, base: 138 };
/** The seconds between two numbers on the axis, for a thunder that ends then. */
const tickStep = (end: number) => [2, 5, 10, 20].find((step) => end / step <= 9) ?? 20;

/**
 * The thunder's pressure over the seconds since the flash, a bar for every
 * tenth: in one colour where most of it comes from stretches across the line
 * of sight, in the other elsewhere; strong as far as it has been heard.
 */
export function RollChart({
  thunder,
  f,
  seconds,
  end,
}: {
  thunder: Roll;
  f: ThunderFigures;
  seconds: number;
  end: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (s: number) => CHART.left + (s / end) * (CHART.right - CHART.left);
  const y = (p: number) => CHART.base - p * (CHART.base - CHART.top);
  const step = tickStep(end);
  const ticks = Array.from({ length: Math.floor(end / step) + 1 }, (_, k) => k * step);
  const key = (left: number, colour: string, word: string) => (
    <g>
      <rect x={left} y={9} width={9} height={9} fill={colour} />
      <text x={left + 13} y={17} fontSize={11} className="fill-current">
        {word}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.thunder.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {key(CHART.left, hue(CLAP_HUE), t("experiments.thunder.chart.clap"))}
      {key(CHART.left + 190, hue(RUMBLE_HUE), t("experiments.thunder.chart.rumble"))}
      {thunder.loud.map((p, k) => {
        const at = (thunder.first + k) * BIN_S;
        return (
          <rect
            key={k}
            x={x(at)}
            y={y(p)}
            width={Math.max(0.6, x(BIN_S) - x(0))}
            height={CHART.base - y(p)}
            fill={hue(thunder.clap[k] ? CLAP_HUE : RUMBLE_HUE)}
            fillOpacity={at <= seconds ? 1 : 0.35}
          />
        );
      })}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={x(0)} y1={CHART.top} x2={x(0)} y2={CHART.base} stroke="currentColor" strokeWidth={2} />
      <text x={x(0) + 5} y={CHART.top + 9} fontSize={11} className="fill-current">
        {t("experiments.thunder.chart.flash")}
      </text>
      {f.heard === 0 && (
        <text x={(CHART.left + CHART.right) / 2} y={88} fontSize={12} textAnchor="middle" className="fill-current">
          {t("experiments.thunder.chart.nothing")}
        </text>
      )}
      {ticks.map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.thunder.chart.axis")}
      </text>
      <line x1={x(seconds)} y1={CHART.top - 6} x2={x(seconds)} y2={CHART.base} stroke={hue(RING_HUE)} strokeWidth={2} />
    </svg>
  );
}

/** The trick's frame in its own units, its distances, km, and seconds. */
const TRICK = { width: 360, height: 224, left: 28, right: 348, top: 24, base: 184 };
const TRICK_KM = 30;
const TRICK_S = 40;
/** The second curve's flash: this far on through the cloud. */
const TRICK_CLOUD_M = 8000;
/** The distances the curves are read at, once for the page: up to where the flash falls silent. */
const TRICK_KMS = Array.from({ length: 121 }, (_, i) => 0.2 + (i / 120) * (reachM(TOP_M) / 1000 - 0.2));

/**
 * The trick: how long the thunder of a smooth channel lasts over the flash's
 * distance, for one straight up to 5 km and for one that then runs 8 km on
 * through the cloud; the reader's flash as a ring.
 */
export function TrickView({ flash, f }: { flash: Flash; f: ThunderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (km: number) => TRICK.left + (km / TRICK_KM) * (TRICK.right - TRICK.left);
  const y = (s: number) => TRICK.base - (s / TRICK_S) * (TRICK.base - TRICK.top);
  const curve = (cloud: number) =>
    TRICK_KMS.map((km) => `${x(km).toFixed(1)},${y(straightS(km * 1000, cloud)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.thunder.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, 5, 10, 15, 20, 25, 30].map((km) => (
        <text key={km} x={x(km)} y={TRICK.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      {[0, 10, 20, 30, 40].map((s) => (
        <text key={s} x={TRICK.left - 4} y={y(s) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.thunder.trick.axis_distance")}
      </text>
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.thunder.trick.axis_lasts")}
      </text>
      <polyline points={curve(TRICK_CLOUD_M)} fill="none" stroke={hue(CLAP_HUE)} strokeWidth={2} />
      <text x={x(1)} y={y(31)} fontSize={10} className="fill-current" {...HALO}>
        {t("experiments.thunder.trick.cloud")}
      </text>
      <polyline points={curve(0)} fill="none" stroke={hue(RUMBLE_HUE)} strokeWidth={2} />
      <text x={x(5.6)} y={y(8.2)} fontSize={10} className="fill-current" {...HALO}>
        {t("experiments.thunder.trick.upright")}
      </text>
      <circle
        cx={x(flash.distance_m / 1000)}
        cy={y(f.lasts_s)}
        r={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  );
}
