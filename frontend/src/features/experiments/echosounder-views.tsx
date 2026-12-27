/**
 * The drawings of the echo sounder's page: `SceneView` (the ship, its beam and the ground from the side, the call on its way
 * and every depth heard so far) and `TrickView` (how deep the trough's middle sounds, over the beam's width).
 *
 * Apart from `echosounder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `echosounder-sections.tsx` the text. Every number drawn is the port's (`simulate/echosounder.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEAM_RANGE, groundAt, nearest, type Echo, type Sounding, type SoundingFigures } from "./simulate/echosounder";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the sea's surface, the middle of the way, and a depth of the plain. Up is to the scale of along. */
const SCENE = { width: 360, height: 286, sea: 48, middle: 180, depth: 150 };
/** The physical colours of the water and the ground. */
const SEA = "#0284c7";
const GROUND = "#a16207";
/** Pieces the ground's line is drawn in, and how far out it reaches, in depths. */
const PIECES = 120;
const EDGE = SCENE.middle / SCENE.depth;

const xOf = (place: number) => SCENE.middle + place * SCENE.depth;
const yOf = (depth: number) => SCENE.sea + depth * SCENE.depth;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** How far the call from the ship's place has come: in seconds, and whether its echo is back. */
export interface Ping {
  seconds: number;
  back: boolean;
}

/** The call as a front on its way down, then the echo as a dashed one on its way up from the nearest ground. */
function Fronts({ now, depthM, seconds }: { now: Echo; depthM: number; seconds: number }) {
  const hue = useChartHue();
  const gone = ((2 * seconds) / now.time_s) * (now.echo_m / depthM) * SCENE.depth;
  const down = (now.echo_m / depthM) * SCENE.depth;
  if (gone <= down) {
    return <circle cx={xOf(now.place)} cy={SCENE.sea} r={gone} fill="none" stroke={hue(1)} strokeWidth={3} />;
  }
  return (
    <circle
      cx={xOf(now.place + now.aside_m / depthM)}
      cy={yOf(now.hit_m / depthM)}
      r={gone - down}
      fill="none"
      stroke={hue(0)}
      strokeWidth={2.5}
      strokeDasharray="5 4"
    />
  );
}

/** The ship on the surface, seen from the side. */
function Ship({ x }: { x: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${SCENE.sea})`} className="fill-current">
      <path d="M-15 -6 H17 L11 4 H-11 Z" />
      <rect x={-9} y={-13} width={11} height={7} />
      <rect x={-5} y={-18} width={3} height={5} />
    </g>
  );
}

/**
 * The sea from the side, height and width to one scale: the ship, its beam, the ground, the call on its way, and a dot under every
 * place the ship has called from, as deep as the echo made it seem.
 */
export function SceneView({
  sounding,
  f,
  heard,
  ping,
}: {
  sounding: Sounding;
  f: SoundingFigures;
  heard: readonly Echo[];
  ping: Ping | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [water, cone] = [useId(), useId()];
  const s = (key: string, o: Record<string, string>) => t(`experiments.echosounder.scene.${key}`, o);
  const n = (v: number, d = 0) => formatNumber(v, d, locale);
  const { now } = f;
  const depth = sounding.depth_m;
  const line = Array.from({ length: PIECES + 1 }, (_, i) => {
    const x = EDGE * ((2 * i) / PIECES - 1);
    return [xOf(x), yOf(groundAt(sounding, x)[0])] as const;
  });
  const [x, half] = [xOf(now.place), Math.tan((sounding.beam_deg * Math.PI) / 360)];
  // Long enough to be cut by the ground everywhere.
  const long = 2 * SCENE.depth;
  const beam = points([
    [x, SCENE.sea],
    [x - long * half, SCENE.sea + long],
    [x + long * half, SCENE.sea + long],
  ]);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.echosounder.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={water}>
        <polygon points={points([[0, SCENE.sea], ...line, [SCENE.width, SCENE.sea]])} />
      </clipPath>
      <clipPath id={cone}>
        <polygon points={beam} />
      </clipPath>
      <rect y={SCENE.sea} width={SCENE.width} height={SCENE.height - SCENE.sea} fill={SEA} fillOpacity={0.15} />
      <polygon
        points={points([[0, SCENE.height], ...line, [SCENE.width, SCENE.height]])}
        fill={GROUND}
        fillOpacity={0.35}
      />
      <polyline points={points(line)} fill="none" stroke={GROUND} strokeWidth={2} />
      <line x1={0} y1={SCENE.sea} x2={SCENE.width} y2={SCENE.sea} stroke={SEA} strokeWidth={1.5} />
      <g clipPath={`url(#${water})`}>
        <polygon points={beam} fill={hue(1)} fillOpacity={0.18} />
        {ping && !ping.back && (
          <g clipPath={ping.seconds < now.time_s / 2 ? `url(#${cone})` : undefined}>
            <Fronts now={now} depthM={depth} seconds={ping.seconds} />
          </g>
        )}
      </g>
      {ping?.back && (
        <line
          x1={x}
          y1={SCENE.sea}
          x2={xOf(now.place + now.aside_m / depth)}
          y2={yOf(now.hit_m / depth)}
          stroke={hue(0)}
          strokeWidth={2}
        />
      )}
      {heard.map((echo) => (
        <circle key={echo.place} cx={xOf(echo.place)} cy={yOf(echo.echo_m / depth)} r={2.4} fill={hue(0)} />
      ))}
      {ping?.back && (
        <circle
          cx={x}
          cy={yOf(now.echo_m / depth)}
          r={4.5}
          fill={hue(0)}
          stroke="var(--bg-surface)"
          strokeWidth={1.5}
        />
      )}
      <Ship x={x} />
      {ping && (
        <g fontSize={13} fontWeight={600} className="fill-current">
          <text x={10} y={18}>
            {s("clock", { t: n(ping.seconds, 2) })}
          </text>
          {ping.back && (
            <text x={SCENE.width - 10} y={18} textAnchor="end">
              {s("heard", { e: n(now.echo_m) })}
            </text>
          )}
        </g>
      )}
      <text x={SCENE.middle} y={SCENE.height - 9} fontSize={11.5} textAnchor="middle" className="fill-current">
        {s("depth", { d: n(depth) })}
      </text>
    </svg>
  );
}

