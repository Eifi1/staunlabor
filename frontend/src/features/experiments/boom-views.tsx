/**
 * The drawings of the page of the bang that flies along: `SideView`, `CarpetView`, `CirclesView`.
 *
 * Apart from `boom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `boom-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/boom.ts`); only the aeroplanes are drawn larger than their scale.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, footprint, heardS, MOST_SHARE, trailM, type Flight } from "./simulate/boom";
import { STAGE, VIEW_FRAME } from "./stage";

/** Three places along the way, m: the visitor in the middle, the aeroplane overhead there at the time 0. */
export const PLACES = [
  { key: "before", at_m: -25_000 },
  { key: "you", at_m: 0 },
  { key: "after", at_m: 25_000 },
] as const;

/** The view from the side, true to scale: 100 km across, from 40 km before the visitor. */
const SIDE_VIEW = { width: 560, height: 210, from_km: -40, perKm: 5.6, ground: 164 };
/** The view from above, true to scale: 280 km across, from 180 km before the visitor. */
const CARPET = { width: 560, height: 260, from_km: -180, perKm: 2, way: 120 };
/** Points the cone's edge is drawn through. */
const EDGE_POINTS = 40;
/** So long after it a place's bang is marked as just heard, s. */
const FRESH_S = 10;
/** A turning height above this has its words under the line, clear of the places on the ground, km. */
const WORDS_UNDER_KM = 4.5;
const EDGE_HUE = 4;
const PLANE_HUE = 0;
const YOU_HUE = 2;

const sideX = (m: number) => (m / 1000 - SIDE_VIEW.from_km) * SIDE_VIEW.perKm;
const sideY = (m: number) => SIDE_VIEW.ground - (m / 1000) * SIDE_VIEW.perKm;
const carpetX = (m: number) => (m / 1000 - CARPET.from_km) * CARPET.perKm;
const carpetY = (m: number) => CARPET.way + (m / 1000) * CARPET.perKm;
const joined = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A length and its words, for the scale. */
function Scale({ x, y, px, words }: { x: number; y: number; px: number; words: string }) {
  return (
    <g>
      <path d={`M${x},${y - 3} V${y + 3} M${x},${y} H${x + px} M${x + px},${y - 3} V${y + 3}`} stroke="currentColor" />
      <text x={x - 6} y={y + 5} fontSize={15} textAnchor="end" className="fill-current">
        {words}
      </text>
    </g>
  );
}

/** One place on the ground: quiet, or how long ago the bang was there. */
function Place({ flight, t, place }: { flight: Flight; t: number; place: (typeof PLACES)[number] }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const heard = heardS(flight, place.at_m);
  const ago = heard === null || t < heard ? null : t - heard;
  const fresh = ago !== null && ago < FRESH_S;
  const x = sideX(place.at_m);
  const words =
    ago === null
      ? tr("experiments.boom.scene.quiet")
      : fresh
        ? tr("experiments.boom.scene.bang")
        : tr("experiments.boom.scene.ago", { s: formatNumber(Math.floor(ago), 0, locale) });
  return (
    <g data-testid={`place-${place.key}`} fontSize={16} textAnchor="middle">
      {fresh && <circle cx={x} cy={SIDE_VIEW.ground} r={11} fill="none" stroke={hue(EDGE_HUE)} strokeWidth={3} />}
      <circle cx={x} cy={SIDE_VIEW.ground} r={5} fill={hue(YOU_HUE)} stroke="currentColor" />
      <text x={x} y={SIDE_VIEW.ground + 21} fontWeight={700} className="fill-current">
        {tr(`experiments.boom.scene.${place.key}`)}
      </text>
      <text x={x} y={SIDE_VIEW.ground + 39} fontWeight={fresh ? 700 : 400} className="fill-current">
        {words}
      </text>
    </g>
  );
}

/** Where the sound turns level and goes up again, if none of it comes down. */
function TurnLine({ turn_m }: { turn_m: number }) {
  const { t } = useTranslation();
  const y = sideY(turn_m);
  return (
    <g>
      <line x1={0} y1={y} x2={SIDE_VIEW.width} y2={y} stroke="currentColor" strokeDasharray="5 4" />
      <text
        x={SIDE_VIEW.width - 8}
        y={turn_m / 1000 > WORDS_UNDER_KM ? y + 16 : Math.min(y - 5, SIDE_VIEW.ground - 12)}
        fontSize={15}
        textAnchor="end"
        className="fill-current"
      >
        {t("experiments.boom.scene.turns")}
      </text>
    </g>
  );
}

/**
 * The flight from the side, heights and distances to one scale: the aeroplane, the lower edge of the cone it
 * drags behind it, the air the sound has already reached, and the three places with what they hear.
 */
