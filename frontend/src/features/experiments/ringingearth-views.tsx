/**
 * The drawings of the ringing Earth: `GlobeView`, `RecordView`, `TrickView`.
 *
 * The page (`ringingearth-page.tsx`) holds the state and the play, `ringingearth-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/ringingearth.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  left,
  legendre,
  MAX_DAYS,
  moment,
  QUAKES,
  TONE_KEYS,
  TONES,
  type Listener,
  type Moment,
  type Tone,
} from "./simulate/ringingearth";
import { OUTLINES } from "./simulate/worldmap-outlines";
import { STAGE, VIEW_FRAME } from "./stage";
import { LAND } from "./worldmap-land";

const UP_HUE = 1;
const DOWN_HUE = 2;
const TONE_HUES: Readonly<Record<Tone, number>> = { football: 1, pear: 3, four: 4, breathing: 2 };

type Vector = readonly [number, number, number];
type Point = readonly [number, number];

const rad = (deg: number) => (deg * Math.PI) / 180;
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The place on a globe of radius 1. */
const placeOf = (lat: number, lon: number): Vector => [
  Math.cos(rad(lat)) * Math.cos(rad(lon)),
  Math.cos(rad(lat)) * Math.sin(rad(lon)),
  Math.sin(rad(lat)),
];
const joined = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The globe in its own units; how far out a full swing is drawn, as a share of the radius; the fields it is painted in, °. */
const GLOBE = { width: 360, height: 288, x: 180, y: 154, r: 104, swing: 0.2, field: 15 };

const COASTS: readonly (readonly Vector[])[] = [...LAND, ...Object.values(OUTLINES).flat()].map((flat) =>
  Array.from({ length: flat.length / 2 + 1 }, (_, i) => {
    const k = (2 * i) % flat.length;
    return placeOf(flat[k + 1], flat[k]);
  }),
);
const FIELDS: readonly { key: string; middle: Vector; corners: readonly Vector[] }[] = Array.from(
  { length: 180 / GLOBE.field },
  (_, row) => -90 + row * GLOBE.field,
).flatMap((lat) =>
  Array.from({ length: 360 / GLOBE.field }, (_, column) => {
    const [lon, f] = [column * GLOBE.field, GLOBE.field];
    const corners = [placeOf(lat, lon), placeOf(lat, lon + f), placeOf(lat + f, lon + f), placeOf(lat + f, lon)];
    return { key: `${lat} ${lon}`, middle: placeOf(lat + f / 2, lon + f / 2), corners };
  }),
);

interface Eye {
  right: Vector;
  up: Vector;
  towards: Vector;
}

/** Seen from over the middle between the quake and the listener, north up; two places opposite each other: from over the quake. */
function eyeOf(quake: Vector, listener: Vector): Eye {
  const sum: Vector = [quake[0] + listener[0], quake[1] + listener[1], quake[2] + listener[2]];
  const long = Math.hypot(...sum);
  const [x, y, z] = long > 0.05 ? sum.map((v) => v / long) : quake;
  const flat = Math.hypot(x, y);
  // Over a pole there is no north on the drawing: Greenwich down.
  const right: Vector = flat > 1e-6 ? [-y / flat, x / flat, 0] : [0, 1, 0];
  const towards: Vector = [x, y, z];
  const up: Vector = [
    towards[1] * right[2] - towards[2] * right[1],
    towards[2] * right[0] - towards[0] * right[2],
    towards[0] * right[1] - towards[1] * right[0],
  ];
  return { right, up, towards };
}

/** Quake or listener: filled in sight, hollow behind the globe. */
function PlaceMark({ at, kind, behind }: { at: Point; kind: "quake" | "listener"; behind: boolean }) {
  const [x, y] = at;
  const shape =
    kind === "quake"
      ? "M0,-9 L2.6,-2.8 L9,-2.8 L3.9,1.4 L5.6,7.8 L0,4 L-5.6,7.8 L-3.9,1.4 L-9,-2.8 L-2.6,-2.8 Z"
      : "M0,-8 L7.5,6 L-7.5,6 Z";
  return (
    <path
      d={shape}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
      fill={behind ? "none" : "var(--text-primary)"}
      stroke={behind ? "var(--text-primary)" : "var(--bg-surface-2)"}
      strokeWidth={1.5}
      strokeDasharray={behind ? "2 2" : undefined}
    />
  );
}