/** The chart in its own units; its depths run from a little above the plain to a little under the trough. */
const CHART = { width: 340, height: 214, left: 14, right: 326, top: 14, base: 166 };
const SHALLOW = 0.93;
const DEEP = 1.36;
/** Beam widths tried, degrees apart. */
const APART = 1;
const TICKS = [2, 15, 30, 45, 60];

/** Over the trough's middle: how deep it is, and how deep it sounds to a narrow and to a wide beam; the dot is the page's. */
export function TrickView({ sounding }: { sounding: Sounding }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o: Record<string, string> = {}) => t(`experiments.echosounder.trick.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const [low, high] = BEAM_RANGE;
  const trough: Sounding = { ...sounding, ground: "trough" };
  const x = (beam: number) => CHART.left + ((beam - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (depth: number) => CHART.top + ((depth - SHALLOW) / (DEEP - SHALLOW)) * (CHART.base - CHART.top);
  const beams = Array.from({ length: (high - low) / APART + 1 }, (_, i) => low + i * APART);
  const [bottom] = groundAt(trough, 0);
  const [here] = nearest(trough, 0, sounding.beam_deg);
  const level = (depth: number, dash?: string) => (
    <line
      x1={CHART.left}
      y1={y(depth)}
      x2={CHART.right}
      y2={y(depth)}
      stroke={GROUND}
      strokeWidth={2}
      strokeDasharray={dash}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.echosounder.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {level(1, "5 4")}
      {level(bottom)}
      <polyline
        points={points(beams.map((beam) => [x(beam), y(nearest(trough, 0, beam)[0])]))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      <circle cx={x(sounding.beam_deg)} cy={y(here)} r={4.5} fill={hue(0)} stroke="var(--bg-surface)" />
      <g fontSize={11} className="fill-current">
        <text x={CHART.right} y={y(1) - 6} textAnchor="end">
          {s("plain", { d: n(sounding.depth_m) })}
        </text>
        <text x={CHART.right} y={y(bottom) - 6} textAnchor="end">
          {s("bottom", { d: n(bottom * sounding.depth_m) })}
        </text>
      </g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <g fontSize={10.5} textAnchor="middle" className="fill-current">
        {TICKS.map((beam) => (
          <text key={beam} x={x(beam)} y={CHART.base + 15}>
            {`${n(beam)}°`}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 34}>
          {s("axis")}
        </text>
      </g>
    </svg>
  );
}