export function SideView({ flight, t }: { flight: Flight; t: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const shown = figures(flight);
  const plane = shown.speed_m_s * t;
  const foot = shown.turn_m ?? 0;
  const edge =
    shown.cone_deg === null
      ? []
      : Array.from({ length: EDGE_POINTS + 1 }, (_, k) => {
          const z = flight.height_m - (k / EDGE_POINTS) * (flight.height_m - foot);
          return [sideX(plane - (trailM(flight, z) ?? 0)), sideY(z)] as const;
        });
  const behind: [number, number][] = [
    [Math.min(0, edge.at(-1)?.[0] ?? 0), sideY(foot)],
    [Math.min(0, edge.at(-1)?.[0] ?? 0), sideY(flight.height_m)],
  ];
  return (
    <svg
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="img"
      aria-label={tr("experiments.boom.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={id}>
        <rect width={SIDE_VIEW.width} height={SIDE_VIEW.height} rx={8} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {edge.length > 0 && (
          <>
            <polygon points={joined([...edge, ...behind])} fill={hue(EDGE_HUE)} fillOpacity={0.12} />
            <polyline data-testid="edge" points={joined(edge)} fill="none" stroke={hue(EDGE_HUE)} strokeWidth={2.5} />
          </>
        )}
        <line x1={0} y1={SIDE_VIEW.ground} x2={SIDE_VIEW.width} y2={SIDE_VIEW.ground} stroke="currentColor" />
        {shown.turn_m !== null && <TurnLine turn_m={shown.turn_m} />}
        <g transform={`translate(${sideX(plane).toFixed(1)},${sideY(flight.height_m).toFixed(1)})`}>
          <path
            data-testid="plane"
            d="M0,0 L-5,-2 L-20,-2 L-24,-8 L-27,-8 L-25,1 L-22,2 L-4,2 Z M-9,1 L-18,7 L-21,7 L-16,1 Z"
            fill={hue(PLANE_HUE)}
          />
        </g>
      </g>
      {PLACES.map((place) => (
        <Place key={place.key} flight={flight} t={t} place={place} />
      ))}
      <Scale
        x={SIDE_VIEW.width - 8 - 10 * SIDE_VIEW.perKm}
        y={14}
        px={10 * SIDE_VIEW.perKm}
        words={`${formatNumber(10, 0, locale)} km`}
      />
    </svg>
  );
}

/** The carpet's words: how wide it is, that it has no edge, or that there is none. */
function useCarpetWords(flight: Flight) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(flight);
  if (shown.delay_s === null) return { half: null, words: t("experiments.boom.scene.none"), y: 22 };
  if (shown.carpet_m === null) return { half: null, words: t("experiments.boom.scene.endless"), y: 22 };
  const half = (shown.carpet_m / 2000) * CARPET.perKm;
  const words = t("experiments.boom.scene.wide", { km: formatNumber(shown.carpet_m / 1000, 0, locale) });
  // Inside the strip while it has the room, else above it.
  return { half, words, y: half > 40 ? CARPET.way - half + 19 : CARPET.way - half - 6 };
}

/**
 * The same flight from above: the line where the cone meets the ground now, the ground it has already passed
 * over, the strip's two edges, and the three places.
 */
export function CarpetView({ flight, t }: { flight: Flight; t: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const shown = figures(flight);
  const plane = shown.speed_m_s * t;
  const { half, words, y } = useCarpetWords(flight);
  const right =
    shown.delay_s === null
      ? []
      : Array.from({ length: EDGE_POINTS + 1 }, (_, k) => {
          const [beside, behind] = footprint(flight, Math.min(half === null ? MOST_SHARE : 1, k / EDGE_POINTS));
          return [carpetX(plane - behind), beside] as const;
        });
  const line = [
    ...[...right].reverse().map(([x, beside]) => [x, carpetY(-beside)] as const),
    ...right.map(([x, beside]) => [x, carpetY(beside)] as const),
  ];
  const first = line[0];
  const last = line.at(-1);
  const back = Math.min(0, first?.[0] ?? 0);
  return (
    <svg
      viewBox={`0 0 ${CARPET.width} ${CARPET.height}`}
      role="img"
      aria-label={tr("experiments.boom.view_carpet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <clipPath id={id}>
        <rect width={CARPET.width} height={CARPET.height} rx={8} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {first && last && (
          <>
            <polygon
              points={joined([...line, [back, last[1]], [back, first[1]]])}
              fill={hue(EDGE_HUE)}
              fillOpacity={0.15}
            />
            <polyline points={joined(line)} fill="none" stroke={hue(EDGE_HUE)} strokeWidth={2.5} />
          </>
        )}
        {half !== null &&
          [-half, half].map((off) => (
            <line
              key={off}
              x1={0}
              y1={CARPET.way + off}
              x2={CARPET.width}
              y2={CARPET.way + off}
              stroke="currentColor"
              strokeDasharray="5 4"
            />
          ))}
        <line
          x1={0}
          y1={CARPET.way}
          x2={CARPET.width}
          y2={CARPET.way}
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeDasharray="2 4"
        />
        <path
          transform={`translate(${carpetX(plane).toFixed(1)},${CARPET.way})`}
          d="M0,0 L-4,-1.6 L-9,-1.6 L-16,-9 L-19,-9 L-15,-1.6 L-21,-1.6 L-24,-5 L-26,-5 L-24,0 L-26,5 L-24,5 L-21,1.6 L-15,1.6 L-19,9 L-16,9 L-9,1.6 L-4,1.6 Z"
          fill={hue(PLANE_HUE)}
        />
      </g>
      {PLACES.map((place) => (
        <g key={place.key}>
          <circle cx={carpetX(place.at_m)} cy={CARPET.way} r={4} fill={hue(YOU_HUE)} stroke="currentColor" />
          <text
            x={carpetX(place.at_m)}
            y={CARPET.way + 22}
            fontSize={15}
            fontWeight={700}
            textAnchor="middle"
            className="fill-current"
          >
            {tr(`experiments.boom.scene.${place.key}`)}
          </text>
        </g>
      ))}
      <text x={CARPET.width - 8} y={y} fontSize={16} textAnchor="end" className="fill-current">
        {words}
      </text>
      <Scale
        x={CARPET.width - 8 - 50 * CARPET.perKm}
        y={CARPET.height - 12}
        px={50 * CARPET.perKm}
        words={`${formatNumber(50, 0, locale)} km`}
      />
    </svg>
  );
}

/** The circles' drawing in its own units: the aeroplane, the way between two sounds, and which one arrives. */
const CIRCLES = { width: 320, height: 180, x: 290, y: 44, step: 36, count: 8, arrives: 5 };
/** The flight it is drawn for: twice the speed of sound, in even air, where the circles are circles. */
const CIRCLES_FLIGHT: Flight = { mach: 2, height_m: 10_000, air: "even" };

/**
 * Why there is a bang at all: the sounds the aeroplane sent on its way as circles, each grown since by half
 * the way flown; all of them touch the cone's edge. The one that reaches the visitor now is marked.
 */
export function CirclesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  const { x, y, step } = CIRCLES;
  const { mach } = CIRCLES_FLIGHT;
  const cone = ((figures(CIRCLES_FLIGHT).cone_deg ?? 90) * Math.PI) / 180;
  const sent = x - CIRCLES.arrives * step;
  const radius = (CIRCLES.arrives * step) / mach;
  const you = [sent + radius * Math.sin(cone), y + radius * Math.cos(cone)] as const;
  const words = (key: string) => t(`experiments.boom.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CIRCLES.width} ${CIRCLES.height}`}
      role="img"
      aria-label={t("experiments.boom.view_circles")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={id}>
        <rect y={y} width={CIRCLES.width} height={CIRCLES.height - y} />
      </clipPath>
      <g clipPath={`url(#${id})`} fill="none">
        {Array.from({ length: CIRCLES.count }, (_, k) => k + 1).map((k) => (
          <circle
            key={k}
            cx={x - k * step}
            cy={y}
            r={(k * step) / mach}
            stroke="currentColor"
            strokeWidth={k === CIRCLES.arrives ? 2 : 1}
            strokeOpacity={k === CIRCLES.arrives ? 1 : 0.45}
          />
        ))}
        <line
          x1={x}
          y1={y}
          x2={x - 300 * Math.cos(cone)}
          y2={y + 300 * Math.sin(cone)}
          stroke={hue(EDGE_HUE)}
          strokeWidth={2.5}
        />
      </g>
      <line x1={0} y1={y} x2={CIRCLES.width} y2={y} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 4" />
      <line x1={sent} y1={y} x2={you[0]} y2={you[1]} stroke="currentColor" strokeWidth={2} />
      <circle cx={sent} cy={y} r={3.5} className="fill-current" />
      <circle cx={you[0]} cy={you[1]} r={5} fill={hue(YOU_HUE)} stroke="currentColor" />
      <path
        transform={`translate(${x},${y})`}
        d="M0,0 L-5,-2 L-20,-2 L-24,-8 L-27,-8 L-25,1 L-22,2 L-4,2 Z"
        fill={hue(PLANE_HUE)}
      />
      <text x={sent} y={y - 12} fontSize={11} textAnchor="middle" className="fill-current">
        {words("sent")}
      </text>
      <text x={CIRCLES.width - 6} y={y - 16} fontSize={11} textAnchor="end" className="fill-current">
        {words("now")}
      </text>
      <text x={you[0] + 10} y={you[1] + 14} fontSize={11} fontWeight={700} className="fill-current">
        {`${words("you")}: ${words("bang")}`}
      </text>
    </svg>
  );
}