/**
 * The globe in the tone's shape at this moment, a full swing drawn as a fifth of its radius: where the ground stands higher than at rest and
 * where lower, in two colours, the stronger the farther; the coasts; the quake (a star) and the listener (a triangle), hollow if they are
 * behind. Dashed: the globe at rest.
 */
export function GlobeView({ listener, now, held }: { listener: Listener; now: Moment; held: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [quakeLat, quakeLon] = QUAKES[listener.quake];
  const quake = placeOf(quakeLat, quakeLon);
  const here = placeOf(listener.lat_deg, listener.lon_deg);
  const eye = eyeOf(quake, here);
  const axis = placeOf(quakeLat, now.axis_lon_deg);
  const [degree] = TONES[listener.tone];
  const strength = now.left * (held ? 1 : now.swing);
  const raised = (place: Vector) => strength * legendre(degree, Math.max(-1, Math.min(1, dot(place, axis))));
  const seen = (place: Vector): Point => {
    const r = GLOBE.r * (1 + GLOBE.swing * raised(place));
    return [GLOBE.x + r * dot(place, eye.right), GLOBE.y - r * dot(place, eye.up)];
  };
  const inSight = (place: Vector) => dot(place, eye.towards) > 0;
  const rim = Array.from({ length: 72 }, (_, i): Vector => {
    const [c, s] = [Math.cos(rad(5 * i)), Math.sin(rad(5 * i))];
    return [0, 1, 2].map((k) => c * eye.right[k] + s * eye.up[k]) as unknown as Vector;
  });
  const coast = COASTS.map((ring) => {
    let pen = false;
    return ring
      .map((place) => {
        if (!inSight(place)) {
          pen = false;
          return "";
        }
        const [x, y] = seen(place);
        const step = `${pen ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
        pen = true;
        return step;
      })
      .join("");
  }).join("");
  const label = { fontSize: 13, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${GLOBE.width} ${GLOBE.height}`}
      role="img"
      aria-label={t("experiments.ringingearth.view_globe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {FIELDS.filter(({ middle }) => dot(middle, eye.towards) > -0.1).map(({ key, middle, corners }) => {
        const high = raised(middle);
        return (
          <polygon
            key={key}
            points={joined(corners.map(seen))}
            fill={hue(high >= 0 ? UP_HUE : DOWN_HUE)}
            fillOpacity={Math.min(0.85, Math.abs(high))}
          />
        );
      })}
      <path d={coast} fill="none" stroke="currentColor" strokeWidth={0.9} />
      <circle
        cx={GLOBE.x}
        cy={GLOBE.y}
        r={GLOBE.r}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <polygon points={joined(rim.map(seen))} fill="none" stroke="currentColor" strokeWidth={2} />
      <PlaceMark at={seen(quake)} kind="quake" behind={!inSight(quake)} />
      <PlaceMark at={seen(here)} kind="listener" behind={!inSight(here)} />
      <PlaceMark at={[16, 17]} kind="quake" behind={false} />
      <text x={30} y={21} {...label}>
        {t("experiments.ringingearth.scene.quake")}
      </text>
      <PlaceMark at={[GLOBE.width - 16, 17]} kind="listener" behind={false} />
      <text x={GLOBE.width - 29} y={21} textAnchor="end" {...label}>
        {t("experiments.ringingearth.scene.listener")}
      </text>
    </svg>
  );
}

/** The record in its own units; the days it spans, and a point every so often, days. */
const RECORD = { width: 360, height: 186, left: 50, right: 348, top: 32, base: 150, days: 20, step: 1 / 24 };

/**
 * What an instrument at the listener's place would write of this one tone: the single swings lie so close that they fill a band, whose width
 * is the swing's reach, as a share of the first one at the quake. The line and the dot: now.
 */
export function RecordView({ listener, days, now }: { listener: Listener; days: number; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const middle = (RECORD.top + RECORD.base) / 2;
  const x = (d: number) => RECORD.left + (d / RECORD.days) * (RECORD.right - RECORD.left);
  const y = (share: number) => middle - share * (middle - RECORD.top);
  const band = useMemo(() => {
    const reach = Array.from({ length: Math.round(RECORD.days / RECORD.step) + 1 }, (_, i) => {
      const day = i * RECORD.step;
      return [day, Math.abs(moment(listener, day).here)] as const;
    });
    return [...reach, ...reach.map(([day, share]) => [day, -share] as const).reverse()];
  }, [listener]);
  const label = { fontSize: 12, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${RECORD.width} ${RECORD.height}`}
      role="img"
      aria-label={t("experiments.ringingearth.view_record")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} {...label}>
        {t("experiments.ringingearth.scene.reach")}
      </text>
      <path
        d={`M${RECORD.left},${RECORD.top} V${RECORD.base} H${RECORD.right} M${RECORD.left},${middle} H${RECORD.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {[1, 0, -1].map((share) => (
        <text key={share} x={RECORD.left - 5} y={y(share) + 4} textAnchor="end" {...label}>
          {`${formatNumber(100 * Math.abs(share), 0, locale)}\u00a0%`}
        </text>
      ))}
      {[0, 5, 10, 15, 20].map((d) => (
        <text key={d} x={x(d)} y={RECORD.base + 15} textAnchor="middle" {...label}>
          {formatNumber(d, 0, locale)}
        </text>
      ))}
      <text x={RECORD.right} y={RECORD.base + 30} textAnchor="end" {...label}>
        {t("experiments.ringingearth.scene.days")}
      </text>
      <polygon points={joined(band.map(([d, share]) => [x(d), y(share)]))} fill={hue(TONE_HUES[listener.tone])} />
      <line x1={x(days)} x2={x(days)} y1={RECORD.top} y2={RECORD.base} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={x(days)} cy={y(Math.abs(now.here))} r={4} fill="var(--text-primary)" />
    </svg>
  );
}

/** The trick's chart in its own units, and its legend's first line. */
const CHART = { width: 360, height: 220, left: 50, right: 348, top: 32, base: 176 };
const LEGEND = { x: 186, y: 46, row: 18, sample: 18 };

/** How much of each tone's first swing is left, over sixty days. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (d: number) => CHART.left + (d / MAX_DAYS) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const label = { fontSize: 12, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ringingearth.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={18} {...label}>
        {t("experiments.ringingearth.scene.left")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={CHART.left - 5} y={y(share) + 4} textAnchor="end" {...label}>
          {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
        </text>
      ))}
      {[0, 15, 30, 45, 60].map((d) => (
        <text key={d} x={x(d)} y={CHART.base + 16} textAnchor="middle" {...label}>
          {formatNumber(d, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 33} textAnchor="end" {...label}>
        {t("experiments.ringingearth.scene.days")}
      </text>
      {TONE_KEYS.map((tone, i) => {
        const row = LEGEND.y + i * LEGEND.row;
        const curve = Array.from({ length: 2 * MAX_DAYS + 1 }, (_, k): Point => [x(k / 2), y(left(tone, k / 2))]);
        return (
          <g key={tone}>
            <polyline points={joined(curve)} fill="none" stroke={hue(TONE_HUES[tone])} strokeWidth={2.4} />
            <line
              x1={LEGEND.x}
              x2={LEGEND.x + LEGEND.sample}
              y1={row - 4}
              y2={row - 4}
              stroke={hue(TONE_HUES[tone])}
              strokeWidth={2.4}
            />
            <text x={LEGEND.x + LEGEND.sample + 6} y={row} {...label}>
              {t(`experiments.ringingearth.play.tones.${tone}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
